import { task } from "@trigger.dev/sdk";
import { syncProperty } from "../domains/property/sync-property";
import { createSyncStatusLifecycle } from "../domains/sync-status/utils";

const syncStatusLifecycle = createSyncStatusLifecycle({
  model: "user",
  statusField: "propertySyncStatus",
});

export const propertySync = task({
  id: "property-sync",
  queue: {
    concurrencyLimit: 1,
  },

  run: async ({
    encryptedCloudbedsApiKey,
    userId,
  }: {
    encryptedCloudbedsApiKey: string;
    userId: string;
  }) => {

    return syncProperty({
      encryptedCloudbedsApiKey,
      userId,
    });
  },

  onStart: async ({ payload: { userId }, ctx }) => {
    await syncStatusLifecycle.onStart(userId, ctx.run.id);
  },

  onSuccess: async ({ payload: { userId } }) => {
    await syncStatusLifecycle.onSuccess(userId);
  },

  onFailure: async ({ payload: { userId } }) => {
    await syncStatusLifecycle.onFailure(userId);
  },
});

