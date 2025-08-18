"use client";

import { Check } from "lucide-react";
import { redirect, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LoadingModal } from "~/app/_components/loading-modal";
import { useSessionStore } from "~/app/_components/session-provider";
import { Button } from "~/app/_components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/app/_components/ui/card";
import { useGeneralToast } from "~/app/_hooks/use-general-toast";
import { env } from "~/env";
import { clientApi } from "~/app/_lib/trpc";

const redirectUri = env.NEXT_PUBLIC_DOMAIN + "/exchange-tokens";
const cloudbedsUrl = `https://hotels.cloudbeds.com/api/v1.2/oauth?client_id=tikirev_FixUCO1z40ImeNRbDpJPSMj9&redirect_uri=${decodeURIComponent(redirectUri)}&response_type=code&scope=read%3Aadjustment+write%3Aadjustment+delete%3Aadjustment+read%3AappPropertySettings+write%3AappPropertySettings+delete%3AappPropertySettings+read%3AdoorLockKey+write%3AdoorLockKey+delete%3AdoorLockKey+read%3Aitem+write%3Aitem+delete%3Aitem+read%3Aroomblock+write%3Aroomblock+delete%3Aroomblock+read%3AallotmentBlock+write%3AallotmentBlock+read%3Acommunication+write%3Acommunication+read%3Acurrency+read%3AcustomFields+write%3AcustomFields+read%3Adashboard+read%3AdataInsightsFinancialTransactions+read%3AdataInsightsGuests+read%3AdataInsightsInvoices+read%3AdataInsightsOccupancy+read%3AdataInsightsPayments+read%3AdataInsightsReservations+read%3AexternalOffer+write%3AexternalOffer+read%3Agroup+write%3Agroup+read%3Aguest+write%3Aguest+read%3Ahotel+write%3Ahotel+read%3AhouseAccount+write%3AhouseAccount+read%3Ahousekeeping+write%3Ahousekeeping+read%3AnightAudit+read%3Apackage+read%3Apayment+write%3Apayment+read%3Arate+write%3Arate+read%3Areservation+write%3Areservation+read%3Aroom+write%3Aroom+read%3AtaxesAndFees+read%3Auser+write%3AappError`;

export default function ConnectPmsPage() {
  const [isNavigatingToCloudbeds, setIsNavigatingToCloudbeds] = useState(false);
  const [
    isConnectCloudbedsButtonDisabled,
    setIsConnectCloudbedsButtonDisabled,
  ] = useState(true);
  const { session } = useSessionStore();
  const searchParams = useSearchParams();
  const code = searchParams.get("authCode");
  const router = useRouter();
  const { data: me, isLoading: isMeLoading } = clientApi.user.me.useQuery();
  const hasEncryptedKey = !!me?.encryptedCloudbedsApiKey;

  useEffect(() => {
    if (hasEncryptedKey) {
      // TODO: Temporary so that property details refresh during dev
      // router.push("/app/dashboard");
    }
  }, [hasEncryptedKey]);

  const { toast } = useGeneralToast();
  const {
    mutate: connectCloudbeds,
    isPending: isConnectingCloudbeds,
    isSuccess: didConnectToCloudbeds,
  } = clientApi.user.connectCloudbeds.useMutation({
    onSuccess() {
      router.push("/app/dashboard");
    },
    onError() {
      toast("error");
    },
    onSettled() {
      setIsNavigatingToCloudbeds(false);
      setIsConnectCloudbedsButtonDisabled(false);
    },
  });

  useEffect(() => {
    if (code) {
      setIsNavigatingToCloudbeds(true);
      connectCloudbeds({ code });
    } else {
      setIsConnectCloudbedsButtonDisabled(false);
    }
  }, [code]);

  const handleConnectCloudbeds = () => {
    setIsNavigatingToCloudbeds(true);
    redirect(cloudbedsUrl);
  };

  const isLoadingModalOpen = isConnectingCloudbeds || didConnectToCloudbeds;

  return (
    <>
      <LoadingModal
        isLoading={isLoadingModalOpen}
        message={
          didConnectToCloudbeds
            ? "Success! We are redirecting you"
            : "We are connecting your PMS to TikiRev and importing your property details"
        }
        icon={didConnectToCloudbeds ? Check : undefined}
        iconClassName={didConnectToCloudbeds ? "text-emerald-500" : undefined}
      />
      <div className="bg-background flex min-h-screen w-full items-center justify-center p-4">
        <Card className="w-full max-w-[400px]">
          <CardHeader>
            <CardTitle className="text-center text-2xl">
              Connect your PMS
            </CardTitle>
            <CardDescription className="text-centeqr">
              Connect your property management system to start using TikiRev
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <Button
                isLoading={
                  !isLoadingModalOpen &&
                  (isNavigatingToCloudbeds || isMeLoading || hasEncryptedKey)
                }
                onClick={handleConnectCloudbeds}
                className="w-full"
                disabled={isConnectCloudbedsButtonDisabled}
              >
                Connect CloudBeds
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
