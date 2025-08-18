import { metadata, task, wait } from "@trigger.dev/sdk";
import puppeteer from "puppeteer";
import {
  getLaunchOptions,
  getUserDataDirectory,
  loadSessionIntoMemory,
  saveUserDataDirToUserSession,
} from "../domains/cloudbeds/browser/browser-utils";
import { db } from "../lib/db";
import { getActiveBrowserSession } from "../domains/cloudbeds/service/get-active-browser-session";
import { waitMs } from "~/shared/utils/wait-ms";
import {
  CloudbedsBrowserAddonUtils,
  type Addon,
} from "../domains/cloudbeds/browser/cloudbeds-browser-addon-utils";

export const loadCloudbedsAddonsTask = task({
  id: "load-cloudbeds-addons-task",

  run: async ({ userId }: { userId: string }) => {
    metadata.set("statusMessage", "Getting property");

    const property = await db.property.findUniqueOrThrow({
      where: { userId },
      select: { id: true, externalId: true },
    });
    const propertyId = property.externalId;

    console.log(
      `[CloudbedsAddons] Starting addon loading task for user: ${userId}`,
    );

    try {
      metadata.set("statusMessage", "Getting session");
      const session = await getActiveBrowserSession(userId);

      if (!session) throw new Error("NO_SESSION");

      await loadSessionIntoMemory(userId, session.sessionData);

      metadata.set("statusMessage", "Session loaded");

      const launchOptions = getLaunchOptions(userId);
      console.log(
        `[CloudbedsAddons] Launching browser with options:`,
        launchOptions,
      );
      const browser = await puppeteer.launch(launchOptions);
      const page = await browser.newPage();

      const cloudbedsBrowserAddonUtils = new CloudbedsBrowserAddonUtils(page);

      // Navigate to addon page
      metadata.set("statusMessage", "Navigating to addon page");

      // TODO: Make propertyId configurable instead of hardcoded

      await cloudbedsBrowserAddonUtils.navigateToAddonsPage(propertyId);
      await cloudbedsBrowserAddonUtils.waitForAppLoadingComplete();

      // Wait for addons table to load
      await cloudbedsBrowserAddonUtils.waitForAddonsTable();

      metadata.set("statusMessage", "Extracting addons");
      // Extract addons data from the table
      const addons = await cloudbedsBrowserAddonUtils.extractAddonsData();

      console.log("Extracted addons:", addons);

      metadata.set("statusMessage", "Saving session");

      await browser.close();

      await waitMs(1000);
      // Save session data after successful operation
      await saveUserDataDirToUserSession(userId);

      // Get the user's property
      const property = await db.property.findUniqueOrThrow({
        where: { userId },
        select: { id: true },
      });

      metadata.set("statusMessage", "Saving addons");

      // TODO: this is the type of thing we would ideally do in another job queue
      await db.addonCache.upsert({
        where: {
          propertyId: property.id,
        },
        create: {
          propertyId: property.id,
          addons,
        },
        update: {
          addons,
        },
      });

      metadata.set("statusMessage", null);

      console.log(`[CloudbedsAddons] Task completed successfully`);
      return addons;
    } catch (error) {
      console.error(`[CloudbedsAddons] Task failed with error:`, error);
      throw error;
    }
  },
});
