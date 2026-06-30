import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Search, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/intakes")({
  head: () => ({ meta: [{ title: "Intakes — Admin" }] }),
  component: IntakesPage,
});

function IntakesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");

  const { data } = useQuery({
    queryKey: ["admin-intakes"],
    queryFn: async () => {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, created_at")
        .order("created_at", { ascending: false });
      const ids = (profiles ?? []).map((p) => p.id);
      const [{ data: projects }, { data: usersList }] = await Promise.all([
        ids.length ? supabase.from("projects").select("*").in("user_id", ids) : Promise.resolve({ data: [] as any[] }),
        supabase.auth.admin ? Promise.resolve({ data: [] }) : Promise.resolve({ data: [] }),
      ]);
      return { profiles: profiles ?? [], projects: projects ?? [], usersList };
    },
  });

  const rows = (data?.profiles ?? []).filter((p: any) =>
    !q || (p.full_name || "").toLowerCase().includes(q.toLowerCase()),
  );

  async function updateStatus(projectId: string, status: string) {
    const { error } = await supabase.from("projects").update({ status }).eq("id", projectId);
    if (error) return toast.error(error.message);
    toast.success("Status updated");
    qc.invalidateQueries({ queryKey: ["admin-intakes"] });
    qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
  }

  return (
    <div className="p-8 max-w-7xl">
      <h1 className="font-display text-3xl font-semibold">Client intakes</h1>
      <p className="mt-1 text-sm text-muted-foreground">Review every signup and the project they kicked off.</p>

      <div className="mt-6 flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name…" className="pl-9" />
        </div>
        <Badge variant="secondary">{rows.length} clients</Badge>
      </div>

      <div className="mt-6 surface-card p-2">
        <Accordion type="multiple" className="w-full">
          {rows.map((p: any) => {
            const proj = data!.projects.find((pr: any) => pr.user_id === p.id);
            return (
              <AccordionItem key={p.id} value={p.id} className="border-border/60">
                <AccordionTrigger className="px-4 hover:no-underline">
                  <div className="flex items-center justify-between w-full pr-4">
                    <div className="text-left">
                      <p className="font-medium">{p.full_name || "Unnamed client"}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        Joined {new Date(p.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    {proj && <Badge variant="outline">{proj.status}</Badge>}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  {proj ? (
                    <div className="grid sm:grid-cols-2 gap-3 text-sm">
                      <Field label="Project">{proj.name}</Field>
                      <Field label="Type">{proj.project_type}</Field>
                      <Field label="Budget">${Number(proj.budget).toFixed(2)}</Field>
                      <Field label="Timeline">{proj.timeline_date ? new Date(proj.timeline_date).toLocaleDateString() : "—"}</Field>
                      <Field label="Phase">{proj.current_phase}</Field>

                      {proj.intake && (
                        <div className="sm:col-span-2 rounded-3xl border border-border/70 bg-surface p-4">
                          <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Intake details</p>
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            {Object.entries(proj.intake || {})
                              .filter(([k]) => k !== "raw")
                              .map(([k, v]) => {
                                const label = k.replace(/_/g, " ");
                                const value = typeof v === "object" ? JSON.stringify(v) : String(v);
                                return (
                                  <div key={k} className="rounded-2xl border border-border/60 bg-background p-3">
                                    <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">
                                      {label}
                                    </p>
                                    <p className="mt-1 text-sm leading-6 text-foreground break-words">{value}</p>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}

                      <div>
                        <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Status</p>
                        <Select value={proj.status} onValueChange={(v) => updateStatus(proj.id, v)}>
                          <SelectTrigger className="mt-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Pending">Pending</SelectItem>
                            <SelectItem value="Approved">Approved</SelectItem>
                            <SelectItem value="In Development">In Development</SelectItem>
                            <SelectItem value="Completed">Completed</SelectItem>
                            <SelectItem value="Rejected">Rejected</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="sm:col-span-2 flex gap-2 pt-2">
                        <SendQuoteDialog
                          projectId={proj.id}
                          projectName={proj.name}
                          userId={p.id}
                          clientBudget={proj.intake?.budget ?? (proj.budget ? `$${Number(proj.budget).toLocaleString()}` : undefined)}
                          onDone={() => qc.invalidateQueries({ queryKey: ["admin-intakes"] })}
                        />
                        <Button size="sm" variant="ghost" disabled>Archive</Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">No project on file.</p>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
        {rows.length === 0 && <p className="px-4 py-10 text-center text-sm text-muted-foreground">No intakes match your search.</p>}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">{label}</p>
      <p className="text-sm mt-0.5">{children}</p>
    </div>
  );
}

function SendQuoteDialog({ projectId, projectName, userId, clientBudget, onDone }: { projectId: string; projectName: string; userId: string; clientBudget?: string; onDone: () => void }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", notes: "" });
  const [saving, setSaving] = useState(false);

  const quickBudgetAmount = clientBudget ? parseBudgetValue(clientBudget) : undefined;
  const quickBudgetOptions = clientBudget ? getBudgetQuickOptions(clientBudget) : [];

  async function sendQuote() {
    if (!form.amount.trim()) {
      toast.error("Please enter an amount");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("quotations").insert({
        project_id: projectId,
        amount: Number(form.amount),
        status: "Sent",
        notes: form.notes.trim() || null,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Quote sent to client");
      setForm({ amount: "", notes: "" });
      setOpen(false);
      
      // Invalidate both admin and user queries
      await qc.invalidateQueries({ queryKey: ["admin-intakes"] });
      await qc.invalidateQueries({ queryKey: ["projects-detailed", userId] });
      await qc.invalidateQueries({ queryKey: ["admin-billing"] });
      
      onDone();
    } finally {
      setSaving(false);
    }
  }

  function parseBudgetValue(budget: string) {
    const normalized = budget.trim().toLowerCase();
    if (!normalized) return 0;

    const rangeMatch = normalized.match(/^(?:\$)?(\d+(?:\.\d+)?)[\s]*[-–][\s]*(\d+(?:\.\d+)?)(k?)$/);
    if (rangeMatch) {
      const min = Number(rangeMatch[1]);
      const max = Number(rangeMatch[2]);
      const suffix = rangeMatch[3];
      const multiplier = suffix === "k" ? 1000 : 1;
      return Number.isFinite(min) ? min * multiplier : Number.isFinite(max) ? max * multiplier : 0;
    }

    const valueMatch = normalized.match(/^(?:\$)?(\d+(?:\.\d+)?)(k?)(?:\+)?$/);
    if (!valueMatch) return 0;

    const amount = Number(valueMatch[1]);
    const suffix = valueMatch[2];
    if (!Number.isFinite(amount)) return 0;
    return suffix === "k" ? amount * 1000 : amount;
  }

  function getBudgetQuickOptions(budget: string) {
    const normalized = budget.trim();
    const options = [{ label: normalized, amount: parseBudgetValue(normalized) }];

    const rangeMatch = normalized.toLowerCase().match(/^(?:\$)?(\d+(?:\.\d+)?)[\s]*[-–][\s]*(\d+(?:\.\d+)?)(k?)$/);
    if (rangeMatch) {
      const min = Number(rangeMatch[1]);
      const max = Number(rangeMatch[2]);
      const suffix = rangeMatch[3];
      const multiplier = suffix === "k" ? 1000 : 1;
      if (Number.isFinite(min)) {
        options.push({ label: `Low end (${rangeMatch[1]}${suffix})`, amount: min * multiplier });
      }
      if (Number.isFinite(max)) {
        options.push({ label: `High end (${rangeMatch[2]}${suffix})`, amount: max * multiplier });
      }
    }

    return options.filter((option) => option.amount > 0);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-3.5 mr-1" /> Send quote
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Send quote for {projectName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Amount ($)</label>
            <Input
              type="number"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="mt-1"
            />
          </div>
          {clientBudget && (
            <div className="space-y-2">
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Client selected budget</p>
              <div className="flex flex-wrap gap-2">
                {quickBudgetOptions.map((option) => (
                  <Button
                    key={option.label}
                    size="sm"
                    variant="outline"
                    onClick={() => setForm((prev) => ({ ...prev, amount: String(option.amount) }))}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <div>
            <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Notes (optional)</label>
            <Input
              placeholder="e.g., Phase 1 - Design & Discovery"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={sendQuote} disabled={saving || !form.amount.trim()}>
            {saving ? "Sending..." : "Send quote"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
