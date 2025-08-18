import { db } from "~/server/lib/db";
import { calculateOccupancyBasePoints } from "~/server/domains/property/utils";
import { DateUtils } from "~/server/utils/date";

export type PricesForCalendarMonth = {
  date: string;
  price: number | null;
  occupancy: number | null;
  priceChangePercentage: number | null;
}[];

export async function getPricesForCalendarMonth({
  propertyId,
  itemId,
  year,
  month,
}: {
  propertyId: string;
  itemId?: string;
  year: number;
  month: number;
}): Promise<PricesForCalendarMonth> {
  const item = itemId
    ? await db.item.findUniqueOrThrow({
        where: {
          id: itemId,
          propertyId,
        },
        include: {
          itemConfiguration: {
            select: {
              basePriceInSmallestUnit: true,
            },
          },
        },
      })
    : null;

  const date = DateUtils.getDateFromYearAndMonth(year, month);
  const startOfMonth = DateUtils.getStartOfMonth(date);
  const endOfMonth = DateUtils.getEndOfMonth(date);
  const datesForMonth = DateUtils.datesBetween(startOfMonth, endOfMonth);

  const propertyDates = await db.propertyDate.findMany({
    where: {
      propertyId,
      date: {
        gt: startOfMonth,
        lte: endOfMonth,
      },
    },
    include: {
      itemPrices: {
        ...(item
          ? {
              where: {
                itemId: item.id,
              },
            }
          : {}),
      },
    },
    orderBy: { date: "asc" },
  });

  return datesForMonth.map((date) => {
    const propertyDate = propertyDates.find(
      (propertyDate) =>
        propertyDate.date.toISOString().split("T")[0] ===
        date.toISOString().split("T")[0],
    );

    const itemPriceForDate = item ? propertyDate?.itemPrices[0] : null;
    const basePrice = item
      ? item.itemConfiguration?.basePriceInSmallestUnit
      : null;
    const currentPrice = itemPriceForDate?.priceInSmallestUnit || null;

    const priceChangePercentage =
      basePrice && currentPrice && basePrice > 0
        ? Math.round(((currentPrice - basePrice) / basePrice) * 100)
        : null;

    return {
      date: DateUtils.toDateString(date),
      price: currentPrice || null,
      occupancy: propertyDate
        ? calculateOccupancyBasePoints(propertyDate)
        : null,
      priceChangePercentage,
    };
  });
}
