import Link from "next/link";

/* Shared pieces and measures of the marketing pages (home, templates, features).
   Spacing scale: sections are 40 px (phone) to 80 px (desktop) of padding, one step each; the hero has a little more. */

export const wrap = "mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12";
export const section = "py-10 sm:py-14 lg:py-20";
export const h1 = "font-display text-[clamp(2.5rem,1.2rem+4.6vw,4.5rem)] font-normal leading-[1.04] tracking-[-0.02em]";
export const h2 = "font-display text-[clamp(1.875rem,1.2rem+2.2vw,3rem)] font-normal leading-[1.1] tracking-[-0.01em]";
export const lead = "text-lg leading-relaxed sm:text-xl";
export const primary =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-lg bg-accent px-6 text-lg font-medium text-white transition hover:-translate-y-px hover:bg-accent-dark active:translate-y-px";
export const secondary =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-lg border border-accent px-6 text-lg font-medium text-accent transition hover:-translate-y-px hover:bg-sage active:translate-y-px";

export function Arrow() {
  return (
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 6h8M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  );
}

export function ButtonLink({ href, children, kind = "primary" }: { href: string; children: React.ReactNode; kind?: "primary" | "secondary" }) {
  return (
    <Link href={href} className={kind === "primary" ? primary : secondary}>
      {children}
      {kind === "primary" ? <Arrow /> : null}
    </Link>
  );
}

/** A small gold ornament: a line, a diamond, a line. Drawn once, used above a few headings. */
export function Ornament() {
  return (
    <svg viewBox="0 0 64 8" width="64" height="8" aria-hidden="true" className="text-gold">
      <path d="M0 4h26M38 4h26" stroke="currentColor" strokeWidth="1" />
      <path d="M32 0.5 35.5 4 32 7.5 28.5 4Z" fill="currentColor" />
    </svg>
  );
}

/** The colour looks of the one Marigold design, each with a still picture of the real invitation in that colour. */
export const COLOUR_LOOKS = [
  { id: "marigold", name: "Marigold", img: "/previews/marigold-inside.webp", alt: "The journey part of the Marigold invitation in warm orange" },
  { id: "rose", name: "Rose", img: "/previews/rose-inside.webp", alt: "The journey part of the Marigold invitation in rose pink" },
  { id: "forest", name: "Forest", img: "/previews/forest-inside.webp", alt: "The journey part of the Marigold invitation in forest green" },
] as const;

export const COVER = { src: "/previews/marigold-cover.webp", width: 780, height: 1280, alt: "The cover of the Marigold wedding invitation for Meera and Dev, on a field of marigolds, with an Open invitation button" } as const;
