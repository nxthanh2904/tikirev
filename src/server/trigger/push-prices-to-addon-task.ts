import { task } from "@trigger.dev/sdk";

export type PushPricesToAddonTaskPayload = {
  userId: string;
  addonName: string;
  weekPriceMap: Record<string, { date: string; priceInSmallestUnit: number }[]>;
};

export const pushPricesToAddonTask = task({
  id: "push-prices-to-addon-task",
  queue: {
    concurrencyLimit: 1,
  },

  run: async ({
    userId,
    addonName,
    weekPriceMap,
  }: PushPricesToAddonTaskPayload) => {},
});
