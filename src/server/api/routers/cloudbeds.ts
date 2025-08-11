import { tasks, wait } from "@trigger.dev/sdk";
import z from "zod";
import { createTRPCRouter, userProcedure } from "~/server/api/trpc";
import { getActiveBrowserSession } from "~/server/domains/cloudbeds/service/get-active-browser-session";
import { getActiveItemsForProperty } from "~/server/domains/item/service/get-active-items-for-property";
import { TRIGGER_PRIORITY_LEVEL } from "~/server/lib/constants";
import { crypto } from "~/server/lib/crypto";
import { db } from "~/server/lib/db";
import type { cloudbedsLoginTask } from "~/server/trigger/cloudbeds-login-task";
import type { loadCloudbedsAddonsTask } from "~/server/trigger/load-cloudbeds-addons-task";

export type Addon = {
  status: "enabled" | "disabled";
  addonName: string;
  item: string;
};

export const cloudbedsRouter = createTRPCRouter({
  getCloudbedsSessionStatus: userProcedure.query(async ({ ctx }) => {
    const [activeSession, property] = await Promise.all([
      getActiveBrowserSession(ctx.user.id),
      db.property.findUniqueOrThrow({
        where: {
          userId: ctx.user.id,
        },
        select: {
          id: true,
        },
      }),
    ]);

    const [addonCache, activeItemsForProperty] = await Promise.all([
      db.addonCache.findUnique({
        where: {
          propertyId: property.id,
        },
      }),
      getActiveItemsForProperty({ propertyId: property.id }),
    ]);

    const cachedAddons = addonCache?.addons
      ? (addonCache.addons as Addon[])
      : null;

    // Get saved password if available
    let savedPassword: string | null = null;
    if (ctx.user.encryptedCloudbedsPassword) {
      try {
        savedPassword = crypto.decrypt(
          ctx.user.encryptedCloudbedsPassword,
        ) as string;
      } catch {
        // If decryption fails, clear the corrupted password
        await db.user.update({
          where: { id: ctx.user.id },
          data: { encryptedCloudbedsPassword: null },
        });
      }
    }

    return {
      hasActiveSession: !!activeSession,
      cloudbedsEmail: ctx.user.email,
      cachedAddons,
      activeItemsForProperty,
      savedPassword,
      hasSavedPassword: !!ctx.user.encryptedCloudbedsPassword,
    };
  }),

  initiateCloudbedsLoginTask: userProcedure
    .input(
      z.object({
        password: z.string(),
        savePassword: z.boolean().optional().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // Save or delete password based on user preference
      await db.user.update({
        where: { id: ctx.user.id },
        data: {
          encryptedCloudbedsPassword: input.savePassword
            ? crypto.encrypt(input.password)
            : null,
        },
      });

      return tasks.trigger<typeof cloudbedsLoginTask>(
        "cloudbeds-login-task",
        {
          email: ctx.user.email,
          userId: ctx.user.id,
          password: input.password,
        },
        {
          priority: TRIGGER_PRIORITY_LEVEL.FOREGROUND,
        },
      );
    }),

  completeCloudbedsLoginTask: userProcedure
    .input(
      z.object({
        tokenId: z.string(),
        authCode: z.string(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      // TODO: We should do some authorisation here, possibly by having them pass theit publicAccessToken instead of using ours
      return wait.completeToken(input.tokenId, {
        authCode: input.authCode,
      });
    }),

  syncCloudbedsAddons: userProcedure.mutation(async ({ ctx }) => {
    return tasks.trigger<typeof loadCloudbedsAddonsTask>(
      "load-cloudbeds-addons-task",
      {
        userId: ctx.user.id,
      },
    );
  }),

  pushPrices: userProcedure
    .input(
      z.object({
        from: z.string(),
        to: z.string(),
        toSync: z.array(
          z.object({
            addonName: z.string(),
            linkedItemId: z.string(),
          }),
        ),
      }),
    )
    .mutation(async () => {}),
});
