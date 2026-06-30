import { createFileRoute, Outlet, redirect, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LayoutDashboard, Inbox, FolderKanban, MessageSquare, FileText, Users, Mail, CreditCard, BookUser, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    // Allow the claim page to be shown even when the user is not an admin.
    // This avoids an infinite redirect when navigating to `/admin/claim`.
    if (typeof window !== "undefined" && window.location?.pathname === "/admin/claim") {
      return;
    }

    const { data, error } = await supabase.rpc("has_role", {
      _user_id: (context as any).user.id,
      _role: "admin",
    });
    if (error || !data) {
      throw redirect({ to: "/admin/claim" as any });
    }
  },
  component: AdminLayout,
});

const items: Array<{ to: string; label: string; icon: any; exact?: boolean }> = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/intakes", label: "Intakes", icon: Inbox },
  { to: "/admin/projects", label: "Projects", icon: FolderKanban },
  { to: "/admin/messages", label: "Messages", icon: MessageSquare },
  { to: "/admin/billing", label: "Invoices & Quotes", icon: FileText },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/email-templates", label: "Email Templates", icon: Mail },
  { to: "/admin/payment-settings", label: "Payment Settings", icon: CreditCard },
  { to: "/admin/directory", label: "Client Directory", icon: BookUser },
];

function AdminLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="min-h-screen flex w-full bg-background -m-0">
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border/60 bg-card/40">
        <div className="px-5 h-16 flex items-center gap-2 border-b border-border/60">
          <div className="size-7 rounded-md bg-gradient-to-br from-primary to-accent" />
          <span className="font-display font-semibold">Zaytechy</span>
          <span className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/30 inline-flex items-center gap-1">
            <ShieldCheck className="size-3" /> ADMIN
          </span>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {items.map((it) => {
            const active = it.exact ? pathname === it.to : pathname.startsWith(it.to);
            return (
              <Link key={it.to} to={it.to as any}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active ? "bg-primary/10 text-primary border border-primary/20"
                         : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                )}>
                <it.icon className="size-4" />
                {it.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-border/60">
          <Link to="/dashboard" className="text-xs text-muted-foreground hover:text-foreground">← Back to client portal</Link>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col">
        <AdminHeader />
        <div className="flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function AdminHeader() {
  const { user } = Route.useRouteContext() as any;
  const [profile, setProfile] = useState<{ full_name?: string; avatar_url?: string } | null>(null);
  useEffect(() => {
    supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle()
      .then(({ data }) => setProfile(data as any));
  }, [user.id]);
  async function signOut() {
    await supabase.auth.signOut();
    toast.success("Signed out");
    window.location.href = "/auth?mode=signin";
  }
  return (
    <header className="sticky top-0 z-20 h-16 border-b border-border/60 bg-card/40 backdrop-blur-xl px-6 flex items-center justify-between">
      <div className="flex items-center gap-2 text-sm">
        <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">System live</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden sm:block text-right">
          <p className="text-sm font-medium">{profile?.full_name || "Administrator"}</p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
        <div className="size-9 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground text-sm font-semibold">
          {(profile?.full_name || user.email || "A").slice(0, 1).toUpperCase()}
        </div>
        <Button variant="ghost" size="sm" onClick={signOut}>Sign out</Button>
      </div>
    </header>
  );
}
