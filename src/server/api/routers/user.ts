import { Prisma } from "@prisma/client";
import { schedules, tasks } from "@trigger.dev/sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import {
  createTRPCRouter,
  publicProcedure,
  protectedProcedure,
  userProcedure,
} from "~/server/api/trpc";
import { cloudbedsService } from "~/server/domains/cloudbeds/cloudbeds-service";
import { TRIGGER_PRIORITY_LEVEL } from "~/server/lib/constants";
import { crypto } from "~/server/lib/crypto";
import { db } from "~/server/lib/db";
import {
  createSupabaseServerAdminClient,
  createSupabaseServerUserClient,
} from "~/server/lib/supabase";
import { fullSyncTask } from "~/server/trigger/full-sync-task";
import { activeItemsPriceSyncTask } from "~/server/trigger/active-items-price-sync-task";
import { createAndGetPropertyDatesWithinSyncWindow } from "~/server/domains/property/service/create-and-get-property-dates-within-sync-window";
import { getUuid } from "~/server/utils/get-uuid";

export const userRouter = createTRPCRouter({
  verify: publicProcedure
    .input(z.object({ email: z.string().email(), token: z.string() }))
    .mutation(async ({ input }) => {
      const { email, token } = input;
      const supabaseUserClient = await createSupabaseServerUserClient();

      const {
        data: { user, session },
        error,
      } = await supabaseUserClient.auth.verifyOtp({
        email,
        token,
        type: "email",
      });

      const isExpiredError = error && error.code === "otp_expired";

      if (isExpiredError) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "EXPIRED",
        });
      }

      if (error || !user?.id || !session) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error?.message ?? "Failed to get user ID",
        });
      }

      const updatedUser = await db.user.upsert({
        where: {
          email,
        },
        create: {
          email,
          externalId: user.id,
        },
        update: {
          externalId: user.id,
          deletedAt: null,
        },
      });

      const {
        data: { user: updatedSessionUser },
      } = await createSupabaseServerAdminClient().auth.admin.updateUserById(
        user.id,
        {
          app_metadata: {
            isAccountActive: updatedUser.isAccountActive,
            isAdmin: updatedUser.isAdmin,
            userId: user.id,
          },
        },
      );

      return {
        user: updatedUser,
        session: {
          ...session,
          user: updatedSessionUser,
        },
      };
    }),

  connectCloudbeds: userProcedure
    .input(z.object({ code: z.string() }))
    .mutation(async ({ ctx: { user }, input }) => {
      // This will prevent API key updates which will throw errors if the app isn't disconnected via the Cloudbeds UI first
      const encryptedApiKey =
        user.encryptedCloudbedsApiKey ??
        crypto.encrypt(await cloudbedsService.exchangeCodeForToken(input.code));


      const propertyDetails =
        await cloudbedsService.getPropertyDetails(encryptedApiKey);

      await db.property.upsert({
        where: {
          userId: user.id,
        },
        create: {
          ...propertyDetails,
          userId: user.id,
        },
        update: {
          ...propertyDetails,
          userId: user.id,
        },
      });

      await tasks.trigger<typeof fullSyncTask>(
        "full-sync-task",
        {
          userId: user.id,
        },
        { priority: TRIGGER_PRIORITY_LEVEL.FOREGROUND },
      );

      const updatedUser = await db.user.update({
        where: {
          id: user.id,
        },
        data: {
          encryptedCloudbedsApiKey: encryptedApiKey,
        },
      });

      return updatedUser;
    }),

  test: userProcedure.mutation(async ({ ctx }) => {
    const user = await db.user.findFirstOrThrow({
      where: {
        id: ctx.user.id,
        encryptedCloudbedsApiKey: { not: null },
      },
      include: {
        property: true,
      },
    });
  }),

  me: publicProcedure.query(async ({ ctx }) => {
    const externalId = ctx.session?.id;

    if (!externalId) return null;

    const user = await db.user.findUnique({
      where: {
        externalId,
      },
      include: {
        property: true,
      },
    });

    return user;
  }),

  deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
    const { error } =
      await createSupabaseServerAdminClient().auth.admin.deleteUser(
        ctx.session.id,
      );

    if (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to delete user",
      });
    }

    const deletedUser = await db.user.update({
      where: {
        externalId: ctx.session.id,
      },
      data: {
        externalId: `DELETED_${ctx.session.id}_${getUuid()}`,
        deletedAt: new Date(),
      },
    });

    return deletedUser;
  }),
});
