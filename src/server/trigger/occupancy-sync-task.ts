import { task } from "@trigger.dev/sdk";
import { type PropertyDate } from "@prisma/client";
import { syncOccupancy } from "../domains/property/sync-occupancy";
import { createSyncStatusLifecycle } from "../domains/sync-status/utils";

const syncStatusLifecycle = createSyncStatusLifecycle({
  model: "property",
  statusField: "occupancySyncStatus",
});

export const occupancySync = task({
  id: "occupancy-sync",
  queue: { concurrencyLimit: 1 },

  run: async ({
    encryptedCloudbedsApiKey,
    propertyDates,
    propertyId,
  }: {
    encryptedCloudbedsApiKey: string;
    propertyId: string;
    propertyDates: PropertyDate[];
  }) => {
    return syncOccupancy({
      encryptedCloudbedsApiKey,
      propertyDates,
    });
  },
  onStart: async ({ payload: { propertyId }, ctx }) => {
    await syncStatusLifecycle.onStart(propertyId, ctx.run.id);
  },
  onSuccess: async ({ payload: { propertyId } }) => {
    await syncStatusLifecycle.onSuccess(propertyId);
  },
  onFailure: async ({ payload: { propertyId } }) => {
    await syncStatusLifecycle.onFailure(propertyId);
  },
});
