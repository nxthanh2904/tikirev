"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmationModal } from "~/app/_components/confirmation-modal";
import { Button } from "~/app/_components/ui/button";
import { useGeneralToast } from "~/app/_hooks/use-general-toast";
import { createSupabaseBrowserClient } from "~/app/_lib/supabase";
import { clientApi } from "~/app/_lib/trpc";
import { waitMs } from "~/shared/utils/wait-ms";

export const DeleteAccountButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const router = useRouter();
  const { toast } = useGeneralToast();
  const { mutateAsync: deleteAccount } =
    clientApi.user.deleteAccount.useMutation({
      onError() {
        toast("error");
      },
    });

  return (
    <>
      <ConfirmationModal
        isOpen={isModalOpen}
        setIsOpen={setIsModalOpen}
        actionButton={{
          onConfirm: async () => {
            await deleteAccount();
            toast("success-redirect", {
              description:
                "Your account has been deleted, thank you for trying our service",
            });
            await createSupabaseBrowserClient().auth.signOut();
            router.push("/");
            await waitMs(Infinity);
          },
          title: "Delete account",
          variant: "destructive",
        }}
        description="Are you sure you want to delete your account? This action is irreversible."
      />
      <Button variant={"destructive"} onClick={() => setIsModalOpen(true)}>
        Delete account
      </Button>
    </>
  );
};
