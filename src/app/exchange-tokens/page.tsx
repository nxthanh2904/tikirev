import { redirect } from "next/navigation";

/**
 * This page exists purely to rename the auth query parameters returned by cloudbeds which clash
 * with Supabase
 *
 * It is excluded from the middleware
 */

export default async function ExchangeTokensPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  const code = params.code;
  const state = params.state;

  redirect(`/connect-pms?authCode=${code}&authState=${state}`);
}
