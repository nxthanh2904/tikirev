"use client";

import { PageContainer } from "../../_components/page-container";
import { clientApi } from "~/app/_lib/trpc";
import { Subtitle, Title } from "~/app/_components/typography";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getTRPCErrorDescriptor } from "~/app/_utils/get-trpc-error-descriptor";
import { useZodForm } from "~/app/_hooks/use-zod-form";
import {
  itemUpsertSchema,
  pricingRuleInputSchema,
} from "~/server/domains/item/constants";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/app/_components/ui/form";
import { Input } from "~/app/_components/ui/input";
import { Button } from "~/app/_components/ui/button";
import { useGeneralToast } from "~/app/_hooks/use-general-toast";
import { Switch } from "~/app/_components/ui/switch";
import { CurrencyInput } from "~/app/_components/currency-input";
import z from "zod";
import { PricingRulesSection } from "../_components/pricing-rules-section";
import { ConditionType } from "@prisma/client";

export const pricingRuleInputStateSchema = pricingRuleInputSchema.partial({
  state: true,
});

  export type PricingRuleInputsState =
    | z.infer<typeof pricingRuleInputStateSchema>[]
    | null;

  export default function ServiceDetailPage() {
    const router = useRouter();
    const utils = clientApi.useUtils();
    const itemConfigForm = useZodForm(
      itemUpsertSchema.omit({ pricingRules: true }),
    );
    const { toast } = useGeneralToast();
    const values = itemConfigForm.watch();
    const { serviceId } = useParams<{
      serviceId: string;
    }>();
    const {
      data: item,
      isLoading: isLoadingItem,
      error,
    } = clientApi.item.getItem.useQuery({
      id: serviceId,
    });

    const [pricingRuleInputs, setPricingRuleInputs] =
      useState<PricingRuleInputsState>([]);

    const { mutate: upsertItem, isPending: isUpsertingItem } =
      clientApi.item.upsertItem.useMutation({
        onMutate(variables) {
          const previous = utils.item.getItem.getData({ id: serviceId });

          // TODO: Not sure I need to do this...
          utils.item.getItem.setData({ id: serviceId }, (previous) => ({
            ...previous!,
            itemConfiguration: {
              ...previous!.itemConfiguration!,
              capacityPerDay: variables.capacityPerDay ?? 0,
              isPaused: variables.isPaused ?? false,
              basePriceInSmallestUnit: variables.basePriceInSmallestUnit ?? 0,
              minPricePriceInSmallestUnit:
                variables.minPricePriceInSmallestUnit ?? 0,
              maxPricePriceInSmallestUnit:
                variables.maxPricePriceInSmallestUnit ?? 0,
            },
          }));
          return { previous };
        },
        onSuccess() {
          toast("success", {
            description:
              "Service configuration was updated, and prices will be resynced shortly",
          });
        },
        onError(error, variables, context) {
          utils.item.getItem.setData({ id: serviceId }, context?.previous);
          toast("error");
        },
        onSettled() {
          utils.item.getItemsAndCategories.invalidate();
        },
      });

    useEffect(() => {
      if (error) {
        const descriptor = getTRPCErrorDescriptor(error);
        if (descriptor.code === "NOT_FOUND") {
          router.push(`/404?redirect=/app/services`);
        }
      }
    }, [error]);

    useEffect(() => {
      if (!item) return;

      const basePriceFromItem = item.priceInSmallestUnit;
      const defaultMinPrice = Math.round(basePriceFromItem * 0.8);
      const defaultMaxPrice = Math.round(basePriceFromItem * 1.2);

      const pricingRulesFromConfig = item.itemConfiguration?.pricingRules ?? [];

      setPricingRuleInputs(
        pricingRulesFromConfig.map((pr) => ({
          id: pr.id,
          name: pr.name,
          actionType: pr.actionType,
          isActive: pr.isActive,
          ...(pr.conditionType === ConditionType.DAY_OF_THE_WEEK
            ? {
                condition: {
                  conditionType: ConditionType.DAY_OF_THE_WEEK,
                  selectedDays: pr.dayOfTheWeekCondition?.selectedDays ?? [],
                },
              }
            : {
                condition: {
                  conditionType: ConditionType.DATE_RANGE,
                },
              }),
        })),
      );

      itemConfigForm.reset({
        itemId: item.id,
        capacityPerDay: item.itemConfiguration?.capacityPerDay,
        isPaused: item.itemConfiguration?.isPaused ?? false,
        basePriceInSmallestUnit:
          item.itemConfiguration?.basePriceInSmallestUnit ?? basePriceFromItem,
        minPricePriceInSmallestUnit:
          item.itemConfiguration?.minPricePriceInSmallestUnit ??
          defaultMinPrice,
        maxPricePriceInSmallestUnit:
          item.itemConfiguration?.maxPricePriceInSmallestUnit ??
          defaultMaxPrice,
      });
    }, [item]);

    const areFormFieldsDirty = useMemo(() => {
      if (!item) return false;

      const basePriceFromItem = item.priceInSmallestUnit;
      const defaultMinPrice = Math.round(basePriceFromItem * 0.8);
      const defaultMaxPrice = Math.round(basePriceFromItem * 1.2);

      return (
        values.capacityPerDay !== item.itemConfiguration?.capacityPerDay ||
        values.isPaused !== (item.itemConfiguration?.isPaused ?? false) ||
        values.basePriceInSmallestUnit !==
          (item.itemConfiguration?.basePriceInSmallestUnit ??
            basePriceFromItem) ||
        values.minPricePriceInSmallestUnit !==
          (item.itemConfiguration?.minPricePriceInSmallestUnit ??
            defaultMinPrice) ||
        values.maxPricePriceInSmallestUnit !==
          (item.itemConfiguration?.maxPricePriceInSmallestUnit ??
            defaultMaxPrice)
      );
    }, [values, item]);

    useEffect(() => {
      itemConfigForm.reset();
    }, [serviceId]);

    const arePricingRulesDirty = useMemo(
      () =>
        pricingRuleInputs &&
        pricingRuleInputs.filter(
          (pricingRuleInput) => pricingRuleInput.state !== undefined,
        ).length > 0,
      [pricingRuleInputs],
    );

    const isCreating = !item?.itemConfiguration;
    const isDirty = isCreating || areFormFieldsDirty || arePricingRulesDirty;

    return (
      <PageContainer
        title={isLoadingItem ? <Title.Skeleton /> : item?.name}
        backButton={{
          title: "Services",
          href: "/app/services",
        }}
      >
        <div className="space-y-6">
          <Form {...itemConfigForm}>
            {isLoadingItem ? (
              <div className="space-y-10">
                <div className="space-y-2">
                  <Subtitle.Skeleton className="w-28" />
                  <div className="flex w-1/2 gap-2">
                    <div className="w-1/2">
                      <FormField.Skeleton />
                    </div>
                    <div className="w-1/2">
                      <FormField.Skeleton />
                    </div>
                  </div>
                </div>
              </div>
            ) : item ? (
              <div className="space-y-6">
                <div className="space-y-3">
                  <Subtitle>General</Subtitle>
                  <div className="flex gap-6">
                    <FormField
                      control={itemConfigForm.control}
                      name="capacityPerDay"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel info="The booking capacity this service can support per day">
                            Capacity
                          </FormLabel>
                          <FormControl>
                            <Input
                              className="w-48"
                              type="number"
                              {...field}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={itemConfigForm.control}
                      name="isPaused"
                      render={({ field }) => (
                        <FormItem className="flex-shrink-0">
                          <FormLabel info="Whether TikiRev should calculate and update prices for this service">
                            Is active
                          </FormLabel>
                          <FormControl>
                            <Switch
                              checked={!field.value}
                              onCheckedChange={(checked) =>
                                field.onChange(!checked)
                              }
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
                <div className="space-y-3">
                  <Subtitle>Pricing ({item.currencyCode})</Subtitle>
                  <div className="flex gap-6">
                    <FormField
                      control={itemConfigForm.control}
                      name="basePriceInSmallestUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel info="The standard price for this service">
                            Base price
                          </FormLabel>
                          <FormControl>
                            <CurrencyInput
                              className="w-48"
                              value={field.value}
                              onChange={field.onChange}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={itemConfigForm.control}
                      name="minPricePriceInSmallestUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel info="The minimum price that can be charged for this service">
                            Min price
                          </FormLabel>
                          <FormControl>
                            <CurrencyInput
                              className="w-48"
                              value={field.value}
                              onChange={field.onChange}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={itemConfigForm.control}
                      name="maxPricePriceInSmallestUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel info="The maximum price that can be charged for this service">
                            Max price
                          </FormLabel>
                          <FormControl>
                            <CurrencyInput
                              className="w-48"
                              value={field.value}
                              onChange={field.onChange}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="space-y-2">
                  <Subtitle.Skeleton className="w-28" />
                  <div className="flex w-1/2 gap-2">
                    <div className="w-1/2">
                      <FormField.Skeleton />
                    </div>
                    <div className="w-1/2">
                      <FormField.Skeleton />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Form>

          <PricingRulesSection
            pricingRuleInputs={pricingRuleInputs}
            setPricingRuleInputs={setPricingRuleInputs}
            isLoading={isLoadingItem}
          />

          <div className="mt-6 flex justify-end">
            {isLoadingItem ? (
              <Button.Skeleton className="min-w-24" />
            ) : (
              <Button
                onClick={itemConfigForm.handleSubmit((itemConfigFormValues) => {
                  upsertItem({
                    ...itemConfigFormValues,
                    pricingRules: (pricingRuleInputs?.filter(
                      ({ state }) => state !== undefined,
                    ) ?? []) as z.infer<typeof pricingRuleInputSchema>[],
                  });
                })}
                isLoading={isUpsertingItem}
                disabled={!isCreating && !isDirty}
              >
                Save
              </Button>
            )}
          </div>
        </div>
      </PageContainer>
    );
  }
