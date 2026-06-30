import { createFileRoute, Link } from "@tanstack/react-router";
import { useSignedIn } from "@/hooks/use-supabase-session";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Zaytechy" },
      { name: "description", content: "Learn how Zaytechy builds product services for fast-moving teams." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const signedIn = useSignedIn();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">About Zaytechy</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">
            Product leadership, engineering, and operations designed to move fast and stay polished.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            Zaytechy partners with founders and internal teams to deliver web and mobile products that feel
            like established enterprise software. We remove ambiguity, reduce handoffs, and make technical
            delivery predictable.
          </p>
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {[
              ["Product-led", "We shape product strategy, UX, and execution in a single aligned workflow."],
              ["Speed without compromise", "Teams ship on aggressive timelines with production-ready quality."],
              ["Long-term ownership", "Every system is built for scale, support, and future growth."],
            ].map(([title, description]) => (
              <div key={title} className="rounded-3xl border border-border/60 bg-surface p-6">
                <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">{title}</p>
                <p className="mt-4 text-sm leading-relaxed text-foreground">{description}</p>
              </div>
            ))}
          </div>
          <div className="mt-14 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-12 px-6">
              <Link to="/contact">Talk to us</Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-12 px-6 bg-transparent">
              <Link to="/services">Explore services</Link>
            </Button>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
