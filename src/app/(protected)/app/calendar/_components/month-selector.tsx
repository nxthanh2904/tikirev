"use client";

import { Button } from "~/app/_components/ui/button";

export function MonthSelector({
  currentYear,
  currentMonth,
  onPreviousMonth,
  onNextMonth,
  disablePrevious = false,
  disableNext = false,
}: {
  currentYear: number;
  currentMonth: number;
  onPreviousMonth: () => void;
  onNextMonth: () => void;
  disablePrevious?: boolean;
  disableNext?: boolean;
}) {
  // Format current month/year for display
  const currentMonthName = new Date(
    currentYear,
    currentMonth - 1,
  ).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className={"flex items-center gap-1"}>
      <Button
        variant="outline"
        size="sm"
        onClick={onPreviousMonth}
        disabled={disablePrevious}
        className="px-2"
      >
        ←
      </Button>
      <h2 className="min-w-[180px] px-2 text-center text-lg font-semibold">
        {currentMonthName}
      </h2>
      <Button
        variant="outline"
        size="sm"
        onClick={onNextMonth}
        disabled={disableNext}
        className="px-2"
      >
        →
      </Button>
    </div>
  );
}
