import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { UseFormReturn } from "react-hook-form";
import type z from "zod";
import { Subtitle } from "~/app/_components/typography";
import { Button } from "~/app/_components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/app/_components/ui/dialog";
import { Input } from "~/app/_components/ui/input";
import { useZodForm } from "~/app/_hooks/use-zod-form";
import { pricingRuleInputSchema } from "~/server/domains/item/constants";
import { getUuid } from "~/server/utils/get-uuid";
import { PricingRuleForm } from "./pricing-rule-input-form";
import type { PricingRuleInputsState } from "../[serviceId]/page";
import { PricingRuleList } from "./pricing-rule-input-list";
import { ActionType, ConditionType } from "@prisma/client";
import { Skeleton } from "~/app/_components/ui/skeleton";
import { Plus } from "lucide-react";

const pricingRuleInputFormFieldsSchema = pricingRuleInputSchema.omit({
  id: true,
  state: true,
});

export const PricingRulesSection = ({
  pricingRuleInputs,
  setPricingRuleInputs,
  isLoading = false,
}: {
  pricingRuleInputs: PricingRuleInputsState;
  setPricingRuleInputs: Dispatch<SetStateAction<PricingRuleInputsState>>;
  isLoading?: boolean;
}) => {
  const [showCreatePricingRuleModal, setShowCreatePricingRuleModal] =
    useState(false);
  const form = useZodForm(pricingRuleInputFormFieldsSchema, {
    defaultValues: {
      isActive: true,
      actionType: ActionType.STOP_SELLING,
      condition: {
        conditionType: ConditionType.DAY_OF_THE_WEEK,
        selectedDays: [],
      },
    },
  });

  useEffect(() => {
    if (!showCreatePricingRuleModal) {
      form.reset();
    }
  }, [showCreatePricingRuleModal]);

  return (
    <div>
      <Dialog
        open={showCreatePricingRuleModal}
        onOpenChange={setShowCreatePricingRuleModal}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create pricing rule</DialogTitle>
          </DialogHeader>
          <PricingRuleForm form={form} />
          <DialogFooter>
            <Button
              onClick={form.handleSubmit((values) => {
                setPricingRuleInputs((prev) => [
                  ...(prev ?? []),
                  {
                    id: `TEMP-${getUuid()}`,
                    name: values.name,
                    state: "created",
                    actionType: values.actionType,
                    isActive: values.isActive,
                    condition:
                      values.condition.conditionType ===
                      ConditionType.DAY_OF_THE_WEEK
                        ? {
                            conditionType: ConditionType.DAY_OF_THE_WEEK,
                            selectedDays: values.condition.selectedDays,
                          }
                        : {
                            conditionType: ConditionType.DATE_RANGE,
                          },
                  },
                ]);

                setShowCreatePricingRuleModal(false);
              })}
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          {isLoading ? (
            <Skeleton className="h-6 w-32" />
          ) : (
            <Subtitle>Pricing rules</Subtitle>
          )}
          {!isLoading && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowCreatePricingRuleModal(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add rule
            </Button>
          )}
        </div>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <div
                key={i}
                className="border-border bg-background rounded-md border px-3 py-2"
              >
                <div className="mb-1 flex items-center justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-12" />
                </div>
                <Skeleton className="h-3.5 w-40" />
              </div>
            ))}
          </div>
        ) : (
          <PricingRuleList
            pricingRuleInputs={pricingRuleInputs}
            setPricingRuleInputs={setPricingRuleInputs}
          />
        )}
      </div>
    </div>
  );
};


