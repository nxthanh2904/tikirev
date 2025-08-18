import { db } from "~/server/lib/db";
import { cloudbedsService } from "../cloudbeds/cloudbeds-service";

export const syncProperty = async ({
  encryptedCloudbedsApiKey,
  userId,
}: {
  encryptedCloudbedsApiKey: string;
  userId: string;
}) => {
  const cloudBedsProperty = await cloudbedsService.getPropertyDetails(
    encryptedCloudbedsApiKey,
  );

  const property = await db.property.upsert({
    where: { userId },
    create: {
      ...cloudBedsProperty,
      userId,
    },
    update: {
      ...cloudBedsProperty,
      userId,
    },
  });

  return property;
};
