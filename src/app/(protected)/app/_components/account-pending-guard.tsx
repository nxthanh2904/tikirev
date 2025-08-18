import { type PropsWithChildren } from "react";
import { Body, Heading, Subtitle, Title } from "~/app/_components/typography";
import { Button } from "~/app/_components/ui/button";
import { getSession } from "~/server/lib/supabase";
import { RefreshAccountStatusButton } from "./refresh-account-status-button";

export const AccountPendingGuard = async ({
  children,
}: PropsWithChildren<{}>) => {
  const session = await getSession();
  const { isAccountActive } = session?.app_metadata ?? {};

  if (isAccountActive) return children;

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div className="max-w-screen-sm text-left">
        <Subtitle>Account pending </Subtitle>
        <Body className="mt-3 mb-9">
          To ensure users have a smooth onboarding experience, we require users
          to be onboarded by one of our team members, please email us at
          jose@tikirev.com to set this up
        </Body>

        <RefreshAccountStatusButton />
      </div>
    </div>
  );
};
