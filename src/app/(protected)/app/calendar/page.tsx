"use client";

import {
  PageContainer,
  PageContainerTitle,
} from "../_components/page-container";
import { clientApi } from "~/app/_lib/trpc";
import { useEffect, useState } from "react";
import { PricingCalendar } from "./_components/pricing-calendar";
import { ItemSelector } from "./_components/item-selector";
import { MonthSelector } from "./_components/month-selector";
import { PushPriceToCloudbedsButton } from "./_components/cloudbeds-price-push/push-price-to-cloudbeds-button";

export default function Page() {
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);

  const {
    data: pricingCalenderPageData,
    isLoading: isLoadingPricingCalendarPageData,
  } = clientApi.pricing.getPricingCalendarPage.useQuery();

  const { data: selectedMonthData, isLoading: isLoadingMonthData } =
    clientApi.pricing.getMonth.useQuery(
      {
        year: currentYear,
        month: currentMonth,
        itemId: selectedItemId!,
      },
      {
        enabled: !!selectedItemId,
      },
    );

  const uncategorisedItems = pricingCalenderPageData?.options?.uncategorised;

  useEffect(() => {
    if (selectedItemId) return;
    if (!pricingCalenderPageData?.defaultItem?.id) return;

    setSelectedItemId(pricingCalenderPageData.defaultItem.id);
  }, [pricingCalenderPageData?.defaultItem?.id, selectedItemId]);

  // Calendar data - use selected month data if available, otherwise fall back to default
  const displayMonthData =
    selectedMonthData || pricingCalenderPageData?.monthData || [];

  const currencyCode = pricingCalenderPageData?.currencyCode;

  // Navigation functions
  const goToPreviousMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const goToNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  // Calculate month constraints (3 months before/after current month)
  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth() + 1;

  const isAtMinLimit = () => {
    const currentMonthDate = new Date(
      Date.UTC(currentYear, currentMonth - 1, 1),
    );
    const minDate = new Date(Date.UTC(todayYear, todayMonth - 1 - 3, 1)); // 3 months before
    return currentMonthDate <= minDate;
  };

  const isAtMaxLimit = () => {
    const currentMonthDate = new Date(
      Date.UTC(currentYear, currentMonth - 1, 1),
    );
    const maxDate = new Date(Date.UTC(todayYear, todayMonth - 1 + 3, 1)); // 3 months after
    return currentMonthDate >= maxDate;
  };

  const isLoading =
    isLoadingPricingCalendarPageData ||
    (selectedItemId ? isLoadingMonthData : false);

  return (
    <div>
      <PageContainer
        title={
          <div className="flex justify-between">
            <PageContainerTitle title="Calendar" />
            <PushPriceToCloudbedsButton />
          </div>
        }
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <ItemSelector
              selectedItemId={selectedItemId}
              onValueChange={setSelectedItemId}
              options={pricingCalenderPageData?.options}
              disabled={isLoading}
            />

            <MonthSelector
              currentYear={currentYear}
              currentMonth={currentMonth}
              onPreviousMonth={goToPreviousMonth}
              onNextMonth={goToNextMonth}
              disablePrevious={isAtMinLimit()}
              disableNext={isAtMaxLimit()}
            />
          </div>

          {isLoading ? (
            <PricingCalendar.Skeleton />
          ) : (
            <PricingCalendar
              data={displayMonthData}
              currencyCode={currencyCode}
            />
          )}
        </div>
      </PageContainer>
    </div>
  );
}
