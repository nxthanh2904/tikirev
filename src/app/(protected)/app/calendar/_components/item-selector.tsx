"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "~/app/_components/ui/select";
import type { RouterOutputs } from "~/app/_lib/trpc";

export function ItemSelector({
  selectedItemId,
  onValueChange,
  options: { categorised, uncategorised } = {
    categorised: {},
    uncategorised: [],
  },
  placeholder = "Select an item",
  disabled,
}: {
  selectedItemId: string | null;
  onValueChange: (value: string) => void;
  options?: RouterOutputs["pricing"]["getPricingCalendarPage"]["options"];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Select
      value={selectedItemId || ""}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <SelectTrigger className="w-[280px]">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {uncategorised && uncategorised.length > 0 && (
          <SelectGroup>
            <SelectLabel>Uncategorised</SelectLabel>
            {uncategorised.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectGroup>
        )}
        {Object.values(categorised).map((category) => (
          <SelectGroup key={category.id}>
            <SelectLabel>{category.name}</SelectLabel>
            {category.items.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}
