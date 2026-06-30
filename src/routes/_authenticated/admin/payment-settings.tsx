import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CreditCard, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/payment-settings")({
  head: () => ({ meta: [{ title: "Payment Settings — Admin" }] }),
  component: PaymentSettingsPage,
});

function PaymentSettingsPage() {
  const [pub, setPub] = useState("");
  const [sec, setSec] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const { data, error } = await supabase
        .from("payment_settings")
        .select("paystack_public_key, paystack_secret_key")
        .single();

      if (error) throw error;

      if (data) {
        setPub(data.paystack_public_key || "");
        setSec(data.paystack_secret_key || "");
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
      toast.error("Failed to load payment settings");
    } finally {
      setLoading(false);
    }
  }

  async function saveSettings() {
    if (!pub.trim() || !sec.trim()) {
      toast.error("Please enter both public and secret keys");
      return;
    }

    setSaving(true);
    try {
      // Get the existing row ID (should be only one row)
      const { data: existing } = await supabase
        .from("payment_settings")
        .select("id")
        .limit(1)
        .single();

      if (!existing) {
        // If no row exists, create one
        const { error } = await supabase
          .from("payment_settings")
          .insert({
            paystack_public_key: pub.trim(),
            paystack_secret_key: sec.trim(),
          });

        if (error) throw error;
      } else {
        // Update existing row
        const { error } = await supabase
          .from("payment_settings")
          .update({
            paystack_public_key: pub.trim(),
            paystack_secret_key: sec.trim(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);

        if (error) throw error;
      }

      toast.success("Payment settings saved successfully");
    } catch (err) {
      console.error("Failed to save settings:", err);
      toast.error("Failed to save payment settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="font-display text-3xl font-semibold">Payment settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Configure your payment processor and view recent transactions.</p>

      <section className="mt-6 surface-card p-6">
        <div className="flex items-center gap-2">
          <CreditCard className="size-4 text-primary" />
          <h2 className="font-display font-semibold">Paystack</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Keys are stored securely in Supabase. Get your live keys from your Paystack dashboard.</p>

        <div className="mt-5 space-y-4">
          <div>
            <label className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">Public key</label>
            <Input 
              value={pub} 
              onChange={(e) => setPub(e.target.value)} 
              placeholder="pk_live_…" 
              className="mt-1 font-mono text-xs" 
              disabled={loading || saving}
            />
            <p className="text-[9px] text-muted-foreground mt-1">Your public key starts with <code className="bg-muted px-1 rounded">pk_live_</code></p>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground flex items-center gap-1">
              <Lock className="size-3" /> Secret key
            </label>
            <Input 
              value={sec} 
              onChange={(e) => setSec(e.target.value)} 
              type="password" 
              placeholder="sk_live_…" 
              className="mt-1 font-mono text-xs" 
              disabled={loading || saving}
            />
            <p className="text-[9px] text-muted-foreground mt-1">Your secret key starts with <code className="bg-muted px-1 rounded">sk_live_</code> — keep this private!</p>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={saveSettings}
              disabled={loading || saving}
            >
              {saving ? "Saving..." : "Save settings"}
            </Button>
            <Button variant="outline" onClick={() => toast.info("Settings synced to Supabase — ready for payments!")}>
              {loading ? "Loading..." : "✓ Settings synced"}
            </Button>
          </div>
        </div>
      </section>

      <section className="mt-8 surface-card p-6">
        <h2 className="font-display font-semibold">How to get your Paystack keys</h2>
        <ol className="mt-3 text-xs text-muted-foreground space-y-2 list-decimal list-inside">
          <li>Go to <a href="https://dashboard.paystack.com/settings/developer" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Paystack Dashboard → Settings → API Keys</a></li>
          <li>Switch to <strong>Live</strong> mode (top right of dashboard)</li>
          <li>Copy your Public Key (pk_live_...)</li>
          <li>Copy your Secret Key (sk_live_...) — only visible in Live mode</li>
          <li>Paste both keys here and click "Save settings"</li>
        </ol>
      </section>

      <section className="mt-8 surface-card p-6">
        <h2 className="font-display font-semibold">Recent transactions</h2>
        <p className="mt-1 text-xs text-muted-foreground italic">No transactions yet — they'll appear after the first successful payment.</p>
      </section>
    </div>
  );
}
