"use client";

import Link from "next/link";
import { clientApi } from "~/app/_lib/trpc";
import { Switch } from "~/app/_components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/app/_components/ui/table";
import { Button } from "~/app/_components/ui/button";
import { useGeneralToast } from "~/app/_hooks/use-general-toast";

export default function AdminUsersPage() {
  const {
    data: users,
    isLoading,
    refetch,
  } = clientApi.admin.listUsers.useQuery();
  const toggleAccountActive = clientApi.admin.toggleAccountActive.useMutation();
  const { toast } = useGeneralToast();

  const handleToggleAccountActive = async (
    userId: string,
    currentStatus: boolean,
  ) => {
    try {
      await toggleAccountActive.mutateAsync({ userId });
      await refetch();
      toast("success", {
        description: `Account ${currentStatus ? "deactivated" : "activated"} successfully`,
      });
    } catch (error) {
      toast("error", {
        description: "Failed to update account status",
      });
    }
  };

  const getConnectionStatus = (user: any) => {
    if (user.property?.externalId) {
      return "Active";
    } else if (user.encryptedCloudbedsApiKey) {
      return "Connected";
    } else {
      return "Inactive";
    }
  };

  const getConnectionStatusColor = (status: string) => {
    switch (status) {
      case "Active":
        return "text-green-600";
      case "Connected":
        return "text-yellow-600";
      case "Inactive":
        return "text-red-600";
      default:
        return "text-gray-600";
    }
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

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div>Loading users...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">User Management</h1>
        <Link href="/admin" className="text-sm underline">
          Back to Admin
        </Link>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Cloudbeds Status</TableHead>
              <TableHead>Sync Status</TableHead>
              <TableHead>Account Active</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users?.map((user) => {
              const connectionStatus = getConnectionStatus(user);
              return (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.email}</TableCell>
                  <TableCell>
                    <span
                      className={getConnectionStatusColor(connectionStatus)}
                    >
                      {connectionStatus}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={getSyncStatusColor(user.syncStatus)}>
                      {user.syncStatus || "N/A"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={user.isAccountActive}
                        onCheckedChange={() =>
                          handleToggleAccountActive(
                            user.id,
                            user.isAccountActive,
                          )
                        }
                        disabled={toggleAccountActive.isPending}
                      />
                      <span className="text-sm">
                        {user.isAccountActive ? "Active" : "Inactive"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Link href={`/admin/users/${user.id}`}>
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {users?.length === 0 && (
        <div className="py-8 text-center text-gray-500">No users found</div>
      )}
    </div>
  );
}
