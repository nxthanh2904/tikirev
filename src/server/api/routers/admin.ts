import { tasks } from "@trigger.dev/sdk";
import { createTRPCRouter, adminProcedure } from "~/server/api/trpc";
import { db } from "~/server/lib/db";
import { createSupabaseServerAdminClient } from "~/server/lib/supabase";
import { fullSyncTask } from "~/server/trigger/full-sync-task";
import { propertySync } from "~/server/trigger/property-sync-task";
import { occupancySync } from "~/server/trigger/occupancy-sync-task";
import { itemSyncTask } from "~/server/trigger/item-sync-task";
import { TRIGGER_PRIORITY_LEVEL } from "~/server/lib/constants";
import { z } from "zod";
import { crypto } from "~/server/lib/crypto";
import { createAndGetPropertyDatesWithinSyncWindow } from "~/server/domains/property/service/create-and-get-property-dates-within-sync-window";

export const adminRouter = createTRPCRouter({
  listUsers: adminProcedure.query(async () => {
    return db.user.findMany({
      include: {
        property: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  }),

  getUser: adminProcedure
    .input(z.object({ userId: z.string() }))
    .query(async ({ input }) => {
      const user = await db.user.findUniqueOrThrow({
        where: {
          id: input.userId,
        },
        include: {
          property: {
            include: {
              items: {
                include: {
                  itemCategory: true,
                  itemConfiguration: true,
                },
              },
              itemCategories: true,
              dates: {
                orderBy: {
                  date: "desc",
                },
                take: 30,
              },
            },
          },
        },
      });

      return user;
    }),

  toggleAccountActive: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => {
      const user = await db.user.findUniqueOrThrow({
        where: {
          id: input.userId,
        },
      });

      const updatedUser = await db.user.update({
        where: {
          id: input.userId,
        },
        data: {
          isAccountActive: !user.isAccountActive,
        },
      });

      await createSupabaseServerAdminClient().auth.admin.updateUserById(
        user.externalId,
        {
          app_metadata: {
            isAccountActive: updatedUser.isAccountActive,
          },
        },
      );

      return updatedUser;
    }),

  triggerFullSync: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => {
      const user = await db.user.findUniqueOrThrow({
        where: {
          id: input.userId,
        },
      });

      if (!user.encryptedCloudbedsApiKey) {
        throw new Error("User does not have a Cloudbeds API key");
      }

      await tasks.trigger<typeof fullSyncTask>(
        "full-sync-task",
        {
          userId: user.id,
        },
        { priority: TRIGGER_PRIORITY_LEVEL.FOREGROUND },
      );

      return { success: true };
    }),

  triggerPropertySync: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => {
      const user = await db.user.findUniqueOrThrow({
        where: {
          id: input.userId,
        },
      });

      if (!user.encryptedCloudbedsApiKey) {
        throw new Error("User does not have a Cloudbeds API key");
      }

      await tasks.trigger<typeof propertySync>(
        "property-sync",
        {
          userId: user.id,
          encryptedCloudbedsApiKey: user.encryptedCloudbedsApiKey,
        },
        { priority: TRIGGER_PRIORITY_LEVEL.FOREGROUND },
      );

      return { success: true };
    }),

  triggerOccupancySync: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => {
      const user = await db.user.findUniqueOrThrow({
        where: {
          id: input.userId,
          property: {
            isNot: null,
          },
        },
        include: {
          property: true,
        },
      });

      if (!user.encryptedCloudbedsApiKey || !user.property) {
        throw new Error("User does not have a Cloudbeds API key or property");
      }

      const propertyDates = await createAndGetPropertyDatesWithinSyncWindow({
        propertyId: user.property.id,
      });

      await tasks.trigger<typeof occupancySync>(
        "occupancy-sync",
        {
          encryptedCloudbedsApiKey: user.encryptedCloudbedsApiKey,
          propertyId: user.property.id,
          propertyDates,
        },
        { priority: TRIGGER_PRIORITY_LEVEL.FOREGROUND },
      );

      return { success: true };
    }),

  triggerItemSync: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ input }) => {
      const user = await db.user.findUniqueOrThrow({
        where: {
          id: input.userId,
          property: {
            isNot: null,
          },
        },
        include: {
          property: true,
        },
      });

      if (!user.encryptedCloudbedsApiKey || !user.property) {
        throw new Error("User does not have a Cloudbeds API key or property");
      }

      await tasks.trigger<typeof itemSyncTask>(
        "item-sync-task",
        {
          encryptedCloudbedsKey: user.encryptedCloudbedsApiKey,
          propertyId: user.property.id,
        },
        { priority: TRIGGER_PRIORITY_LEVEL.FOREGROUND },
      );

      return { success: true };
    }),

  decryptValue: adminProcedure
    .input(z.object({ value: z.string().min(1) }))
    .mutation(async ({ input }) => {
      try {
        const plaintext = crypto.decrypt(input.value) as string;
        return { plaintext };
      } catch (err) {
        throw new Error("Failed to decrypt value");
      }
    }),

  encryptValue: adminProcedure
    .input(z.object({ value: z.string().min(1) }))
    .mutation(async ({ input }) => {
      try {
        const ciphertext = crypto.encrypt(input.value) as string;
        return { ciphertext };
      } catch (err) {
        throw new Error("Failed to encrypt value");
      }
    }),
});
