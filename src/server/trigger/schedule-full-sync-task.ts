import { schedules } from "@trigger.dev/sdk";
import { db } from "../lib/db";
import { fullSyncTask } from "./full-sync-task";
import { SyncStatusEnum } from "@prisma/client";
import { SYSTEM_IANA_TIMEZONE } from "../lib/constants";

export const scheduleFullSyncTask = schedules.task({
  id: "schedule-full-sync-task",
  cron: {
    pattern: "0 */4 * * *", // Every 4 hours
    timezone: SYSTEM_IANA_TIMEZONE,
  },
  run: async (payload, { ctx }) => {
    const usersToSync = await db.user.findMany({
      where: {
        deletedAt: null,
        fullSyncStatus: {
          status: {
            not: SyncStatusEnum.SYNCING,
          },
        },
      },
      orderBy: {
        fullSyncStatus: {
          lastSuccessfulSyncAt: "asc",
        },
      },
    });

    let index = 0;
    for (const userToSync of usersToSync) {
      // Stagger triggers by 1 second to reduce database load
      index += 1;
      await fullSyncTask.trigger(
        { userId: userToSync.id },
        { concurrencyKey: userToSync.id, delay: `${index}s` },
      );
    }
  },
});
