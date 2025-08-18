import { Body, Heading, Subtitle } from "~/app/_components/typography";
import { DeleteAccountButton } from "./_components/delete-account-button";
import { getUser } from "~/server/lib/supabase";
import { PageContainer } from "../_components/page-container";

export default async function Page() {
  const user = await getUser();
  console.log(user);
  return (
    <div>
      <PageContainer title="Settings">
        <div className="space-y-2">
          <Subtitle>Danger zone</Subtitle>
          <div>
            <DeleteAccountButton />
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
