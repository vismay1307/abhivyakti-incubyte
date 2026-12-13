import { Link } from "react-router-dom";

import {
  ArrowRight,
  ArrowUpRight,
  Moon,
  Sun,
} from "lucide-react";

import {
  FaGithub,
  FaLinkedin,
} from "react-icons/fa";

import { useTheme } from "../../hooks/useTheme";

const GITHUB_PROFILE =
  "https://github.com/vismay1307";

const LINKEDIN_PROFILE =
  "https://www.linkedin.com/in/vismay-thakkar-03536a254/";

const PROJECT_REPOSITORY =
  "https://github.com/vismay1307/abhivyakti-incubyte";

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();

  const isDark = theme === "dark";

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">

      {/* ============================= */}
      {/* Navbar */}
      {/* ============================= */}

      <header className="border-b border-border-subtle">

        <nav
          aria-label="Landing navigation"
          className="mx-auto flex h-20 max-w-400 items-center justify-between gap-4 px-5 sm:px-10 lg:px-16"
        >

          {/* Brand */}

          <Link
            to="/"
            className="text-xl font-extrabold tracking-tight sm:text-2xl"
          >
            Abhivyakti
            <span className="text-accent-foreground">.</span>
          </Link>

          {/* Navbar Actions */}

          <div className="flex items-center gap-3 sm:gap-5">

            {/* Theme Toggle */}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              className="flex size-10 items-center justify-center rounded-lg border border-border bg-card transition-colors hover:border-border-hover hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              {isDark ? (
                <Sun
                  size={19}
                  aria-hidden="true"
                />
              ) : (
                <Moon
                  size={19}
                  aria-hidden="true"
                />
              )}
            </button>

            {/* Get Started */}

            <Link
              to="/events"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary-border bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-active focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:px-5"
            >
              Get Started

              <ArrowUpRight
                size={17}
                aria-hidden="true"
                className="hidden sm:block"
              />
            </Link>

          </div>

        </nav>

      </header>

      {/* ============================= */}
      {/* Deployment Note */}
      {/* ============================= */}

      <section
        aria-labelledby="deployment-note-heading"
        className="mx-auto w-full max-w-400 px-5 pt-6 sm:px-10 lg:px-16"
      >

        <div className="rounded-xl border border-primary-border bg-accent-soft px-5 py-5 text-center sm:px-8 sm:py-6">

          <h2
            id="deployment-note-heading"
            className="mb-3 text-lg font-extrabold tracking-tight sm:text-xl"
          >
            So close, yet so far... 😭
          </h2>

          <p className="mx-auto max-w-4xl text-sm leading-relaxed font-bold sm:text-base">
            I really wanted you to experience Abhivyakti live!
            Everything was almost ready on Railway, but SMTP
            and Nodemailer had other plans. 🥲 OTP emails
            wouldn't go through, leaving authentication stuck.
          </p>

          <p className="mx-auto mt-3 max-w-4xl text-sm leading-relaxed font-bold sm:text-base">
            The good news? The application works locally!
            Head over to{" "}
            <a
              href={PROJECT_REPOSITORY}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Project repository on GitHub"
              className="text-accent-foreground underline decoration-2 underline-offset-4 transition-colors hover:text-foreground"
            >
              GitHub
            </a>
            , follow the README, and give it a spin. 🚀
          </p>

        </div>

      </section>

      {/* ============================= */}
      {/* Main Hero Section */}
      {/* ============================= */}

      <main className="relative mx-auto flex w-full max-w-400 flex-1 flex-col items-center justify-center px-6 py-16 sm:px-12 sm:py-20 lg:px-24">

        {/* Decorative Background */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="absolute top-1/2 left-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[100px] sm:size-120" />
        </div>

        {/* ============================= */}
        {/* Social Links */}
        {/* ============================= */}

        <aside
          aria-label="Developer social links"
          className="order-2 mt-12 flex items-center gap-5 lg:absolute lg:top-1/2 lg:left-16 lg:mt-0 lg:-translate-y-1/2 lg:flex-col"
        >

          {/* LinkedIn */}

          <a
            href={LINKEDIN_PROFILE}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn profile"
            title="LinkedIn"
            className="flex size-11 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-all hover:-translate-y-1 hover:border-border-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
           <FaLinkedin
  size={20}
  aria-hidden="true"
/>
          </a>

          {/* GitHub */}

          <a
            href={GITHUB_PROFILE}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile"
            title="GitHub"
            className="flex size-11 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-all hover:-translate-y-1 hover:border-border-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <FaGithub
  size={20}
  aria-hidden="true"
/>
          </a>

          {/* Decorative Line */}

          <div
            aria-hidden="true"
            className="hidden h-16 w-px bg-border lg:block"
          />

        </aside>

        {/* ============================= */}
        {/* Hero Content */}
        {/* ============================= */}

        <section
          aria-labelledby="hero-heading"
          className="relative z-10 order-1 mx-auto max-w-5xl text-center"
        >

          {/* Eyebrow */}

          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 sm:mb-9">

            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-primary"
            />

            <span className="text-[10px] font-semibold tracking-[0.15em] text-muted-foreground uppercase sm:text-xs">
              Discover · Book · Experience
            </span>

          </div>

          {/* Main Heading */}

          <h1
            id="hero-heading"
            className="text-[clamp(2.75rem,6.5vw,6.5rem)] leading-[1.08] font-extrabold tracking-[-0.055em]"
          >
            Life happens{" "}

            <span className="block text-accent-foreground">
              beyond the screen.
            </span>
          </h1>

          {/* Description */}

          <p className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-muted-foreground sm:mt-9 sm:text-lg">
            Discover exciting events, book your tickets,
            and make every moment count.
          </p>

          {/* Primary CTA */}

          <div className="mt-9 flex justify-center">

            <Link
              to="/events"
              className="group inline-flex items-center justify-center gap-3 rounded-xl border border-primary-border bg-primary px-7 py-4 text-base font-semibold text-primary-foreground transition-all hover:bg-primary-hover hover:shadow-md active:bg-primary-active focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              Explore Events

              <ArrowRight
                size={20}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1"
              />

            </Link>

          </div>

        </section>

      </main>

      {/* ============================= */}
      {/* Footer */}
      {/* ============================= */}

      <footer className="border-t border-border-subtle">

        <div className="mx-auto flex max-w-400 flex-col items-center justify-between gap-3 px-5 py-5 text-center sm:flex-row sm:px-10 lg:px-16">

          <p className="text-xs font-medium text-muted-foreground sm:text-sm">
            Designed &amp; developed by Vismay Thakkar
          </p>

          <p className="text-xs font-semibold text-muted-foreground sm:text-sm">
            Built with TDD.
          </p>

        </div>

      </footer>

    </div>
  );
}