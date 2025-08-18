import { createClient } from "@supabase/supabase-js";
import { execSync } from "child_process";
import { env } from "~/env";
import { SYSTEM_IANA_TIMEZONE } from "~/server/lib/constants";
import { db } from "~/server/lib/db";
import { createSupabaseServerAdminClient } from "~/server/lib/supabase";
import { getUuid } from "~/server/utils/get-uuid";


// Configuration variables
const SEED_CONFIG = {
  user: {
    email: "sid@tikirev.com",
    isAdmin: true,
    isAccountActive: true,
    externalId: "2906a9b4-aa63-40b7-90c3-1ce5ad09771d",
    encryptedCloudbedsPassword:
      "1eb7c1e8530d6f05f1b39cff7097033a22ae76288fe17e44ef1a2ecb875d0333VzjbPnpOcoxLCPMwwv6tI50x8OBuuTgVfd90E/AttNU=262fc262b8d43b8d2e4c4871a130ac4345509f0c59a93e4a76171530aef8dd45",
    encryptedCloudbedsApiKey:
      "fee531e63459e76db374897838fabf85fb067e07adbf17394368fb3880e553a1mZFDzU18Oed0EyjAlviYPOJir3B96CLk7A/jdPctVior7AfYWpILpWsLLWmEOgdJ1982d5f8d07f11c12f9f95f095b719a69bbb5a72e697ca384e82048c324b0504",
  },
  property: {
    externalId: "318384",
    name: "Default Property",
    currencyCode: "USD",
    primaryLanguage: "en",
    phone: "",
    country: "US",
    imageUrl:
      "https://h-img3.cloudbeds.com/uploads/318384/profile_thumb~~687367ecdf0f9.jpg",
    ianaTimezone: SYSTEM_IANA_TIMEZONE,
  },
  addonCache: {
    initialAddons: [
      {
        addonName: "123",
        item: "Test product",
        status: "enabled" as const,
      },
    ],
  },
};

async function seed() {
  const supabase = createSupabaseServerAdminClient();

  console.log("Checking for existing SB user");
  const { data: existingUsers } = await supabase.auth.admin.listUsers();
  const existingUser = existingUsers?.users?.find(
    (u) => u.email === SEED_CONFIG.user.email,
  );

  let userId: string;
  let newUserId = getUuid();

  if (existingUser) {
    console.log("Updating existing SB user");
    const {
      data: { user },
      error,
    } = await supabase.auth.admin.updateUserById(existingUser.id, {
      app_metadata: {
        isAccountActive: SEED_CONFIG.user.isAccountActive,
        isAdmin: SEED_CONFIG.user.isAdmin,
        userId: existingUser.id,
      },
    });

    if (!user?.id) {
      throw new Error(error?.message);
    }
    userId = user.id;
  } else {
    console.log("Creating new SB user");
    const {
      data: { user },
      error,
    } = await supabase.auth.admin.createUser({
      email: SEED_CONFIG.user.email,
      app_metadata: {
        isAccountActive: SEED_CONFIG.user.isAccountActive,
        isAdmin: SEED_CONFIG.user.isAdmin,
        userId: newUserId,
      },
    });

    if (!user?.id) {
      throw new Error(error?.message);
    }
    userId = user.id;
  }

  console.log("Checking for existing DB user");
  const existingDbUser = await db.user.findUnique({
    where: {
      email: SEED_CONFIG.user.email,
    },
  });

  let dbUser;
  if (existingDbUser) {
    console.log("Updating existing DB user");
    dbUser = await db.user.update({
      where: {
        email: SEED_CONFIG.user.email,
      },
      data: {
        externalId: userId,
        isAdmin: SEED_CONFIG.user.isAdmin,
        isAccountActive: SEED_CONFIG.user.isAccountActive,
        cloudbedsEmail: SEED_CONFIG.user.email,
        deletedAt: null,
        encryptedCloudbedsApiKey: SEED_CONFIG.user.encryptedCloudbedsApiKey,
        encryptedCloudbedsPassword: SEED_CONFIG.user.encryptedCloudbedsPassword,
      },
    });
  } else {
    console.log("Creating new DB user");
    dbUser = await db.user.create({
      data: {
        email: SEED_CONFIG.user.email,
        id: newUserId,
        externalId: userId,
        isAdmin: SEED_CONFIG.user.isAdmin,
        cloudbedsEmail: SEED_CONFIG.user.email,
        isAccountActive: SEED_CONFIG.user.isAccountActive,
        encryptedCloudbedsApiKey: SEED_CONFIG.user.encryptedCloudbedsApiKey,
        encryptedCloudbedsPassword: SEED_CONFIG.user.encryptedCloudbedsPassword,
      },
    });
  }

  console.log("Checking for existing property");
  let property = await db.property.findUnique({
    where: {
      userId: dbUser.id,
    },
  });

  if (!property) {
    console.log("Creating initial property");
    property = await db.property.create({
      data: {
        userId: dbUser.id,
        externalId: SEED_CONFIG.property.externalId,
        name: SEED_CONFIG.property.name,
        currencyCode: SEED_CONFIG.property.currencyCode,
        primaryLanguage: SEED_CONFIG.property.primaryLanguage,
        phone: SEED_CONFIG.property.phone,
        country: SEED_CONFIG.property.country,
        imageUrl: SEED_CONFIG.property.imageUrl,
        ianaTimezone: SEED_CONFIG.property.ianaTimezone,
      },
    });
  } else {
    console.log("Property already exists, skipping creation");
  }

  console.log("Checking for existing addon cache");
  const existingAddonCache = await db.addonCache.findUnique({
    where: {
      propertyId: property.id,
    },
  });

  if (!existingAddonCache) {
    console.log("Creating initial addon cache");
    await db.addonCache.create({
      data: {
        propertyId: property.id,
        addons: SEED_CONFIG.addonCache.initialAddons,
      },
    });
  } else {
    console.log("Addon cache already exists, skipping creation");
  }

  console.log("Completed");
}

seed().catch(console.error);
