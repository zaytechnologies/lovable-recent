import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin/claim")({
  component: ClaimAdminPage,
});

function ClaimAdminPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function claim() {
    setLoading(true);
    const { data, error } = await supabase.rpc("claim_first_admin", {});
    setLoading(false);
    if (error) return toast.error(error.message);
    if (data) {
      toast.success("You are now the admin");
      navigate({ to: "/admin" as any });
    } else {
      toast.error("An admin already exists. Ask them to grant you access.");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-background">
      <div className="surface-card max-w-md w-full p-8 text-center">
        <div className="mx-auto size-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <ShieldCheck className="size-6 text-primary" />
        </div>
        <h1 className="font-display text-2xl font-semibold">Admin access</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have admin permissions yet. If no admin exists, you can claim it now —
          this only works for the first user.
        </p>
        <Button className="mt-6 w-full" onClick={claim} disabled={loading}>
          {loading && <Loader2 className="size-4 animate-spin mr-2" />}
          Claim admin access
        </Button>
      </div>
    </div>
  );
}
