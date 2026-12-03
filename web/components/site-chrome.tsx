import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { currentClaims } from "@/lib/supabase/server";
import { brand } from "@/lib/brand";
import { listTemplates } from "@/lib/templates/list";

/** The bell mark to the left of the name, in the header and the footer. On a dark ground it sits on a cream tile. */
export function Logo() {
  return (
    <Link href="/" className="inline-flex min-h-12 items-center gap-2.5 font-display text-2xl font-medium tracking-tight">
      <span className="flex size-10 items-center justify-center">
        <Image src={`/brand/${brand.slug}-mark.png`} alt="" width={144} height={144} unoptimized className="size-10" />
      </span>
      {brand.name}
    </Link>
  );
}

/** The main action, worded the same wherever it appears. */
export const TRY_HREF = "/templates/marigold";
export const TRY_LABEL = "Create invitation";

const NAV_LINKS = [
  { href: "/templates", label: "Templates" },
  { href: "/features", label: "Features" },
] as const;

/** The bar on every page: the name, two pages, sign in and the main action. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-5 py-2.5 sm:px-10 lg:px-20">
        <div className="flex items-center gap-6">
          <Logo />
          <nav aria-label="Pages" className="hidden items-center gap-1 text-[15px] font-medium sm:flex">
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="inline-flex min-h-12 items-center rounded-full px-3.5 hover:bg-surface">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <nav aria-label="Account" className="flex items-center gap-2 text-[15px] font-medium">
          <Suspense fallback={<AccountLink signedIn={false} />}>
            <AccountLinkLoader />
          </Suspense>
          <Link href={TRY_HREF} className="hidden min-h-12 items-center rounded-lg bg-accent px-5 font-medium text-white transition hover:-translate-y-px hover:bg-accent-dark active:translate-y-px sm:inline-flex">
            {TRY_LABEL}
          </Link>
        </nav>
      </div>
      <nav aria-label="Pages" className="flex border-t border-line px-3 text-[15px] font-medium sm:hidden">
        {[...NAV_LINKS, { href: TRY_HREF, label: TRY_LABEL }].map((l) => (
          <Link key={l.href} href={l.href} className="inline-flex min-h-12 flex-1 items-center justify-center hover:bg-surface">
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

const pill = "inline-flex min-h-12 items-center rounded-full px-4 hover:bg-surface";

function AccountLink({ signedIn }: { signedIn: boolean }) {
  return signedIn ? (
    <Link href="/dashboard" className={pill}>
      Your invitations
    </Link>
  ) : (
    <Link href="/login" className={pill}>
      Sign in
    </Link>
  );
}

/** Reads the login cookie, so it sits inside a Suspense boundary and the rest of the header can be built ahead of time. */
async function AccountLinkLoader() {
  const claims = await currentClaims().catch(() => null);
  return <AccountLink signedIn={claims !== null} />;
}

/** A short footer: the name, where to go, how to write, and the licence credits for the template photographs. */
export function SiteFooter({ credits = [] }: { credits?: string[] }) {
  return (
    <footer className="mt-auto border-t border-line px-5 py-8 sm:px-10 lg:px-20">
      <div className="mx-auto grid w-full max-w-[1440px] gap-6 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Logo />
          <p className="mt-1 max-w-[34ch] text-[15px] text-muted">Invitations your guests can open and answer from their phones.</p>
        </div>
        <nav aria-label="Explore" className="lg:col-span-3 lg:col-start-7">
          <h2 className="text-sm text-muted">Explore</h2>
          <ul className="mt-1 text-[15px]">
            {[...NAV_LINKS, { href: TRY_HREF, label: TRY_LABEL }].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center hover:underline">{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="lg:col-span-3">
          <h2 className="text-sm text-muted">Write to us</h2>
          <a href={`mailto:hello@${brand.domain}`} className="mt-1 inline-flex min-h-11 items-center text-[15px] hover:underline">hello@{brand.domain}</a>
        </div>
      </div>
      <p className="mx-auto mt-6 flex w-full max-w-[1440px] flex-wrap gap-x-6 gap-y-1 border-t border-line pt-5 text-[13px] text-muted">
        <span>&copy; 2026 {brand.name}. {brand.name} is a working name.</span>
        {credits.length > 0 ? <span>{credits.join(" · ")}</span> : null}
      </p>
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
