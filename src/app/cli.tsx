"use client";

import type { User } from "@supabase/supabase-js";
import { Button } from "./_components/ui/button";
import { createSupabaseBrowserClient } from "./_lib/supabase";
import { useEffect, useState } from "react";

export default function Cli() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    (async () => {
      const us = await createSupabaseBrowserClient().auth.getUser();
      setUser(us.data.user);
    })();
  }, []);

  console.log(user?.app_metadata);
  console.log(user?.user_metadata);
  return (
    <div>
      <p>from client - {user?.email}</p>
      <p>meta- {user?.app_metadata.isAccountActive}</p>
    </div>
  );
}
