import { env } from "~/env";
import axios, { type AxiosResponse } from "axios";
import { crypto } from "../../lib/crypto";
import { redis } from "../../lib/redis";
import {
  ItemType,
  Prisma,
  type Item,
  type ItemCategory,
  type Property,
} from "@prisma/client";
import { waitMs } from "~/shared/utils/wait-ms";
import { SYSTEM_IANA_TIMEZONE } from "../../lib/constants";

const CLOUDBEDS_BASE_URL = "https://hotels.cloudbeds.com/api/v1.3";
const REDIRECT_URI = `${env.NEXT_PUBLIC_DOMAIN}/exchange-tokens`;

export async function checkCloudbedsRateLimit(
  encryptedApiKey: string,
  priority: "high" | "normal" = "normal",
): Promise<{
  allowed: boolean;
  requestsRemaining: number;
  resetTime: number;
  priority: "high" | "normal";
}> {
  const MAX_NORMAL_REQUESTS = 5;
  const MAX_PRIORITY_REQUESTS = 8;
  const WINDOW_MS = 1000;

  const now = Date.now();
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS;
  const key = `cloudbeds:${encryptedApiKey}:${windowStart}:${priority}`;

  const currentCount = await redis.incr(key);

  if (currentCount === 1) {
    await redis.expire(key, 1);
  }

  const maxForThisPriority =
    priority === "high" ? MAX_PRIORITY_REQUESTS : MAX_NORMAL_REQUESTS;
  const allowed = currentCount <= maxForThisPriority;
  const requestsRemaining = Math.max(0, maxForThisPriority - currentCount);
  const resetTime = windowStart + WINDOW_MS;

  if (!allowed) {
    await redis.decr(key);
  }

  return {
    allowed,
    requestsRemaining,
    resetTime,
    priority,
  };
}

const createCloudbedsClient = (encryptedApiKey: string) => {
  const apiKey = crypto.decrypt(encryptedApiKey) as string;

  const client = axios.create({
    baseURL: CLOUDBEDS_BASE_URL,
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  client.interceptors.request.use(async (config) => {
    const priority = config.priority ?? "normal";

    const waitForRateLimit = async (): Promise<void> => {
      const rateLimitResult = await checkCloudbedsRateLimit(
        encryptedApiKey,
        priority,
      );

      if (!rateLimitResult.allowed) {
        await waitMs(priority === "high" ? 100 : 500);
        return waitForRateLimit();
      }
    };

    await waitForRateLimit();
    return config;
  });

  client.interceptors.response.use(
    (
      response: AxiosResponse<
        { success: false; message: string } | { success: true; data: any },
        any
      >,
    ) => {
      if (response.data.success === false) {
        throw new Error(response.data.message || "Cloudbeds API error");
      }

      return {
        ...response,
        // Not all Cloudbeds responses send the same {data: {}, success: true} format, e.g. /userinfo, only try
        // to format the response if it is defined
        data: response.data.data ? response.data.data : response.data,
      };
    },
  );

  return client;
};

const exchangeCodeForToken = async (code: string) => {
  const formData = new FormData();
  formData.append("grant_type", "urn:ietf:params:oauth:grant-type:api-key");
  formData.append("client_id", env.NEXT_PUBLIC_CLOUDBEDS_CLIENT_ID);
  formData.append("client_secret", env.CLOUDBEDS_CLIENT_SECRET);
  formData.append("redirect_uri", REDIRECT_URI);
  formData.append("code", code);

  try {
    const response = await axios.post(
      `${CLOUDBEDS_BASE_URL}/access_token`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );

    return response.data.access_token;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `CloudBeds API error: ${error.response?.status} ${error.response?.statusText} - ${error.response?.data}`,
      );
    }
    throw error;
  }
};

