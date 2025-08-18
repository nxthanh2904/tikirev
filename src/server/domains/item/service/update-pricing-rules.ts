import { ConditionType } from "@prisma/client";
import type { z } from "zod";
import { db } from "~/server/lib/db";
import type { pricingRuleInputSchema } from "../constants";

export const updatePricingRules = async (
  itemConfigurationId: string,
  pricingRules: z.infer<typeof pricingRuleInputSchema>[],
) => {
  for (const pricingRuleInput of pricingRules) {
    if (pricingRuleInput.state === "created") {
      const createdRule = await db.pricingRule.create({
        data: {
          itemConfigurationId,
          name: pricingRuleInput.name,
          isActive: pricingRuleInput.isActive,
          conditionType: pricingRuleInput.condition.conditionType,
          actionType: pricingRuleInput.actionType,
        },
      });

      await createOrUpdateCondition(createdRule.id, pricingRuleInput.condition);
    } else if (pricingRuleInput.state === "updated") {
      await db.pricingRule.update({
        where: {
          id: pricingRuleInput.id,
        },
        data: {
          name: pricingRuleInput.name,
          isActive: pricingRuleInput.isActive,
          conditionType: pricingRuleInput.condition.conditionType,
          actionType: pricingRuleInput.actionType,
        },
      });

      await createOrUpdateCondition(
        pricingRuleInput.id,
        pricingRuleInput.condition,
      );
    } else if (pricingRuleInput.state === "deleted") {
      await db.pricingRule.delete({
        where: {
          id: pricingRuleInput.id,
        },
      });
    }
  }
};

const createOrUpdateCondition = async (
  pricingRuleId: string,
  condition: z.infer<typeof pricingRuleInputSchema>["condition"],
) => {
  if (condition.conditionType === ConditionType.DAY_OF_THE_WEEK) {
    await db.pricingRuleDayOfTheWeekCondition.upsert({
      where: {
        pricingRuleId,
      },
      create: {
        pricingRuleId,
        selectedDays: condition.selectedDays,
      },
      update: {
        selectedDays: condition.selectedDays,
      },
    });
  }
};
