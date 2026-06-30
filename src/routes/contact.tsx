import { createFileRoute, Link } from "@tanstack/react-router";
import { useSignedIn } from "@/hooks/use-supabase-session";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Zaytechy" },
      { name: "description", content: "Contact Zaytechy to start your product delivery or discuss a custom engagement." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const signedIn = useSignedIn();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav signedIn={signedIn} />
      <main className="container-page py-28">
        <div className="max-w-4xl">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Contact</p>
          <h1 className="mt-4 font-display text-5xl font-semibold tracking-tight">
            Ready to move forward with a polished product launch?
          </h1>
          <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
            Reach out to Zaytechy with your project goals, timelines, and current challenges. We’ll respond within one business day.
          </p>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-border/60 bg-surface p-8">
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Email</p>
            <p className="mt-4 text-lg font-semibold text-foreground">hello@zaytechy.com</p>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
              For proposals, partnerships, or product discovery requests.
            </p>
          </div>
          <div className="rounded-3xl border border-border/60 bg-surface p-8">
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Get started</p>
            <p className="mt-4 text-lg font-semibold text-foreground">Create an account and start your project brief.</p>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
              If you already have an account, sign in and we’ll show you the fastest path forward.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 px-6">
                <Link to="/auth" search={{ mode: "signup" }}>Create account</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-6 bg-transparent">
                <Link to="/auth" search={{ mode: "signin" }}>Sign in</Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
