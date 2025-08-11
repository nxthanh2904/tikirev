"use client";
import { useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { createSupabaseBrowserClient } from "../_lib/supabase";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { create } from "zustand";

export const useSessionStore = create<{
  session: null | Session;
  setSession: (session: null | Session) => void;
  supabase: SupabaseClient;
}>((set) => ({
  session: null,
  setSession: (session) => set((state) => ({ ...state, session })),
  supabase: createSupabaseBrowserClient(),
}));

export const SessionProvider = ({ children }: PropsWithChildren) => {
  const { setSession, supabase } = useSessionStore();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, [supabase, setSession]);

  return children;
};
