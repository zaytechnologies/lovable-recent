import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { ensureProjectForUser } from "@/lib/portal";

export const Route = createFileRoute("/_authenticated/intake")({
  head: () => ({ meta: [{ title: "Project Intake — Zaytechy" }] }),
  component: IntakePage,
});

function fmtMoney(n: number | null | undefined) {
  return `$${Number(n ?? 0).toFixed(2)}`;
}

function IntakePage() {
  const { user } = Route.useRouteContext();

  const { data, isLoading, error } = useQuery({
    queryKey: ["intake", user.id],
    queryFn: async () => {
      const project = await ensureProjectForUser(user.id);
      return project;
    },
    retry: false,
  });

  const metadata = user.user_metadata as Record<string, string | null | undefined>;

  const intakeValue = (value: string | null | undefined) => value?.toString() || "Not specified";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-6 lg:px-10 py-8 max-w-7xl">
        <h1 className="font-display text-2xl font-semibold">Project Intake</h1>
        <pre className="mt-4 rounded-lg border border-border/60 bg-background/80 p-4 text-sm text-red-500 overflow-x-auto">
          {String((error as Error).message || error)}
        </pre>
      </div>
    );
  }

  return (
    <div className="px-6 lg:px-10 py-8 max-w-7xl">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        Client Portal / Project Intake
      </p>
      <h1 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight">
        Project Intake
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Information collected during signup.
      </p>

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <IntakeField label="Business Goal" value={data.business_goal || "Not specified"} icon="🎯" />
        <IntakeField label="Project Type" value={data.project_type || "Not specified"} icon="🏗️" />
        <IntakeField label="Budget" value={data.budget ? fmtMoney(data.budget) : "Not specified"} icon="💰" />
        <IntakeField label="Current Website" value={intakeValue(metadata.website_url)} icon="🌐" />
        <IntakeField label="Homepage Direction" value={intakeValue(metadata.homepage_description)} icon="🏠" />
        <IntakeField label="Target Customer" value={intakeValue(metadata.ideal_customer)} icon="👤" />
        <IntakeField label="Market Positioning" value={intakeValue(metadata.market_positioning)} icon="📌" />
        <IntakeField label="Project Vision" value={intakeValue(metadata.vision)} icon="🚀" />
        <IntakeField label="Tech Stack" value={intakeValue(metadata.tech_stack)} icon="🧩" />
        <IntakeField label="Project Brief" value={intakeValue(metadata.project_description)} icon="📝" />
        <div className="rounded-lg border border-border/60 p-4 bg-background/30 flex items-end">
          <Button asChild variant="outline" size="sm" className="w-full bg-transparent">
            <Link to="/settings">Edit Details</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function IntakeField({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="rounded-3xl border border-border/60 bg-background/80 p-6">
      <div className="flex items-center gap-3 mb-3 text-sm font-semibold">
        <span>{icon}</span>
        <span>{label}</span>
      </div>
      <p className="text-sm leading-6 text-muted-foreground whitespace-pre-wrap">{value}</p>
    </div>
  );
}
