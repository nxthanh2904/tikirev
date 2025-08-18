"use client";

import { cn } from "~/app/_utils/cn";
import { Skeleton } from "~/app/_components/ui/skeleton";
import type { PricesForCalendarMonth } from "~/server/domains/pricing/get-prices-for-calendar-month";

const PricingCalendarComponent = ({
  data = [],
  currencyCode = "USD",
}: {
  data: PricesForCalendarMonth;
  currencyCode?: string;
}) => {
  // Days of the week headers
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Create calendar grid with empty cells for days before the month starts
  const firstDate = data[0];
  const firstDayOfWeek = firstDate ? new Date(firstDate.date).getDay() : 0;

  const calendarDays = [];

  // Add empty cells for days before the month starts
  for (let i = 0; i < firstDayOfWeek; i++) {
    calendarDays.push(null);
  }

  // Add the actual month data
  calendarDays.push(...data);

  // Add empty cells at the end to complete the grid (make it divisible by 7)
  while (calendarDays.length % 7 !== 0) {
    calendarDays.push(null);
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
      <div className="grid grid-cols-7">
        {/* Days of week headers */}
        {daysOfWeek.map((day, index) => (
          <div
            key={day}
            className={cn(
              "bg-gray-50 py-3 text-center text-sm font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400",
              index < 6 && "border-r border-gray-200 dark:border-gray-700",
            )}
          >
            {day}
          </div>
        ))}

        {/* Calendar days */}
        {calendarDays.map((dayData, index) => {
          const isLastRow = index >= calendarDays.length - 7;
          const isLastColumn = index % 7 === 6;
          const isFirstRow = index < 7;

          if (!dayData) {
            // Empty cell for days before month starts
            return (
              <div
                key={`empty-${index}`}
                className={cn(
                  "h-24 bg-gray-50 dark:bg-gray-800/50",
                  !isLastColumn &&
                    "border-r border-gray-200 dark:border-gray-700",
                  !isLastRow && "border-b border-gray-200 dark:border-gray-700",
                  isFirstRow && "border-t border-gray-200 dark:border-gray-700",
                )}
              />
            );
          }

          const dayNumber = new Date(dayData.date).getDate();
          const hasPrice = dayData.price !== null;
          const hasOccupancy = dayData.occupancy !== null;
          const hasData = hasPrice || hasOccupancy;

          return (
            <div
              key={dayData.date}
              className={cn(
                "h-24 bg-white p-2 dark:bg-gray-900",
                !isLastColumn &&
                  "border-r border-gray-200 dark:border-gray-700",
                !isLastRow && "border-b border-gray-200 dark:border-gray-700",
                isFirstRow && "border-t border-gray-200 dark:border-gray-700",
              )}
            >
              <div className="mb-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                {dayNumber}
              </div>

              {!hasData ? (
                <div className="text-xs text-gray-400">No data</div>
              ) : (
                <div className="space-y-0.5">
                  {hasPrice ? (
                    <>
                      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {new Intl.NumberFormat("en-US", {
                          style: "currency",
                          currency: currencyCode,
                        }).format(dayData.price! / 100)}
                      </div>
                      {dayData.priceChangePercentage !== null && (
                        <div
                          className={cn(
                            "flex items-center text-xs font-medium",
                            dayData.priceChangePercentage >= 0
                              ? "text-green-600 dark:text-green-400"
                              : "text-red-600 dark:text-red-400",
                          )}
                        >
                          <span className="mr-0.5">
                            {dayData.priceChangePercentage >= 0 ? "↗" : "↘"}
                          </span>
                          {dayData.priceChangePercentage >= 0 ? "+" : ""}
                          {dayData.priceChangePercentage}%
                        </div>
                      )}
                    </>
                  ) : hasOccupancy ? (
                    <div className="text-xs text-gray-400">
                      Price not calculated
                    </div>
                  ) : null}
                  {hasOccupancy && (
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {(dayData.occupancy! / 100).toFixed(0)}% occupied
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const PricingCalendarSkeleton = () => {
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const skeletonDays = Array.from({ length: 35 }, (_, i) => i); // 5 weeks of days

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
      <div className="grid grid-cols-7">
        {/* Days of week headers */}
        {daysOfWeek.map((day, index) => (
          <div
            key={day}
            className={cn(
              "bg-gray-50 py-3 text-center text-sm font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400",
              index < 6 && "border-r border-gray-200 dark:border-gray-700",
            )}
          >
            {day}
          </div>
        ))}

        {/* Calendar day skeletons */}
        {skeletonDays.map((_, index) => {
          const isLastRow = index >= skeletonDays.length - 7;
          const isLastColumn = index % 7 === 6;
          const isFirstRow = index < 7;

          return (
            <div
              key={index}
              className={cn(
                "h-24 bg-white p-2 dark:bg-gray-900",
                !isLastColumn &&
                  "border-r border-gray-200 dark:border-gray-700",
                !isLastRow && "border-b border-gray-200 dark:border-gray-700",
                isFirstRow && "border-t border-gray-200 dark:border-gray-700",
              )}
            >
              <Skeleton className="mb-2 h-4 w-6" />
              <div className="space-y-1">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const PricingCalendar = Object.assign(PricingCalendarComponent, {
  Skeleton: PricingCalendarSkeleton,
});