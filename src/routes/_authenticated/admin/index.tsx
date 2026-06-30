import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Users, DollarSign, FolderKanban, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({ meta: [{ title: "Admin Dashboard" }] }),
  component: AdminOverview,
});

function AdminOverview() {
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const [users, projects, invoices, quotes, allProfiles] = await Promise.all([
        supabase.from("profiles").select("id, full_name, created_at").order("created_at", { ascending: false }),
        supabase.from("projects").select("*").order("created_at", { ascending: false }),
        supabase.from("invoices").select("amount, status"),
        supabase.from("quotations").select("status, amount"),
        supabase.from("profiles").select("id, email, full_name"),
      ]);
      
      // Create a map of profiles for quick lookup
      const profilesMap = new Map<string, any>();
      (allProfiles.data ?? []).forEach((p: any) => {
        profilesMap.set(p.id, p);
      });
      
      // Merge project data with profile data
      const projectsWithProfiles = (projects.data ?? []).map((p: any) => ({
        ...p,
        profiles: profilesMap.get(p.user_id),
      }));
      
      const revenue = (invoices.data ?? []).reduce((s, i: any) => s + Number(i.amount || 0), 0);
      const activeProjects = projectsWithProfiles.filter((p: any) => p.status !== "Completed").length;
      const pendingQuotes = (quotes.data ?? []).filter((q: any) => q.status === "Pending" || q.status === "Sent").length;
      return {
        totalUsers: users.data?.length ?? 0,
        revenue,
        activeProjects,
        pendingQuotes,
        recentUsers: users.data?.slice(0, 6) ?? [],
        recentProjects: projectsWithProfiles.slice(0, 6) ?? [],
      };
    },
  });

  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("admin-overview")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, () => {
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
        queryClient.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "invoices" }, () => {
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "quotations" }, () => {
        queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      })
      .subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch (e) {
        // ignore
      }
    };
  }, [queryClient]);

  return (
    <div className="p-8 max-w-7xl">
      <h1 className="font-display text-3xl font-semibold">Overview</h1>
      <p className="mt-1 text-sm text-muted-foreground">Operational snapshot across all clients.</p>

      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi icon={Users} label="Total signups" value={String(data?.totalUsers ?? 0)} accent="primary" onClick={() => navigate({ to: "/admin/users" })} />
        <Kpi icon={DollarSign} label="Revenue (invoiced)" value={`$${(data?.revenue ?? 0).toLocaleString()}`} accent="accent" onClick={() => navigate({ to: "/admin/billing" })} />
        <Kpi icon={FolderKanban} label="Active projects" value={String(data?.activeProjects ?? 0)} onClick={() => navigate({ to: "/admin/projects" })} />
        <Kpi icon={FileText} label="Pending quotes" value={String(data?.pendingQuotes ?? 0)} onClick={() => navigate({ to: "/admin/billing" })} />
      </div>

      <section className="mt-10 grid lg:grid-cols-2 gap-6">
        <div className="surface-card p-6">
          <h2 className="font-display text-lg font-semibold">Recent clients</h2>
          <ul className="mt-4 divide-y divide-border/60">
            {(data?.recentUsers ?? []).map((u: any) => (
              <li key={u.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{u.full_name || "Unnamed"}</p>
                  <p className="text-xs text-muted-foreground font-mono">{new Date(u.created_at).toLocaleDateString()}</p>
                </div>
                <Link to="/admin/users" className="text-xs text-primary hover:underline">View</Link>
              </li>
            ))}
            {data?.recentUsers.length === 0 && <li className="py-6 text-sm text-muted-foreground italic">No clients yet.</li>}
          </ul>
        </div>

        <div className="surface-card p-6">
          <h2 className="font-display text-lg font-semibold">Active projects</h2>
          <ul className="mt-4 divide-y divide-border/60">
            {(data?.recentProjects ?? []).map((p: any) => (
              <ProjectItem key={p.id} project={p} onUpdate={() => {
                const qc = useQueryClient();
                qc.invalidateQueries(["admin-overview"]);
              }} />
            ))}
            {data?.recentProjects.length === 0 && <li className="py-6 text-sm text-muted-foreground italic">No projects yet.</li>}
          </ul>
        </div>
      </section>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, accent, onClick }: { icon: any; label: string; value: string; accent?: "primary" | "accent"; onClick?: () => void }) {
  return (
    <div 
      className={`surface-card p-5 transition-all ${onClick ? "cursor-pointer hover:shadow-md hover:scale-105" : ""}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">{label}</p>
        <Icon className={`size-4 ${accent === "primary" ? "text-primary" : accent === "accent" ? "text-accent" : "text-muted-foreground"}`} />
      </div>
      <p className={`mt-3 font-display text-3xl font-semibold ${accent === "primary" ? "text-primary" : accent === "accent" ? "text-accent" : ""}`}>
        {value}
      </p>
    </div>
  );
}

function ProjectItem({ project, onUpdate }: { project: any; onUpdate: () => void }) {
  const [isUpdating, setIsUpdating] = useState(false);
  const qc = useQueryClient();

  async function updatePhase(newPhase: string) {
    setIsUpdating(true);
    try {
      // Fetch the phases for this project
      const { data: phases, error: phasesError } = await supabase
        .from("roadmap_phases")
        .select("*")
        .eq("project_id", project.id);

      if (phasesError || !phases) {
        toast.error("Failed to fetch roadmap phases");
        return;
      }

      // Find the selected phase to get its order_index
      const selectedPhase = phases.find((p: any) => p.name === newPhase);
      if (!selectedPhase) {
        toast.error("Selected phase not found");
        return;
      }

      // First call: Update current_phase in projects table
      const { error: projectError } = await supabase
        .from("projects")
        .update({ current_phase: newPhase })
        .eq("id", project.id);

      if (projectError) {
        toast.error(projectError.message);
        return;
      }

      // Second call: Update status of all phases in roadmap_phases
      const selectedOrderIndex = selectedPhase.order_index;
      
      for (const phase of phases) {
        let newStatus: string;
        if (phase.order_index < selectedOrderIndex) {
          newStatus = "Completed";
        } else if (phase.order_index === selectedOrderIndex) {
          newStatus = "In progress";
        } else {
          newStatus = "Pending";
        }

        const { error: phaseError } = await supabase
          .from("roadmap_phases")
          .update({ status: newStatus })
          .eq("id", phase.id);

        if (phaseError) {
          toast.error(phaseError.message);
          return;
        }
      }

      toast.success("Phase updated and roadmap synced");
      qc.invalidateQueries(["admin-overview"]);
      qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
      onUpdate();
    } finally {
      setIsUpdating(false);
    }
  }

  async function updateStatus(newStatus: string) {
    setIsUpdating(true);
    const { error } = await supabase.from("projects").update({ status: newStatus }).eq("id", project.id);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Status updated");
      qc.invalidateQueries(["admin-overview"]);
      qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
      onUpdate();
    }
    setIsUpdating(false);
  }

  return (
    <li className="py-4 px-2 flex flex-col gap-3 group rounded-md hover:bg-accent/30 transition">
      <Link to={`/admin/projects`} className="absolute inset-0 z-0" />
      <div className="relative z-10 flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium">{project.name}</p>
          <p className="text-xs text-muted-foreground">{project.profiles?.email || project.profiles?.full_name || "user info unavailable"}</p>
          <p className="text-xs text-muted-foreground font-mono mt-2">
            {project.current_phase || "Discovery & Planning"} • {project.budget ? `$${Number(project.budget).toLocaleString()}` : "—"} • <span className="font-semibold text-foreground">{project.status}</span>
          </p>
            <p className="text-xs text-muted-foreground mt-1">
              Deadline: {project.timeline_date ? new Date(project.timeline_date).toLocaleDateString() : "Not set"}
            </p>
            <Select value={project.current_phase || "Discovery & Planning"} onValueChange={updatePhase} disabled={isUpdating}>
              <SelectTrigger className="h-8 w-full text-xs"><SelectValue placeholder="Select phase" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Discovery & Planning">Discovery & Planning</SelectItem>
                <SelectItem value="UI/UX Design">UI/UX Design</SelectItem>
                <SelectItem value="Development">Development</SelectItem>
                <SelectItem value="Testing & QA">Testing & QA</SelectItem>
                <SelectItem value="Deployment">Deployment</SelectItem>
              </SelectContent>
            </Select>
          </div>
        
        <div className="space-y-1">
          <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Change Status</p>
          <div onClick={(e) => e.stopPropagation()}>
            <Select value={project.status} onValueChange={updateStatus} disabled={isUpdating}>
              <SelectTrigger className="h-8 w-full text-xs"><SelectValue placeholder="Select status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Approved">Approved</SelectItem>
                <SelectItem value="In Development">In Development</SelectItem>
                <SelectItem value="Testing">Testing</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </li>
  );
}
