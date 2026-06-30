import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { useSignedIn } from "@/hooks/use-supabase-session";

export const Route = createFileRoute("/work/atlas-logistics")({
  head: () => ({
    meta: [
      { title: "Atlas Logistics — Case Study — Zaytechy" },
      { name: "description", content: "Case study: Atlas Logistics internal dashboards and tools." },
    ],
  }),
  component: AtlasLogistics,
});

function AtlasLogistics() {
  const signedIn = useSignedIn();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Case Study</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">Atlas Logistics</h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            Operational dashboards and toolchains to improve shipment throughput and visibility.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl overflow-hidden">
            <img src="https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80" alt="Atlas Logistics" className="w-full object-cover h-72" />
          </div>
          <div className="rounded-3xl surface-card p-8">
            <h2 className="font-display text-2xl font-semibold">Outcomes</h2>
            <ul className="mt-4 space-y-3 text-muted-foreground list-disc list-inside">
              <li>Increased on-time deliveries by 18%.</li>
              <li>Real-time visibility reduced delays by enabling proactive routing.</li>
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
