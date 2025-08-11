import z from "zod";
import { createTRPCRouter, userProcedure } from "~/server/api/trpc";
import { sortItemsIntoCategories } from "~/server/domains/item/utils";
import { db } from "~/server/lib/db";
import { getPricesForCalendarMonth } from "~/server/domains/pricing/get-prices-for-calendar-month";
import { getActiveItemsForProperty } from "~/server/domains/item/service/get-active-items-for-property";
import { DateUtils } from "~/server/utils/date";

export const pricingRouter = createTRPCRouter({
  getPricingCalendarPage: userProcedure.query(async ({ ctx }) => {
    const property = await db.property.findUniqueOrThrow({
      where: {
        userId: ctx.user.id,
      },
      select: {
        id: true,
        currencyCode: true,
      },
    });

    const activeItems = await getActiveItemsForProperty({
      propertyId: property.id,
      include: {
        itemCategory: true,
      },
    });

    const options = sortItemsIntoCategories(activeItems);
    const defaultItem = activeItems[0];

    const { month, year } = DateUtils.toMonthAndYear();

    const monthData = await getPricesForCalendarMonth({
      propertyId: property.id,
      year,
      month,
      itemId: defaultItem?.id,
    });

    return {
      options,
      defaultItem,
      monthData,
      currencyCode: property.currencyCode,
    };
  }),

  getMonth: userProcedure
    .input(
      z.object({
        year: z.number(),
        month: z.number().min(1).max(12),
        itemId: z.string(),
      }),
    )
    .query(async ({ ctx, input }) => {
      console.log(input);
      const property = await db.property.findUniqueOrThrow({
        where: {
          userId: ctx.user.id,
        },
        select: {
          id: true,
        },
      });

      const monthData = await getPricesForCalendarMonth({
        propertyId: property.id,
        ...input,
      });

      return monthData;
    }),
});
