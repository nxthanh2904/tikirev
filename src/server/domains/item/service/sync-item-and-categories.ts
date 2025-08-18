import { db } from "~/server/lib/db";
import { cloudbedsService } from "../../cloudbeds/cloudbeds-service";
import type { Item, ItemCategory } from "@prisma/client";

export const syncItemAndCategories = async ({
  encryptedCloudbedsKey,
  propertyId,
}: {
  encryptedCloudbedsKey: string;
  propertyId: string;
}) => {
  const [cbItemCategories, cbItems] = await Promise.all([
    cloudbedsService.getItemCategories(encryptedCloudbedsKey),
    cloudbedsService.getItems(encryptedCloudbedsKey),
  ]);

  const [currentItemCategories, currentItems] = await Promise.all([
    db.itemCategory.findMany({
      where: { propertyId },
    }),
    db.item.findMany({
      where: { propertyId },
    }),
  ]);

  // Find categories that exist in CloudBeds but not locally
  const itemCategoriesToCreate = cbItemCategories.filter(
    (cat) =>
      !currentItemCategories.some(
        (cbCat) => cbCat.externalId === cat.externalId,
      ),
  );

  // Find categories that exist locally and need updates from CloudBeds
  const itemCategoriesToUpdate = currentItemCategories
    .map((cat) => {
      const cbCat = cbItemCategories.find(
        (cbCat) => cbCat.externalId === cat.externalId,
      );

      if (!cbCat) return;

      return {
        ...cat,
        name: cbCat.name,
      };
    })
    .filter((cat): cat is ItemCategory => cat !== undefined);

  // Find categories that exist locally but not in CloudBeds
  const itemCategoryIdsToDelete = currentItemCategories
    .filter(
      (cat) =>
        !cbItemCategories.some((cbCat) => cbCat.externalId === cat.externalId),
    )
    .map((cat) => cat.id);

  // Find items that exist locally but not in CloudBeds
  const itemIdsToDelete = currentItems
    .filter(
      (item) =>
        !cbItems.some((cbItem) => cbItem.externalId === item.externalId),
    )
    .map((item) => item.id);

  // Find items that exist in CloudBeds but not locally
  const itemsToCreate = cbItems.filter(
    (cbItem) =>
      !currentItems.some((item) => item.externalId === cbItem.externalId),
  );

  // Find items that exist locally and need updates from CloudBeds
  const itemsToUpdate = currentItems
    .map((item) => {
      const cbItem = cbItems.find(
        (cbItem) => cbItem.externalId === item.externalId,
      );

      if (!cbItem) return;
      if (itemIdsToDelete.includes(item.id)) return;

      const { externalCategoryId, ...data } = cbItem;
      return {
        ...item,
        ...data,
        externalCategoryId,
      };
    })
    .filter(
      (item): item is Item & { externalCategoryId: string | null } =>
        item !== undefined,
    );

  const result = await db.$transaction(async (tx) => {
    // Delete obsolete records first
    await Promise.all([
      tx.itemCategory.deleteMany({
        where: { id: { in: itemCategoryIdsToDelete } },
      }),
      tx.item.deleteMany({
        where: { id: { in: itemIdsToDelete } },
      }),
    ]);

    // Create new categories
    const createdItemCategories = await tx.itemCategory.createManyAndReturn({
      data: itemCategoriesToCreate.map((catToCreate) => ({
        name: catToCreate.name,
        externalId: catToCreate.externalId,
        propertyId,
      })),
    });

    // Update existing categories (intentionally clearing item relationships)
    const updatedItemCategories = await Promise.all(
      itemCategoriesToUpdate.map((cat) =>
        tx.itemCategory.update({
          where: { id: cat.id },
          data: {
            ...cat,
            items: { set: [] },
          },
        }),
      ),
    );

    // Build mapping from external category IDs to internal IDs
    const latestItemCategories = [
      ...createdItemCategories,
      ...updatedItemCategories,
    ];
    const externalIdToIdMap = new Map(
      latestItemCategories.map((cat) => [cat.externalId, cat.id]),
    );

    // Create new items with proper category relationships
    const createdItems = await tx.item.createManyAndReturn({
      data: itemsToCreate.map(({ externalCategoryId, ...data }) => {
        const categoryId = externalCategoryId
          ? (externalIdToIdMap.get(externalCategoryId) ?? null)
          : null;

        return {
          propertyId,
          ...data,
          itemCategoryId: categoryId,
        };
      }),
    });

    // Update existing items with proper category relationships
    const updatedItems = await Promise.all(
      itemsToUpdate.map(async ({ externalCategoryId, ...itemToUpdate }) => {
        const categoryId = externalCategoryId
          ? (externalIdToIdMap.get(externalCategoryId) ?? null)
          : null;

        return tx.item.update({
          where: { id: itemToUpdate.id },
          data: {
            ...itemToUpdate,
            itemCategoryId: categoryId,
          },
        });
      }),
    );

    return {
      latestItemCategories,
      latestItems: [...createdItems, ...updatedItems],
      stats: {
        itemCategories: {
          created: createdItemCategories.length,
          updated: updatedItemCategories.length,
          deleted: itemCategoryIdsToDelete.length,
        },
        items: {
          created: createdItems.length,
          updated: updatedItems.length,
          deleted: itemIdsToDelete.length,
        },
      },
    };
  });

  return result;
};
