import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { currentClaims } from "@/lib/supabase/server";
import { SiteNav } from "@/components/site-nav";
import { NAV_LINKS, TRY_HREF, TRY_LABEL } from "@/components/nav-links";
import { brand } from "@/lib/brand";
import { listTemplates } from "@/lib/templates/list";

/** The bell mark to the left of the name, in the header and the footer. On a dark ground it sits on a cream tile. */
export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className={`inline-flex min-h-12 items-center gap-2.5 font-display font-medium tracking-tight ${compact ? "gap-2.5 text-2xl" : "text-2xl"}`}>
      <span className="flex size-9 items-center justify-center">
        <Image src={`/brand/${brand.slug}-mark.png`} alt="" width={96} height={96} unoptimized className="size-8" />
      </span>
      <span className={compact ? "sr-only sm:not-sr-only" : undefined}>{brand.name}</span>
    </Link>
  );
}

export { TRY_HREF, TRY_LABEL } from "@/components/nav-links";

/** The bar on every marketing and sign-in page: the name on the left, two pages in the middle, sign in and the main button on the right. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
      <div className="relative mx-auto grid w-full max-w-[1280px] grid-cols-[1fr_auto] items-center gap-4 px-5 py-2 sm:px-8 md:grid-cols-[1fr_auto_1fr] lg:px-12">
        <Logo />
        <Suspense fallback={<SiteNav signedIn={false} />}>
          <SiteNavLoader />
        </Suspense>
      </div>
    </header>
  );
}

/** Reads the login cookie, so it sits inside a Suspense boundary and the rest of the header can be built ahead of time. */
async function SiteNavLoader() {
  const claims = await currentClaims().catch(() => null);
  return <SiteNav signedIn={claims !== null} />;
}

/** A short footer: what the product is, where to go, and the licence credits for the pictures and music used. Only pages that exist are linked. */
export function SiteFooter({ credits = [] }: { credits?: string[] }) {
  return (
    <footer className="mt-auto border-t border-line px-5 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto grid w-full max-w-[1280px] gap-6 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Logo />
          <p className="mt-1 max-w-[38ch] text-[15px] text-muted">Wedding invitations your guests can open and reply to from their phones.</p>
        </div>
        <nav aria-label="Explore" className="lg:col-span-3 lg:col-start-8">
          <h2 className="text-sm text-muted">Explore</h2>
          <ul className="mt-1 text-[15px]">
            {[...NAV_LINKS, { href: TRY_HREF, label: TRY_LABEL }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center hover:underline">{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Account" className="lg:col-span-2">
          <h2 className="text-sm text-muted">Account</h2>
          <ul className="mt-1 text-[15px]">
            <li>
              <Link href="/login" className="inline-flex min-h-11 items-center hover:underline">Sign in</Link>
            </li>
            <li>
              <Link href="/dashboard" className="inline-flex min-h-11 items-center hover:underline">Your invitations</Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto mt-6 flex w-full max-w-[1280px] flex-wrap items-center gap-x-6 gap-y-1 border-t border-line pt-5 text-[13px] text-muted">
        <span>&copy; 2026 {brand.name}</span>
        {[["/about", "About"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([href, label]) => (
          <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:underline">{label}</Link>
        ))}
        {credits.length > 0 ? <span>{credits.join(" · ")}</span> : null}
      </div>
    </footer>
  );
}

/** The footer with the template photographs' credits, read from the templates. Sits in a Suspense boundary. */
export function CreditsFooter() {
  return (
    <Suspense fallback={<SiteFooter />}>
      <CreditsFooterLoader />
    </Suspense>
  );
}

async function CreditsFooterLoader() {
  const credits = (await listTemplates()).map((t) => t.credit).filter((c): c is string => c !== null);
  return <SiteFooter credits={credits} />;
}
