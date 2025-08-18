import { cloudbedsService } from "../cloudbeds/cloudbeds-service";
import type { PropertyDate } from "@prisma/client";
import { db } from "~/server/lib/db";
import { DateUtils } from "~/server/utils/date";

export const syncOccupancy = async ({
  encryptedCloudbedsApiKey,
  propertyDates,
}: {
  encryptedCloudbedsApiKey: string;
  propertyDates: PropertyDate[];
}) => {
  const propertyDatesWithUpdatedOccupancy = await Promise.all(
    propertyDates.map(async (propertyDate) => {
      const dashboardData = await cloudbedsService.getDashboard(
        DateUtils.toDateString(propertyDate.date),
        encryptedCloudbedsApiKey,
      );

      return db.propertyDate.update({
        where: {
          id: propertyDate.id,
        },
        data: {
          totalRooms: dashboardData.capacity,
          roomsOccupied: dashboardData.roomsOccupied,
          rawGetDashboardData: dashboardData,
        },
      });
    }),
  );

  return propertyDatesWithUpdatedOccupancy;
};
