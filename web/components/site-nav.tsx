"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { NAV_LINKS, TRY_HREF, TRY_LABEL } from "@/components/nav-links";

type ViewProps = { signedIn: boolean; path: string; open: boolean; onToggle: () => void };

/**
 * The marketing bar's links. On a computer: two pages in the middle, sign in and the main button on the right, and the
 * page you are on marked. On a phone: one menu button that opens all four. `signedIn` swaps "Sign in" for the way back
 * to the host's invitations.
 *
 * The page you are on is only known in the browser, so the first, pre-built version (the Suspense fallback) shows the
 * same bar with nothing marked and the menu closed, and the live one replaces it a moment later.
 */
export function SiteNav({ signedIn }: { signedIn: boolean }) {
  return (
    <Suspense fallback={<NavView signedIn={signedIn} path="" open={false} onToggle={() => {}} />}>
      <LiveNav signedIn={signedIn} />
    </Suspense>
  );
}

function LiveNav({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  // The menu remembers the page it was opened on, so going to another page closes it without any extra effect.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === path;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return <NavView signedIn={signedIn} path={path} open={open} onToggle={() => setOpenAt(open ? null : path)} />;
}

function NavView({ signedIn, path, open, onToggle }: ViewProps) {
  const account = signedIn ? { href: "/dashboard", label: "Your invitations" } : { href: "/login", label: "Sign in" };
  const here = (href: string) => path === href || path.startsWith(`${href}/`);

  return (
    <>
      <nav aria-label="Pages" className="hidden items-center justify-center gap-1 text-[15px] font-medium md:flex">
        {NAV_LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={here(l.href) ? "page" : undefined} className="relative inline-flex min-h-11 items-center px-4 transition hover:text-accent aria-[current=page]:text-accent">
            {l.label}
            <span aria-hidden="true" className={`absolute inset-x-4 bottom-1.5 h-0.5 rounded-full bg-gold transition-opacity ${here(l.href) ? "opacity-100" : "opacity-0"}`} />
          </Link>
        ))}
      </nav>

      <div className="flex items-center justify-end gap-2 text-[15px] font-medium">
        <Link href={account.href} className="hidden min-h-11 items-center rounded-lg px-4 transition hover:bg-surface md:inline-flex">
          {account.label}
        </Link>
        <Link href={TRY_HREF} className="hidden min-h-11 items-center rounded-lg bg-accent px-5 text-white transition hover:-translate-y-px hover:bg-accent-dark active:translate-y-px md:inline-flex">
          {TRY_LABEL}
        </Link>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={onToggle}
          className="inline-flex size-11 items-center justify-center rounded-lg border border-line transition hover:bg-surface md:hidden"
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            {open ? <path d="M4 4l12 12M16 4 4 16" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
          </svg>
        </button>
      </div>

      {open ? (
        <div id="site-menu" className="absolute inset-x-0 top-full border-b border-line bg-paper px-5 pb-5 pt-2 shadow-[0_16px_30px_rgb(36_61_50/0.12)] md:hidden">
          <nav aria-label="Menu" className="flex flex-col text-lg">
            {[...NAV_LINKS, account].map((l) => (
              <Link key={l.href} href={l.href} aria-current={here(l.href) ? "page" : undefined} className="inline-flex min-h-14 items-center border-b border-line aria-[current=page]:font-medium aria-[current=page]:text-accent">
                {l.label}
              </Link>
            ))}
          </nav>
          <Link href={TRY_HREF} className="mt-4 inline-flex min-h-14 w-full items-center justify-center rounded-lg bg-accent text-lg font-medium text-white active:translate-y-px">
            {TRY_LABEL}
          </Link>
        </div>
      ) : null}
    </>
  );
}
