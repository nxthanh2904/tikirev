"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { clientApi } from "~/app/_lib/trpc";
import { Button } from "~/app/_components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "~/app/_components/ui/card";
import { Switch } from "~/app/_components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/app/_components/ui/table";
import { useGeneralToast } from "~/app/_hooks/use-general-toast";
import { BackButton } from "~/app/_components/back-button";
import { Separator } from "~/app/_components/ui/separator";

export default function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const router = useRouter();
  const { toast } = useGeneralToast();
  const utils = clientApi.useUtils();

  const {
    data: user,
    isLoading,
    error,
  } = clientApi.admin.getUser.useQuery({ userId });

  const toggleAccountActive = clientApi.admin.toggleAccountActive.useMutation({
    onSuccess: () => {
      utils.admin.getUser.invalidate({ userId });
      toast("success", {
        description: "Account status updated successfully",
      });
    },
    onError: () => {
      toast("error", {
        description: "Failed to update account status",
      });
    },
  });

  const triggerFullSync = clientApi.admin.triggerFullSync.useMutation({
    onSuccess: () => {
      toast("success", {
        description: "Full sync triggered successfully",
      });
      utils.admin.getUser.invalidate({ userId });
    },
    onError: (error) => {
      toast("error", {
        description: error.message || "Failed to trigger full sync",
      });
    },
  });

  const triggerPropertySync = clientApi.admin.triggerPropertySync.useMutation({
    onSuccess: () => {
      toast("success", {
        description: "Property sync triggered successfully",
      });
    },
    onError: (error) => {
      toast("error", {
        description: error.message || "Failed to trigger property sync",
      });
    },
  });

  const triggerOccupancySync = clientApi.admin.triggerOccupancySync.useMutation(
    {
      onSuccess: () => {
        toast("success", {
          description: "Occupancy sync triggered successfully",
        });
      },
      onError: (error) => {
        toast("error", {
          description: error.message || "Failed to trigger occupancy sync",
        });
      },
    },
  );

  const triggerItemSync = clientApi.admin.triggerItemSync.useMutation({
    onSuccess: () => {
      toast("success", {
        description: "Item sync triggered successfully",
      });
    },
    onError: (error) => {
      toast("error", {
        description: error.message || "Failed to trigger item sync",
      });
    },
  });

  const handleToggleAccountActive = () => {
    toggleAccountActive.mutate({ userId });
  };

  const getSyncStatusColor = (syncStatus: string | null) => {
    switch (syncStatus) {
      case "SUCCESS":
        return "text-green-600";
      case "SYNCING":
        return "text-blue-600";
      case "FAILED":
        return "text-red-600";
      default:
        return "text-gray-500";
    }
  };

  const getItemStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "text-green-600";
      case "paused":
        return "text-yellow-600";
      case "to-configure":
        return "text-blue-600";
      case "not-supported":
        return "text-gray-500";
      default:
        return "text-gray-500";
    }
  };

  const getItemStatus = (item: any) => {
    const isNonStockedItem = !item.isStocked;
    const isServiceType = item.type === "SERVICE";
    const isItemSupported = isNonStockedItem && isServiceType;

    if (!isItemSupported) return "not-supported";

    if (!item.itemConfiguration) {
      return "to-configure";
    }

    return item.itemConfiguration.isPaused ? "paused" : "active";
  };

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <div className="mb-6 flex items-center gap-4">
          <BackButton href="/admin" />
          <h1 className="text-2xl font-bold">User not found</h1>
        </div>
        <p>The requested user could not be found.</p>
      </div>
    );
  }

  if (isLoading || !user) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div>Loading user details...</div>
      </div>
    );
  }

  const isAnyMutationPending =
    triggerFullSync.isPending ||
    triggerPropertySync.isPending ||
    triggerOccupancySync.isPending ||
    triggerItemSync.isPending;

  const canTriggerSyncs =
    user.encryptedCloudbedsApiKey && !isAnyMutationPending;

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex items-center gap-4">
        <BackButton href="/admin" />
        <h1 className="text-2xl font-bold">User Details</h1>
      </div>

      <div className="grid gap-6">
        {/* User Overview */}
        <Card>
          <CardHeader>
            <CardTitle>User Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Email
                </label>
                <p className="font-medium">{user.email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Account Status
                </label>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={user.isAccountActive}
                    onCheckedChange={handleToggleAccountActive}
                    disabled={toggleAccountActive.isPending}
                  />
                  <span className="text-sm">
                    {user.isAccountActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Sync Status
                </label>
                <p className={getSyncStatusColor(user.syncStatus)}>
                  {user.syncStatus || "N/A"}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Last Sync
                </label>
                <p className="text-sm">
                  {user.lastSuccessfulSyncAt
                    ? new Date(user.lastSuccessfulSyncAt).toLocaleString()
                    : "Never"}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Created
                </label>
                <p className="text-sm">
                  {new Date(user.createdAt).toLocaleString()}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">
                  Has Cloudbeds API Key
                </label>
                <p className="text-sm">
                  {user.encryptedCloudbedsApiKey ? "Yes" : "No"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sync Operations */}
        <Card>
          <CardHeader>
            <CardTitle>Sync Operations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Button
                onClick={() => triggerFullSync.mutate({ userId })}
                disabled={!canTriggerSyncs}
                variant="default"
              >
                {triggerFullSync.isPending ? "Triggering..." : "Full Sync"}
              </Button>
              <Button
                onClick={() => triggerPropertySync.mutate({ userId })}
                disabled={!canTriggerSyncs}
                variant="outline"
              >
                {triggerPropertySync.isPending
                  ? "Triggering..."
                  : "Property Sync"}
              </Button>
              <Button
                onClick={() => triggerOccupancySync.mutate({ userId })}
                disabled={!canTriggerSyncs || !user.property}
                variant="outline"
              >
                {triggerOccupancySync.isPending
                  ? "Triggering..."
                  : "Occupancy Sync"}
              </Button>
              <Button
                onClick={() => triggerItemSync.mutate({ userId })}
                disabled={!canTriggerSyncs || !user.property}
                variant="outline"
              >
                {triggerItemSync.isPending ? "Triggering..." : "Item Sync"}
              </Button>
            </div>
            {!user.encryptedCloudbedsApiKey && (
              <p className="mt-2 text-sm text-gray-500">
                User needs to connect Cloudbeds account to enable sync
                operations.
              </p>
            )}
            {!user.property && user.encryptedCloudbedsApiKey && (
              <p className="mt-2 text-sm text-gray-500">
                Property not found. Run property sync first.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Property Details */}
        {user.property && (
          <Card>
            <CardHeader>
              <CardTitle>Property Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Name
                  </label>
                  <p className="font-medium">{user.property.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Currency
                  </label>
                  <p>{user.property.currencyCode}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Country
                  </label>
                  <p>{user.property.country || "N/A"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Language
                  </label>
                  <p>{user.property.primaryLanguage}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Timezone
                  </label>
                  <p>{user.property.ianaTimezone}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">
                    Phone
                  </label>
                  <p>{user.property.phone || "N/A"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Items & Categories */}
        {user.property &&
          user.property.items &&
          user.property.items.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Items ({user.property.items.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Price</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Stocked</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {user.property.items.map((item) => {
                        const status = getItemStatus(item);
                        return (
                          <TableRow key={item.id}>
                            <TableCell className="font-medium">
                              {item.name}
                            </TableCell>
                            <TableCell>{item.type}</TableCell>
                            <TableCell>
                              {item.itemCategory?.name || "Uncategorized"}
                            </TableCell>
                            <TableCell>
                              {user.property?.currencyCode}{" "}
                              {(item.priceInSmallestUnit / 100).toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <span className={getItemStatusColor(status)}>
                                {status}
                              </span>
                            </TableCell>
                            <TableCell>
                              {item.isStocked ? "Yes" : "No"}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}

        {/* Recent Occupancy Data */}
        {user.property &&
          user.property.dates &&
          user.property.dates.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Recent Occupancy Data</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Total Rooms</TableHead>
                        <TableHead>Occupied Rooms</TableHead>
                        <TableHead>Occupancy Rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {user.property.dates.slice(0, 10).map((date) => {
                        const occupancyRate =
                          date.totalRooms && date.roomsOccupied
                            ? (
                                (date.roomsOccupied / date.totalRooms) *
                                100
                              ).toFixed(1)
                            : 0;
                        return (
                          <TableRow key={date.id}>
                            <TableCell>
                              {new Date(date.date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>{date.totalRooms}</TableCell>
                            <TableCell>{date.roomsOccupied}</TableCell>
                            <TableCell>{occupancyRate}%</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
      </div>
    </div>
  );
}
