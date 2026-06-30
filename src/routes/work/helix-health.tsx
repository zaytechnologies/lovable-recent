import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { useSignedIn } from "@/hooks/use-supabase-session";

export const Route = createFileRoute("/work/helix-health")({
  head: () => ({
    meta: [
      { title: "Helix Health — Case Study — Zaytechy" },
      { name: "description", content: "Case study: Helix Health mobile and web platform." },
    ],
  }),
  component: HelixHealth,
});

function HelixHealth() {
  const signedIn = useSignedIn();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Case Study</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">Helix Health</h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            Full mobile and web platform delivering enterprise-grade healthcare workflows and improved patient experiences.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl overflow-hidden">
            <img src="https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?auto=format&fit=crop&w=1200&q=80" alt="Helix Health" className="w-full object-cover h-72" />
          </div>
          <div className="rounded-3xl surface-card p-8">
            <h2 className="font-display text-2xl font-semibold">Results</h2>
            <ul className="mt-4 space-y-3 text-muted-foreground list-disc list-inside">
              <li>Launched in 8 weeks with full E2E testing.</li>
              <li>Reduced patient intake time by 42%.</li>
              <li>Zero critical incidents in first 6 months.</li>
            </ul>
            <div className="mt-6">
              <Link to="/work" className="text-sm text-primary hover:underline">Back to work</Link>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
