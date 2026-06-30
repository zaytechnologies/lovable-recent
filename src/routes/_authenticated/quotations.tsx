import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ensureProjectForUser } from "@/lib/portal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/quotations")({
  head: () => ({ meta: [{ title: "Quotations — Zaytechy" }] }),
  component: QuotationsPage,
});

function QuotationsPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busyQuoteId, setBusyQuoteId] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["quotations", user.id],
    queryFn: async () => {
      const project = await ensureProjectForUser(user.id);
      const { data } = await supabase.from("quotations").select("*").eq("project_id", project.id).order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  async function approveQuote(quoteId: string) {
    setBusyQuoteId(quoteId);

    const { error } = await supabase.from("quotations").update({ status: "Approved" }).eq("id", quoteId);
    if (error) {
      setBusyQuoteId(null);
      toast.error(error.message);
      return;
    }

    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["quotations", user.id] }),
      queryClient.invalidateQueries({ queryKey: ["invoices", user.id] }),
    ]);

    toast.success("Quote approved.");
    navigate({ to: "/invoices" });
  }

  return (
    <div className="px-6 lg:px-10 py-8 max-w-7xl">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Client Portal / Quotations</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Quotations</h1>

      <div className="mt-8 surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/40 text-xs uppercase tracking-wide font-mono text-muted-foreground">
            <tr>
              <th className="text-left p-4">Date</th>
              <th className="text-left p-4">Amount</th>
              <th className="text-left p-4">Status</th>
              <th className="text-left p-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {(data ?? []).map((q) => (
              <tr key={q.id} className="border-t border-border/60">
                <td className="p-4 font-mono text-xs">{new Date(q.created_at).toLocaleDateString()}</td>
                <td className="p-4 font-medium">${Number(q.amount).toFixed(2)}</td>
                <td className="p-4"><Badge variant="secondary">{q.status}</Badge></td>
                <td className="p-4">
                  {q.status === "Sent" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => approveQuote(q.id)}
                      disabled={busyQuoteId != null}
                    >
                      {busyQuoteId === q.id ? "Approving…" : "Approve"}
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </td>
              </tr>
            ))}
            {(data ?? []).length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No quotations yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
