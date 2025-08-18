import { Prisma, SyncStatusEnum } from "@prisma/client";
import { db } from "~/server/lib/db";

type SyncStatusConfig<T extends Record<string, any>> = {
  model: keyof typeof db;
  statusField: string;
};

export function createSyncStatusLifecycle<T extends Record<string, any>>(
  config: SyncStatusConfig<T>,
) {
  const { model, statusField } = config;

  return {
    onStart: async (modelEntityId: string, runId: string) => {
      const onStartUpsertData = {
        status: SyncStatusEnum.SYNCING,
        currentRunId: runId,
      } satisfies Prisma.SyncStatusCreateInput;

      await (db[model] as any).update({
        where: { id: modelEntityId },
        data: {
          [statusField]: {
            upsert: {
              create: onStartUpsertData,
              update: onStartUpsertData,
            },
          },
        },
      });
    },

    onSuccess: async (modelEntityId: string) => {
      const onSuccessUpsertData = {
        status: SyncStatusEnum.SUCCESS,
        lastSuccessfulSyncAt: new Date(),
      } satisfies Prisma.SyncStatusCreateInput;

      await (db[model] as any).update({
        where: { id: modelEntityId },
        data: {
          [statusField]: {
            upsert: {
              create: onSuccessUpsertData,
              update: onSuccessUpsertData,
            },
          },
        },
      });
    },

    onFailure: async (modelEntityId: string) => {
      const onFailureUpsertData = {
        status: SyncStatusEnum.FAILED,
      } satisfies Prisma.SyncStatusCreateInput;

      await (db[model] as any).update({
        where: { id: modelEntityId },
        data: {
          [statusField]: {
            upsert: {
              create: onFailureUpsertData,
              update: onFailureUpsertData,
            },
          },
        },
      });
    },
  };
}
