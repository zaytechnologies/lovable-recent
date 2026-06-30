import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { sendResendEmail } from "@/utils/resend.functions";

export const Route = createFileRoute("/_authenticated/admin/email-templates")({
  head: () => ({ meta: [{ title: "Email Templates — Admin" }] }),
  component: EmailTemplatesPage,
});

const TEMPLATES = [
  {
    id: "welcome",
    name: "Welcome email",
    description: "Welcome new users and introduce them to the project portal.",
    subject: "Welcome to Zaytechy — your project is in good hands",
    body: `Hello {{name}},

Welcome to Zaytechy. Your project portal is now live, and our team is ready to move your build forward.

You can track progress, review quotes, and chat with your team directly from your dashboard.

If you have any questions, reply to this email or visit the portal at any time.

Best,
The Zaytechy team`,
    status: "Active",
  },
  {
    id: "project-update",
    name: "Project update",
    description: "Send a polished update when a phase or milestone changes.",
    subject: "Project update: your website build is progressing",
    body: `Hello {{name}},

We made progress on your project today. The latest update has been added to your dashboard and includes the current status, timeline, and next steps.

Please review the update and let us know if you'd like us to adjust anything.

Thanks,
The Zaytechy team`,
    status: "Active",
  },
  {
    id: "quote-sent",
    name: "Quote delivered",
    description: "Notify a client when a new quote is ready for review.",
    subject: "A new quote is ready for your review",
    body: `Hello {{name}},

A new quote has been prepared for your project. You can review the details, ask questions, and approve next steps from the portal.

We look forward to moving ahead once you confirm.

Warm regards,
The Zaytechy team`,
    status: "Active",
  },
  {
    id: "invoice",
    name: "Invoice sent",
    description: "Send a payment request with a clean invoice notice.",
    subject: "Invoice ready — payment details inside",
    body: `Hello {{name}},

Your latest invoice is now available in the client portal. Please review the details and complete payment by the due date to keep the project on schedule.

If you need anything changed, we are happy to help.

Best,
The Zaytechy team`,
    status: "Active",
  },
];

function EmailTemplatesPage() {
  const queryClient = useQueryClient();
  const sendEmailFn = useServerFn(sendResendEmail);
  const [selectedTemplateId, setSelectedTemplateId] = useState("welcome");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [customBody, setCustomBody] = useState("");
  const [sending, setSending] = useState(false);

  const { data: profilesData } = useQuery({
    queryKey: ["admin-email-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, full_name, email").order("full_name");
      if (error) throw error;
      return data ?? [];
    },
  });

  const selectedTemplate = useMemo(
    () => TEMPLATES.find((template) => template.id === selectedTemplateId) ?? TEMPLATES[0],
    [selectedTemplateId],
  );

  const selectedProfile = useMemo(
    () => (profilesData ?? []).find((profile: any) => profile.email === recipientEmail.trim()),
    [profilesData, recipientEmail],
  );

  function replaceTemplateTokens(text: string) {
    const name = selectedProfile?.full_name || recipientEmail.split("@")[0] || "there";
    return text.replace(/{{\s*name\s*}}/gi, name);
  }

  const previewSubject = replaceTemplateTokens(customSubject.trim() || selectedTemplate.subject);
  const previewBody = replaceTemplateTokens(customBody.trim() || selectedTemplate.body);

  async function handleSend() {
    const to = recipientEmail.trim();
    if (!to) {
      toast.error("Please select a recipient email.");
      return;
    }
    if (!previewBody.trim()) {
      toast.error("Email body cannot be empty.");
      return;
    }

    setSending(true);
    try {
      await sendEmailFn({
        data: {
          to,
          subject: previewSubject,
          body: previewBody,
          templateId: selectedTemplate.id,
          name: selectedProfile?.full_name,
        },
      });
      toast.success("Email sent successfully.");
      setCustomSubject("");
      setCustomBody("");
      queryClient.invalidateQueries({ queryKey: ["admin-email-profiles"] });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : "Failed to send email.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold">Email templates</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Send professional branded emails from admin. Select a template, choose a recipient, and send instantly with Resend.
          </p>
        </div>
        <div className="rounded-3xl border border-border/70 bg-background/80 px-4 py-3 text-sm text-muted-foreground">
          Resend API key: <span className="font-mono text-foreground">{process.env.RESEND_API_KEY ? "configured" : "fallback"}</span>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          {TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => setSelectedTemplateId(template.id)}
              className={`w-full rounded-3xl border p-5 text-left transition ${selectedTemplateId === template.id ? "border-primary/70 bg-primary/5" : "border-border/60 bg-background"}`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{template.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{template.description}</p>
                </div>
                <Badge variant={template.status === "Active" ? "default" : "outline"}>{template.status}</Badge>
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-6">
          <div className="surface-card rounded-3xl border border-border/60 p-6">
            <h2 className="text-xl font-semibold">Send email</h2>
            <div className="mt-5 grid gap-4">
              <label className="block">
                <span className="text-sm font-medium text-foreground">Recipient</span>
                <select
                  className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                  value={recipientEmail}
                  onChange={(event) => setRecipientEmail(event.target.value)}>
                  <option value="">Select a user or paste an email</option>
                  {(profilesData ?? []).map((profile: any) => (
                    <option key={profile.id} value={profile.email || ""}>
                      {profile.full_name || profile.email} — {profile.email}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium text-foreground">Or enter a custom email</span>
                <Input
                  type="email"
                  value={recipientEmail}
                  onChange={(event) => setRecipientEmail(event.target.value)}
                  placeholder="client@example.com"
                  className="mt-2"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-foreground">Subject</span>
                <Input
                  value={customSubject}
                  onChange={(event) => setCustomSubject(event.target.value)}
                  placeholder={selectedTemplate.subject}
                  className="mt-2"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium text-foreground">Message</span>
                <Textarea
                  rows={10}
                  value={customBody}
                  onChange={(event) => setCustomBody(event.target.value)}
                  placeholder={selectedTemplate.body}
                  className="mt-2"
                />
              </label>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button size="sm" onClick={handleSend} disabled={sending || sendEmailFn.isPending}>
                  {sending || sendEmailFn.isPending ? "Sending…" : <><Send className="size-4 mr-2" /> Send email</>}
                </Button>
                <span className="text-sm text-muted-foreground">
                  Professional HTML template with logo header and footer will be applied automatically.
                </span>
              </div>
            </div>
          </div>

          <div className="surface-card rounded-3xl border border-border/60 p-6">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <div className="size-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Mail className="size-4" />
              </div>
              <div>
                <p className="font-semibold">Preview</p>
                <p className="text-sm">The email body below will be rendered in a polished branded layout.</p>
              </div>
            </div>
            <div className="mt-6 rounded-3xl border border-border/60 bg-slate-950 p-6 text-left text-white">
              <div className="text-xs uppercase tracking-[0.32em] text-slate-500">Zaytechy</div>
              <h3 className="mt-3 text-xl font-semibold">{previewSubject}</h3>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-200">{previewBody}</p>
              <div className="mt-6 border-t border-slate-700 pt-4 text-xs text-slate-500">
                Zaytechy • Professional project updates for clients • hello@zaytechy.com
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
