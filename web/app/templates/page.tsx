import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LookFrame } from "@/components/home/look-frame";
import { LOOKS, h1, wrap } from "@/components/home/ui";
import { CreditsFooter, SiteHeader } from "@/components/site-chrome";
import { pageTitle } from "@/lib/brand";
import { LANGUAGE_LABELS, TRADITION_LABELS, listTemplates } from "@/lib/templates/list";

export const metadata: Metadata = {
  title: pageTitle("Wedding invitation templates"),
  description: "Choose a wedding invitation design, add your names and see it before you create an account.",
};

/* The gallery: every template, each with the looks it comes in. Only weddings exist, so the occasion row says so. */
export default function Templates() {
  return (
    <>
      <SiteHeader />
      <main className={`${wrap} flex-1 py-12 sm:py-16`}>
        <h1 className={h1}>Find an invitation that feels like you.</h1>
        <p className="mt-5 max-w-[52ch] text-lg leading-relaxed">
          Pick a design, add your names and dates, and see it on a phone before you create an account.
        </p>
        <div role="group" aria-label="Occasion" className="mt-8 flex flex-wrap items-center gap-2 text-[15px]">
          <span aria-current="true" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-medium text-white">Weddings</span>
          <span className="text-muted">Birthdays, baby showers and anniversaries are on the way.</span>
        </div>
        <Suspense fallback={<p className="mt-12 text-muted">Loading the designs...</p>}>
          <Gallery />
        </Suspense>
      </main>
      <CreditsFooter />
    </>
  );
}

async function Gallery() {
  const templates = await listTemplates();
  return (
    <ul className="mt-12 grid gap-8">
      {templates.map((t) => (
        <li key={t.id}>
          <Link href={`/templates/${t.id}`} className="group grid overflow-hidden rounded-2xl border border-line bg-white transition hover:-translate-y-0.5 lg:grid-cols-12">
            <div className="grid grid-cols-3 gap-px bg-line lg:col-span-8">
              {LOOKS.map((l) => (
                <LookFrame key={l.id} template={t.id} color={l.id} offset={800} title={`${t.name}, ${l.name} colours`} />
              ))}
            </div>
            <div className="flex flex-col justify-between gap-8 p-6 sm:p-8 lg:col-span-4">
              <div>
                <h2 className="font-display text-4xl">{t.name}</h2>
                <p className="mt-2 text-muted">
                  Wedding · {t.tradition.map((x) => TRADITION_LABELS[x] ?? x).join(", ")} · {t.languages.map((x) => LANGUAGE_LABELS[x] ?? x).join(" and ")}
                </p>
                <ul className="mt-5 flex gap-2" aria-label="Colours">
                  {t.colors.map((c) => (
                    <li key={c.id} className="flex items-center gap-2 rounded-full border border-line py-1 pl-1.5 pr-3 text-sm">
                      <span className="size-4 rounded-full" style={{ background: c.color }} />
                      {c.name}
                    </li>
                  ))}
                </ul>
              </div>
              <span className="inline-flex min-h-14 items-center justify-center rounded-lg bg-accent px-6 text-lg font-medium text-white transition group-hover:bg-accent-dark">
                Personalize this design
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
