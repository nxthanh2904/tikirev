import { z } from "zod";

export const itemUpsertSchema = z.object({
  itemId: z.string(),
  capacityPerDay: z.number().default(0),
  isPaused: z.boolean().default(false),
  basePriceInSmallestUnit: z.number().default(0),
  minPricePriceInSmallestUnit: z.number().default(0),
  maxPricePriceInSmallestUnit: z.number().default(0),
});
