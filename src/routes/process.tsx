import { createFileRoute, Link } from "@tanstack/react-router";
import { useSignedIn } from "@/hooks/use-supabase-session";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

const steps = [
  ["Discover", "1 week", "Goals, constraints, and success metrics are aligned before work begins."],
  ["Design", "2–3 weeks", "Interactive product design and system thinking that prepares your team for launch."],
  ["Build", "4–10 weeks", "Weekly demos, staging from day one, and production deployment on a predictable schedule."],
  ["Operate", "Ongoing", "Monitoring, iteration, and support designed for long-term reliability."],
];

export const Route = createFileRoute("/process")({
  head: () => ({
    meta: [
      { title: "Process — Zaytechy" },
      { name: "description", content: "See the predictable product delivery process Zaytechy uses for every engagement." },
    ],
  }),
  component: ProcessPage,
});

function ProcessPage() {
  const signedIn = useSignedIn();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Process</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">
            A delivery process that removes uncertainty and keeps deadlines real.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            Zaytechy blends product, design, and engineering into a single team so every phase feels connected,
            transparent, and easy to track.
          </p>
        </div>
        <ol className="mt-14 space-y-px">
          {steps.map(([title, timeline, description], index) => (
            <li key={title} className="grid md:grid-cols-[80px_220px_1fr_140px] gap-6 items-baseline py-6 border-t border-border/60 last:border-b">
              <span className="font-mono text-sm text-muted-foreground">0{index + 1}</span>
              <h2 className="font-display text-2xl font-semibold">{title}</h2>
              <p className="text-muted-foreground">{description}</p>
              <span className="font-mono text-xs uppercase tracking-widest text-primary md:text-right">{timeline}</span>
            </li>
          ))}
        </ol>
        <div className="mt-14 flex flex-wrap gap-3">
          <Button asChild size="lg" className="h-12 px-6">
            <Link to="/contact">Request a proposal</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-12 px-6 bg-transparent">
            <Link to="/services">Explore services</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
