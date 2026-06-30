import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Circle, Send, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/projects")({
  head: () => ({ meta: [{ title: "Manage Projects — Admin" }] }),
  component: AdminProjectsPage,
});

function AdminProjectsPage() {
  const qc = useQueryClient();
  const [updating, setUpdating] = useState<string | null>(null);
  
  const { data } = useQuery({
    queryKey: ["admin-projects-all"],
    queryFn: async () => {
      const { data: projects } = await supabase.from("projects").select("*").order("created_at", { ascending: false });
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, email");
      const ids = (projects ?? []).map((p) => p.id);
      const [phases, quotations] = await Promise.all([
        ids.length
          ? supabase.from("roadmap_phases").select("*").in("project_id", ids)
          : { data: [] as any[] },
        ids.length
          ? supabase.from("quotations").select("*").in("project_id", ids)
          : { data: [] as any[] },
      ]);
      
      const phasesByProject: Record<string, any[]> = {};
      const quotationsByProject: Record<string, any[]> = {};
      const progressByProject = new Map<string, number>();
      const profilesMap = new Map<string, any>();
      
      (profiles ?? []).forEach((p: any) => {
        profilesMap.set(p.id, p);
      });
      
      (phases.data ?? []).forEach((ph: any) => {
        (phasesByProject[ph.project_id] ||= []).push(ph);
      });
      
      (quotations.data ?? []).forEach((q: any) => {
        (quotationsByProject[q.project_id] ||= []).push(q);
      });
      
      Object.entries(phasesByProject).forEach(([pid, phList]) => {
        const avg = Math.round(phList.reduce((s: number, n: any) => s + (n.progress ?? 0), 0) / phList.length);
        progressByProject.set(pid, avg);
      });
      
      return { projects: projects ?? [], progressByProject, phasesByProject, quotationsByProject, profilesMap };
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("admin-projects-all")
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-projects-all"] });
        qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "roadmap_phases" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-projects-all"] });
        qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "quotations" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-projects-all"] });
        qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
      })
      .subscribe();

    return () => {
      try { supabase.removeChannel(channel); } catch (e) {}
    };
  }, [qc]);

  async function update(id: string, patch: any) {
    setUpdating(id);
    try {
      const { error } = await supabase.from("projects").update(patch).eq("id", id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Updated");
      await new Promise(resolve => setTimeout(resolve, 200));
      // Invalidate all project queries to sync across admin and user views
      await qc.refetchQueries({ queryKey: ["admin-projects-all"] });
      // Invalidate user project queries with flexible key matching
      await qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
    } finally {
      setUpdating(null);
    }
  }

  async function updatePhase(projectId: string, phaseName: string) {
    setUpdating(projectId);
    try {
      const projectPhases = data?.phasesByProject[projectId] ?? [];
      
      // Find the selected phase to get its order_index
      const selectedPhase = projectPhases.find((p: any) => p.name === phaseName);
      if (!selectedPhase) {
        toast.error("Selected phase not found");
        setUpdating(null);
        return;
      }

      // First call: Update current_phase in projects table
      const { error: projectError } = await supabase
        .from("projects")
        .update({ current_phase: phaseName })
        .eq("id", projectId);

      if (projectError) {
        toast.error(projectError.message);
        setUpdating(null);
        return;
      }

      // Second call: Update status of all phases in roadmap_phases
      const selectedOrderIndex = selectedPhase.order_index;
      
      for (const phase of projectPhases) {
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
          setUpdating(null);
          return;
        }
      }

      toast.success("Phase updated and roadmap synced");
      await new Promise(resolve => setTimeout(resolve, 200));
      await qc.refetchQueries({ queryKey: ["admin-projects-all"] });
      await qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div className="p-8 max-w-7xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Admin / Projects</p>
          <h1 className="mt-2 font-display text-3xl font-semibold">Manage client workspaces</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Keep project intake, budgets, planning phases and delivery status aligned across the platform.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{data?.projects.length ?? 0} projects</Badge>
          <Button variant="outline" size="sm" onClick={() => qc.invalidateQueries({ queryKey: ["admin-projects-all"] })}>Refresh
            Refresh data
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {(data?.projects ?? []).map((p: any) => {
          // Calculate display budget using quote if available (matching user view logic)
          const projectQuotations = data?.quotationsByProject[p.id] ?? [];
          const latestQuote = projectQuotations
            .slice()
            .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
          const displayBudget = latestQuote && ["Sent", "Approved"].includes(latestQuote.status)
            ? Number(latestQuote.amount)
            : Number(p.budget ?? 0);

          return (
            <Card key={p.id} className="group overflow-hidden transition border-border/60 hover:border-primary hover:shadow-lg">
              <CardHeader className="gap-2">
                <div>
                  <CardTitle>{p.name}</CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <CardDescription>{p.project_type || "Project type not set"}</CardDescription>
                    {data?.profilesMap.get(p.user_id) && (
                      <CardDescription className="text-xs font-semibold text-foreground/70">
                        • {data.profilesMap.get(p.user_id).full_name}
                      </CardDescription>
                    )}
                  </div>
                </div>
                <Badge variant="secondary">{p.status}</Badge>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Budget</p>
                    <p className="mt-1 text-sm font-semibold">{displayBudget > 0 ? `$${displayBudget.toFixed(2)}` : "—"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Client deadline</p>
                    <p className="mt-1 text-sm">{p.timeline_date ? new Date(p.timeline_date).toLocaleDateString() : "Not set"}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Progress</p>
                    <div className="mt-2 space-y-2">
                      <Progress value={data?.progressByProject.get(p.id) ?? 0} className="h-2" />
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-muted-foreground">
                        <span>{data?.progressByProject.get(p.id) ?? 0}%</span>
                        <span>{data?.progressByProject.get(p.id) === 100 ? "Complete" : "On track"}</span>
                      </div>
                    </div>
                  </div>
                </div>

              {/* Meeting Section */}
              {p.meeting_status && (
                <div className="rounded-lg border border-border/40 p-3 bg-background/50">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Kickoff Meeting</p>
                      <p className="text-sm font-medium mt-1">
                        {p.meeting_time ? new Date(p.meeting_time).toLocaleString() : "Time not set"}
                      </p>
                    </div>
                    <Badge variant={p.meeting_status === "Scheduled" ? "default" : "secondary"}>
                      {p.meeting_status}
                    </Badge>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Phase</p>
                  <Select value={p.current_phase || "Discovery & Planning"} onValueChange={(v) => updatePhase(p.id, v)} disabled={updating === p.id}>
                    <SelectTrigger className="h-11 w-full text-sm"><SelectValue placeholder="Select phase" /></SelectTrigger>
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
                  <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Status</p>
                  <Select value={p.status} onValueChange={(v) => update(p.id, { status: v })} disabled={updating === p.id}>
                    <SelectTrigger className="h-11 w-full text-sm"><SelectValue placeholder="Select status" /></SelectTrigger>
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

              <div className="grid gap-2 sm:grid-cols-2">
                <Button variant="secondary" size="sm" onClick={() => update(p.id, { est_completion: p.est_completion ?? new Date().toISOString().split('T')[0] })}>
                  Set Today as Deadline
                </Button>
                <Button size="ghost" size="sm" onClick={() => navigator.clipboard.writeText(`/admin/projects/${p.id}`)}>
                  Copy link
                </Button>
              </div>

              <AdminProjectRoadmap project={p} phases={data?.phasesByProject[p.id] ?? []} />
              
              <AdminProjectQuote 
                projectId={p.id} 
                budget={p.budget}
                quotations={data?.quotationsByProject[p.id] ?? []} 
                onQuoteCreated={() => qc.invalidateQueries({ queryKey: ["admin-projects-all"] })}
              />
            </CardContent>
          </Card>
          );
        })}
      </div>
    </div>
  );
}

function AdminProjectQuote({ projectId, budget, quotations, onQuoteCreated }: { projectId: string; budget: number; quotations: any[]; onQuoteCreated: () => void }) {
  const qc = useQueryClient();
  const [openQuote, setOpenQuote] = useState(false);
  const [quoteAmount, setQuoteAmount] = useState(String(budget || 0));
  const [notifyUser, setNotifyUser] = useState(true);
  const [sending, setSending] = useState(false);

  const latestQuote = quotations.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];

  async function sendQuote() {
    if (!quoteAmount || Number(quoteAmount) <= 0) {
      toast.error("Please enter a valid quote amount");
      return;
    }

    setSending(true);
    try {
      const { error, data: quote } = await supabase
        .from("quotations")
        .insert({
          project_id: projectId,
          amount: Number(quoteAmount),
          status: "Sent",
        })
        .select()
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      // Create notification for user
      if (notifyUser) {
        const { data: project } = await supabase.from("projects").select("user_id").eq("id", projectId).single();
        if (project) {
          await supabase.from("notifications").insert({
            user_id: project.user_id,
            title: "New Quote Available",
            message: `A quote of $${Number(quoteAmount).toLocaleString()} has been sent for your project`,
            type: "quote",
            link: "/projects",
          });
        }
      }

      toast.success("Quote sent to client");
      setOpenQuote(false);
      setQuoteAmount(String(budget || 0));
      onQuoteCreated();
      // Refetch to ensure sync
      await qc.refetchQueries({ queryKey: ["admin-projects-all"] });
      await qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-4 pt-4 border-t border-border/40">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <DollarSign className="size-4 text-muted-foreground" />
          <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Quotation</p>
        </div>
        {latestQuote && (
          <div className="text-right">
            <p className="text-sm font-semibold">${Number(latestQuote.amount).toLocaleString()}</p>
            <p className="text-[10px] text-muted-foreground capitalize">{latestQuote.status}</p>
          </div>
        )}
      </div>

      <Dialog open={openQuote} onOpenChange={setOpenQuote}>
        <DialogTrigger asChild>
          <Button size="sm" variant="outline" className="mt-3 w-full">
            <Send className="size-3.5 mr-1" /> {latestQuote ? "Update Quote" : "Send Quote"}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{latestQuote ? "Update Quotation" : "Send Quotation to Client"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Quote Amount</label>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-sm font-semibold">$</span>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={quoteAmount}
                  onChange={(e) => setQuoteAmount(e.target.value)}
                  className="flex-1"
                  step="0.01"
                  min="0"
                />
              </div>
              {budget && Number(quoteAmount) > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  {Number(quoteAmount) > budget ? `↑ ${((Number(quoteAmount) / budget - 1) * 100).toFixed(0)}% above budget` : `${((1 - Number(quoteAmount) / budget) * 100).toFixed(0)}% of budget`}
                </p>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={notifyUser} onChange={(e) => setNotifyUser(e.target.checked)} />
              <span>Notify user via notification bell</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenQuote(false)}>Cancel</Button>
            <Button onClick={sendQuote} disabled={sending}>
              {sending ? "Sending..." : "Send Quote"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdminProjectRoadmap({ project, phases }: { project: any; phases: any[] }) {
  const sortedPhases = phases.sort((a, b) => a.order_index - b.order_index);
  const currentPhase = project.current_phase || "Discovery & Planning";
  
  const isCurrent = (phase: any) => {
    return phase.name === currentPhase;
  };
  
  const getPhaseStatus = (phase: any) => {
    if (phase.status === "Completed") return "Completed";
    if (phase.status === "In progress" || phase.status === "In Progress") return "In progress";
    return "Pending";
  };

  const getStatusIcon = (status: string) => {
    if (status === "Completed") return <CheckCircle2 className="size-4 text-primary" />;
    if (status === "In progress") return <Loader2 className="size-4 text-accent animate-spin" />;
    return <Circle className="size-4 text-muted-foreground" />;
  };

  if (sortedPhases.length === 0) return null;

  return (
    <div className="mt-4 pt-4 border-t border-border/40">
      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3">Project Roadmap</p>
      <div className="space-y-2">
        {sortedPhases.map((phase, idx) => {
          const status = getPhaseStatus(phase);
          const current = isCurrent(phase);
          
          return (
            <div key={phase.id} className="flex gap-3 items-start">
              <div className="flex flex-col items-center gap-1 mt-0.5">
                {getStatusIcon(status)}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-xs ${current ? "font-semibold" : "font-medium"}`}>
                    {idx + 1}. {phase.name}
                  </p>
                  <Badge variant={status === "Completed" ? "default" : status === "In progress" ? "secondary" : "outline"} className="text-[10px]">
                    {status}
                  </Badge>
                </div>
                {phase.description && (
                  <p className="text-xs text-muted-foreground mt-1">{phase.description}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
