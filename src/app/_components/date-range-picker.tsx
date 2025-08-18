import { type DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";
import { Calendar } from "./ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "./ui/popover";
import { CalendarIcon } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "~/app/_utils/cn";

export const formatDateRangeToString = (dateRange: DateRange) => {
  const dateHasDifferentYear =
    dateRange.from &&
    dateRange.to &&
    dateRange.from.getFullYear() !== dateRange.to.getFullYear();

  return `${format(dateRange.from!, `d MMM ${dateHasDifferentYear ? "yy" : ""}`)} → ${format(dateRange.to!, "d MMM yy")}`;
};

export const DateRangePicker = ({
  dateRange,
  onDateRangeChange,
  isDisabled,
  placeholder = "Pick a date",
  className,
  disabledDateRange,
  numberOfMonths = 2,
}: {
  dateRange: DateRange;
  onDateRangeChange: (dateRange: DateRange) => void;
  isDisabled?: boolean;
  placeholder?: string;
  className?: string;
  disabledDateRange?: {
    before?: Date;
    after?: Date;
  };
  numberOfMonths?: number;
}) => {
  const disabled = [];
  if (disabledDateRange?.before) {
    disabled.push({ before: disabledDateRange.before });
  }
  if (disabledDateRange?.after) {
    disabled.push({ after: disabledDateRange.after });
  }

  return (
    <Popover>
      <PopoverTrigger asChild disabled={isDisabled}>
        <Button
          variant="outline"
          data-empty={!dateRange.from || !dateRange.to}
          className={cn(
            "data-[empty=true]:text-muted-foreground w-[280px] justify-start text-left font-normal",
            className,
          )}
        >
          <CalendarIcon className="text-muted-foreground mr-2 h-4 w-4" />
          {dateRange.from && dateRange.to ? (
            <span>{formatDateRangeToString(dateRange)}</span>
          ) : (
            <span>{placeholder}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="range"
          defaultMonth={dateRange.from}
          selected={dateRange}
          onSelect={(dateRange) => {
            if (dateRange) {
              onDateRangeChange(dateRange);
            }
          }}
          disabled={disabled}
          numberOfMonths={numberOfMonths}
          className="rounded-lg border shadow-sm"
        />
      </PopoverContent>
    </Popover>
  );
};
