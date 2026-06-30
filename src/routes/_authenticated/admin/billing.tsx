import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Plus, FileText, Edit2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/billing")({
  head: () => ({ meta: [{ title: "Invoices & Quotes — Admin" }] }),
  component: BillingPage,
});

function BillingPage() {
  const qc = useQueryClient();
  const [openQuote, setOpenQuote] = useState(false);
  const [openInvoice, setOpenInvoice] = useState(false);

  const { data } = useQuery({
    queryKey: ["admin-billing"],
    queryFn: async () => {
      const [projectsRes, profilesRes, quotations, invoices] = await Promise.all([
        supabase
          .from("projects")
          .select("id, name, user_id, status, current_phase, budget"),
        supabase.from("profiles").select("id, full_name, email"),
        supabase.from("quotations").select("*").order("created_at", { ascending: false }),
        supabase.from("invoices").select("*").order("issued_at", { ascending: false }),
      ]);

      const profiles = (profilesRes.data ?? []).reduce((acc: Record<string, any>, profile: any) => {
        acc[profile.id] = profile;
        return acc;
      }, {} as Record<string, any>);

      const projects = (projectsRes.data ?? []).map((project: any) => ({
        ...project,
        profiles: profiles[project.user_id] ?? null,
      }));

      return {
        projects,
        quotations: quotations.data ?? [],
        invoices: invoices.data ?? [],
        profiles,
      };
    },
  });

  // Set up real-time subscriptions
  useEffect(() => {
    const quotesChannel = supabase
      .channel("admin-quotations-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "quotations" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-billing"] });
        qc.invalidateQueries({ queryKey: ["projects-detailed"] });
      })
      .subscribe();

    const invoicesChannel = supabase
      .channel("admin-invoices-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "invoices" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-billing"] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(quotesChannel);
      supabase.removeChannel(invoicesChannel);
    };
  }, [qc]);

  return (
    <div className="p-8 max-w-7xl space-y-10">
      <header>
        <h1 className="font-display text-3xl font-semibold">Invoices & quotes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Issue quotations, track invoices, and reconcile payments.</p>
      </header>

      <section>
        <h2 className="font-display text-lg font-semibold mb-4">Payment History</h2>
        <PaymentHistory 
          quotations={data?.quotations ?? []} 
          projects={data?.projects ?? []} 
          profiles={data?.profiles ?? {}} 
        />
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Quotations</h2>
          <Dialog open={openQuote} onOpenChange={setOpenQuote}>
            <DialogTrigger asChild><Button size="sm"><Plus className="size-3.5 mr-1" /> New quote</Button></DialogTrigger>
            <QuoteForm projects={data?.projects ?? []} onDone={() => { setOpenQuote(false); qc.invalidateQueries({ queryKey: ["admin-billing"] }); }} />
          </Dialog>
        </div>
        <BillingTable rows={data?.quotations ?? []} projects={data?.projects ?? []} profiles={data?.profiles ?? {}} type="quote" onChange={() => qc.invalidateQueries({ queryKey: ["admin-billing"] })} />
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Invoices</h2>
          <Dialog open={openInvoice} onOpenChange={setOpenInvoice}>
            <DialogTrigger asChild><Button size="sm"><Plus className="size-3.5 mr-1" /> New invoice</Button></DialogTrigger>
            <InvoiceForm projects={data?.projects ?? []} onDone={() => { setOpenInvoice(false); qc.invalidateQueries({ queryKey: ["admin-billing"] }); }} />
          </Dialog>
        </div>
        <BillingTable rows={data?.invoices ?? []} projects={data?.projects ?? []} profiles={data?.profiles ?? {}} type="invoice" onChange={() => qc.invalidateQueries({ queryKey: ["admin-billing"] })} />
      </section>
    </div>
  );
}

