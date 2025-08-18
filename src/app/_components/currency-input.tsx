import React from "react";
import { Input } from "./ui/input";

export const CurrencyInput = ({
  value,
  onChange,
  className,
}: {
  value: number | undefined;
  onChange: (value: number) => void;
  className?: string;
}) => (
  <Input
    className={className}
    type="number"
    step="0.01"
    value={value !== undefined ? value / 100 : ""}
    onChange={(e) =>
      onChange(
        e.target.value !== "" ? Math.round(Number(e.target.value) * 100) : 0,
      )
    }
  />
);
