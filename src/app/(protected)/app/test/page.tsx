"use client";

import { Button } from "~/app/_components/ui/button";
import { PageContainer } from "../_components/page-container";
import { clientApi } from "~/app/_lib/trpc";

export default function Page() {
  const handle = clientApi.user.test.useMutation();
  return (
    <PageContainer title="Test">
      <div>
        <Button
          onClick={() => {
            handle.mutate();
          }}
        >
          click
        </Button>
      </div>
    </PageContainer>
  );
}
