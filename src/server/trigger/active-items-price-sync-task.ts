import { type PropertyDate } from "@prisma/client";
import { task } from "@trigger.dev/sdk";
import { getActiveItemsForProperty } from "../domains/item/service/get-active-items-for-property";
import { itemPriceSyncTask } from "./item-price-sync-task";
import { createSyncStatusLifecycle } from "../domains/sync-status/utils";

const syncStatusLifecycle = createSyncStatusLifecycle({
  model: "property",
  statusField: "itemSyncStatus",
});

export const activeItemsPriceSyncTask = task({
  id: "active-items-price-sync-task",
  queue: {
    concurrencyLimit: 1,
  },

  run: async ({
    propertyDates,
    propertyId,
  }: {
    propertyDates: PropertyDate[];
    propertyId: string;
  }) => {
    const activeItems = await getActiveItemsForProperty({ propertyId });

    const result = await itemPriceSyncTask.batchTriggerAndWait(
      activeItems.map((item) => ({
        payload: {
          propertyDates,
          item,
          itemConfiguration: item.itemConfiguration,
        },
        options: {
          concurrencyKey: item.id,
        },
      })),
    );

    return result.runs.map((run) => {
      if (run.ok) {
        return run.output;
      }
      throw new Error(`Child task failed: ${run.id}`);
    });


  },
  onStart: async ({ payload: { propertyId }, ctx }) => {
    await syncStatusLifecycle.onStart(propertyId, ctx.run.id);
  },
  onSuccess: async ({ payload: { propertyId }, ctx }) => {
    await syncStatusLifecycle.onSuccess(propertyId);
  },
  onFailure: async ({ payload: { propertyId } }) => {
    await syncStatusLifecycle.onFailure(propertyId);
  },
});
