import type { ItemConfiguration, PropertyDate } from "@prisma/client";
import { calculateOccupancyBasePoints } from "../property/utils";
import { DateUtils } from "~/server/utils/date";

export const calculatePriceForItemOnDate = ({
  propertyDate,
  itemConfiguration,
}: {
  propertyDate: PropertyDate;
  itemConfiguration: ItemConfiguration;
}) => {
  // Pricing algorithm constants
  const OCCUPANCY_WEIGHT = 0.6; // How much occupancy affects pricing (0-1)
  const LATE_BOOKING_WEEKS = 2; // Weeks threshold for late booking
  const EARLY_BOOKING_WEEKS = 8; // Weeks threshold for early booking
  const LATE_BOOKING_PREMIUM = 1.2; // 20% increase for late bookings
  const EARLY_BOOKING_DISCOUNT = 0.85; // 15% decrease for early bookings

  const occupancyBasePoints = calculateOccupancyBasePoints(propertyDate);

  const {
    basePriceInSmallestUnit,
    maxPricePriceInSmallestUnit,
    minPricePriceInSmallestUnit,
  } = itemConfiguration;

  const today = DateUtils.getToday();
  const targetDate = DateUtils.normalizeToMidnightUTC(propertyDate.date);
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  const weeksUntilDate = (targetDate.getTime() - today.getTime()) / msPerWeek;

  // Start with base price
  let finalPrice = basePriceInSmallestUnit;

  // Apply occupancy-based pricing (0-100% occupancy affects price)
  // Higher occupancy = increase towards max price
  // Lower occupancy = decrease towards min price
  const occupancyMultiplier = occupancyBasePoints / 100;
  const priceRange = maxPricePriceInSmallestUnit - minPricePriceInSmallestUnit;
  const occupancyAdjustment =
    (occupancyMultiplier - 0.5) * priceRange * OCCUPANCY_WEIGHT;
  finalPrice += occupancyAdjustment;

  // Apply time-based pricing adjustments
  if (weeksUntilDate <= LATE_BOOKING_WEEKS) {
    finalPrice *= LATE_BOOKING_PREMIUM;
  } else if (weeksUntilDate >= EARLY_BOOKING_WEEKS) {
    finalPrice *= EARLY_BOOKING_DISCOUNT;
  }

  // Ensure price stays within min/max bounds
  finalPrice = Math.max(
    minPricePriceInSmallestUnit,
    Math.min(maxPricePriceInSmallestUnit, Math.round(finalPrice)),
  );

  return finalPrice;
};
