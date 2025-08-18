import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/app/_components/ui/dialog";
import type {
  PricingRuleInputsState,
  pricingRuleInputStateSchema,
} from "../[serviceId]/page";
import type { pricingRuleInputSchema } from "~/server/domains/item/constants";
import {
  PricingRuleForm,
  pricingRuleInputFormFieldsSchema,
} from "./pricing-rule-input-form";
import { Button } from "~/app/_components/ui/button";
import { useZodForm } from "~/app/_hooks/use-zod-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/app/_components/ui/card";
import { Badge } from "~/app/_components/ui/badge";
import { ActionType, ConditionType, DayOfTheWeekEnum } from "@prisma/client";

const formatSelectedDays = (selectedDays: DayOfTheWeekEnum[]) => {
  const dayLabels: Record<DayOfTheWeekEnum, string> = {
    [DayOfTheWeekEnum.MONDAY]: "Mon",
    [DayOfTheWeekEnum.TUESDAY]: "Tue",
    [DayOfTheWeekEnum.WEDNESDAY]: "Wed",
    [DayOfTheWeekEnum.THURSDAY]: "Thu",
    [DayOfTheWeekEnum.FRIDAY]: "Fri",
    [DayOfTheWeekEnum.SATURDAY]: "Sat",
    [DayOfTheWeekEnum.SUNDAY]: "Sun",
  };

  return selectedDays.map((day) => dayLabels[day]).join(", ");
};

const formatCondition = (
  condition: z.infer<typeof pricingRuleInputStateSchema>["condition"],
) => {
  if (condition.conditionType === ConditionType.DAY_OF_THE_WEEK) {
    return `Days: ${formatSelectedDays(condition.selectedDays)}`;
  }
  return "Date range";
};

const formatAction = (actionType: ActionType) => {
  switch (actionType) {
    case ActionType.STOP_SELLING:
      return "Stop selling";
    default:
      return actionType;
  }
};

export const PricingRuleList = ({
  pricingRuleInputs,
  setPricingRuleInputs,
}: {
  pricingRuleInputs: PricingRuleInputsState;
  setPricingRuleInputs: Dispatch<SetStateAction<PricingRuleInputsState>>;
}) => {
  const [pricingRuleBeingEdited, setPricingRuleBeingEdited] =
    useState<null | z.infer<typeof pricingRuleInputStateSchema>>(null);
  const [pricingRuleBeingDeleted, setPricingRuleBeingDeleted] = useState<
    string | null
  >(null);

  const form = useZodForm(pricingRuleInputFormFieldsSchema);

  useEffect(() => {
    if (!pricingRuleBeingEdited) {
      form.reset();
    } else {
      form.reset({
        name: pricingRuleBeingEdited.name,
        isActive: pricingRuleBeingEdited.isActive,
        actionType: pricingRuleBeingEdited.actionType,
        condition: pricingRuleBeingEdited.condition,
      });
    }
  }, [pricingRuleBeingEdited]);

  // Filter out deleted pricing rules for display
  const visiblePricingRules =
    pricingRuleInputs?.filter(
      (pricingRuleInput) => pricingRuleInput.state !== "deleted",
    ) ?? [];

  if (visiblePricingRules.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-muted-foreground">
          No pricing rules configured yet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Dialog
        open={!!pricingRuleBeingDeleted}
        onOpenChange={(value) => {
          if (!value) {
            setPricingRuleBeingDeleted(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete pricing rule</DialogTitle>
          </DialogHeader>
          <div>Are you sure you want to delete this pricing rule?</div>
          <DialogFooter>
            <Button
              variant={"outline"}
              onClick={() => {
                setPricingRuleBeingDeleted(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setPricingRuleInputs((p) => {
                  const updatedRules = [...(p ?? [])];

                  const pricingRuleToDeleteIndex = updatedRules.findIndex(
                    (pricingRuleInput) =>
                      pricingRuleInput.id === pricingRuleBeingDeleted,
                  );

                  const pricingRuleToDelete =
                    updatedRules[pricingRuleToDeleteIndex];

                  if (!pricingRuleToDelete) return p;

                  if (pricingRuleToDelete.state === "created") {
                    updatedRules.splice(pricingRuleToDeleteIndex, 1);
                  } else {
                    updatedRules[pricingRuleToDeleteIndex] = {
                      ...pricingRuleToDelete,
                      state: "deleted",
                    };
                  }

                  return updatedRules;
                });
                setPricingRuleBeingDeleted(null);
                setPricingRuleBeingEdited(null);
              }}
              variant={"destructive"}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!pricingRuleBeingEdited}
        onOpenChange={(value) => {
          if (!value) {
            setPricingRuleBeingEdited(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit pricing rule</DialogTitle>
          </DialogHeader>
          <div>
            <PricingRuleForm form={form} />
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                if (!pricingRuleBeingEdited) return;
                setPricingRuleBeingDeleted(pricingRuleBeingEdited.id);
              }}
              variant={"destructive"}
            >
              Delete
            </Button>
            <Button
              onClick={form.handleSubmit((values) => {
                setPricingRuleInputs((p) => {
                  const newPricingRuleInputs = [...(p ?? [])];

                  const pricingRuleToUpdateIndex =
                    newPricingRuleInputs.findIndex(
                      (pricingRuleInput) =>
                        pricingRuleInput.id === pricingRuleBeingEdited?.id,
                    );

                  const currentPricingRule =
                    newPricingRuleInputs[pricingRuleToUpdateIndex];

                  if (!currentPricingRule) return p;

                  newPricingRuleInputs[pricingRuleToUpdateIndex] = {
                    ...currentPricingRule,
                    ...values,
                    state:
                      currentPricingRule.state === "created"
                        ? "created"
                        : "updated",
                  };

                  return newPricingRuleInputs;
                });

                setPricingRuleBeingEdited(null);
              })}
            >
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {visiblePricingRules.map((pricingRuleInput) => (
        <div
          key={pricingRuleInput.id}
          className="border-border bg-background hover:bg-muted/50 cursor-pointer rounded-md border px-3 py-2 transition-colors"
          onClick={() => setPricingRuleBeingEdited(pricingRuleInput)}
        >
          <div className="flex items-center justify-between">
            <span className="font-medium">{pricingRuleInput.name}</span>
            <Badge
              variant={pricingRuleInput.isActive ? "default" : "secondary"}
              className="text-xs"
            >
              {pricingRuleInput.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <div className="text-muted-foreground mt-1 text-sm">
            {formatCondition(pricingRuleInput.condition)} •{" "}
            {formatAction(pricingRuleInput.actionType)}
          </div>
        </div>
      ))}
    </div>
  );
};
