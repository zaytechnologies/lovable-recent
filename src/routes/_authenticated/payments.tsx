import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CreditCard, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { ensureProjectForUser } from "@/lib/portal";
import { confirmPaystackTransaction, initializePaystackCheckout } from "@/utils/payments.functions";

const paystackPublicKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({ meta: [{ title: "Payments — Zaytechy" }] }),
  component: PaymentsPage,
});

function PaymentsPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const initializePaystackCheckoutFn = useServerFn(initializePaystackCheckout);
  const confirmPaystackTransactionFn = useServerFn(confirmPaystackTransaction);

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<"idle" | "verifying" | "success" | "error">("idle");
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["payments", user.id],
    queryFn: async () => {
      const project = await ensureProjectForUser(user.id);
      const [invoicesRes, quotesRes] = await Promise.all([
        supabase
          .from("invoices")
          .select("*")
          .eq("project_id", project.id)
          .order("issued_at", { ascending: false }),
        supabase
          .from("quotations")
          .select("*")
          .eq("project_id", project.id)
          .order("created_at", { ascending: false }),
      ]);

      if (invoicesRes.error) throw invoicesRes.error;
      if (quotesRes.error) throw quotesRes.error;

      return {
        invoices: invoicesRes.data ?? [],
        quote: quotesRes.data?.[0] ?? null,
      };
    },
  });

  useEffect(() => {
    if (typeof window === "undefined" || verificationStatus !== "idle") return;
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref");
    if (!reference) return;

    setVerificationStatus("verifying");
    confirmPaystackTransactionFn({ data: { reference } })
      .then((result) => {
        queryClient.invalidateQueries({ queryKey: ["payments", user.id] });
        setVerificationStatus("success");
        setVerificationMessage(
          result?.invoiceId
            ? `Payment verified successfully. Invoice ${result.invoiceId} was updated.`
            : "Payment verified successfully.",
        );
        toast.success("Payment verified successfully.");
      })
      .catch((error) => {
        console.error("Paystack verification failed", error);
        setVerificationStatus("error");
        setVerificationMessage(
          error?.message || "There was a problem verifying your payment. Please contact support.",
        );
        toast.error("Unable to verify payment.");
      })
      .finally(() => {
        const url = new URL(window.location.href);
        url.searchParams.delete("reference");
        url.searchParams.delete("trxref");
        const cleanUrl = url.pathname + (url.search ? `?${url.searchParams.toString()}` : "");
        window.history.replaceState({}, "", cleanUrl);
      });
  }, [confirmPaystackTransactionFn, queryClient, user.id, verificationStatus]);

  const invoices = (data as { invoices: any[]; quote: any } | null)?.invoices ?? [];
  const quote = (data as { invoices: any[]; quote: any } | null)?.quote ?? null;
  const latestInvoice = invoices[0] ?? null;
  const total = invoices.reduce((s, i) => s + Number(i.amount), 0);
  const paid = invoices.reduce((s, i) => s + Number(i.amount_paid), 0);
  const invoiceDue = latestInvoice && Number(latestInvoice.amount ?? 0) > 0
    ? Math.max(Number(latestInvoice.amount ?? 0) - Number(latestInvoice.amount_paid ?? 0), 0)
    : 0;
  const quoteDue = quote ? Number(quote.amount ?? 0) : 0;
  const dueAmount = invoiceDue > 0 ? invoiceDue : quoteDue;
  const balance = dueAmount;
  const pct = total > 0 ? Math.round((paid / total) * 100) : 0;

  async function makePayment() {
    if (dueAmount <= 0) {
      toast.info("No outstanding payment due.");
      return;
    }

    const email = user.email ?? "";
    if (!email) {
      toast.error("Your account needs an email address to complete payment.");
      return;
    }

    const fullName = String(user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "");
    const project = await ensureProjectForUser(user.id);
    if (!project?.id) {
      toast.error("Unable to start payment: no project found.");
      return;
    }

    try {
      if (!paystackPublicKey) {
        throw new Error("Paystack public key is not configured. Set VITE_PAYSTACK_PUBLIC_KEY in .env.");
      }

      setPaymentLoading(true);
      const invoiceId = invoiceDue > 0 ? latestInvoice?.id : undefined;
      const quoteId = invoiceDue > 0 ? undefined : quote?.id;
      const result = (await initializePaystackCheckoutFn({
        data: {
          invoiceId,
          quoteId,
          projectId: project.id,
          amount: dueAmount,
          email,
          name: fullName,
          callbackPath: "/_authenticated/payments",
        },
      } as any)) as { authorizationUrl: string; accessCode?: string; reference?: string };

      if (!result?.authorizationUrl) {
        throw new Error("Paystack did not return a checkout URL.");
      }

      window.location.href = result.authorizationUrl;
    } catch (paymentError) {
      console.error("Failed to start Paystack payment", paymentError);
      const errorMessage =
        paymentError instanceof Error
          ? paymentError.message
          : paymentError && typeof paymentError === "object" && "message" in paymentError
          ? String((paymentError as any).message)
          : String(paymentError);
      toast.error(`Unable to initiate payment. ${errorMessage}`);
    } finally {
      setPaymentLoading(false);
    }
  }

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-8 max-w-7xl">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Client Portal / Payments</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Payments</h1>
      <p className="mt-2 text-sm text-muted-foreground">View your billing history and settle outstanding balances securely.</p>

      {verificationStatus !== "idle" && (
        <div className="mt-6 rounded-2xl border border-border/70 bg-surface p-4 text-sm">
          <div className="flex items-center gap-3">
            {verificationStatus === "verifying" ? (
              <Loader2 className="size-4 animate-spin text-primary" />
            ) : verificationStatus === "success" ? (
              <CheckCircle2 className="size-4 text-emerald-500" />
            ) : (
              <Clock className="size-4 text-amber-500" />
            )}
            <div>
              <p className="font-medium">
                {verificationStatus === "verifying"
                  ? "Verifying payment..."
                  : verificationStatus === "success"
                  ? "Payment confirmed"
                  : "Payment verification failed"}
              </p>
              {verificationMessage && <p className="text-muted-foreground">{verificationMessage}</p>}
            </div>
          </div>
        </div>
      )}

      <div className="mt-8 grid sm:grid-cols-3 gap-4">
        <Stat label="Total billed" value={`$${total.toFixed(2)}`} />
        <Stat label="Amount paid" value={`$${paid.toFixed(2)}`} sub={`${pct}% complete`} />
        <Stat label="Balance due" value={`$${balance.toFixed(2)}`} accent />
      </div>

      <div className="mt-6 surface-card p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-semibold">Make a secure payment</h3>
          <p className="text-sm text-muted-foreground mt-1">Pay outstanding balance with card or bank transfer.</p>
        </div>
        <Button onClick={makePayment} disabled={dueAmount <= 0 || paymentLoading}>
          <CreditCard className="size-4 mr-1.5" /> {paymentLoading ? "Redirecting..." : `Pay $${dueAmount.toFixed(2)}`}
        </Button>
      </div>

      <div className="mt-8">
        <h2 className="font-display text-xl font-semibold mb-3">Payment history</h2>
        <div className="surface-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-secondary/40 text-xs uppercase tracking-wide font-mono text-muted-foreground">
              <tr>
                <th className="text-left p-4">Date</th>
                <th className="text-left p-4">Invoice</th>
                <th className="text-left p-4">Amount</th>
                <th className="text-left p-4">Paid</th>
                <th className="text-left p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((i) => {
                const fullyPaid = Number(i.amount_paid) >= Number(i.amount) && Number(i.amount) > 0;
                return (
                  <tr key={i.id} className="border-t border-border/60">
                    <td className="p-4 font-mono text-xs">{new Date(i.issued_at).toLocaleDateString()}</td>
                    <td className="p-4 font-mono">{i.invoice_number ?? "—"}</td>
                    <td className="p-4">${Number(i.amount).toFixed(2)}</td>
                    <td className="p-4">${Number(i.amount_paid).toFixed(2)}</td>
                    <td className="p-4">
                      <Badge variant="secondary" className="gap-1">
                        {fullyPaid ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
                        {i.status}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
              {invoices.length === 0 && (
                <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No payment history yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`surface-card p-5 ${accent ? "ring-1 ring-primary/30" : ""}`}>
      <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-2 font-display text-2xl font-semibold ${accent ? "text-primary" : ""}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
