import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { CheckCircle2, Loader2, Circle, Calendar, DollarSign, Target, Plus, Trash2, Users, UserPlus, FileText } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ensureProjectForUser } from "@/lib/portal";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/projects")({
  head: () => ({ meta: [{ title: "My Projects — Zaytechy" }] }),
  component: ProjectsPage,
});

type Phase = {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  status: string;
  order_index: number;
  completion_date: string | null;
  progress: number;
};

type Task = {
  id: string;
  phase_id: string;
  title: string;
  done: boolean;
  due_date: string | null;
  completed_at: string | null;
  order_index: number;
  assignee_id: string | null;
  status: string;
};

type Member = {
  id: string;
  project_id: string;
  name: string;
  email: string | null;
  role: string | null;
  avatar_url: string | null;
};

const TASK_STATUSES = ["Todo", "In progress", "Blocked", "Done"] as const;

function initials(name: string) {
  return name.split(/\s+/).map((s) => s[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

function ProjectsPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["projects-detailed", user.id],
    queryFn: async () => {
      await ensureProjectForUser(user.id);
      const { data: projects } = await supabase
        .from("projects")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      const list = projects ?? [];
      const phasesByProject: Record<string, Phase[]> = {};
      const tasksByPhase: Record<string, Task[]> = {};
      const membersByProject: Record<string, Member[]> = {};
      const quotesByProject: Record<string, any[]> = {};
      
      await Promise.all(
        list.map(async (p) => {
          const [{ data: phases }, { data: members }, { data: quotes }] = await Promise.all([
            supabase.from("roadmap_phases").select("*").eq("project_id", p.id).order("order_index"),
            supabase.from("team_members").select("*").eq("project_id", p.id).order("created_at"),
            supabase.from("quotations").select("*").eq("project_id", p.id).order("created_at", { ascending: false }),
          ]);
          phasesByProject[p.id] = (phases ?? []) as Phase[];
          membersByProject[p.id] = (members ?? []) as Member[];
          quotesByProject[p.id] = (quotes ?? []) as any[];
          const ids = (phases ?? []).map((ph: any) => ph.id);
          if (ids.length) {
            const { data: tasks } = await supabase
              .from("tasks")
              .select("*")
              .in("phase_id", ids)
              .order("order_index");
            (tasks ?? []).forEach((t: any) => {
              (tasksByPhase[t.phase_id] ||= []).push(t as Task);
            });
          }
        }),
      );
      return { list, phasesByProject, tasksByPhase, membersByProject, quotesByProject };
    },
  });

  // Set up real-time subscriptions for quotes and projects
  useEffect(() => {
    const channel = supabase
      .channel("user-projects-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "quotations" }, () => {
        qc.invalidateQueries({ queryKey: ["projects-detailed", user.id] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, () => {
        qc.invalidateQueries({ queryKey: ["projects-detailed", user.id] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "roadmap_phases" }, () => {
        qc.invalidateQueries({ queryKey: ["projects-detailed", user.id] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc, user.id]);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["projects-detailed", user.id] });

  const list = data?.list ?? [];

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-8 max-w-7xl">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Client Portal / Projects</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">My Projects</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Track milestones, manage task checklists, assign owners, and update progress in real time.
      </p>

      {isLoading && (
        <div className="mt-8 flex items-center gap-2 text-muted-foreground text-sm">
          <Loader2 className="size-4 animate-spin" /> Loading projects…
        </div>
      )}

      <div className="mt-8 grid gap-6">
        {list.map((p) => {
          const phases = data?.phasesByProject[p.id] ?? [];
          const members = data?.membersByProject[p.id] ?? [];
          const quotes = data?.quotesByProject[p.id] ?? [];
          const taskAgg = phases.flatMap((ph) => data?.tasksByPhase[ph.id] ?? []);
          const overallPct =
            phases.length === 0
              ? 0
              : Math.round(phases.reduce((s, ph) => s + (ph.progress ?? 0), 0) / phases.length);

          return (
            <article key={p.id} className="surface-card p-6">
              <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold">{p.name}</h2>
                  <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mt-1">
                    {p.project_type} · Current phase: {p.current_phase}
                  </p>
                </div>
                <Badge variant="secondary">{p.status}</Badge>
              </header>

              <div className="mt-5 grid sm:grid-cols-3 gap-3">
                <Metric icon={DollarSign} label="Budget" value={`$${Number(p.budget).toFixed(2)}`} />
                <Metric icon={Calendar} label="Timeline" value={p.timeline_date ? new Date(p.timeline_date).toLocaleDateString() : "—"} />
                <Metric icon={Target} label="Est. Completion" value={p.est_completion ? new Date(p.est_completion).toLocaleDateString() : "—"} />
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wide text-muted-foreground">
                  <span>Overall progress</span>
                  <span>{overallPct}% · {taskAgg.filter((t) => t.done).length}/{taskAgg.length} tasks</span>
                </div>
                <Progress value={overallPct} className="mt-2 h-2" />
              </div>

              {quotes.length > 0 && <QuotesSection projectId={p.id} quotes={quotes} onChange={() => qc.invalidateQueries({ queryKey: ["projects-detailed", user.id] })} />}

              <TeamSection projectId={p.id} members={members} onChange={() => qc.invalidateQueries({ queryKey: ["projects-detailed", user.id] })} />

              <ProjectRoadmap project={p} phases={phases} />

              <div className="mt-6 space-y-4">
                <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Milestones
                </h3>
                {phases.map((ph) => (
                  <MilestoneCard
                    key={ph.id}
                    phase={ph}
                    tasks={data?.tasksByPhase[ph.id] ?? []}
                    members={members}
                    onChange={() => qc.invalidateQueries({ queryKey: ["projects-detailed", user.id] })}
                  />
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function TeamSection({ projectId, members, onChange }: { projectId: string; members: Member[]; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "Member" });

  async function addMember() {
    if (!form.name.trim()) return;
    const { error } = await supabase.from("team_members").insert({
      project_id: projectId,
      name: form.name.trim(),
      email: form.email.trim() || null,
      role: form.role.trim() || "Member",
    });
    if (error) return toast.error(error.message);
    setForm({ name: "", email: "", role: "Member" });
    setOpen(false);
    onChange();
  }

  async function removeMember(id: string) {
    const { error } = await supabase.from("team_members").delete().eq("id", id);
    if (error) return toast.error(error.message);
    onChange();
  }

  return (
    <div className="mt-6 rounded-lg border border-border/60 bg-background/40 p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
          <Users className="size-4" /> Team
        </h3>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="bg-transparent">
              <UserPlus className="size-3.5 mr-1" /> Add member
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add team member</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <Input placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Input placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <Input placeholder="Role (e.g. Designer)" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
            </div>
            <DialogFooter>
              <Button onClick={addMember} disabled={!form.name.trim()}>Add</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {members.length === 0 ? (
        <p className="text-xs text-muted-foreground italic mt-3">No team members yet. Add one to assign tasks.</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {members.map((m) => (
            <div key={m.id} className="group flex items-center gap-2 rounded-full border border-border/60 bg-card/60 pl-1 pr-2 py-1">
              <Avatar className="size-6">
                {m.avatar_url && <AvatarImage src={m.avatar_url} alt={m.name} />}
                <AvatarFallback className="text-[10px]">{initials(m.name)}</AvatarFallback>
              </Avatar>
              <span className="text-xs font-medium">{m.name}</span>
              <span className="text-[10px] text-muted-foreground">· {m.role}</span>
              <button
                onClick={() => removeMember(m.id)}
                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition"
                aria-label="Remove member"
              >
                <Trash2 className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function QuotesSection({ projectId, quotes, onChange }: { projectId: string; quotes: any[]; onChange: () => void }) {
  async function updateQuoteStatus(id: string, status: string) {
    const { error } = await supabase.from("quotations").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Quote marked as ${status}`);
    onChange();
  }

  const pendingQuotes = quotes.filter((q) => q.status === "Sent" || q.status === "Pending");
  const approvedQuotes = quotes.filter((q) => q.status === "Approved");

  return (
    <div className="mt-6 rounded-lg border border-border/60 bg-background/40 p-4">
      <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
        <FileText className="size-4" /> Quotes & Payment
      </h3>

      {quotes.length === 0 ? (
        <p className="text-xs text-muted-foreground italic mt-3">No quotes yet.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {pendingQuotes.length > 0 && (
            <div>
              <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-2">Pending Quotes</p>
              {pendingQuotes.map((quote) => (
                <div key={quote.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-md border border-border/60 bg-accent/10 p-3 mb-2">
                  <div>
                    <p className="text-sm font-semibold">${Number(quote.amount).toLocaleString()}</p>
                    {quote.notes && <p className="text-xs text-muted-foreground mt-1">{quote.notes}</p>}
                    <p className="text-xs text-muted-foreground font-mono mt-1">{new Date(quote.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => updateQuoteStatus(quote.id, "Approved")} className="whitespace-nowrap">
                      Approve & Pay
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => updateQuoteStatus(quote.id, "Rejected")} className="whitespace-nowrap text-destructive hover:text-destructive">
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {approvedQuotes.length > 0 && (
            <div>
              <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-2">Approved Quotes</p>
              {approvedQuotes.map((quote) => (
                <div key={quote.id} className="flex items-center justify-between gap-3 rounded-md border border-border/60 bg-primary/10 p-3 mb-2">
                  <div>
                    <p className="text-sm font-semibold text-primary">${Number(quote.amount).toLocaleString()}</p>
                    {quote.notes && <p className="text-xs text-muted-foreground mt-1">{quote.notes}</p>}
                    <p className="text-xs text-muted-foreground font-mono mt-1">{new Date(quote.created_at).toLocaleDateString()}</p>
                  </div>
                  <Badge className="bg-primary">Approved</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MilestoneCard({
  phase, tasks, members, onChange,
}: { phase: Phase; tasks: Task[]; members: Member[]; onChange: () => void }) {
  const [newTask, setNewTask] = useState("");
  const [busy, setBusy] = useState(false);

  const isDone = phase.status === "Completed";
  const isActive = phase.status === "In progress" || phase.status === "In Progress";

  async function updatePhase(patch: Partial<Phase>) {
    const { error } = await supabase.from("roadmap_phases").update(patch).eq("id", phase.id);
    if (error) toast.error(error.message);
    else onChange();
  }

  async function addTask() {
    if (!newTask.trim()) return;
    setBusy(true);
    const { error } = await supabase
      .from("tasks")
      .insert({ phase_id: phase.id, title: newTask.trim(), order_index: tasks.length });
    setBusy(false);
    if (error) return toast.error(error.message);
    setNewTask("");
    onChange();
  }

  async function updateTask(id: string, patch: Partial<Task>) {
    const { error } = await supabase.from("tasks").update(patch).eq("id", id);
    if (error) toast.error(error.message);
    else onChange();
  }

  async function toggleTask(t: Task) {
    const done = !t.done;
    const status = done ? "Done" : t.status === "Done" ? "Todo" : t.status;
    await updateTask(t.id, { done, status, completed_at: done ? new Date().toISOString() : null });
    const total = tasks.length;
    const completed = tasks.filter((x) => (x.id === t.id ? done : x.done)).length;
    const pct = total === 0 ? phase.progress : Math.round((completed / total) * 100);
    const phaseStatus = pct === 100 ? "Completed" : pct > 0 ? "In progress" : "Pending";
    await supabase
      .from("roadmap_phases")
      .update({
        progress: pct,
        status: phaseStatus,
        completion_date: pct === 100 && !phase.completion_date ? new Date().toISOString().slice(0, 10) : phase.completion_date,
      })
      .eq("id", phase.id);
    onChange();
  }

  async function deleteTask(id: string) {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) return toast.error(error.message);
    onChange();
  }

  return (
    <div className="rounded-lg border border-border/60 bg-background/40 p-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex gap-3 items-start flex-1 min-w-0">
          {isDone ? <CheckCircle2 className="size-5 text-primary mt-0.5" /> :
            isActive ? <Loader2 className="size-5 text-accent animate-spin mt-0.5" /> :
            <Circle className="size-5 text-muted-foreground mt-0.5" />}
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm">{phase.name}</p>
            <p className="text-xs text-muted-foreground mt-1">{phase.description}</p>
          </div>
        </div>
        <Select value={phase.status} onValueChange={(v) => updatePhase({ status: v })}>
          <SelectTrigger className="w-full sm:w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="Pending">Pending</SelectItem>
            <SelectItem value="In progress">In progress</SelectItem>
            <SelectItem value="Completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 grid sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[10px] uppercase tracking-wide font-mono text-muted-foreground">
            Progress: {phase.progress ?? 0}%
          </label>
          <div className="mt-1 flex items-center gap-2">
            <Input
              type="number" min={0} max={100}
              value={phase.progress ?? 0}
              onChange={(e) => updatePhase({ progress: Math.max(0, Math.min(100, Number(e.target.value))) })}
              className="h-8 w-20"
            />
            <Progress value={phase.progress ?? 0} className="h-2 flex-1" />
          </div>
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wide font-mono text-muted-foreground">Completion date</label>
          <Input
            type="date"
            value={phase.completion_date ?? ""}
            onChange={(e) => updatePhase({ completion_date: e.target.value || null })}
            className="h-8 mt-1"
          />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {tasks.map((t) => {
          const owner = members.find((m) => m.id === t.assignee_id);
          return (
            <div key={t.id} className="flex flex-wrap items-center gap-2 text-sm group rounded-md border border-border/40 bg-background/40 p-2">
              <Checkbox checked={t.done} onCheckedChange={() => toggleTask(t)} />
              <span className={`flex-1 min-w-0 truncate ${t.done ? "line-through text-muted-foreground" : ""}`}>{t.title}</span>

              <Select
                value={t.assignee_id ?? "unassigned"}
                onValueChange={(v) => updateTask(t.id, { assignee_id: v === "unassigned" ? null : v })}
              >
                <SelectTrigger className="h-7 w-36 text-xs">
                  {owner ? (
                    <div className="flex items-center gap-1.5">
                      <Avatar className="size-4"><AvatarFallback className="text-[8px]">{initials(owner.name)}</AvatarFallback></Avatar>
                      <span className="truncate">{owner.name}</span>
                    </div>
                  ) : <span className="text-muted-foreground">Unassigned</span>}
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.name} · {m.role}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={t.status ?? "Todo"} onValueChange={(v) => updateTask(t.id, { status: v, done: v === "Done", completed_at: v === "Done" ? new Date().toISOString() : null })}>
                <SelectTrigger className="h-7 w-32 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TASK_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>

              <Input
                type="date"
                value={t.due_date ?? ""}
                onChange={(e) => updateTask(t.id, { due_date: e.target.value || null })}
                className="h-7 w-36 text-xs"
              />

              <Button
                size="icon" variant="ghost"
                className="size-7 opacity-0 group-hover:opacity-100"
                onClick={() => deleteTask(t.id)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          );
        })}
        {tasks.length === 0 && (
          <p className="text-xs text-muted-foreground italic">No tasks yet — add one below.</p>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); addTask(); }} className="mt-3 flex gap-2">
        <Input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="Add a task…" className="h-8 text-sm" />
        <Button type="submit" size="sm" disabled={busy || !newTask.trim()}>
          <Plus className="size-3.5 mr-1" /> Add
        </Button>
      </form>
    </div>
  );
}

function ProjectRoadmap({ project, phases }: { project: any; phases: Phase[] }) {
  const sortedPhases = phases.sort((a, b) => a.order_index - b.order_index);
  const currentPhase = project.current_phase || "Discovery & Planning";
  
  const isCurrent = (phase: Phase) => {
    return phase.name === currentPhase;
  };
  
  const getPhaseStatus = (phase: Phase) => {
    if (phase.status === "Completed") return "Completed";
    if (phase.status === "In progress" || phase.status === "In Progress") return "In progress";
    return "Pending";
  };

  const getStatusIcon = (status: string) => {
    if (status === "Completed") return <CheckCircle2 className="size-5 text-primary" />;
    if (status === "In progress") return <Loader2 className="size-5 text-accent animate-spin" />;
    return <Circle className="size-5 text-muted-foreground" />;
  };

  return (
    <div className="mt-6 rounded-lg border border-border/60 bg-background/40 p-6">
      <div className="mb-6">
        <h3 className="font-display text-base font-semibold">Project Roadmap</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Current phase is <span className="font-semibold">{project.current_phase || "Discovery & Planning"}</span>
          {project.est_completion && `. Estimated completion: ${new Date(project.est_completion).toLocaleDateString()}.`}
        </p>
        {project.status === "LIVE" && <Badge className="mt-2">LIVE</Badge>}
      </div>

      <div className="space-y-3">
        {sortedPhases.map((phase, idx) => {
          const status = getPhaseStatus(phase);
          const current = isCurrent(phase);
          
          return (
            <div key={phase.id} className="flex gap-4">
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center justify-center">
                  {getStatusIcon(status)}
                </div>
                {idx < sortedPhases.length - 1 && (
                  <div className={`w-0.5 h-8 ${status === "Completed" ? "bg-primary" : status === "In progress" ? "bg-accent" : "bg-border"}`} />
                )}
              </div>
              
              <div className="flex-1 pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className={`${current ? "font-semibold" : ""}`}>
                    <p className="text-sm font-medium">{idx + 1}. {phase.name}</p>
                    {phase.description && (
                      <p className="text-xs text-muted-foreground mt-1">{phase.description}</p>
                    )}
                  </div>
                  <Badge variant={status === "Completed" ? "default" : status === "In progress" ? "secondary" : "outline"}>
                    {status}
                  </Badge>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Metric({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="rounded-md border border-border/50 bg-background/30 p-3">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide font-mono text-muted-foreground">
        <Icon className="size-3" /> {label}
      </div>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}
