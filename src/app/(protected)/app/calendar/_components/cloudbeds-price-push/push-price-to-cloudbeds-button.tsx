"use client";

import { useState } from "react";
import { Button } from "~/app/_components/ui/button";
import { Dialog } from "~/app/_components/ui/dialog";

import { clientApi } from "~/app/_lib/trpc";
import { CloudbedsLoginStepContent } from "./cloudbeds-login-step-content";
import { ConfigureCloudbedsPushStepContent } from "./configure-cloudbeds-push-step-content";

export const PushPriceToCloudbedsButton = () => {
  const [isPricePushModalOpen, setIsPricePushModalOpen] = useState(false);

  const {
    data: cloudbedsSessionStatus,
    isLoading: isLoadingCloudbedsSessionStatus,
  } = clientApi.cloudbeds.getCloudbedsSessionStatus.useQuery();

  const pricePushModalStep = cloudbedsSessionStatus?.hasActiveSession
    ? "configure"
    : "auth";

  return (
    <>
      {isPricePushModalOpen && (
        <Dialog
          open={isPricePushModalOpen}
          onOpenChange={setIsPricePushModalOpen}
        >
          {cloudbedsSessionStatus && (
            <>
              {pricePushModalStep === "auth" && (
                <CloudbedsLoginStepContent
                  cloudbedsEmail={cloudbedsSessionStatus.cloudbedsEmail}
                  closeModal={() => setIsPricePushModalOpen(false)}
                />
              )}
              {pricePushModalStep === "configure" && (
                <ConfigureCloudbedsPushStepContent
                  cachedAddons={cloudbedsSessionStatus.cachedAddons}
                  closeModal={() => setIsPricePushModalOpen(false)}
                  activeItemsForProperty={
                    cloudbedsSessionStatus.activeItemsForProperty
                  }
                />
              )}
            </>
          )}
        </Dialog>
      )}
      {isLoadingCloudbedsSessionStatus ? (
        <Button.Skeleton />
      ) : (
        <Button
          onClick={() => {
            setIsPricePushModalOpen(true);
          }}
        >
          Push to Cloudbeds
        </Button>
      )}
    </>
  );
};