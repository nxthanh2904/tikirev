import { waitMs } from "~/shared/utils/wait-ms";
import { CloudbedsBrowserUtils } from "./cloudbeds-browser-utils";

type MFACodeLocation = "email" | "google" | "okta";

type SignInError =
  | "INCORRECT_PASSWORD"
  | "ACCOUNT_LOCKED"
  | "MFA_NOT_SETUP"
  | "UNSUPPORTED_MFA"
  | null;

type MFAInputError = "INVALID_CODE" | null;

export class CloudbedsBrowserAuthUtils extends CloudbedsBrowserUtils {
  public async navigateToSignInPage() {
    console.log(`[CloudbedsBrowser] Navigating to Cloudbeds sign-in page`);
    await this.page.goto("https://signin.cloudbeds.com/", {
      waitUntil: "networkidle2",
    });
    console.log(`[CloudbedsBrowser] Successfully loaded sign-in page`);
  }

  public async enterSignInCredentials(email: string, password: string) {
    console.log(`[CloudbedsBrowser] Entering credentials for email: ${email}`);

    // Wait for and fill email
    await this.page.waitForSelector("#idp-discovery-username", {
      timeout: 10000,
    });
    await this.page.type("#idp-discovery-username", email);
    console.log(`[CloudbedsBrowser] Email entered successfully`);

    // Click Next button
    await this.page.click("#idp-discovery-submit");
    console.log(`[CloudbedsBrowser] Next button clicked`);

    // Wait for password field and fill it
    await this.page.waitForSelector("#okta-signin-password", {
      timeout: 10000,
    });
    await this.page.type("#okta-signin-password", password);
    console.log(`[CloudbedsBrowser] Password entered successfully`);
  }

  public async clickSignInButton() {
    console.log(`[CloudbedsBrowser] Clicking Sign In button`);
    await this.page.click("#okta-signin-submit");
    console.log(`[CloudbedsBrowser] Sign In button clicked`);
  }

  public async getMFACodeLocation(): Promise<MFACodeLocation | null> {
    const currentUrl = this.page.url();
    console.log(
      `[CloudbedsBrowser] Determining MFA type from URL: ${currentUrl}`,
    );

    if (currentUrl.includes("signin/verify/okta/email")) {
      console.log(`[CloudbedsBrowser] Email MFA detected`);
      return "email";
    } else if (
      currentUrl.includes("signin/verify/google/token%3Asoftware%3Atotp")
    ) {
      console.log(`[CloudbedsBrowser] Google Authenticator MFA detected`);
      return "google";
    } else if (currentUrl.includes("signin/verify/okta/push")) {
      console.log(`[CloudbedsBrowser] Okta push MFA detected`);
      return "okta";
    }

    console.log(`[CloudbedsBrowser] MFA type not detected`);
    return null;
  }
  public async getSignInError(): Promise<SignInError> {
    const currentUrl = this.page.url();
    console.log(`[CloudbedsBrowser] Checking for errors at URL: ${currentUrl}`);

    // Check for password error
    const passwordError = await this.page.$(
      '.o-form-error-container.o-form-has-errors[data-se="o-form-error-container"]',
    );
    if (passwordError) {
      console.log(`[CloudbedsBrowser] Password error detected`);
      return "INCORRECT_PASSWORD";
    }

    // Check for account locked state
    if (currentUrl.includes("signin/unlock")) {
      console.log(`[CloudbedsBrowser] Account locked detected`);
      return "ACCOUNT_LOCKED";
    }

    // Check if MFA is not set up
    if (currentUrl.includes("signin/enroll")) {
      console.log(`[CloudbedsBrowser] MFA not set up detected`);
      return "MFA_NOT_SETUP";
    }

    // Check if MFA type is unsupported
    const mfaLocation = await this.getMFACodeLocation();
    if (mfaLocation === null) {
      console.log(`[CloudbedsBrowser] Unsupported MFA type detected`);
      return "UNSUPPORTED_MFA";
    }

    console.log(`[CloudbedsBrowser] No sign-in errors found`);
    return null;
  }

  public async initializeEmailMFA() {
    console.log(`[CloudbedsBrowser] Initializing email MFA`);
    await this.page.waitForSelector(
      'form[data-se="factor-email"] input[type="submit"]',
      { timeout: 10000 },
    );
    await this.page.click('form[data-se="factor-email"] input[type="submit"]');

    // Wait for the code to be sent
    await waitMs(2000);
    console.log(`[CloudbedsBrowser] Email MFA initialized`);
  }

