import { type DateRange } from "react-day-picker";
import { addDays } from "date-fns";
import { DateRangePicker } from "~/app/_components/date-range-picker";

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
  return (
    <DateRangePicker
      dateRange={dateRange}
      onDateRangeChange={onDateRangeChange}
      isDisabled={isDisabled}
      placeholder="Pick a date"
      disabledDateRange={{
        before: NO_DATE_SELECTION_BEFORE,
        after: NO_DATE_SELECTION_AFTER,
      }}
      numberOfMonths={2}
    />
  );
};
