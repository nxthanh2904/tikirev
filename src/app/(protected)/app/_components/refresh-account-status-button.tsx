"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSessionStore } from "~/app/_components/session-provider";
import { Button } from "~/app/_components/ui/button";
import { useGeneralToast } from "~/app/_hooks/use-general-toast";
import { createSupabaseBrowserClient } from "~/app/_lib/supabase";
import { clientApi } from "~/app/_lib/trpc";

export const RefreshAccountStatusButton = () => {
  const { toast } = useGeneralToast();
  const router = useRouter();
  const [isRefreshingSupabase, setIsRefreshingSupabase] = useState(false);
  const {
    refetch: refetchMe,
    data: me,
    isFetching: isFetchingMe,
  } = clientApi.user.me.useQuery(undefined, {
    enabled: false,
  });

  useEffect(() => {
    if (isRefreshingSupabase) return;
    if (!me?.isAccountActive) return;

    toast("success", {
      title: "Account activated",
      description:
        "Your account has been activated, please wait whilst we reload the page",
    });

    setTimeout(() => {
      router.refresh();
    }, 200);
  }, [me, isRefreshingSupabase]);

  const onRefreshClick = async () => {
    setIsRefreshingSupabase(true);
    refetchMe();

    try {
      await createSupabaseBrowserClient().auth.refreshSession();
    } catch (error) {}

    setIsRefreshingSupabase(false);
  };

  return (
    <Button
      onClick={onRefreshClick}
      isLoading={isRefreshingSupabase || isFetchingMe || me?.isAccountActive}
    >
      Refresh account status
    </Button>
  );
};
