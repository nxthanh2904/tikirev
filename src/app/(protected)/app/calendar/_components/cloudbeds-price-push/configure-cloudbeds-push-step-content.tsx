"use client";

import { useRealtimeRun } from "@trigger.dev/react-hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "~/app/_components/ui/button";
import {
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/app/_components/ui/dialog";
import { clientApi, type RouterOutputs } from "~/app/_lib/trpc";
import { RunStatusMessageCallout } from "./run-status-message-callout";
import type { Addon } from "~/server/api/routers/cloudbeds";
import { RefreshCcwIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/app/_components/ui/alert-dialog";
import { Switch } from "~/app/_components/ui/switch";
import { Calendar } from "~/app/_components/ui/calendar";
import { type DateRange } from "react-day-picker";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/app/_components/ui/table";
import { addDays, addMonths, format } from "date-fns";
import { PushDateRangePicker } from "./push-date-range-picker";
import { useGeneralToast } from "~/app/_hooks/use-general-toast";
import { ConfirmationModal } from "~/app/_components/confirmation-modal";
import { Skeleton } from "~/app/_components/ui/skeleton";

const DEFAULT_FROM_DATE = addDays(new Date(), 1);
const DEFAULT_TO_DATE = addMonths(new Date(), 1);

export const ConfigureCloudbedsPushStepContent = ({
  cachedAddons,
  activeItemsForProperty,
  closeModal,
}: Pick<
  RouterOutputs["cloudbeds"]["getCloudbedsSessionStatus"],
  "cachedAddons" | "activeItemsForProperty"
> & {
  closeModal: () => void;
}) => {
  const [criticalErrorAlert, setCriticalErrorAlert] = useState<{
    title: string;
    description: string;
  } | null>(null);

  const hasRunInitialAddonLoad = useRef(false);
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);

  const { toast } = useGeneralToast();
  const [dateRange, setDateRange] = useState<DateRange>({
    from: DEFAULT_FROM_DATE,
    to: DEFAULT_TO_DATE,
  });
  const {
    mutate: syncCloudbedsAddons,
    data: loadCloudbedsAddonsTaskHandle,
    isPending: syncCloudbedsAddonsIsPending,
    reset: resetSyncCloudbedsAddons,
  } = clientApi.cloudbeds.syncCloudbedsAddons.useMutation();

  const { mutate: pushPrices, isPending: isPushingPrices } =
    clientApi.cloudbeds.pushPrices.useMutation({
      onSuccess() {
        toast("success", {
          description:
            "The price push task has been scheduled and will take place shortly.",
        });

        closeModal();
      },
      onError() {
        toast("error");
      },
    });

  const { run: loadCloudbedsAddonsTaskRun } = useRealtimeRun(
    loadCloudbedsAddonsTaskHandle?.id,
    {
      accessToken: loadCloudbedsAddonsTaskHandle?.publicAccessToken,
      enabled: !!loadCloudbedsAddonsTaskHandle?.id,
    },
  );

  const isGettingAddons =
    !!syncCloudbedsAddonsIsPending || !!loadCloudbedsAddonsTaskHandle;

  const statusMessage = isGettingAddons
    ? (((loadCloudbedsAddonsTaskHandle &&
        loadCloudbedsAddonsTaskRun?.metadata?.statusMessage) ??
        "Loading addons from Cloudbeds") as string | undefined)
    : undefined;

  // Favour the newly fetched addons as opposed to the cached addons
  const addons: Addon[] | null = useMemo(
    () => loadCloudbedsAddonsTaskRun?.output ?? cachedAddons,
    [loadCloudbedsAddonsTaskRun?.output, cachedAddons],
  );
  const isInitialAddonLoad = !addons;

  useEffect(() => {
    // Auto sync the addons if there are none are cached
    if (
      hasRunInitialAddonLoad.current ||
      addons ||
      syncCloudbedsAddonsIsPending ||
      loadCloudbedsAddonsTaskHandle
    )
      return;

    syncCloudbedsAddons();
    hasRunInitialAddonLoad.current = true;
  }, [addons, syncCloudbedsAddonsIsPending, loadCloudbedsAddonsTaskHandle]);

  const [selectedAddonsForSync, setSelectedAddonsForSync] = useState<
    { addonName: string; linkedItemId: string }[]
  >([]);

  const linkedAddons = useMemo(() => {
    return (addons ?? []).map((addon) => {
      const activeItem = activeItemsForProperty.find(
        (item) => item.name === addon.item,
      );

      return { ...addon, activeItem };
    });
  }, [addons, activeItemsForProperty]);

  // Initialize selected addons when linkedAddons changes (only select those with linked items)
  useEffect(() => {
    if (linkedAddons.length > 0) {
      const initialSelectedAddons = linkedAddons
        .filter((addon) => addon.activeItem)
        .map((addon) => ({
          addonName: addon.addonName,
          linkedItemId: addon.activeItem!.id,
        }));
      setSelectedAddonsForSync(initialSelectedAddons);
    }
  }, [linkedAddons]);

  const handleSyncToggle = (addonName: string, checked: boolean) => {
    if (checked) {
      // Find the addon and add it to selection
      const addon = linkedAddons.find((a) => a.addonName === addonName);
      if (addon?.activeItem) {
        setSelectedAddonsForSync((prev) => [
          ...prev,
          {
            addonName: addon.addonName,
            linkedItemId: addon.activeItem!.id,
          },
        ]);
      }
    } else {
      // Remove the addon from selection
      setSelectedAddonsForSync((prev) =>
        prev.filter((item) => item.addonName !== addonName),
      );
    }
  };

  useEffect(() => {
    // Clear the query to start the task after run is complete
    if (loadCloudbedsAddonsTaskRun?.isCompleted) {
      resetSyncCloudbedsAddons();
    }

    // Handle failures
    if (loadCloudbedsAddonsTaskRun?.isFailed) {
      const wasNoSessionError =
        loadCloudbedsAddonsTaskRun.error?.message === "NO_SESSION";

      setCriticalErrorAlert({
        title: wasNoSessionError ? "No session found" : "Something went wrong",
        description: wasNoSessionError
          ? "Your Cloudbeds session expired, please log in and try again"
          : "Something went wrong whilst refreshing your addons, please try again",
      });
    }
  }, [loadCloudbedsAddonsTaskRun]);

  return (
    <>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Push to Cloudbeds</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <RunStatusMessageCallout message={statusMessage} />
          <div className="space-y-2">
            <label className="text-sm font-medium">Date Range</label>
            <p className="text-muted-foreground mb-2 text-xs">
              Select the date range for price synchronization
            </p>
            <PushDateRangePicker
              dateRange={dateRange}
              onDateRangeChange={setDateRange}
              isDisabled={isPushingPrices}
            />
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">Addon Selection</label>
              <p className="text-muted-foreground mt-1 text-xs">
                Choose which addons to sync with Cloudbeds
              </p>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Addon name</TableHead>
                  <TableHead>Linked service</TableHead>
                  <TableHead className="text-right">Sync</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isInitialAddonLoad ? (
                  <>
                    {[1, 2, 3].map((i) => (
                      <TableRow key={`table-${i}`}>
                        <TableCell>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-18" />
                        </TableCell>
                        <TableCell className="flex justify-end">
                          <Skeleton className="h-5 w-10 text-right" />
                        </TableCell>
                      </TableRow>
                    ))}
                  </>
                ) : (
                  <>
                    {linkedAddons.map((addon) => {
                      const isSelected = selectedAddonsForSync.some(
                        (item) => item.addonName === addon.addonName,
                      );
                      const hasLinkedItem = !!addon.activeItem;

                      return (
                        <TableRow key={addon.addonName}>
                          <TableCell className="font-medium">
                            {addon.addonName}
                          </TableCell>
                          <TableCell
                            className={
                              !hasLinkedItem ? "text-muted-foreground" : ""
                            }
                          >
                            {addon.activeItem?.name ?? "No item linked"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Switch
                              checked={isSelected}
                              disabled={!hasLinkedItem || isPushingPrices}
                              onCheckedChange={(checked) =>
                                handleSyncToggle(addon.addonName, checked)
                              }
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
        <DialogFooter>
          {!isGettingAddons && !isInitialAddonLoad && (
            <Button
              variant={"outline"}
              disabled={isPushingPrices}
              Icon={RefreshCcwIcon}
              onClick={() => {
                syncCloudbedsAddons();
              }}
            >
              Refresh Addons
            </Button>
          )}
          <Button
            disabled={
              selectedAddonsForSync.length === 0 ||
              !dateRange.from ||
              !dateRange.to
            }
            isLoading={isPushingPrices}
            onClick={() => {
              setIsConfirmationModalOpen(true);
            }}
          >
            Push to Cloudbeds ({selectedAddonsForSync.length})
          </Button>
        </DialogFooter>
      </DialogContent>
      <AlertDialog
        open={!!criticalErrorAlert}
        onOpenChange={() => setCriticalErrorAlert(null)}
      >
        <AlertDialogContent size={"sm"}>
          <AlertDialogHeader>
            <AlertDialogTitle>{criticalErrorAlert?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {criticalErrorAlert?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => {
                closeModal();
              }}
            >
              Close
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ConfirmationModal
        isOpen={isConfirmationModalOpen}
        setIsOpen={setIsConfirmationModalOpen}
        title="Confirm Price Push"
        description={`Are you sure you want to push prices to Cloudbeds? This will override all existing pricing intervals for the ${selectedAddonsForSync.length} selected addon${selectedAddonsForSync.length !== 1 ? "s" : ""} within the date range ${dateRange.from ? format(dateRange.from, "MMM d") : ""} to ${dateRange.to ? format(dateRange.to, "MMM d, yyyy") : ""}.`}
        actionButton={{
          onConfirm: async () => {
            pushPrices({
              from: format(dateRange.from!, "yyyy-MM-dd"),
              to: format(dateRange.to!, "yyyy-MM-dd"),
              toSync: selectedAddonsForSync,
            });
          },
          title: "Push to Cloudbeds",
          variant: "default",
        }}
      />
    </>
  );
};