const getPropertyDetails = async (encryptedApiKey: string) => {
  const client = createCloudbedsClient(encryptedApiKey);
  const { data: getHotelDetailsData } = await client.get<{
    propertyID: string;
    propertyName: string;
    propertyType: string;
    propertyDescription: string;
    propertyImage:
      | {
          thumb?: string;
          image?: string;
        }
      | {
          thumb?: string;
          image?: string;
        }[];
    propertyCurrency: {
      currencyCode: string;
      currencySymbol: string;
      currencyPosition: "before" | "after";
      currencyDecimalSeparator: string;
      currencyThousandSeparator: string;
    };
    propertyPrimaryLanguage: string;
    propertyPhone: string;
    propertyEmail: string;
    propertyAddress: {
      propertyCountry: string;
    };
  }>("/getHotelDetails");

  const { data: getHotelsData } = await client.get<
    {
      propertyID: string;
      organizationID: string;
      propertyName: string;
      propertyImage: string;
      propertyDescription: string;
      propertyTimezone: string;
      propertyCurrency: {
        currencyCode: string;
        currencySymbol: string;
        currencyPosition: "before" | "after";
      };
    }[]
  >("/getHotels");

  const ianaTimezone =
    getHotelsData[0]?.propertyTimezone || SYSTEM_IANA_TIMEZONE;

  const imageUrl = getHotelsData[0]?.propertyImage ?? null;

  const propertyData: Pick<
    Property,
    | "externalId"
    | "name"
    | "currencyCode"
    | "primaryLanguage"
    | "phone"
    | "country"
    | "imageUrl"
    | "ianaTimezone"
  > = {
    externalId: getHotelDetailsData.propertyID,
    name: getHotelDetailsData.propertyName,
    currencyCode: getHotelDetailsData.propertyCurrency.currencyCode,
    primaryLanguage: getHotelDetailsData.propertyPrimaryLanguage,
    phone: getHotelDetailsData.propertyPhone,
    country: getHotelDetailsData.propertyAddress.propertyCountry,
    imageUrl,
    ianaTimezone,
  };

  return propertyData;
};

export type GetItemCategoriesResponse = Awaited<
  ReturnType<typeof cloudbedsService.getItemCategories>
>;

const getItemCategories = async (encryptedApiKey: string) => {
  const { data } = await createCloudbedsClient(encryptedApiKey).get<
    {
      categoryID: string;
      categoryName: string;
      categoryCode: string;
      categoryColor: string;
    }[]
  >("/getItemCategories");

  const categories: Pick<ItemCategory, "externalId" | "name">[] = data.map(
    (d) => ({
      externalId: d.categoryID,
      name: d.categoryName,
    }),
  );

  return categories;
};

export type GetItemsResponse = Awaited<
  ReturnType<typeof cloudbedsService.getItems>
>;

const getItems = async (encryptedApiKey: string) => {
  const { data } = await createCloudbedsClient(encryptedApiKey).get<
    {
      itemID: string;
      itemType: string;
      sku: string;
      itemCode: string;
      name: string;
      categoryID: string | null;
      categoryName: string;
      description: string;
      price: number;
      stockInventory: boolean;
    }[]
  >("/getItems");

  const CB_ITEM_TYPE_MAP = {
    mealplan: ItemType.MEALPLAN,
    product: ItemType.PRODUCT,
    service: ItemType.SERVICE,
  };

  const items: (Pick<
    Item,
    "name" | "type" | "externalId" | "priceInSmallestUnit" | "isStocked"
  > & {
    externalCategoryId: string | null;
  })[] = data.map((d) => ({
    name: d.name,
    type: CB_ITEM_TYPE_MAP[d.itemType as keyof typeof CB_ITEM_TYPE_MAP],
    externalId: d.itemID,
    externalCategoryId: d.categoryID,
    priceInSmallestUnit: d.price * 100,
    isStocked: d.stockInventory,
  }));

  return items;
};

const getDashboard = async (date: string, encryptedApiKey: string) => {
  const { data } = await createCloudbedsClient(encryptedApiKey).get<{
    property_now: string; // e.g. "2025-07-21 05:08:52"
    timezone: string; // e.g. "Europe/London"
    gmt_offset_hours: number;
    roomsOccupied: number;
    percentageOccupied: number;
    arrivals: string;
    departures: string;
    inHouse: number;
    guestsInHouse: number;
    arrivalsConfirmed: number;
    departuresConfirmed: number;
    bookings: number;
    stayovers: number;
    cancellations: number;
    roomsBlocked: number;
    percentageBlocked: number;
    capacity: number;
  }>("/getDashboard", {
    params: {
      date,
    },
  });

  return data;
};

const getUserInfo = async (encryptedApiKey: string) => {
  const { data } = await createCloudbedsClient(encryptedApiKey).get<{
    user_id: string;
    first_name: string;
    last_name: string;
    email: string;
  }>("/userinfo");


  return data;
};

export const cloudbedsService = {
  exchangeCodeForToken,
  getPropertyDetails,
  getItemCategories,
  getItems,
  getDashboard,
  getUserInfo,
  createClient: createCloudbedsClient,
};
