import { createFileRoute, Link } from "@tanstack/react-router";
import { Code2, Layers, Shield, Sparkles, Smartphone, Zap } from "lucide-react";
import { useSignedIn } from "@/hooks/use-supabase-session";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

const services = [
  {
    icon: Code2,
    title: "Web Platforms",
    body: "SaaS dashboards, marketing sites, internal tools. Built for scale with React, TypeScript, and edge infrastructure.",
  },
  {
    icon: Smartphone,
    title: "Mobile Apps",
    body: "iOS and Android apps with native performance. React Native for speed, Swift for premium experiences.",
  },
  {
    icon: Sparkles,
    title: "AI & ML Integration",
    body: "Production AI: RAG systems, LLM agents, predictive models. Turn data into competitive advantage.",
  },
  {
    icon: Zap,
    title: "Sales Automation",
    body: "Pipeline automation, lead scoring, proposal generation. Reduce sales cycle by 40-60%.",
  },
  {
    icon: Layers,
    title: "Marketing Automation",
    body: "Email campaigns, landing pages, conversion optimization. Growth-driven marketing technology.",
  },
  {
    icon: Shield,
    title: "Security & Compliance",
    body: "OAuth, SSO, HIPAA/SOC2/ISO27001. Enterprise-grade security from day one.",
  },
];

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services — Zaytechy" },
      { name: "description", content: "Discover the product services Zaytechy delivers for high-growth teams." },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const signedIn = useSignedIn();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Capabilities</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">
            Full-stack digital product services that drive measurable business impact.
          </h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            From web and mobile platforms to AI systems and sales automation, we deliver results-driven products. Every capability is designed to reduce costs, accelerate growth, or create competitive moats.
          </p>
        </div>
        <div className="mt-14 grid gap-px bg-border/60 rounded-2xl overflow-hidden md:grid-cols-3">
          {services.map((service) => (
            <article key={service.title} className="surface-card !rounded-none p-8 group hover:bg-surface/80 transition-colors">
              <service.icon className="size-7 text-primary" strokeWidth={1.5} />
              <h2 className="mt-6 font-display text-xl font-semibold">{service.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{service.body}</p>
            </article>
          ))}
        </div>
        <div className="mt-14 flex flex-wrap gap-3">
          <Button asChild size="lg" className="h-12 px-6">
            <Link to="/auth" search={{ mode: "signup" }}>Start New Project</Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-12 px-6 bg-transparent">
            <a href="mailto:hello@zaytechy.com">Email us</a>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
