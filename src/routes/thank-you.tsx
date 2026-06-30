import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/thank-you")({
  head: () => ({
    meta: [
      { title: "Thank You — Zaytechy" },
      { name: "description", content: "Thank you for your interest in Zaytechy." },
    ],
  }),
  component: ThankYouPage,
});

function ThankYouPage() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="hidden lg:flex relative flex-col justify-between p-12 border-r border-border/60 bg-surface/40 overflow-hidden">
        <div
          className="absolute inset-0 opacity-60"
          style={{ background: "var(--gradient-hero)" }}
          aria-hidden
        />
        <Link to="/" className="relative flex items-center gap-2 w-fit">
          <div className="size-7 rounded-md bg-gradient-to-br from-primary to-accent" />
          <span className="font-display font-semibold tracking-tight">Zaytechy</span>
        </Link>
        <div className="relative">
          <blockquote className="font-display text-3xl font-semibold leading-tight max-w-md">
            "Zaytechy shipped our app in eight weeks. It still feels like the
            best decision we made all year."
          </blockquote>
          <p className="mt-6 text-sm text-muted-foreground font-mono">
            — Maren Holt, VP Product at Ledgerly
          </p>
        </div>
        <p className="relative font-mono text-xs text-muted-foreground">
          © {new Date().getFullYear()} Zaytechy
        </p>
      </div>

      {/* Right content */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4" /> Back to site
          </Link>

          <div className="mt-12 space-y-6">
            <div className="space-y-2">
              <h1 className="font-display text-4xl font-semibold tracking-tight">
                Thank You!
              </h1>
              <p className="text-lg text-muted-foreground">
                We appreciate your interest in Zaytechy.
              </p>
            </div>

            <div className="bg-surface/60 border border-border/40 rounded-lg p-6 space-y-3">
              <p className="text-sm text-foreground">
                Based on your project budget, we'd like to discuss custom pricing options that better fit your needs.
              </p>
              <p className="text-sm text-muted-foreground">
                Our team will reach out to you shortly to schedule a conversation and explore how we can help bring your project to life.
              </p>
            </div>

            <div className="space-y-3 pt-4">
              <p className="text-sm text-muted-foreground">
                In the meantime, feel free to explore our work and see what we can do.
              </p>
              <div className="flex flex-col gap-2">
                <Link to="/work">
                  <Button className="w-full">View Our Work</Button>
                </Link>
                <Link to="/">
                  <Button variant="outline" className="w-full bg-transparent">
                    Back to Home
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
