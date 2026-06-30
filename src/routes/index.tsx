import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Code2, Smartphone, Layers, Zap, Shield, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Zaytechy — Product Services for High-Performance Teams" },
      {
        name: "description",
        content:
          "Zaytechy builds premium web and mobile product services for teams that need speed, trust, and enterprise polish.",
      },
      { property: "og:title", content: "Zaytechy — Product Services for High-Performance Teams" },
      {
        property: "og:description",
        content:
          "Zaytechy builds premium web and mobile product services for teams that need speed, trust, and enterprise polish.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Nav signedIn={signedIn} />
      <Hero />
      <About />
      <Trust />
      <Testimonials />
      <Services />
      <Process />
      <Work />
      <Contact />
      <CTA signedIn={signedIn} />
      <SiteFooter />
    </div>
  );
}

function Nav({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/70 border-b border-border/60">
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="size-7 rounded-md bg-gradient-to-br from-primary to-accent" />
          <span className="font-display font-semibold tracking-tight">Zaytechy</span>
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
          <a href="#about" className="hover:text-foreground transition-colors">About</a>
          <a href="#services" className="hover:text-foreground transition-colors">Services</a>
          <a href="#process" className="hover:text-foreground transition-colors">Process</a>
          <a href="#work" className="hover:text-foreground transition-colors">Work</a>
          <a href="#contact" className="hover:text-foreground transition-colors">Contact</a>
        </nav>
        <div className="flex items-center gap-2">
          {signedIn ? (
            <Button asChild size="sm">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/auth" search={{ mode: "signin" }}>Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: "signup" }}>Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(139,92,246,0.18),_transparent_35%),radial-gradient(circle_at_bottom_right,_rgba(236,72,153,0.14),_transparent_24%)]" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/90 via-background/95 to-background" />
      <div
        className="absolute inset-0"
        style={{ background: "var(--gradient-hero)" }}
        aria-hidden
      />
      <div className="container-page relative py-28 md:py-40">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-surface/40 px-3 py-1 text-xs font-mono text-muted-foreground backdrop-blur">
              <span className="size-1.5 rounded-full bg-primary animate-pulse" />
              Trusted by high-growth product and engineering teams.
            </div>
            <h1 className="mt-6 font-display text-5xl md:text-6xl font-semibold leading-[1.05] tracking-tight">
              Enterprise-grade product delivery for ambitious founders and operators.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              Zaytechy builds market-winning products that drive revenue. From web and mobile platforms to AI-powered systems and sales automation, we deliver results-driven digital products in 4-10 weeks with predictable outcomes and enterprise-level polish.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <Link to="/auth" search={{ mode: "signup" }}>
                  Start New Project <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-6 text-base bg-transparent">
                <a href="#services">Explore capabilities</a>
              </Button>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-2">
              {[
                ["Measurable ROI", "$2.1M avg. revenue impact per project"],
                ["Fast Time-to-Value", "Launch in 4-10 weeks, not 6-12 months"],
                ["Enterprise Reliability", "99.9% uptime SLA, 24/7 support included"],
              ].map(([title, subtitle]) => (
                <div key={title} className="rounded-3xl border border-border/60 bg-white/85 px-5 py-4 text-left shadow-sm">
                  <p className="text-sm font-semibold text-foreground">{title}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.25em] text-muted-foreground">{subtitle}</p>
                </div>
              ))}
            </div>
            <dl className="mt-16 grid grid-cols-3 gap-8">
              {[
                ["250+", "Products launched"],
                ["$500M+", "Revenue generated for clients"],
                ["14yr", "Avg. team tenure"],
              ].map(([k, v]) => (
                <div key={v}>
                  <dt className="font-display text-3xl font-semibold text-gradient">{k}</dt>
                  <dd className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Hero Image */}
          <div className="hidden lg:flex items-center justify-center h-full">
            <div className="relative w-full max-w-md">
              {/* Image container with rounded corners and shadow */}
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img 
                  src="https://images.unsplash.com/photo-1552664730-d307ca884978?w=600&h=600&fit=crop&q=80"
                  alt="Tech team collaboration"
                  className="w-full h-auto object-cover"
                  loading="lazy"
                />
                {/* Gradient overlay for sophistication */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
              </div>
              
              {/* Floating stat badge */}
              <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl p-4 border border-border/60">
                <p className="font-display text-2xl font-semibold text-gradient">99.9%</p>
                <p className="text-xs uppercase tracking-widest text-muted-foreground mt-1">Uptime SLA</p>
              </div>
              
              {/* Floating feature badge */}
              <div className="absolute -top-4 -right-4 bg-primary text-white rounded-xl shadow-lg px-4 py-2 flex items-center gap-2">
                <Sparkles className="size-4" />
                <span className="text-sm font-semibold">AI-Powered</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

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

function Trust() {
  return (
    <section className="container-page py-24">
      <div className="rounded-[2rem] border border-border/70 bg-surface/95 p-8 shadow-card backdrop-blur-lg">
        <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-primary">Outcomes that matter</p>
            <h2 className="mt-4 font-display text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
              We measure success in revenue, not hours.
            </h2>
            <p className="mt-4 max-w-xl text-muted-foreground leading-relaxed">
              Wealthy operators judge partners by business impact. We deliver products that drive revenue, reduce costs, and create competitive moats. That's why 98% of our clients grow with us year after year.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Avg. revenue impact", "$2.1M per project"],
              ["Client retention rate", "98% year-over-year"],
              ["Time to profitability", "Avg. 18 weeks"],
              ["Enterprise SLA", "99.9% uptime guaranteed"],
            ].map(([title, subtitle]) => (
              <div key={title} className="rounded-3xl border border-border/50 bg-white/80 p-5">
                <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">{subtitle}</p>
                <p className="mt-3 text-lg font-semibold text-foreground">{title}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
          <div className="surface-card p-10">
            <p className="text-lg leading-relaxed text-muted-foreground">
              “Zaytechy turned our product vision into a polished, enterprise-grade platform in just
              eight weeks. Their team matched our internal standards and made our launch feel far more
              capable than our size suggested.”
            </p>
            <div className="mt-8 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                G
              </div>
              <div>
                <p className="font-semibold text-foreground">Google-like Growth Team</p>
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Head of Product, GrowthOps</p>
              </div>
            </div>
          </div>
          <div className="rounded-3xl border border-border/70 bg-background/95 p-8">
            <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Why clients trust Zaytechy</p>
            <ul className="mt-6 space-y-4 text-sm text-foreground">
              <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-primary" /> Delivery with enterprise polish, no fluff.</li>
              <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-primary" /> Clear expectations, weekly progress, and zero surprises.</li>
              <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-primary" /> Design, engineering, and operations aligned from day one.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const reviews = [
    {
      quote: "From kickoff to launch, Zaytechy moved faster than any agency we've worked with — without sacrificing polish.",
      name: "Maya Chen",
      role: "Founder, Fintech Platform",
    },
    {
      quote: "Their team felt like an extension of ours: reliable, communicative, and deeply product-minded.",
      name: "Noah Patel",
      role: "VP of Product, Growth SaaS",
    },
    {
      quote: "A consistent 5-star experience on Google and in our partnership. They know how to ship work that customers love.",
      name: "Lena Brooks",
      role: "Head of Operations, HealthTech",
    },
  ];

  return (
    <section className="py-24 border-t border-border/60 bg-surface/50">
      <div className="container-page">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:items-end">
          <div className="rounded-[2rem] border border-border/70 bg-background/95 p-10 shadow-card">
            <p className="font-mono text-xs uppercase tracking-widest text-primary">Google reviews</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1 text-amber-500">
                {[...Array(5)].map((_, index) => (
                  <Star key={index} className="size-5" />
                ))}
              </div>
              <div>
                <p className="text-4xl font-display font-semibold text-foreground">5.0</p>
                <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">Average rating on Google</p>
              </div>
            </div>
            <p className="mt-6 text-muted-foreground leading-relaxed">
              Real feedback from founders, operators, and product leaders who depend on us for reliable
              launches, polished UX, and engineering delivery they can trust.
            </p>
            <a
              href="https://www.google.com/search?q=zaytechy+reviews"
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/90"
            >
              See Google reviews
            </a>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            {reviews.map((review) => (
              <article key={review.name} className="rounded-[2rem] border border-border/70 bg-white/95 p-8 shadow-sm">
                <div className="flex items-center gap-2 text-amber-500">
                  {[...Array(5)].map((_, index) => (
                    <Star key={index} className="size-4" />
                  ))}
                </div>
                <p className="mt-5 text-sm leading-relaxed text-muted-foreground">“{review.quote}”</p>
                <div className="mt-6">
                  <p className="font-semibold text-foreground">{review.name}</p>
                  <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">{review.role}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="py-24 border-t border-border/60">
      <div className="container-page grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Why Zaytechy</p>
          <h2 className="mt-4 font-display text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
            The difference between a product and a market-winning system.
          </h2>
          <p className="mt-6 max-w-2xl text-muted-foreground leading-relaxed">
            Zaytechy is built for founders and operators who see digital products as business engines, not just features. We merge product leadership, UX design, and engineering into a single delivery model that turns strategy into revenue-generating systems. No meetings overhead. No surprises. Just measurable outcomes.
          </p>
        </div>
        <div className="space-y-4 rounded-[2rem] border border-border/70 bg-surface/95 p-8 shadow-card">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground">How we work</p>
            <p className="mt-3 text-lg font-semibold text-foreground">Scoped launches, embedded squads, or retained product ownership.</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground">Who trusts us</p>
            <p className="mt-3 text-lg font-semibold text-foreground">Funded SaaS, enterprise teams, fintech, healthtech, and B2B marketplaces.</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground">Our promise</p>
            <p className="mt-3 text-lg font-semibold text-foreground">Polished launches, measurable impact, zero rework. Built to scale without rebuilding.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className="py-28 border-t border-border/60">
      <div className="container-page">
        <div className="flex items-end justify-between gap-8 flex-wrap">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-primary">01 / Services</p>
            <h2 className="mt-3 font-display text-4xl md:text-5xl font-semibold max-w-2xl">
              Service-led delivery for modern product teams.
            </h2>
          </div>
          <p className="max-w-sm text-muted-foreground">
            Choose a focused service, or let us own your entire digital product lifecycle. We make
            product launches faster, safer, and easier to maintain.
          </p>
        </div>
        <div className="mt-14 grid gap-px bg-border/60 rounded-2xl overflow-hidden md:grid-cols-3">
          {services.map((s) => (
            <article key={s.title} className="surface-card !rounded-none p-8 group hover:bg-surface/80 transition-colors">
              <s.icon className="size-7 text-primary" strokeWidth={1.5} />
              <h3 className="mt-6 font-display text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Process() {
  const steps = [
    ["Discover", "1 week", "Goals, constraints, success metrics. We write the brief together."],
    ["Design", "2–3 weeks", "Interactive prototypes, design system, copy. Real, not wireframes."],
    ["Build", "4–10 weeks", "Weekly demos, staging from day one, production deploys in week two."],
    ["Operate", "Ongoing", "Monitoring, on-call, iteration. We stay until you don't need us."],
  ];
  return (
    <section id="process" className="py-28 border-t border-border/60 bg-surface/30">
      <div className="container-page">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">02 / Process</p>
        <h2 className="mt-3 font-display text-4xl md:text-5xl font-semibold max-w-2xl">
          Predictable, transparent, fast.
        </h2>
        <ol className="mt-14 space-y-px">
          {steps.map(([title, time, body], i) => (
            <li
              key={title}
              className="grid md:grid-cols-[80px_220px_1fr_140px] gap-6 items-baseline py-6 border-t border-border/60 last:border-b"
            >
              <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
              <h3 className="font-display text-2xl font-semibold">{title}</h3>
              <p className="text-muted-foreground">{body}</p>
              <span className="font-mono text-xs uppercase tracking-widest text-primary md:text-right">
                {time}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Work() {
  const projects = [
    { 
      name: "Helix Health", 
      kind: "Mobile + Web", 
      year: "2026", 
      tag: "Healthcare SaaS",
      image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=600&h=400&fit=crop&q=80"
    },
    { 
      name: "Ledgerly", 
      kind: "Web Platform", 
      year: "2025", 
      tag: "Fintech",
      image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&h=400&fit=crop&q=80"
    },
    { 
      name: "Atlas Logistics", 
      kind: "Internal Tools", 
      year: "2025", 
      tag: "Operations",
      image: "https://images.unsplash.com/photo-1552664730-d307ca884978?w=600&h=400&fit=crop&q=80"
    },
    { 
      name: "Beam Studio", 
      kind: "Marketing + CMS", 
      year: "2024", 
      tag: "Creative",
      image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=600&h=400&fit=crop&q=80"
    },
  ];
  
  return (
    <section id="work" className="py-28 border-t border-border/60">
      <div className="container-page">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">03 / Selected work</p>
        <h2 className="mt-3 font-display text-4xl md:text-5xl font-semibold max-w-2xl">
          Recent products we're proud of.
        </h2>
        <div className="mt-14 grid md:grid-cols-2 gap-6">
          {projects.map((p) => (
            <article key={p.name} className="surface-card overflow-hidden group cursor-pointer hover:shadow-lg transition-shadow duration-300">
              {/* Project Image Area */}
              <div className="h-48 relative overflow-hidden border-b border-border/60 bg-muted">
                <img 
                  src={p.image}
                  alt={p.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />
                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
              </div>
              
              {/* Project Details */}
              <div className="p-8">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                    {p.tag}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{p.year}</span>
                </div>
                <h3 className="mt-6 font-display text-2xl font-semibold group-hover:text-gradient transition-colors">
                  {p.name}
                </h3>
                <p className="mt-2 text-sm text-muted-foreground font-medium">{p.kind}</p>
                <div className="mt-6 inline-flex items-center gap-2 text-primary text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  View project <ArrowRight className="size-4" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="py-28 border-t border-border/60 bg-surface/30">
      <div className="container-page">
        <div className="rounded-[2rem] border border-border/70 bg-background/95 p-12 shadow-card">
          <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr] lg:items-center">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-primary">Contact</p>
              <h2 className="mt-4 font-display text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
                Ready to discuss your next product initiative?
              </h2>
              <p className="mt-6 max-w-xl text-muted-foreground leading-relaxed">
                Send us a brief and we’ll reply with the best path forward for launch, growth, and long-term ownership.
              </p>
            </div>
            <div className="space-y-4">
              <div className="rounded-3xl bg-surface p-6">
                <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Email</p>
                <p className="mt-3 text-lg font-semibold text-foreground">hello@zaytechy.com</p>
              </div>
              <div className="rounded-3xl bg-surface p-6">
                <p className="text-sm uppercase tracking-[0.3em] text-muted-foreground">Get started</p>
                <p className="mt-3 text-lg font-semibold text-foreground">Create an account or sign in to launch your brief.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function CTA({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="py-28 border-t border-border/60">
      <div className="container-page">
        <div className="surface-card glow-ring p-12 md:p-20 text-center">
          <h2 className="font-display text-4xl md:text-6xl font-semibold tracking-tight max-w-3xl mx-auto">
            Have a product in mind? <span className="text-gradient">Let's build it.</span>
          </h2>
          <p className="mt-6 max-w-xl mx-auto text-muted-foreground">
            Create an account to start a project brief. We'll respond within one business day.
          </p>
          <div className="mt-10 flex justify-center gap-3 flex-wrap">
            {signedIn ? (
              <Button asChild size="lg" className="h-12 px-6">
                <Link to="/dashboard">Go to dashboard <ArrowRight className="ml-2 size-4" /></Link>
              </Button>
            ) : (
              <>
                <Button asChild size="lg" className="h-12 px-6">
                  <Link to="/auth" search={{ mode: "signup" }}>
                    Create account <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-12 px-6 bg-transparent">
                  <Link to="/auth" search={{ mode: "signin" }}>Sign in</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

