import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, ArrowUpRight, RefreshCcw, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { deleteDummyUser, toggleProfileActive } from "@/utils/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/directory")({
  head: () => ({ meta: [{ title: "Client Directory — Admin" }] }),
  component: DirectoryPage,
});

function initials(s: string) {
  return s
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatCurrency(value: number | null | undefined) {
  if (!value) return "—";
  return `$${Number(value).toLocaleString()}`;
}

function DirectoryPage() {
  const qc = useQueryClient();
  const sendDeleteUserFn = useServerFn(deleteDummyUser);
  const sendToggleActiveFn = useServerFn(toggleProfileActive);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [supportsIsActive, setSupportsIsActive] = useState(true);
  const [togglingProfiles, setTogglingProfiles] = useState<Record<string, boolean>>({});

  function getProfileActiveState(profile: any) {
    if (typeof profile.is_active === "boolean") return profile.is_active;
    if (typeof profile.status === "string") return profile.status.toLowerCase() !== "inactive";
    return true;
  }

  const { data, isLoading } = useQuery({
    queryKey: ["admin-directory"],
    queryFn: async () => {
      const profilesResponse = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, created_at, is_active, status")
        .order("created_at", { ascending: false });

      let supportsIsActive = true;
      const profiles = profilesResponse.error
        ? await (async () => {
            if (profilesResponse.error.message?.includes("is_active")) {
              supportsIsActive = false;
              const fallback = await supabase
                .from("profiles")
                .select("id, full_name, avatar_url, created_at, status")
                .order("created_at", { ascending: false });
              return {
                ...fallback,
                data: (fallback.data ?? []).map((profile: any) => ({
                  ...profile,
                  status: profile.status ?? "Active",
                })),
              };
            }
            return profilesResponse;
          })()
        : profilesResponse;

      setSupportsIsActive(supportsIsActive);

      const projects = await supabase
        .from("projects")
        .select("user_id, name, status, budget, current_phase, est_completion")
        .order("created_at", { ascending: false });

      if (profiles.error || projects.error) {
        const message = [profiles.error, projects.error]
          .filter(Boolean)
          .map((error) => error?.message)
          .join(" \u2014 ");
        throw new Error(message || "Unable to load client directory");
      }

      const byUser: Record<string, any[]> = {};
      (projects.data ?? []).forEach((p: any) => {
        (byUser[p.user_id] ||= []).push(p);
      });

      return {
        profiles: profiles.data ?? [],
        byUser,
      };
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to load client directory");
    },
  });

  const clients = useMemo(() => {
    return (data?.profiles ?? [])
      .map((profile: any) => ({
        ...profile,
        active: getProfileActiveState(profile),
        projects: data?.byUser[profile.id] ?? [],
        projectCount: (data?.byUser[profile.id] ?? []).length,
        totalBudget: (data?.byUser[profile.id] ?? []).reduce((sum: number, project: any) => sum + Number(project.budget || 0), 0),
      }))
      .filter((profile: any) => {
        const matchSearch = !q || (profile.full_name || "").toLowerCase().includes(q.toLowerCase());
        const matchStatus =
          statusFilter === "all"
            ? true
            : statusFilter === "active"
            ? profile.active === true
            : profile.active === false;
        return matchSearch && matchStatus;
      });
  }, [data, q, statusFilter]);

  const activeCount = useMemo(() => (data?.profiles ?? []).filter((p: any) => getProfileActiveState(p)).length, [data]);
  const inactiveCount = useMemo(() => (data?.profiles ?? []).filter((p: any) => getProfileActiveState(p) === false).length, [data]);

  async function toggleActive(profileId: string, isActive: boolean) {
    if (!supportsIsActive) {
      toast.error("Client status update requires database migration.");
      return;
    }

    setTogglingProfiles((prev) => ({ ...prev, [profileId]: true }));
    const { error } = await sendToggleActiveFn({ data: { profileId, active: !isActive } });
    setTogglingProfiles((prev) => ({ ...prev, [profileId]: false }));

    if (error) {
      toast.error(error.message || "Unable to update client status.");
      return;
    }

    toast.success(isActive ? "Client deactivated" : "Client reactivated");
    qc.invalidateQueries(["admin-directory"]);
  }

  async function deleteClient(profileId: string) {
    if (!window.confirm("Delete this dummy user and their associated account?")) {
      return;
    }

    const { error } = await sendDeleteUserFn({ data: { profileId } });
    if (error) {
      toast.error(error.message || "Unable to delete user.");
      return;
    }

    toast.success("Dummy user deleted.");
    qc.invalidateQueries(["admin-directory"]);
  }

  return (
    <div className="p-8 max-w-7xl">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold">Client directory</h1>
          <p className="mt-1 text-sm text-muted-foreground">Browse every client profile, see active projects, and manage account status.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge variant="secondary">Clients {data?.profiles.length ?? 0}</Badge>
            <Badge variant="default">Active {activeCount}</Badge>
            <Badge variant="outline">Inactive {inactiveCount}</Badge>
          </div>
          <Button size="sm" variant="outline" onClick={() => qc.invalidateQueries(["admin-directory"])}>
            <RefreshCcw className="size-4 mr-2" /> Refresh
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(280px,420px)_1fr]">
        <div className="space-y-4">
          <div className="relative">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search clients…"
              className="pl-9"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(["all", "active", "inactive"] as const).map((value) => (
              <Button
                key={value}
                size="sm"
                variant={statusFilter === value ? "secondary" : "outline"}
                onClick={() => setStatusFilter(value)}
              >
                {value === "all" ? "All" : value === "active" ? "Active" : "Inactive"}
              </Button>
            ))}
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Search results</p>
              <h2 className="mt-1 text-xl font-semibold">{clients.length} client{clients.length === 1 ? "" : "s"}</h2>
            </div>
            <Badge variant="secondary">Showing {statusFilter === "all" ? "all" : statusFilter}</Badge>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Filter by status, then expand a client to inspect projects, budget and account state.</p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading ? (
          <div className="col-span-full surface-card p-8 text-center text-sm text-muted-foreground">Loading clients…</div>
        ) : clients.length === 0 ? (
          <div className="col-span-full surface-card p-8 text-center text-sm text-muted-foreground">
            No clients match your search.
          </div>
        ) : (
          clients.map((client: any) => {
            const activeProjects = client.projects.filter((project: any) => project.status && project.status.toLowerCase() !== "completed");
            return (
              <article key={client.id} className="surface-card overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-12">
                        {client.avatar_url && <AvatarImage src={client.avatar_url} />}
                        <AvatarFallback>{initials(client.full_name || "?")}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-medium text-lg truncate">{client.full_name || "Unnamed client"}</p>
                        <p className="text-sm text-muted-foreground">Joined {new Date(client.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2 text-right">
                      <Badge variant={client.is_active ? "default" : "outline"}>
                        {client.is_active ? "Active" : "Inactive"}
                      </Badge>
                      <div className="flex flex-col gap-2">
                        <Button
                          size="sm"
                          variant={client.is_active ? "destructive" : "secondary"}
                          onClick={() => toggleActive(client.id, client.is_active)}
                          disabled={togglingProfiles[client.id]}
                        >
                          {togglingProfiles[client.id]
                            ? client.is_active
                              ? "Deactivating..."
                              : "Activating..."
                            : client.is_active
                            ? "Deactivate"
                            : "Activate"}
                        </Button>
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteClient(client.id)}>
                          <Trash2 className="size-4 mr-2" /> Delete
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-md border border-border/70 bg-muted/40 p-3">
                      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Projects</p>
                      <p className="mt-2 text-xl font-semibold">{client.projectCount}</p>
                    </div>
                    <div className="rounded-md border border-border/70 bg-muted/40 p-3">
                      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Budget</p>
                      <p className="mt-2 text-xl font-semibold">{formatCurrency(client.totalBudget)}</p>
                    </div>
                    <div className="rounded-md border border-border/70 bg-muted/40 p-3">
                      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Active projects</p>
                      <p className="mt-2 text-xl font-semibold">{activeProjects.length}</p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border/60 bg-background/80 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-muted-foreground">Client details</p>
                    <span className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.3em] text-primary font-semibold">
                      View full client history <ArrowUpRight className="size-3" />
                    </span>
                  </div>

                  <div className="mt-4 space-y-4">
                    <div className="grid gap-2">
                      <p className="text-sm font-medium">Projects</p>
                      {client.projects.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No projects yet for this client.</p>
                      ) : (
                        <div className="space-y-2">
                          {client.projects.slice(0, 4).map((project: any) => (
                            <div key={project.name} className="flex items-center justify-between gap-3 rounded-md border border-border/60 bg-card/70 p-3">
                              <div>
                                <p className="font-medium truncate">{project.name || "Untitled project"}</p>
                                <p className="text-xs text-muted-foreground">{project.current_phase || "No phase"}</p>
                              </div>
                              <div className="text-right">
                                <Badge variant={project.status?.toLowerCase() === "completed" ? "outline" : "secondary"}>
                                  {project.status || "Unknown"}
                                </Badge>
                                <p className="text-xs text-muted-foreground mt-1">{formatCurrency(project.budget)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {client.projects.length > 4 && (
                      <p className="text-xs text-muted-foreground">Showing top 4 projects. Refresh to update project details.</p>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
