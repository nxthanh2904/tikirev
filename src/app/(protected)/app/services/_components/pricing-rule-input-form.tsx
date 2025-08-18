import { ActionType, ConditionType, DayOfTheWeekEnum } from "@prisma/client";
import type { UseFormReturn } from "react-hook-form";
import type z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "~/app/_components/ui/form";
import { Input } from "~/app/_components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "~/app/_components/ui/select";
import { Switch } from "~/app/_components/ui/switch";
import { Toggle } from "~/app/_components/ui/toggle";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "~/app/_components/ui/toggle-group";
import { pricingRuleInputSchema } from "~/server/domains/item/constants";

export const pricingRuleInputFormFieldsSchema = pricingRuleInputSchema.omit({
  id: true,
  state: true,
});

const DAYS_OF_THE_WEEK_VALUES: [string, DayOfTheWeekEnum][] = [
  ["Mon", DayOfTheWeekEnum.MONDAY],
  ["Tue", DayOfTheWeekEnum.TUESDAY],
  ["Wed", DayOfTheWeekEnum.WEDNESDAY],
  ["Thu", DayOfTheWeekEnum.THURSDAY],
  ["Fri", DayOfTheWeekEnum.FRIDAY],
  ["Sat", DayOfTheWeekEnum.SATURDAY],
  ["Sun", DayOfTheWeekEnum.SUNDAY],
];

export const PricingRuleForm = ({
  form,
}: {
  form: UseFormReturn<z.infer<typeof pricingRuleInputFormFieldsSchema>>;
}) => {
  const conditionType = form.watch("condition.conditionType");

    return (
      <Form {...form}>
        <form className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Enter rule name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <FormControl>
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked)}
                    />
                    <span className="text-muted-foreground text-sm">
                      {field.value ? "Active" : "Inactive"}
                    </span>
                  </div>
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="condition.conditionType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Condition</FormLabel>
                <FormControl>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select condition type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ConditionType.DAY_OF_THE_WEEK}>
                        Day of week
                      </SelectItem>
                      <SelectItem disabled value={ConditionType.DATE_RANGE}>
                        Date range (coming soon)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {conditionType === ConditionType.DAY_OF_THE_WEEK && (
            <FormField
              control={form.control}
              name="condition.selectedDays"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Days</FormLabel>
                  <FormControl>
                    <div className="flex flex-wrap gap-1">
                      {DAYS_OF_THE_WEEK_VALUES.map(([label, value]) => {
                        const isSelected = field.value?.includes(value);
                        return (
                          <Toggle
                            pressed={!!isSelected}
                            onPressedChange={(pressed) => {
                              if (!pressed) {
                                field.onChange(
                                  (field.value ?? []).filter(
                                    (d: DayOfTheWeekEnum) => d !== value,
                                  ),
                                );
                              } else {
                                field.onChange([...(field.value ?? []), value]);
                              }
                            }}
                            key={value}
                            value={value}
                            type="button"
                            size="sm"
                            variant="outline"
                            className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary min-w-10 text-xs"
                          >
                            {label}
                          </Toggle>
                        );
                      })}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="actionType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Action</FormLabel>
                <FormControl>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ActionType.STOP_SELLING}>
                        Stop selling
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    );
};
