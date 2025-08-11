import { Button } from "./_components/ui/button";
import { createSupabaseBrowserClient } from "./_lib/supabase";
import { useEffect } from "react";
import Serv from "./serv";
import Cli from "./cli";
import Link from "next/link";
import { getSession } from "~/server/lib/supabase";
import { LoadingModal } from "./_components/loading-modal";
import {
  Check,
  CheckCheck,
  CheckCircle,
  CheckCircle2,
  CheckLine,
  CheckSquare,
  CheckSquare2,
} from "lucide-react";

export default async function Home() {
  const session = await getSession();
  return (
    <div>
      <LoadingModal
        icon={Check}
        iconClassName="text-emerald-500"
        isLoading={true}
        message="Hi there"
      />
      <Link href={session ? "/connect-pms" : "/auth"}>
        <Button>Sign in</Button>
      </Link>
      <Cli />
      <Serv />
    </div>
  );
}
