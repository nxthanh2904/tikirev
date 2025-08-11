import type { Page } from "puppeteer";
import { waitMs } from "~/shared/utils/wait-ms";


export class CloudbedsBrowserUtils {
  constructor(protected page: Page) {}

  public async waitForAppLoadingComplete(): Promise<void> {
    console.log(
      `[CloudbedsBrowser] Waiting for loading indicator to disappear`,
    );

    const loadingStartTime = Date.now();
    const maxLoadingWaitTime = 120000; // 2 minutes max for loading

    while (Date.now() - loadingStartTime < maxLoadingWaitTime) {
      const loadingIndicator = await this.page.$("#appLoadIndicator");
      if (!loadingIndicator) {
        console.log(`[CloudbedsBrowser] Loading indicator disappeared`);
        await waitMs(5000); // Wait 5 more seconds
        break;
      }
      // Wait 1 second before checking again
      await waitMs(1000);
    }

    console.log(`[CloudbedsBrowser] Loading complete`);
  }
}

