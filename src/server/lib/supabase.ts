import { env } from "~/env";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { createClient, type User as SupabaseUser } from "@supabase/supabase-js";
import { db } from "./db";

export const createSupabaseServerAdminClient = () =>
  createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_SECRET);

export async function createSupabaseServerUserClient() {
  const cookieStore = await cookies();

  return createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    },
  );
}

export const getSession = cache(async (): Promise<SupabaseUser | null> => {
  const supabase = await createSupabaseServerUserClient();
  const {
    data: { user: session },
    error,
  } = await supabase.auth.getUser();

  if (error || !session) {
    return null;
  }

  return session;
});

export const getUser = cache(async () => {
  const session = await getSession();

  if (!session?.id) return null;

  const user = db.user.findUnique({
    where: {
      externalId: session.id,
    },
  });

  return user;
});
