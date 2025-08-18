import { ItemType, Prisma, PrismaClient, type Item } from "@prisma/client";
import { tasks } from "@trigger.dev/sdk";
import { TRPCError } from "@trpc/server";
import z from "zod";

import { createTRPCRouter, userProcedure } from "~/server/api/trpc";
import { itemUpsertSchema } from "~/server/domains/item/constants";
import { updatePricingRules } from "~/server/domains/item/service/update-pricing-rules";
import { getItemStatus, type ItemStatus } from "~/server/domains/item/utils";
import { createAndGetPropertyDatesWithinSyncWindow } from "~/server/domains/property/service/create-and-get-property-dates-within-sync-window";
import { db } from "~/server/lib/db";
import type { itemPriceSyncTask } from "~/server/trigger/item-price-sync-task";

type ItemDescription = Pick<Item, "id" | "name"> & {
  status: ItemStatus;
};

export const itemRouter = createTRPCRouter({
  getItemsAndCategories: userProcedure.query(async ({ ctx }) => {
    const items = await db.item.findMany({
      where: {
        property: {
          userId: ctx.user.id,
        },
      },
      include: {
        itemCategory: true,
        itemConfiguration: true,
      },
    });

    const { categorised, uncategorised } = items.reduce(
      (acc, item) => {
        const itemDescription: ItemDescription = {
          status: getItemStatus(item),
          name: item.name,
          id: item.id,
        };

        if (item.itemCategory) {
          const categoryId = item.itemCategory.id;
          if (!acc.categorised[categoryId]) {
            acc.categorised[categoryId] = {
              name: item.itemCategory.name,
              id: categoryId,
              items: [],
            };
          }
          acc.categorised[categoryId].items.push(itemDescription);
        } else {
          acc.uncategorised.push(itemDescription);
        }

        return acc;
      },
      {
        categorised: {} as Record<
          string,
          { name: string; id: string; items: ItemDescription[] }
        >,
        uncategorised: [] as ItemDescription[],
      },
    );

    return {
      categories: Object.values(categorised),
      uncategorised,
    };
  }),

  getItem: userProcedure
    .input(
      z.object({
        id: z.string(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const itemWithCurrencyCode = await db.item.findUnique({
        where: {
          id: input.id,
        },
        include: {
          itemConfiguration: {
            include: {
              pricingRules: {
                include: {
                  dayOfTheWeekCondition: true,
                  dateRangeCondition: true,
                },
              },
            },
          },
          property: { select: { currencyCode: true } },
        },
      });

      if (
        !itemWithCurrencyCode ||
        getItemStatus(itemWithCurrencyCode) === "not-supported"
      ) {
        throw new TRPCError({
          code: "NOT_FOUND",
        });
      }

      const { property, ...item } = itemWithCurrencyCode;

      console.log(item);
      return {
        ...item,
        currencyCode: property.currencyCode,
      };
    }),

  upsertItem: userProcedure
    .input(itemUpsertSchema)
    .mutation(async ({ ctx, input }) => {
      const property = await db.property.findUniqueOrThrow({
        where: {
          userId: ctx.user.id,
        },
        select: {
          id: true,
        },
      });

      const {
        itemId,
        capacityPerDay,
        isPaused,
        basePriceInSmallestUnit,
        minPricePriceInSmallestUnit,
        maxPricePriceInSmallestUnit,
        pricingRules,
      } = input;

      const upsertData = {
        capacityPerDay,
        isPaused,
        basePriceInSmallestUnit,
        minPricePriceInSmallestUnit,
        maxPricePriceInSmallestUnit,
      } satisfies Prisma.ItemConfigurationUpdateInput;

      const updatedItemConfiguration = await db.itemConfiguration.upsert({
        where: {
          itemId,
        },
        create: {
          itemId,
          ...upsertData,
        },
        update: {
          ...upsertData,
        },
        include: {
          item: true,
        },
      });

      await updatePricingRules(updatedItemConfiguration.id, pricingRules);

      const propertyDatesToSync =
        await createAndGetPropertyDatesWithinSyncWindow({
          propertyId: property.id,
        });

      if (!updatedItemConfiguration.isPaused) {
        await tasks.trigger<typeof itemPriceSyncTask>("item-price-sync", {
          propertyDates: propertyDatesToSync,
          item: updatedItemConfiguration.item,
          itemConfiguration: updatedItemConfiguration,
        });
      }
      return updatedItemConfiguration;
    }),
});
