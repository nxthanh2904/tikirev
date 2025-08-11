import type {
  Item,
  ItemConfiguration,
  ItemPrice,
  Prisma,
  PropertyDate,
} from "@prisma/client";
import { db } from "~/server/lib/db";
import { calculatePriceForItemOnDate } from "./utils";

export const syncPricingForPropertyItem = async ({
  propertyDates,
  item,
  itemConfiguration,
}: {
  propertyDates: PropertyDate[];
  item: Item;
  itemConfiguration: ItemConfiguration;
}) => {
  const existingItemPrices = await db.itemPrice.findMany({
    where: {
      itemId: item.id,
      propertyDateId: {
        in: propertyDates.map((propertyDate) => propertyDate.id),
      },
    },
  });

  const existingItemPriceMap = new Map(
    existingItemPrices.map((itemPrice) => [
      itemPrice.propertyDateId,
      itemPrice,
    ]),
  );

  const updatedItemPrices = [] as ItemPrice[];

  for (const propertyDate of propertyDates) {
    const currentItemPrice = existingItemPriceMap.get(propertyDate.id);

    const currentItemPriceHistory = currentItemPrice
      ? (currentItemPrice.history as Prisma.JsonArray)
      : [];

    const newPrice = calculatePriceForItemOnDate({
      propertyDate,
      itemConfiguration: itemConfiguration,
    });

    const shouldUpsert =
      !currentItemPrice || currentItemPrice.priceInSmallestUnit !== newPrice;

    if (!shouldUpsert) continue;

    const updatedItemPrice = await db.itemPrice.upsert({
      where: {
        itemId_propertyDateId: {
          itemId: item.id,
          propertyDateId: propertyDate.id,
        },
      },
      create: {
        itemId: item.id,
        propertyDateId: propertyDate.id,
        priceInSmallestUnit: newPrice,
        history: [],
      },
      update: {
        priceInSmallestUnit: newPrice,
        history: currentItemPrice
          ? [
              ...currentItemPriceHistory,
              {
                priceInSmallestUnit: currentItemPrice.priceInSmallestUnit,
                version: currentItemPriceHistory.length + 1,
                storedAtUnixTimestamp: Date.now(),
              },
            ]
          : [],
      },
    });

    updatedItemPrices.push(updatedItemPrice);
  }
  return updatedItemPrices;
};