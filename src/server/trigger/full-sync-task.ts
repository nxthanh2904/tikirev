import { task } from "@trigger.dev/sdk";
import { propertySync } from "./property-sync-task";
import { itemSyncTask } from "./item-sync-task";
import { activeItemsPriceSyncTask } from "./active-items-price-sync-task";
import { db } from "../lib/db";
import { occupancySync } from "./occupancy-sync-task";
import { createAndGetPropertyDatesWithinSyncWindow } from "../domains/property/service/create-and-get-property-dates-within-sync-window";
import { createSyncStatusLifecycle } from "../domains/sync-status/utils";
import { cloudbedsService } from "../domains/cloudbeds/cloudbeds-service";

const TASK_ID = "full-sync-task";

const syncStatusLifecycle = createSyncStatusLifecycle({
  model: "user",
  statusField: "fullSyncStatus",
});


export const fullSyncTask = task<typeof TASK_ID, { userId: string }>({
  id: TASK_ID,
  queue: {
    concurrencyLimit: 1,
  },

  run: async ({ userId }, { ctx }) => {
    const user = await db.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) throw new Error(`User not found: ${userId}`);
    if (!user.encryptedCloudbedsApiKey)
      throw new Error(`User ${userId} has no Cloudbeds API key`);

    const propertySyncResult = await propertySync
      .triggerAndWait(
        {
          userId: user.id,
          encryptedCloudbedsApiKey: user.encryptedCloudbedsApiKey!,
        },
        {
          concurrencyKey: user.id,
        },
      )
      .unwrap();

    const propertyId = propertySyncResult.id;

    await itemSyncTask
      .triggerAndWait(
        {
          encryptedCloudbedsKey: user.encryptedCloudbedsApiKey!,
          propertyId,
        },
        { concurrencyKey: propertyId },
      )
      .unwrap();

    const propertyDatesToSync = await createAndGetPropertyDatesWithinSyncWindow(
      { propertyId },
    );

    const propertyDatesWithUpdatedOccupancy = await occupancySync
      .triggerAndWait(
        {
          encryptedCloudbedsApiKey: user.encryptedCloudbedsApiKey,
          propertyDates: propertyDatesToSync,
          propertyId,
        },
        {
          concurrencyKey: propertyId,
        },
      )
      .unwrap();

    await activeItemsPriceSyncTask
      .triggerAndWait(
        {
          propertyDates: propertyDatesWithUpdatedOccupancy,
          propertyId,
        },
        {
          concurrencyKey: propertyId,
        },
      )
      .unwrap();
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
