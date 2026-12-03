import type { Metadata } from "next";
import { Suspense } from "react";

import { DesignGrid } from "@/components/home/design-grid";
import { h1, lead, wrap } from "@/components/home/ui";
import { CreditsFooter, SiteHeader } from "@/components/site-chrome";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = {
  title: pageTitle("Wedding invitation templates"),
  description: "Explore our wedding invitation designs, add your names and see your invitation before you create an account.",
};

/* The gallery: each design once, with the colours it comes in. Only weddings exist, so the occasion row says so. */
export default function Templates() {
  return (
    <>
      <SiteHeader />
      <main className={`${wrap} flex-1 py-10 sm:py-14`}>
        <h1 className={h1}>Find your invitation.</h1>
        <p className={`${lead} mt-4 max-w-[48ch]`}>Explore our wedding invitation designs and make one your own.</p>
        <div role="group" aria-label="Occasion" className="mt-6 flex flex-wrap items-center gap-3 text-[15px]">
          <span aria-current="true" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-medium text-white">Weddings</span>
          <span className="text-muted">Other occasions will appear here when their designs are ready.</span>
        </div>
        <Suspense fallback={<div className="mt-10 h-[520px] rounded-2xl border border-line bg-white" />}>
          <DesignGrid />
        </Suspense>
      </main>
      <CreditsFooter />
    </>
  );
}
