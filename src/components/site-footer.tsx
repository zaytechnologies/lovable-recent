import { Link } from "@tanstack/react-router";
import { Github, Linkedin, Twitter } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="bg-background/95 text-sm text-muted-foreground">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1.6fr_1fr_1fr] lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/10" />
            <div>
              <p className="font-display text-lg font-semibold text-foreground">Zaytechy</p>
              <p className="text-sm text-muted-foreground">Product services for modern teams.</p>
            </div>
          </div>
          <p className="max-w-sm leading-relaxed text-muted-foreground">
            A premium product partner for fast-moving teams that need clear strategy, polished delivery, and reliable support.
          </p>
          <div className="grid gap-4 sm:grid-cols-[auto_auto] text-sm">
            <a href="mailto:hello@zaytechy.com" className="text-muted-foreground hover:text-foreground transition-colors">
              hello@zaytechy.com
            </a>
            <Link to="/contact" className="text-muted-foreground hover:text-foreground transition-colors">
              Book a consultation
            </Link>
          </div>
          <div className="grid gap-4 pt-4 text-muted-foreground md:grid-cols-[1fr_auto] items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">Follow</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a href="https://twitter.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                  <Twitter className="size-4" /> Twitter
                </a>
                <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                  <Linkedin className="size-4" /> LinkedIn
                </a>
                <a href="https://github.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                  <Github className="size-4" /> GitHub
                </a>
              </div>
            </div>
            <form className="rounded-3xl border border-border/60 bg-surface p-4 shadow-sm">
              <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">Subscribe</p>
              <div className="mt-3 flex gap-2">
                <input
                  type="email"
                  aria-label="Email address"
                  placeholder="Email address"
                  className="min-w-0 flex-1 rounded-full border border-border/60 bg-background/90 px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                  Join
                </button>
              </div>
            </form>
          </div>
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">Services</p>
          <ul className="mt-5 space-y-2">
            <li>
              <Link to="/services" className="hover:text-foreground transition-colors">
                Web platforms
              </Link>
            </li>
            <li>
              <Link to="/services" className="hover:text-foreground transition-colors">
                Mobile apps
              </Link>
            </li>
            <li>
              <Link to="/services" className="hover:text-foreground transition-colors">
                Product engineering
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">Company</p>
          <ul className="mt-5 space-y-2">
            <li>
              <Link to="/about" className="hover:text-foreground transition-colors">
                About
              </Link>
            </li>
            <li>
              <Link to="/work" className="hover:text-foreground transition-colors">
                Work
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-foreground transition-colors">
                Contact
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs uppercase tracking-[0.32em] text-muted-foreground">Legal</p>
          <ul className="mt-5 space-y-2">
            <li>
              <Link to="/privacy" className="hover:text-foreground transition-colors">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-foreground transition-colors">
                Terms of service
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="container-page flex flex-col gap-3 border-t border-border/60 px-0 pb-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} Zaytechy. Built for ambitious product teams.</p>
        <p className="text-muted-foreground">Designed for clarity, speed, and enterprise confidence.</p>
      </div>
    </footer>
  );
}