function BillingTable({ rows, projects, profiles, type, onChange }: { rows: any[]; projects: any[]; profiles: Record<string, any>; type: "quote" | "invoice"; onChange: () => void }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function setStatus(id: string, status: string) {
    const { error } = await supabase.from(type === "quote" ? "quotations" : "invoices").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Updated");
    onChange();
  }

  async function saveEdit(id: string) {
    if (!editAmount || Number(editAmount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    setSaving(true);
    try {
      const updateData: any = { amount: Number(editAmount) };
      if (type === "quote") {
        updateData.notes = editNotes;
      }

      const { error } = await supabase
        .from(type === "quote" ? "quotations" : "invoices")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;

      // If it's a quote, notify the user about the update
      if (type === "quote") {
        const quote = rows.find((r) => r.id === id);
        const proj = projects.find((p) => p.id === quote.project_id);
        const client = proj?.profiles;

        if (client) {
          await supabase.from("notifications").insert({
            user_id: proj.user_id,
            title: "Quote Updated",
            message: `Your quote for ${proj.name} has been updated to $${Number(editAmount).toLocaleString()}`,
            type: "quote",
            link: "/projects",
          });
        }
      }

      toast.success("Updated and client notified");
      setEditingId(null);
      onChange();
    } catch (err) {
      console.error("Error saving:", err);
      toast.error("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-3 surface-card overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-secondary/40 text-[10px] uppercase tracking-widest font-mono text-muted-foreground">
          <tr>
            <th className="text-left px-4 py-3">#</th>
            <th className="text-left px-4 py-3">Client</th>
            <th className="text-left px-4 py-3">Project</th>
            <th className="text-left px-4 py-3">Amount</th>
            <th className="text-left px-4 py-3">Status</th>
            <th className="text-left px-4 py-3">Date</th>
            <th className="text-left px-4 py-3"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const proj = projects.find((p) => p.id === r.project_id);
            const client = proj?.profiles;
            const isEditing = editingId === r.id;

            return (
              <tr key={r.id} className="border-t border-border/60">
                <td className="px-4 py-3 font-mono text-xs">{(r.id as string).slice(0, 8)}</td>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-xs font-medium">{proj?.profiles?.full_name ?? "Unknown"}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{proj?.profiles?.email || "—"}</p>
                  </div>
                </td>
                <td className="px-4 py-3">{proj?.name ?? "—"}</td>
                <td className="px-4 py-3">
                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <span className="text-xs">$</span>
                      <Input
                        type="number"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        className="h-6 w-20 text-xs"
                        step="0.01"
                        min="0"
                      />
                    </div>
                  ) : (
                    `$${Number(r.amount).toLocaleString()}`
                  )}
                </td>
                <td className="px-4 py-3">
                  <Select value={r.status} onValueChange={(v) => setStatus(r.id, v)}>
                    <SelectTrigger className="h-7 w-32 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(type === "quote"
                        ? ["Pending", "Sent", "Approved", "Rejected"]
                        : ["Pending", "Sent", "Paid", "Overdue"]
                      ).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{new Date(r.created_at ?? r.issued_at).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-right">
                  {isEditing ? (
                    <div className="flex gap-1 justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-xs"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        className="h-6 text-xs"
                        onClick={() => saveEdit(r.id)}
                        disabled={saving}
                      >
                        {saving ? "Saving..." : "Push"}
                      </Button>
                    </div>
                  ) : (
                    type === "quote" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 text-xs"
                        onClick={() => {
                          setEditingId(r.id);
                          setEditAmount(String(r.amount));
                          setEditNotes(r.notes || "");
                        }}
                      >
                        <Edit2 className="size-3" />
                      </Button>
                    )
                  )}
                </td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">No {type === "quote" ? "quotations" : "invoices"} yet.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function PaymentHistory({ quotations, projects, profiles }: { quotations: any[]; projects: any[]; profiles: Record<string, any> }) {
  const approvedQuotes = quotations.filter((q) => q.status === "Approved");

  if (approvedQuotes.length === 0) {
    return (
      <div className="surface-card p-6">
        <p className="text-sm text-muted-foreground italic">No payments received yet.</p>
      </div>
    );
  }

  return (
    <div className="surface-card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-secondary/40 text-[10px] uppercase tracking-widest font-mono text-muted-foreground">
          <tr>
            <th className="text-left px-4 py-3">Client</th>
            <th className="text-left px-4 py-3">Project</th>
            <th className="text-left px-4 py-3">Amount</th>
            <th className="text-left px-4 py-3">Job Status</th>
            <th className="text-left px-4 py-3">Phase</th>
            <th className="text-left px-4 py-3">Date Approved</th>
          </tr>
        </thead>
        <tbody>
          {approvedQuotes.map((q) => {
            const proj = projects.find((p) => p.id === q.project_id);
            const client = proj?.profiles || null;
            
            return (
              <tr key={q.id} className="border-t border-border/60 hover:bg-accent/5">
                <td className="px-4 py-3">
                  <div>
                    <p className="text-sm font-medium">{client?.full_name || "Unknown"}</p>
                    <p className="text-xs text-muted-foreground font-mono">{client?.email || "—"}</p>
                  </div>
                </td>
                <td className="px-4 py-3 font-medium">{proj?.name || "—"}</td>
                <td className="px-4 py-3 font-semibold text-primary">${Number(q.amount).toLocaleString()}</td>
                <td className="px-4 py-3">
                  <Badge variant="secondary" className="capitalize">{proj?.status || "—"}</Badge>
                </td>
                <td className="px-4 py-3 text-xs">{proj?.current_phase || "—"}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{new Date(q.created_at).toLocaleDateString()}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function QuoteForm({ projects, onDone }: { projects: any[]; onDone: () => void }) {
  const [form, setForm] = useState({ project_id: "", amount: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  
  async function save() {
    if (!form.project_id || !form.amount) {
      toast.error("Please select a project and enter an amount");
      return;
    }

    setSaving(true);
    try {
      const { error, data } = await supabase.from("quotations").insert({
        project_id: form.project_id,
        amount: Number(form.amount),
        status: "Sent",
        notes: form.notes,
      }).select().single();
      
      if (error) throw error;
      
      // Send notification to client
      const proj = projects.find((p) => p.id === form.project_id);
      if (proj) {
        await supabase.from("notifications").insert({
          user_id: proj.user_id,
          title: "New Quote Available",
          message: `A quote of $${Number(form.amount).toLocaleString()} has been sent for ${proj.name}`,
          type: "quote",
          link: "/projects",
        });
      }
      
      toast.success("Quote sent to client");
      
      // Invalidate both admin and user queries
      qc.invalidateQueries({ queryKey: ["admin-billing"] });
      qc.invalidateQueries({ queryKey: ["projects-detailed"], exact: false });
      
      setForm({ project_id: "", amount: "", notes: "" });
      onDone();
    } catch (err) {
      console.error("Error saving quote:", err);
      toast.error("Failed to send quote");
    } finally {
      setSaving(false);
    }
  }
  
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>Send quotation to client</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <div>
          <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Project</label>
          <Select value={form.project_id} onValueChange={(v) => setForm({ ...form, project_id: v })}>
            <SelectTrigger className="mt-1"><SelectValue placeholder="Select project" /></SelectTrigger>
            <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Amount</label>
          <Input 
            type="number" 
            placeholder="0.00" 
            value={form.amount} 
            onChange={(e) => setForm({ ...form, amount: e.target.value })} 
            className="mt-1"
            disabled={saving}
          />
        </div>
        <div>
          <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Notes (optional)</label>
          <Input 
            placeholder="e.g., Phase 1 Development" 
            value={form.notes} 
            onChange={(e) => setForm({ ...form, notes: e.target.value })} 
            className="mt-1"
            disabled={saving}
          />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={() => setForm({ project_id: "", amount: "", notes: "" })} disabled={saving}>Clear</Button>
        <Button onClick={save} disabled={saving}>
          {saving ? "Sending..." : "Send Quote"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function InvoiceForm({ projects, onDone }: { projects: any[]; onDone: () => void }) {
  const [form, setForm] = useState({ project_id: "", amount: "", invoice_number: "" });
  async function save() {
    if (!form.project_id || !form.amount) return;
    const { error } = await supabase.from("invoices").insert({
      project_id: form.project_id,
      amount: Number(form.amount),
      status: "Unpaid",
      invoice_number: form.invoice_number || null,
    });
    if (error) return toast.error(error.message);
    toast.success("Invoice created");
    onDone();
  }
  return (
    <DialogContent>
      <DialogHeader><DialogTitle>New invoice</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <Select value={form.project_id} onValueChange={(v) => setForm({ ...form, project_id: v })}>
          <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
          <SelectContent>{projects.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
        </Select>
        <Input type="number" placeholder="Amount" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
        <Input placeholder="Invoice # (optional)" value={form.invoice_number} onChange={(e) => setForm({ ...form, invoice_number: e.target.value })} />
      </div>
      <DialogFooter><Button onClick={save}>Create</Button></DialogFooter>
    </DialogContent>
  );
}
