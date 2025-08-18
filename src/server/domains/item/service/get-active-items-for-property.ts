import type { Prisma } from "@prisma/client";
import { db } from "~/server/lib/db";
import { getItemStatus } from "../utils";

type GetActiveItemsParams<T extends Prisma.ItemInclude> = {
  propertyId: string;
  include?: T;
};

export const getActiveItemsForProperty = async <
  T extends Prisma.ItemInclude = {},
>({
  propertyId,
  include,
}: GetActiveItemsParams<T>) => {
  const items = await db.item.findMany({
    where: {
      propertyId,
      // Note this also excludes items without a config (untested)
      itemConfiguration: {
        isPaused: false,
      },
    },
    include: {
      itemConfiguration: true,
      ...(include || {}),
    },
  });

  // TODO: Make getItemStatus type safe
  const activeItems = items.filter((item) => getItemStatus(item) === "active");

  return activeItems as Array<
    Prisma.ItemGetPayload<{
      include: T & {
        itemConfiguration: true;
      };
    }> & {
      itemConfiguration: NonNullable<
        Prisma.ItemGetPayload<{
          include: { itemConfiguration: true };
        }>["itemConfiguration"]
      >;
    }
  >;
};
