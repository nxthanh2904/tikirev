import type { Prisma } from "@prisma/client";
import { db } from "~/server/lib/db";
import { DateUtils } from "~/server/utils/date";

export const createAndGetPropertyDatesWithinSyncWindow = async ({
  propertyId,
}: {
  propertyId: string;
}) => {
  const datesWithinWindow = DateUtils.datesBetween(
    DateUtils.getToday(),
    DateUtils.addDays(DateUtils.getToday(), 90),
  );

  const firstDate = datesWithinWindow[0]!;
  const lastDate = datesWithinWindow[datesWithinWindow.length - 1]!;

  const existingPropertyDates = await db.propertyDate.findMany({
    where: {
      propertyId,
      date: {
        gte: firstDate,
        lte: lastDate,
      },
    },
  });

  const propertyDatesToCreate: Prisma.PropertyDateCreateManyInput[] =
    datesWithinWindow
      .filter(
        (date) =>
          !existingPropertyDates.some(
            (propertyDate) =>
              DateUtils.toDateString(propertyDate.date) ===
              DateUtils.toDateString(date),
          ),
      )
      .map((date) => ({
        date,
        propertyId,
      }));

  const createdPropertyDates = await db.propertyDate.createManyAndReturn({
    data: propertyDatesToCreate,
  });

  return [...existingPropertyDates, ...createdPropertyDates].sort(
    (d1, d2) => d1.date.getTime() - d2.date.getTime(),
  );
};
