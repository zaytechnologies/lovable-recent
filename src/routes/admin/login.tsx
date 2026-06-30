import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/login")({
  head: () => ({
    meta: [
      { title: "Admin Login — Zaytechy" },
      { name: "description", content: "Sign in to the admin console for Zaytechy." },
    ],
  }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        checkAdminAndRedirect();
      }
    });
  }, []);

  async function checkAdminAndRedirect() {
    const session = await supabase.auth.getSession();
    const userId = session.data?.session?.user?.id;
    if (!userId) return;

    const { data, error } = await supabase.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });

    if (error) {
      console.error(error);
      return;
    }

    if (data) {
      navigate({ to: "/admin" as any });
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;

      const session = await supabase.auth.getSession();
      const userId = session.data?.session?.user?.id;
      if (!userId) {
        toast.error("Unable to confirm your session.");
        return;
      }

      const { data, error: roleError } = await supabase.rpc("has_role", {
        _user_id: userId,
        _role: "admin",
      });

      if (roleError) {
        throw roleError;
      }

      if (data) {
        toast.success("Welcome to admin console.");
        navigate({ to: "/admin" as any });
      } else {
        toast.error("You are not an admin. If this is the first admin account, visit /admin/claim.");
        navigate({ to: "/dashboard" as any });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border/60 bg-card/95 p-8 shadow-xl shadow-black/5 backdrop-blur-xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-4" /> Back to site
        </Link>

        <h1 className="mt-8 text-3xl font-semibold tracking-tight">Admin login</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with your admin account to access the admin console.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">Email</Label>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password">Password</Label>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-11"
            />
          </div>

          <Button type="submit" className="w-full h-11 text-base" disabled={loading}>
            {loading && <Loader2 className="mr-2 size-4 animate-spin" />} Sign in
          </Button>
        </form>

        <div className="mt-6 text-sm text-muted-foreground">
          If this is the first admin account, sign in and then claim admin access at{' '}
          <Link to="/admin/claim" className="text-foreground font-medium hover:text-primary transition-colors">
            /admin/claim
          </Link>
          .
        </div>
      </div>
    </div>
  );
}
