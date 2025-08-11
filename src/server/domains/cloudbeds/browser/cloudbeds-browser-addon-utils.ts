import { waitMs } from "~/shared/utils/wait-ms";
import { CloudbedsBrowserUtils } from "./cloudbeds-browser-utils";

export type Addon = {
  status: "enabled" | "disabled";
  addonName: string;
  item: string;
};

export class CloudbedsBrowserAddonUtils extends CloudbedsBrowserUtils {
  /**
   * Navigate to the Cloudbeds addons management page
   */
  public async navigateToAddonsPage(propertyId: string): Promise<void> {
    const addonsUrl = `https://hotels.cloudbeds.com/connect/${propertyId}#/manage/products/addons`;
    console.log(`[CloudbedsBrowser] Navigating to addons page: ${addonsUrl}`);
    
    await this.page.goto(addonsUrl, {
      waitUntil: "networkidle2",
    });
    
    console.log(`[CloudbedsBrowser] Successfully loaded addons page`);
  }

  /**
   * Wait for the addons table to be loaded and populated
   */
  public async waitForAddonsTable(): Promise<void> {
    console.log(`[CloudbedsBrowser] Waiting for addons table to load`);
    
    await this.page.waitForSelector("#addons_list tbody tr:not(.empty)", {
      visible: true,
      timeout: 30000,
    });
    
    console.log(`[CloudbedsBrowser] Addons table loaded successfully`);
  }

  /**
   * Extract addons data from the current page
   */
  public async extractAddonsData(): Promise<Addon[]> {
    console.log(`[CloudbedsBrowser] Extracting addons data`);
    
    const addons: Addon[] = await this.page.evaluate(() => {
      const tableRows = document.querySelectorAll(
        "#addons_list tbody tr.rows_group",
      );
      const results: Array<{
        status: "enabled" | "disabled";
        addonName: string;
        item: string;
      }> = [];

      tableRows.forEach((row) => {
        // Extract status from the bootstrap switch checkbox
        const statusCheckbox = row.querySelector(
          ".active_inactive",
        ) as HTMLInputElement;
        const status = statusCheckbox?.checked ? "enabled" : "disabled";

        // Extract item name from the item_selected column
        const itemCell = row.querySelector(".item_selected");
        const item = itemCell?.textContent?.trim() || "";

        // Extract addon name from the addon_name column
        const addonNameCell = row.querySelector(".addon_name");
        const addonName = addonNameCell?.textContent?.trim() || "";

        if (item && addonName) {
          results.push({
            status,
            addonName,
            item,
          });
        }
      });

      return results;
    });

    console.log(`[CloudbedsBrowser] Extracted ${addons.length} addons`);
    return addons;
  }

  /**
   * Complete addon extraction flow
   */
  public async loadAddonsData(propertyId: string): Promise<Addon[]> {
    await this.navigateToAddonsPage(propertyId);
    await this.waitForAppLoadingComplete();
    await this.waitForAddonsTable();
    return await this.extractAddonsData();
  }
}
