import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { useSignedIn } from "@/hooks/use-supabase-session";

export const Route = createFileRoute("/work/beam-studio")({
  head: () => ({
    meta: [
      { title: "Beam Studio — Case Study — Zaytechy" },
      { name: "description", content: "Case study: Beam Studio marketing and content tooling." },
    ],
  }),
  component: BeamStudio,
});

function BeamStudio() {
  const signedIn = useSignedIn();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Case Study</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">Beam Studio</h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            A creative marketing system delivering content tooling, animation, and campaign orchestration.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl overflow-hidden">
            <img src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80" alt="Beam Studio" className="w-full object-cover h-72" />
          </div>
          <div className="rounded-3xl surface-card p-8">
            <h2 className="font-display text-2xl font-semibold">Highlights</h2>
            <ul className="mt-4 space-y-3 text-muted-foreground list-disc list-inside">
              <li>Scalable content pipelines for rapid campaign launches.</li>
              <li>Animations that improved engagement by 27%.</li>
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
