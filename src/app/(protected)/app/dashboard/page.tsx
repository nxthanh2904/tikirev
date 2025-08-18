import { getUser } from "~/server/lib/supabase";
import { PageContainer } from "../_components/page-container";

export default async function DashboardPage() {
  const user = await getUser();

  return (
    <PageContainer title="Dashboard">
      <div>{user?.email}</div>
    </PageContainer>
  );
}
