import Link from "next/link";

/** Shared pieces of the marketing pages (home, templates, features). */

export const wrap = "mx-auto w-full max-w-[1440px] px-5 sm:px-10 lg:px-20";
export const section = "py-20 sm:py-24 lg:py-28";
export const h1 = "font-display text-[42px] font-normal leading-[1.04] tracking-[-0.02em] sm:text-6xl lg:text-[72px]";
export const h2 = "font-display text-[32px] font-normal leading-[1.1] tracking-[-0.01em] sm:text-5xl";
export const card = "rounded-2xl border border-line bg-white";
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

/** The colour looks of the one template; each is shown as the live invitation (see LookFrame). */
export const LOOKS = [
  { id: "marigold", name: "Marigold" },
  { id: "rose", name: "Rose" },
  { id: "forest", name: "Forest" },
] as const;
