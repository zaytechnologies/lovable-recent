import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { ensureProjectForUser } from "@/lib/portal";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — Zaytechy" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["settings-project", user.id],
    queryFn: async () => ensureProjectForUser(user.id),
  });

  const [form, setForm] = useState({
    name: "", project_type: "", budget: 0, timeline_date: "",
    est_completion: "", business_goal: "", meeting_link: "",
  });

  useEffect(() => {
    if (!data) return;
    setForm({
      name: data.name,
      project_type: data.project_type,
      budget: Number(data.budget),
      timeline_date: data.timeline_date ?? "",
      est_completion: data.est_completion ?? "",
      business_goal: data.business_goal ?? "",
      meeting_link: data.meeting_link ?? "",
    });
  }, [data]);

  async function save() {
    if (!data) return;
    const { error } = await supabase.from("projects").update({
      name: form.name,
      project_type: form.project_type,
      budget: form.budget,
      timeline_date: form.timeline_date || null,
      est_completion: form.est_completion || null,
      business_goal: form.business_goal,
      meeting_link: form.meeting_link,
    }).eq("id", data.id);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    qc.invalidateQueries();
  }

  return (
    <div className="px-6 lg:px-10 py-8 max-w-3xl">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Client Portal / Settings</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Project Settings</h1>

      <div className="mt-8 surface-card p-6 space-y-4">
        <Field label="Project name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Type"><Input value={form.project_type} onChange={(e) => setForm({ ...form, project_type: e.target.value })} /></Field>
          <Field label="Budget ($)"><Input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })} /></Field>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Timeline"><Input type="date" value={form.timeline_date} onChange={(e) => setForm({ ...form, timeline_date: e.target.value })} /></Field>
          <Field label="Est. completion"><Input type="date" value={form.est_completion} onChange={(e) => setForm({ ...form, est_completion: e.target.value })} /></Field>
        </div>
        <Field label="Google Meet link"><Input value={form.meeting_link} onChange={(e) => setForm({ ...form, meeting_link: e.target.value })} placeholder="https://meet.google.com/…" /></Field>
        <Field label="3-Month business goal">
          <Textarea rows={4} value={form.business_goal} onChange={(e) => setForm({ ...form, business_goal: e.target.value })} />
        </Field>
        <div className="pt-2"><Button onClick={save}>Save changes</Button></div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-xs font-mono uppercase tracking-wide text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
