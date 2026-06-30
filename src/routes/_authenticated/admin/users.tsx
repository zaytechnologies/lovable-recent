import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Shield, ShieldOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/users")({
  head: () => ({ meta: [{ title: "Users — Admin" }] }),
  component: UsersPage,
});

function UsersPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const [profiles, roles, projects] = await Promise.all([
        supabase.from("profiles").select("id, full_name, avatar_url, created_at"),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("projects").select("user_id, budget"),
      ]);
      const counts: Record<string, number> = {};
      const budgetByUser: Record<string, number> = {};
      (projects.data ?? []).forEach((p: any) => {
        counts[p.user_id] = (counts[p.user_id] || 0) + 1;
        budgetByUser[p.user_id] = (budgetByUser[p.user_id] || 0) + Number(p.budget || 0);
      });
      const rolesByUser: Record<string, string[]> = {};
      (roles.data ?? []).forEach((r: any) => (rolesByUser[r.user_id] ||= []).push(r.role));
      return { profiles: profiles.data ?? [], rolesByUser, counts, budgetByUser };
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("admin-users")
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, () => qc.invalidateQueries(["admin-users"]))
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => qc.invalidateQueries(["admin-users"]))
      .subscribe();
    return () => { try { supabase.removeChannel(channel); } catch (e) {} };
  }, [qc]);

  async function toggleAdmin(userId: string, isAdmin: boolean) {
    if (isAdmin) {
      const { error } = await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
      if (error) return toast.error(error.message);
      toast.success("Admin removed");
    } else {
      const { error } = await supabase.from("user_roles").insert({ user_id: userId, role: "admin" });
      if (error) return toast.error(error.message);
      toast.success("Admin granted");
    }
    qc.invalidateQueries({ queryKey: ["admin-users"] });
  }

  return (
    <div className="p-8 max-w-7xl">
      <h1 className="font-display text-3xl font-semibold">Users</h1>
      <p className="mt-1 text-sm text-muted-foreground">Every user with platform access.</p>

      <div className="mt-6 surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/40 text-[10px] uppercase tracking-widest font-mono text-muted-foreground">
            <tr>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Roles</th>
              <th className="text-left px-4 py-3">Projects</th>
              <th className="text-left px-4 py-3">Budget</th>
              <th className="text-left px-4 py-3">Joined</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(data?.profiles ?? []).map((u: any) => {
              const roles = data!.rolesByUser[u.id] ?? [];
              const isAdmin = roles.includes("admin");
              return (
                <tr key={u.id} className="border-t border-border/60">
                  <td className="px-4 py-3 font-medium">{u.full_name || "—"}</td>
                  <td className="px-4 py-3">
                    {roles.length === 0 ? (
                      <Badge variant="outline">client</Badge>
                    ) : (
                      <div className="flex gap-1 flex-wrap">{roles.map((r) => <Badge key={r}>{r}</Badge>)}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">{data?.counts[u.id] ?? 0}</td>
                  <td className="px-4 py-3">{data?.budgetByUser && data?.budgetByUser[u.id] ? `$${Number(data.budgetByUser[u.id]).toLocaleString()}` : "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <Button size="sm" variant="outline" onClick={() => toggleAdmin(u.id, isAdmin)}>
                      {isAdmin ? <><ShieldOff className="size-3.5 mr-1" /> Revoke admin</> : <><Shield className="size-3.5 mr-1" /> Make admin</>}
                    </Button>
                  </td>
                </tr>
              );
            })}
            {data?.profiles.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">No users yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
