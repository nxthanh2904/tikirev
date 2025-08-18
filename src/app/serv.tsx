import { createSupabaseServerUserClient } from "~/server/lib/supabase";

export default async function Serv() {
  const client = await createSupabaseServerUserClient();
  const user = await client.auth.getUser();
  console.log("metadata", user.data.user?.app_metadata);
  return <div> from server - {user.data.user?.email}</div>;
}
