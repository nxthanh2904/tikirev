import {
  type Item,
  type ItemConfiguration,
  type PropertyDate,
} from "@prisma/client";
import { task } from "@trigger.dev/sdk";
import { syncPricingForPropertyItem } from "../domains/pricing/sync-pricing-for-property-item";
import { createSyncStatusLifecycle } from "../domains/sync-status/utils";

const syncStatusLifecycle = createSyncStatusLifecycle({
  model: "item",
  statusField: "itemPriceSyncStatus",
});

export const itemPriceSyncTask = task({
  id: "item-price-sync",
  queue: {
    concurrencyLimit: 1,
  },

  run: async ({
    propertyDates,
    item,
    itemConfiguration,
  }: {
    propertyDates: PropertyDate[];
    item: Item;
    itemConfiguration: ItemConfiguration;
  }) => {
    return syncPricingForPropertyItem({
      propertyDates,
      itemConfiguration,
      item,
    });
  },
  onStart: async ({ payload: { item }, ctx }) => {
    await syncStatusLifecycle.onStart(item.id, ctx.run.id);
  },
  onSuccess: async ({ payload: { item }, ctx }) => {
    await syncStatusLifecycle.onSuccess(item.id);
  },
  onFailure: async ({ payload: { item } }) => {
    await syncStatusLifecycle.onFailure(item.id);
  },
});
