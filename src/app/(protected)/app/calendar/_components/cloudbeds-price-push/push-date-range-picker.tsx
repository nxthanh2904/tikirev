import { type DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";
import { Calendar } from "~/app/_components/ui/calendar";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "~/app/_components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { Button } from "~/app/_components/ui/button";

const NO_DATE_SELECTION_BEFORE = new Date();
const NO_DATE_SELECTION_AFTER = addDays(new Date(), 90);

export const PushDateRangePicker = ({
  dateRange,
  onDateRangeChange,
  isDisabled,
}: {
  dateRange: DateRange;
  onDateRangeChange: (dateRange: DateRange) => void;
  isDisabled?: boolean;
}) => {
  const dateHasDifferentYear =
    dateRange.from &&
    dateRange.to &&
    dateRange.from.getFullYear() !== dateRange.to.getFullYear();

  return (
    <>
      <Popover>
        <PopoverTrigger asChild disabled={isDisabled}>
          <Button
            variant="outline"
            data-empty={!dateRange.from || !dateRange.to}
            className="data-[empty=true]:text-muted-foreground w-[280px] justify-start text-left font-normal"
          >
            <CalendarIcon className="text-muted-foreground mr-2 h-4 w-4" />
            {dateRange.from && dateRange.to ? (
              <span>
                {format(
                  dateRange.from,
                  `d MMM ${dateHasDifferentYear ? "yy" : ""}`,
                )}{" "}
                → {format(dateRange.to, "d MMM yy")}
              </span>
            ) : (
              <span>Pick a date</span>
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
            disabled={[
              { before: NO_DATE_SELECTION_BEFORE },
              { after: NO_DATE_SELECTION_AFTER },
            ]}
            numberOfMonths={2}
            className="rounded-lg border shadow-sm"
          />
        </PopoverContent>
      </Popover>
    </>
  );
};
