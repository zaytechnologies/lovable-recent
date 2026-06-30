import { createFileRoute, Link } from "@tanstack/react-router";
import { useSignedIn } from "@/hooks/use-supabase-session";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

const caseStudies = [
  {
    title: "Helix Health",
    slug: "helix-health",
    description: "Mobile and web platform for an enterprise healthcare experience.",
    year: "2026",
    image:
      "https://images.unsplash.com/photo-1515378791036-0648a3ef77b2?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Ledgerly",
    slug: "ledgerly",
    description: "SaaS platform with finance workflows and polished operations UX.",
    year: "2025",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Atlas Logistics",
    slug: "atlas-logistics",
    description: "Internal tools and dashboards for logistics teams.",
    year: "2025",
    image:
      "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Beam Studio",
    slug: "beam-studio",
    description: "Creative marketing system with content tooling and polished animation.",
    year: "2024",
    image:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
  },
];

export const Route = createFileRoute("/work")({
  head: () => ({
    meta: [
      { title: "Work — Zaytechy" },
      { name: "description", content: "Explore Zaytechy's recent product work and case studies." },
    ],
  }),
  component: WorkPage,
});

function WorkPage() {
  const signedIn = useSignedIn();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Work</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">
            Recent products and services that moved teams forward.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            Zaytechy partners with teams on complex digital products that require strong product direction,
            resilient engineering, and clear launch execution.
          </p>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {caseStudies.map((item) => (
            <Link
              key={item.title}
              to={`/work/${item.slug}`}
              className="surface-card overflow-hidden p-0 group hover:bg-surface/80 transition-colors"
            >
              <div className="relative overflow-hidden bg-slate-950/5">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 to-transparent px-5 py-4">
                  <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground">{item.year}</p>
                </div>
              </div>
              <div className="p-8">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-xs uppercase tracking-[0.3em] text-primary">
                  Case Study
                </span>
                <h2 className="mt-6 font-display text-3xl font-semibold text-foreground">{item.title}</h2>
                <p className="mt-4 text-sm text-muted-foreground leading-relaxed">{item.description}</p>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-14 flex flex-wrap gap-3">
          <Button asChild size="lg" className="h-12 px-6">
            <Link to="/contact">Discuss a case</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-12 px-6 bg-transparent">
            <Link to="/services">Review services</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
