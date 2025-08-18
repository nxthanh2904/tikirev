import { task } from "@trigger.dev/sdk";
import { syncItemAndCategories } from "../domains/item/service/sync-item-and-categories";
import { createSyncStatusLifecycle } from "../domains/sync-status/utils";

const syncStatusLifecycle = createSyncStatusLifecycle({
  model: "property",
  statusField: "itemSyncStatus",
});

export const itemSyncTask = task({
  id: "item-sync-task",
  queue: { concurrencyLimit: 1 },

  run: async (payload: {
    encryptedCloudbedsKey: string;
    propertyId: string;
  }) => {
    const { encryptedCloudbedsKey, propertyId } = payload;

    return syncItemAndCategories({
      encryptedCloudbedsKey,
      propertyId,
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
