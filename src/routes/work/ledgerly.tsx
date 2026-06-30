import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { useSignedIn } from "@/hooks/use-supabase-session";

export const Route = createFileRoute("/work/ledgerly")({
  head: () => ({
    meta: [
      { title: "Ledgerly — Case Study — Zaytechy" },
      { name: "description", content: "Case study: Ledgerly finance platform and workflows." },
    ],
  }),
  component: Ledgerly,
});

function Ledgerly() {
  const signedIn = useSignedIn();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Case Study</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">Ledgerly</h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            SaaS platform tailored for finance teams with strong operational UX and automation.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl overflow-hidden">
            <img src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80" alt="Ledgerly" className="w-full object-cover h-72" />
          </div>
          <div className="rounded-3xl surface-card p-8">
            <h2 className="font-display text-2xl font-semibold">Impact</h2>
            <ul className="mt-4 space-y-3 text-muted-foreground list-disc list-inside">
              <li>Automated reconciliations saving 30% manual effort.</li>
              <li>Improved visibility across finance operations.</li>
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
