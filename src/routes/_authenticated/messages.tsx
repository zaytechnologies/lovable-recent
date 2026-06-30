import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { ensureProjectForUser } from "@/lib/portal";

export const Route = createFileRoute("/_authenticated/messages")({
  head: () => ({ meta: [{ title: "Messages — Zaytechy" }] }),
  component: MessagesPage,
});

function MessagesPage() {
  const { user } = Route.useRouteContext();
  const qc = useQueryClient();
  const [text, setText] = useState("");

  const { data } = useQuery({
    queryKey: ["messages", user.id],
    queryFn: async () => {
      const project = await ensureProjectForUser(user.id);
      const { data } = await supabase.from("messages").select("*").eq("project_id", project.id).order("created_at");
      return { project, list: data ?? [] };
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to load messages");
    },
  });

  useEffect(() => {
    const projectId = data?.project?.id;
    if (!projectId) return;

    const channel = supabase
      .channel(`messages-project-${projectId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `project_id=eq.${projectId}` }, () => {
        qc.invalidateQueries({ queryKey: ["messages", user.id] });
      })
      .subscribe();

    return () => {
      try { supabase.removeChannel(channel); } catch (e) {}
    };
  }, [data?.project?.id, qc, user.id]);

  async function send() {
    if (!text.trim() || !data) return;
    const { error } = await supabase.from("messages").insert({
      project_id: data.project.id,
      sender_id: user.id,
      sender_name: (user.user_metadata?.full_name as string) || user.email || "Client",
      body: text.trim(),
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    setText("");
    qc.invalidateQueries({ queryKey: ["messages", user.id] });
  }

  return (
    <div className="px-6 lg:px-10 py-8 max-w-4xl">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Client Portal / Messages</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Messages</h1>

      <div className="mt-8 surface-card p-6 flex flex-col h-[60vh]">
        <div className="flex-1 overflow-y-auto space-y-3 pr-2">
          {(data?.list ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-12">No messages yet. Say hi to your project team.</p>
          )}
          {(data?.list ?? []).map((m) => {
            const mine = m.sender_id === user.id;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[75%] rounded-lg px-4 py-2.5 text-sm ${mine ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                  <p className="text-[10px] font-mono uppercase opacity-70">{m.sender_name}</p>
                  <p className="mt-0.5">{m.body}</p>
                </div>
              </div>
            );
          })}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mt-4 flex gap-2">
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" />
          <Button type="submit"><Send className="size-4" /></Button>
        </form>
      </div>
    </div>
  );
}
