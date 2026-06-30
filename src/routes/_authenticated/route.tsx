import { createFileRoute, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { PortalSidebar, PortalMobileBar } from "@/components/portal/sidebar";
import { NotificationsBell } from "@/components/portal/notifications-bell";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth", search: { mode: "signin" } });
    return { user: data.user };
  },
  component: PortalLayout,
});

function PortalLayout() {
  const { user } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const email = user.email ?? "";

  // If we're in an admin route, render the child route directly without portal chrome
  if (pathname?.startsWith("/admin")) {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen flex w-full bg-background">
      <PortalSidebar email={email} />
      <main className="flex-1 min-w-0 flex flex-col">
        <PortalMobileBar email={email} bell={<NotificationsBell userId={user.id} />} />
        <div className="hidden md:flex sticky top-0 z-20 h-14 items-center justify-end gap-3 border-b border-border/60 bg-card/40 backdrop-blur-xl px-6">
          <NotificationsBell userId={user.id} />
        </div>
        <div className="flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
