import { ItemType, type Prisma } from "@prisma/client";

export type ItemStatus = "to-configure" | "paused" | "active" | "not-supported";

export const getItemStatus = (
  item: Prisma.ItemGetPayload<{
    include: { itemConfiguration: { select: { isPaused: true } } };
  }>,
): ItemStatus => {
  const isNonStockedItem = !item.isStocked;
  const isServiceType = item.type === ItemType.SERVICE;
  const isItemSupported = isNonStockedItem && isServiceType;

  if (!isItemSupported) return "not-supported";

  if (!item.itemConfiguration) {
    return "to-configure";
  }

  return item.itemConfiguration.isPaused ? "paused" : "active";
};



export const sortItemsIntoCategories = <
  T extends Prisma.ItemGetPayload<{
    include: {
      itemCategory: {
        select: {
          id: true;
          name: true;
        };
      };
    };
  }>,
>(
  items: T[],
) =>
  items.reduce(
    (acc, item) => {
      if (item.itemCategory) {
        const categoryId = item.itemCategory.id;
        if (!acc.categorised[categoryId]) {
          acc.categorised[categoryId] = {
            name: item.itemCategory.name,
            id: categoryId,
            items: [] as T[],
          };
        }
        acc.categorised[categoryId].items.push(item as unknown as T);
      } else {
        acc.uncategorised.push(item as unknown as T);
      }

      return acc;
    },
    {
      categorised: {} as Record<
        string,
        { name: string; id: string; items: T[] }
      >,
      uncategorised: [] as T[],
    },
  );
