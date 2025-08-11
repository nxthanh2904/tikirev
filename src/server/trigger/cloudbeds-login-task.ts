import { metadata, task, wait } from "@trigger.dev/sdk";
import puppeteer from "puppeteer";
import {
  getLaunchOptions,
  getUserDataDirectory,
  saveUserDataDirToUserSession,
} from "../domains/cloudbeds/browser/browser-utils";
import { waitMs } from "~/shared/utils/wait-ms";
import { CloudbedsBrowserAuthUtils } from "../domains/cloudbeds/browser/cloudbeds-browser-auth-utils";

export const cloudbedsLoginTask = task({
  id: "cloudbeds-login-task",

  run: async ({
    userId,
    password,
    email,
  }: {
    userId: string;
    password: string;
    email: string;
  }) => {
    console.log(
      `[CloudbedsLogin] Starting login task for user: ${userId}, email: ${email}`,
    );

    try {
      // Set initial status
      metadata.set("statusMessage", "Opening browser...");

      const launchOptions = getLaunchOptions(userId);
      console.log(
        `[CloudbedsLogin] Launching browser with options:`,
        launchOptions,
      );
      const browser = await puppeteer.launch(launchOptions);
      const page = await browser.newPage();

      const cloudbedsBrowserAuthUtils = new CloudbedsBrowserAuthUtils(page);

      // Navigate to Cloudbeds sign in and enter credentials
      metadata.set("statusMessage", "Loading Cloudbeds login page...");
      await cloudbedsBrowserAuthUtils.navigateToSignInPage();
      await cloudbedsBrowserAuthUtils.enterSignInCredentials(email, password);

      // Sign in and wait for response
      metadata.set("statusMessage", "Signing in...");
      await cloudbedsBrowserAuthUtils.clickSignInButton();
      await waitMs(1000);

      // Check for sign-in errors
      const signInError = await cloudbedsBrowserAuthUtils.getSignInError();
      if (signInError) {
        console.log(`[CloudbedsLogin] Sign-in error detected: ${signInError}`);
        await browser.close();
        throw new Error(signInError);
      }

      // Determine MFA type and initialize if needed
      const codeLocation = await cloudbedsBrowserAuthUtils.getMFACodeLocation();
      if (!codeLocation) {
        console.log(`[CloudbedsLogin] Unable to determine MFA type`);
        await browser.close();
        throw new Error("UNSUPPORTED_MFA");
      }

      // Initialize MFA based on type
      if (codeLocation === "email") {
        await cloudbedsBrowserAuthUtils.initializeEmailMFA();
      } else if (codeLocation === "okta") {
        await cloudbedsBrowserAuthUtils.openOktaMFAInput();
      }
      // For Google Authenticator, no initialization needed

      // Set the metadata for the client
      console.log(
        `[CloudbedsLogin] Setting metadata - codeLocation: ${codeLocation}`,
      );
      metadata.set("codeLocation", codeLocation);
      metadata.set("statusMessage", "Waiting for authentication code...");

      // Start the retry loop for auth codes
      const retryStartTime = Date.now();
      const maxRetryTime = 5 * 60 * 1000; // 5 minutes
      let attemptCount = 0;

      while (Date.now() - retryStartTime < maxRetryTime) {
        attemptCount++;
        console.log(`[CloudbedsLogin] Starting auth attempt ${attemptCount}`);

        // Create wait token for this attempt
        console.log(
          `[CloudbedsLogin] Creating wait token for attempt ${attemptCount}`,
        );
        const token = await wait.createToken({
          timeout: "10m",
        });
        console.log(`[CloudbedsLogin] Wait token created: ${token.id}`);

        // Set metadata with current wait token and any error from previous attempts
        metadata.set("waitTokenId", token.id);
        if (attemptCount > 1) {
          metadata.set("error", true);
          metadata.set("errorType", "invalid-code");
        } else {
          metadata.set("error", false);
        }

        console.log(`[CloudbedsLogin] Waiting for user to enter auth code...`);

        const { authCode } = (await wait.forToken(token.id).unwrap()) as {
          authCode: string;
        };
        console.log(
          `[CloudbedsLogin] Received auth code from user: ${authCode}`,
        );

        // Update status message
        metadata.set("statusMessage", "Verifying authentication code...");

        // Enter MFA code and submit
        await cloudbedsBrowserAuthUtils.enterMFACode(authCode);
        await cloudbedsBrowserAuthUtils.clickMFASubmitButton(codeLocation);
        await waitMs(3000);

        // Check for MFA input errors
        const mfaError = await cloudbedsBrowserAuthUtils.getMFAInputError();
        if (mfaError === "INVALID_CODE") {
          console.log(`[CloudbedsLogin] Invalid code error detected`);
          metadata.set(
            "statusMessage",
            "Invalid code. Waiting for new code...",
          );
          continue;
        }

        // Check if authentication was successful
        if (await cloudbedsBrowserAuthUtils.isAuthenticationSuccessful()) {
          console.log(
            `[CloudbedsLogin] Authentication successful - already redirected`,
          );
          metadata.set(
            "statusMessage",
            "Authentication successful! Setting up session...",
          );
          metadata.set("error", false);
          break;
        }

        // Wait for navigation after successful verification
        const navigationSuccessful =
          await cloudbedsBrowserAuthUtils.waitForAuthenticationNavigation();
        if (navigationSuccessful) {
          console.log(
            `[CloudbedsLogin] Navigation successful after verification`,
          );
          metadata.set(
            "statusMessage",
            "Authentication successful! Setting up session...",
          );
          metadata.set("error", false);
          break;
        }

        // If we get here, assume the code was invalid and continue retrying
        console.log(`[CloudbedsLogin] MFA verification failed, retrying...`);
        metadata.set("statusMessage", "Invalid code. Waiting for new code...");
      }

      // Check if we've exceeded the retry time
      if (Date.now() - retryStartTime >= maxRetryTime) {
        console.log(
          `[CloudbedsLogin] Retry time exceeded (5 minutes), failing task`,
        );
        await browser.close();
        throw new Error("AUTH_TIMEOUT");
      }

      // Wait for complete redirect and loading
      await cloudbedsBrowserAuthUtils.waitForCompleteRedirect();
      await cloudbedsBrowserAuthUtils.waitForAppLoadingComplete();

      // Close browser FIRST
      console.log(`[CloudbedsLogin] Closing browser`);
      await browser.close();

      // Give Chrome time to finish writing all data
      await waitMs(500);

      // THEN save the session data
      console.log(`[CloudbedsLogin] Saving session to database`);
      metadata.set("statusMessage", "Saving session...");
      await saveUserDataDirToUserSession(userId);
      console.log(`[CloudbedsLogin] Session saved successfully`);
      metadata.set("statusMessage", "Login complete!");

      console.log(`[CloudbedsLogin] Task completed successfully`);
    } catch (error) {
      console.error(`[CloudbedsLogin] Task failed with error:`, error);
      throw error;
    }
  },
});
