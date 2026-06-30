import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/messages")({
  head: () => ({ meta: [{ title: "Messages — Admin" }] }),
  component: AdminMessagesPage,
});

function AdminMessagesPage() {
  const qc = useQueryClient();
  const [reply, setReply] = useState<Record<string, string>>({});
  const { data } = useQuery({
    queryKey: ["admin-messages"],
    queryFn: async () => {
      const [messagesRes, projectsRes, profilesRes] = await Promise.all([
        supabase.from("messages").select("*").order("created_at", { ascending: true }),
        supabase.from("projects").select("id, name, user_id"),
        supabase.from("profiles").select("id, full_name, email"),
      ]);

      if (messagesRes.error) throw messagesRes.error;
      if (projectsRes.error) throw projectsRes.error;
      if (profilesRes.error) throw profilesRes.error;

      return {
        messages: messagesRes.data ?? [],
        projects: projectsRes.data ?? [],
        profiles: profilesRes.data ?? [],
      };
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to load admin messages");
    },
  });

  const conversations = useMemo(() => {
    if (!data) return [];
    const projectsMap = new Map(data.projects.map((project: any) => [project.id, project]));
    const profilesMap = new Map(data.profiles.map((profile: any) => [profile.id, profile]));

    const convMap: Record<string, any> = {};
    data.messages.forEach((message: any) => {
      const project = projectsMap.get(message.project_id);
      const client = project ? profilesMap.get(project.user_id) : null;
      const conversation = convMap[message.project_id] ?? {
        project,
        projectId: message.project_id,
        client,
        messages: [],
        lastUpdated: message.created_at,
      };
      conversation.messages.push(message);
      conversation.lastUpdated = message.created_at;
      convMap[message.project_id] = conversation;
    });

    return Object.values(convMap)
      .map((conversation) => ({
        ...conversation,
        messages: conversation.messages.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
      }))
      .sort((a: any, b: any) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime());
  }, [data]);

  useEffect(() => {
    const channel = supabase
      .channel("admin-messages")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-messages"] });
      })
      .subscribe();

    return () => {
      try { supabase.removeChannel(channel); } catch (e) {}
    };
  }, [qc]);

  async function sendReply(message: any) {
    const body = reply[message.id]?.trim();
    if (!body) return;
    const { error } = await supabase.from("messages").insert({
      project_id: message.project_id,
      sender_name: "Admin",
      body,
    });
    if (error) return toast.error(error.message);
    toast.success("Reply sent");
    setReply((r) => ({ ...r, [message.id]: "" }));
    qc.invalidateQueries({ queryKey: ["admin-messages"] });
  }

  return (
    <div className="p-8 max-w-6xl">
      <h1 className="font-display text-3xl font-semibold">Messages</h1>
      <p className="mt-1 text-sm text-muted-foreground">Conversations with clients, grouped by project.</p>

      <div className="mt-6 space-y-8">
        {conversations.length > 0 ? (
          conversations.map((conversation: any) => (
            <section key={conversation.project?.id ?? conversation.client?.id ?? Math.random()} className="surface-card overflow-hidden">
              <div className="p-6 border-b border-border/70 bg-background/80">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">Conversation</p>
                    <h2 className="mt-2 text-xl font-semibold text-foreground">{conversation.project?.name ?? "Unknown project"}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Client: {conversation.client?.full_name ?? conversation.client?.email ?? "Unknown client"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-right text-sm text-muted-foreground">
                    <span>{conversation.messages.length} message{conversation.messages.length === 1 ? "" : "s"}</span>
                    <span>•</span>
                    <span>{new Date(conversation.lastUpdated).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div className="flex flex-col gap-4">
                  {conversation.messages.map((m: any) => {
                    const isAdmin = m.sender_name === "Admin";
                    return (
                      <div key={m.id} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] rounded-3xl border px-4 py-3 shadow-sm ${isAdmin ? "border-slate-300 bg-slate-950 text-slate-100" : "border-border/60 bg-slate-100 text-slate-900"}`}>
                          <div className={`mb-2 flex items-center justify-between gap-3 text-xs uppercase tracking-[0.3em] ${isAdmin ? "text-slate-400" : "text-slate-500"}`}>
                            <span className="font-semibold">{isAdmin ? "Admin" : m.sender_name || "Client"}</span>
                            <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="text-sm leading-6 whitespace-pre-wrap">{m.body}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-3xl border border-border/70 bg-background/80 p-4">
                  <p className="text-sm font-semibold text-foreground mb-3">Reply to this conversation</p>
                  <Textarea
                    rows={4}
                    value={reply[conversation.projectId] ?? ""}
                    onChange={(e) => setReply((r) => ({ ...r, [conversation.projectId]: e.target.value }))}
                    placeholder="Type your reply…"
                  />
                  <div className="mt-3 flex justify-end">
                    <Button
                      size="sm"
                      onClick={async () => {
                        const body = (reply[conversation.projectId] ?? "").trim();
                        if (!body) return;
                        const { error } = await supabase.from("messages").insert({
                          project_id: conversation.projectId,
                          sender_name: "Admin",
                          body,
                        });
                        if (error) {
                          toast.error(error.message);
                          return;
                        }
                        toast.success("Reply sent");
                        setReply((r) => ({ ...r, [conversation.projectId]: "" }));
                        qc.invalidateQueries({ queryKey: ["admin-messages"] });
                      }}
                      disabled={!(reply[conversation.projectId] ?? "").trim()}
                    >
                      Send reply
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          ))
        ) : (
          <div className="rounded-3xl border border-border/60 bg-secondary p-10 text-center text-sm text-muted-foreground">
            No messages yet.
          </div>
        )}
      </div>
    </div>
  );
}
