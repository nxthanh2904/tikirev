import type { PropsWithChildren } from "react";
import { SidebarProvider, SidebarTrigger } from "~/app/_components/ui/sidebar";
import { AppSidebar } from "./_components/app-sidebar";
import { cookies } from "next/headers";
import { AccountPendingGuard } from "./_components/account-pending-guard";
import { Show } from "~/app/_components/show";

export default async function Layout({ children }: PropsWithChildren<{}>) {
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get("sidebar_state")
    ? cookieStore.get("sidebar_state")?.value === "true"
    : true;

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar />
      <main className="w-full">
        <Show below="md">
          <SidebarTrigger />
        </Show>
        <AccountPendingGuard>{children}</AccountPendingGuard>
      </main>
    </SidebarProvider>
  );
}
