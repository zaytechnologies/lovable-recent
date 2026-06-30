import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { ensureProjectForUser } from "@/lib/portal";
import { initializePaystackCheckout } from "@/utils/payments.functions";

export const Route = createFileRoute("/_authenticated/invoices")({
  head: () => ({ meta: [{ title: "Invoices — Zaytechy" }] }),
  component: InvoicesPage,
});

function InvoicesPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const initializePaystackCheckoutFn = useServerFn(initializePaystackCheckout);
  const [payLoading, setPayLoading] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["invoices", user.id],
    queryFn: async () => {
      const project = await ensureProjectForUser(user.id);
      const { data: invoices, error: invoicesError } = await supabase
        .from("invoices")
        .select("*")
        .eq("project_id", project.id)
        .order("issued_at", { ascending: false });

      if (invoicesError) throw invoicesError;

      return {
        project,
        invoices: invoices ?? [],
      };
    },
    retry: false,
  });

  useEffect(() => {
    const projectId = data?.project?.id;
    if (!projectId) return;

    const channel = supabase.channel(`invoice-project-${projectId}`);

    const refreshInvoices = async () => {
      await queryClient.invalidateQueries({ queryKey: ["invoices", user.id] });
    };

    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "invoices", filter: `project_id=eq.${projectId}` },
      refreshInvoices,
    );

    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "quotations", filter: `project_id=eq.${projectId}` },
      refreshInvoices,
    );

    void channel.subscribe();

    return () => {
      try {
        supabase.removeChannel(channel);
      } catch (removeError) {
        console.error("Failed to remove invoice realtime channel", removeError);
      }
    };
  }, [data?.project?.id, queryClient, user.id]);

  const invoices = (data as { project: any; invoices: any[] } | null)?.invoices ?? [];
  const project = (data as { project: any; invoices: any[] } | null)?.project ?? null;

  async function makePayment(invoiceId: string) {
    if (!project?.id) {
      toast.error("Unable to start payment: project not found.");
      return;
    }

    const invoice = invoices.find((i) => i.id === invoiceId);
    if (!invoice) {
      toast.error("Invoice not found.");
      return;
    }

    const dueAmount = Math.max(Number(invoice.amount ?? 0) - Number(invoice.amount_paid ?? 0), 0);
    if (dueAmount <= 0) {
      toast.info("This invoice is already paid.");
      return;
    }

    const email = user.email ?? "";
    if (!email) {
      toast.error("Your account needs an email address to complete payment.");
      return;
    }

    const fullName = String(user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "");

    try {
      setPayLoading(invoiceId);
      const result = (await initializePaystackCheckoutFn({
        data: {
          invoiceId,
          quoteId: undefined,
          projectId: project.id,
          amount: dueAmount,
          email,
          name: fullName,
          callbackPath: "/_authenticated/payments",
        },
      } as any)) as { authorizationUrl: string };

      if (!result?.authorizationUrl) {
        throw new Error("Paystack did not return a checkout URL.");
      }

      window.location.href = result.authorizationUrl;
    } catch (paymentError) {
      console.error("Failed to start Paystack payment", paymentError);
      toast.error("Unable to initiate payment. Please try again.");
    } finally {
      setPayLoading(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p className="text-sm text-muted-foreground">Loading invoices…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-6 lg:px-10 py-8 max-w-7xl">
        <h1 className="font-display text-2xl font-semibold">Invoices error</h1>
        <pre className="mt-4 rounded-lg border border-border/60 bg-background/80 p-4 text-sm text-red-500 overflow-x-auto">
          {String((error as Error).message || error)}
        </pre>
      </div>
    );
  }

  return (
    <div className="px-6 lg:px-10 py-8 max-w-7xl">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Client Portal / Invoices</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Invoices</h1>

      <div className="mt-8 surface-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/40 text-xs uppercase tracking-wide font-mono text-muted-foreground">
            <tr>
              <th className="text-left p-4">Invoice #</th>
              <th className="text-left p-4">Issued</th>
              <th className="text-left p-4">Amount</th>
              <th className="text-left p-4">Paid</th>
              <th className="text-left p-4">Status</th>
              <th className="text-left p-4">Action</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((i) => {
              const amount = Number(i.amount ?? 0);
              const amountPaid = Number(i.amount_paid ?? 0);
              const dueAmount = Math.max(amount - amountPaid, 0);
              const fullyPaid = dueAmount <= 0;

              return (
                <tr key={i.id} className="border-t border-border/60">
                  <td className="p-4 font-mono">{i.invoice_number ?? "—"}</td>
                  <td className="p-4 font-mono text-xs">{new Date(i.issued_at).toLocaleDateString()}</td>
                  <td className="p-4">${amount.toFixed(2)}</td>
                  <td className="p-4">${amountPaid.toFixed(2)}</td>
                  <td className="p-4"><Badge variant="secondary">{i.status}</Badge></td>
                  <td className="p-4">
                    {fullyPaid ? (
                      <span className="text-xs text-muted-foreground">Paid</span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => makePayment(i.id)}
                        disabled={Boolean(payLoading) && payLoading !== i.id}
                      >
                        {payLoading === i.id ? "Paying…" : `Pay $${dueAmount.toFixed(2)}`}
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
            {invoices.length === 0 && (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No invoices yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
