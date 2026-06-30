import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, FolderKanban, FileText, Receipt, CreditCard, Settings, MessageSquare, LogOut, Menu, ShieldCheck } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const items = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/intake", label: "Project Intake", icon: FileText },
  { to: "/projects", label: "My Projects", icon: FolderKanban },
  { to: "/quotations", label: "Quotations", icon: FileText },
  { to: "/invoices", label: "Invoices", icon: Receipt },
  { to: "/payments", label: "Payments", icon: CreditCard },
  { to: "/messages", label: "Messages", icon: MessageSquare },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function NavList({ email, onNavigate, onSignOut }: { email: string; onNavigate?: () => void; onSignOut: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="flex h-full flex-col">
      <Link to="/" onClick={onNavigate} className="flex items-center gap-2 px-6 h-16 border-b border-border/60">
        <div className="size-7 rounded-md bg-gradient-to-br from-primary to-accent" />
        <span className="font-display font-semibold tracking-tight">Zaytechy</span>
      </Link>
      <nav className="flex-1 p-3 space-y-1">
        {items.map((it) => {
          const active = pathname === it.to;
          return (
            <Link
              key={it.to}
              to={it.to}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-primary/10 text-primary border border-primary/20"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              <it.icon className="size-4" />
              {it.label}
            </Link>
          );
        })}
        <button
          onClick={onSignOut}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary/60 hover:text-foreground transition-colors"
        >
          <LogOut className="size-4" /> Logout
        </button>
        <AdminLink onNavigate={onNavigate} />
      </nav>
      <div className="p-3 border-t border-border/60">
        <div className="px-3 py-2 text-xs font-mono text-muted-foreground truncate">{email}</div>
      </div>
    </div>
  );
}

function AdminLink({ onNavigate }: { onNavigate?: () => void }) {
  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return false;
      const { data } = await supabase.rpc("has_role", { _user_id: u.user.id, _role: "admin" });
      return !!data;
    },
  });
  if (!isAdmin) return null;
  return (
    <Link to={"/admin" as any} onClick={onNavigate}
      className="mt-2 flex items-center gap-3 rounded-md px-3 py-2 text-sm border border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 transition">
      <ShieldCheck className="size-4" /> Admin console
    </Link>
  );
}

function useSignOut() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate({ to: "/auth", search: { mode: "signin" }, replace: true });
  };
}

export function PortalSidebar({ email }: { email: string }) {
  const signOut = useSignOut();
  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-border/60 bg-card/40 backdrop-blur-xl">
      <NavList email={email} onSignOut={signOut} />
    </aside>
  );
}

export function PortalMobileBar({ email, bell }: { email: string; bell?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const signOut = useSignOut();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = items.find((i) => i.to === pathname)?.label ?? "Portal";
  return (
    <div className="sticky top-0 z-30 flex items-center justify-between border-b border-border/60 bg-card/80 backdrop-blur-xl px-4 h-14 md:hidden">
      <div className="flex items-center gap-2">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button size="icon" variant="ghost"><Menu className="size-5" /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-72 bg-card">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <NavList email={email} onSignOut={signOut} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <span className="font-display font-semibold">{current}</span>
      </div>
      <div className="flex items-center gap-2">
        {bell}
        <Link to="/" className="size-7 rounded-md bg-gradient-to-br from-primary to-accent" aria-label="Home" />
      </div>
    </div>
  );
}
