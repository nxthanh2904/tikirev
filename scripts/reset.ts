import { createClient } from "@supabase/supabase-js";
import { execSync } from "child_process";
import { env } from "~/env";

const supabase = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_SECRET,
);

async function resetSupabase() {
  console.log("Dropping tables");
  execSync("prisma migrate reset -f");
  console.log("Pushing schema");
  execSync("prisma db push");

  console.log("Getting users");
  const { data: sbUsers } = await supabase.auth.admin.listUsers();

  console.log("Deleting users");
  await Promise.all(
    sbUsers.users.map(async (user) => supabase.auth.admin.deleteUser(user.id)),
  );
  console.log("Completed");
}

resetSupabase().catch(console.error);