  public async openOktaMFAInput() {
    console.log(`[CloudbedsBrowser] Opening Okta MFA manual input`);
    await this.page.waitForSelector('a[data-se="inline-totp-add"]', {
      timeout: 10000,
    });
    await this.page.click('a[data-se="inline-totp-add"]');

    // Wait for the input field to appear
    await this.page.waitForSelector('input[name="answer"]', { timeout: 10000 });
    console.log(`[CloudbedsBrowser] Okta MFA input field opened`);
  }

  public async enterMFACode(code: string) {
    console.log(`[CloudbedsBrowser] Entering MFA code`);

    await this.page.waitForSelector('input[name="answer"]', { timeout: 10000 });

    // Clear the field first
    await this.page.evaluate(() => {
      const input = document.querySelector(
        'input[name="answer"]',
      ) as HTMLInputElement;
      if (input) {
        input.value = "";
        input.focus();
      }
    });

    await this.page.type('input[name="answer"]', code);
    console.log(`[CloudbedsBrowser] MFA code entered successfully`);
  }

  public async clickMFASubmitButton(codeLocation: MFACodeLocation) {
    console.log(
      `[CloudbedsBrowser] Clicking MFA submit button for ${codeLocation}`,
    );

    if (codeLocation === "okta") {
      // For Okta, use the inline verify link
      await this.page.waitForSelector('a[data-se="inline-totp-verify"]', {
        timeout: 10000,
      });
      const verifyButton = await this.page.$('a[data-se="inline-totp-verify"]');
      if (verifyButton) {
        await verifyButton.click();
      }
    } else {
      // For email and Google Authenticator, use the submit button
      await this.page.waitForSelector(
        'input[type="submit"][data-type="save"]',
        {
          timeout: 10000,
        },
      );
      const verifyButton = await this.page.$(
        'input[type="submit"][data-type="save"]',
      );
      if (verifyButton) {
        await verifyButton.click();
      }
    }

    console.log(`[CloudbedsBrowser] MFA submit button clicked`);
  }
  public async getMFAInputError(): Promise<MFAInputError> {
    console.log(`[CloudbedsBrowser] Checking for MFA input errors`);

    try {
      const errorMessage = await this.page.$(
        '.okta-form-infobox-error[role="alert"]',
      );
      if (errorMessage) {
        console.log(`[CloudbedsBrowser] Invalid MFA code error detected`);
        return "INVALID_CODE";
      }
    } catch (error) {
      // If we can't check for error messages, the page probably navigated (success!)
      console.log(
        `[CloudbedsBrowser] Cannot check for error messages - likely successful navigation`,
      );
    }

    console.log(`[CloudbedsBrowser] No MFA input errors found`);
    return null;
  }

  public async isAuthenticationSuccessful(): Promise<boolean> {
    const currentUrl = this.page.url();
    console.log(
      `[CloudbedsBrowser] Checking authentication success at URL: ${currentUrl}`,
    );

    const isSuccessful = currentUrl.includes("hotels.cloudbeds.com");
    if (isSuccessful) {
      console.log(
        `[CloudbedsBrowser] Authentication successful - redirected to hotels.cloudbeds.com`,
      );
    }

    return isSuccessful;
  }

  public async waitForAuthenticationNavigation(): Promise<boolean> {
    const currentUrl = this.page.url();

    if (currentUrl.includes("signin/verify")) {
      console.log(
        `[CloudbedsBrowser] Waiting for navigation after successful verification`,
      );

      try {
        await this.page.waitForNavigation({
          waitUntil: "networkidle2",
          timeout: 27000,
        });
        console.log(
          `[CloudbedsBrowser] Navigation successful after verification`,
        );
        return true;
      } catch (error) {
        console.log(
          `[CloudbedsBrowser] Navigation timeout, checking final state`,
        );

        // Check if we ended up at the right place despite timeout
        const finalUrl = this.page.url();
        if (finalUrl.includes("hotels.cloudbeds.com")) {
          console.log(
            `[CloudbedsBrowser] Authentication successful despite navigation timeout`,
          );
          return true;
        }

        return false;
      }
    }

    return true; // Already navigated
  }

  public async waitForCompleteRedirect() {
    console.log(
      `[CloudbedsBrowser] Waiting for redirect to hotels.cloudbeds.com`,
    );

    let redirected = false;
    const maxWaitTime = 60000; // 60 seconds max
    const startTime = Date.now();

    while (!redirected && Date.now() - startTime < maxWaitTime) {
      const currentUrl = this.page.url();
      if (currentUrl.includes("hotels.cloudbeds.com/connect/")) {
        console.log(
          `[CloudbedsBrowser] Successfully redirected to hotels.cloudbeds.com`,
        );
        redirected = true;
        break;
      }
      // Wait 1 second before checking again
      await waitMs(1000);
    }

    if (!redirected) {
      throw new Error(
        "Did not redirect to hotels.cloudbeds.com within 60 seconds",
      );
    }
  }
}
