"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/app/_components/ui/sidebar";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "~/app/_components/ui/avatar";

import { Calendar, Home, Settings, Wrench } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { clientApi } from "~/app/_lib/trpc";
import { Skeleton } from "~/app/_components/ui/skeleton";

const useSidebarItems = () => {
  const pathname = usePathname();
  const items = useMemo(
    () =>
      [
        {
          title: "Dashboard",
          url: "/app/dashboard",
          icon: Home,
        },
        {
          title: "Services",
          url: "/app/services",
          icon: Wrench,
        },
        {
          title: "Calendar",
          url: "/app/calendar",
          icon: Calendar,
        },
        {
          title: "Settings",
          url: "/app/settings",
          icon: Settings,
        },
      ].map((item) => ({
        ...item,
        isActive: item.url === pathname,
      })),
    [pathname],
  );

  return items;
};

export function AppSidebar() {
  const items = useSidebarItems();
  const utils = clientApi.useUtils();
  const pathname = usePathname();
  const { data: me, isLoading: isMeLoading } = clientApi.user.me.useQuery();

  useEffect(() => {
    utils.user.me.invalidate();
  }, [pathname]);

  return (
    <Sidebar side="left" variant="sidebar" collapsible="offcanvas">
      <SidebarHeader>
        <div className="flex items-center justify-center p-4">
          <Image
            src="/logo.png"
            alt="Logo"
            width={200}
            height={60}
            className="h-auto w-full"
          />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={item.isActive}>
                    <Link href={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <div className="flex items-center gap-3 p-4">
          {isMeLoading ? (
            <>
              <Skeleton variant="offset" className="size-8 rounded-full" />
              <Skeleton variant="offset" className="h-4 w-[70%] rounded-full" />
            </>
          ) : (
            <>
              <Avatar>
                <AvatarImage src={me?.property?.imageUrl || ""} />
                <AvatarFallback className="bg-violet-300">
                  {me?.property?.name?.slice(0, 2).toUpperCase() ?? "TR"}
                </AvatarFallback>
              </Avatar>
              <span className="text-sidebar-foreground text-sm font-medium">
                {me?.property?.name}
              </span>
            </>
          )}
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
