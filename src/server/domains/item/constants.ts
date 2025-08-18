import { ActionType, ConditionType, DayOfTheWeekEnum } from "@prisma/client";
import { z } from "zod";

const dayOfTheWeekEnumSchema = z.nativeEnum(DayOfTheWeekEnum);
const actionTypeEnumSchema = z.nativeEnum(ActionType);

const conditionSchema = z.discriminatedUnion(
  "conditionType",
  [
    z.object({
      conditionType: z.literal(ConditionType.DAY_OF_THE_WEEK),
      selectedDays: z.array(dayOfTheWeekEnumSchema).min(1),
    }),
    z.object({
      conditionType: z.literal(ConditionType.DATE_RANGE),
    }),
  ],
  {
    errorMap: () => ({
      message: "Condition type is required",
    }),
  },
);

export const pricingRuleInputSchema = z.object({
  state: z.enum(["created", "updated", "deleted"]),
  name: z.string(),
  id: z.string(),
  isActive: z.boolean(),
  condition: conditionSchema,
  actionType: actionTypeEnumSchema,
});


export const itemUpsertSchema = z.object({
  itemId: z.string(),
  capacityPerDay: z.number().default(0),
  isPaused: z.boolean().default(false),
  basePriceInSmallestUnit: z.number().default(0),
  minPricePriceInSmallestUnit: z.number().default(0),
  maxPricePriceInSmallestUnit: z.number().default(0),
  pricingRules: z.array(pricingRuleInputSchema),
});
