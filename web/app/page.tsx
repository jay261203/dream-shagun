import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { DesignGrid } from "@/components/home/design-grid";
import { HeroInvitation } from "@/components/home/hero-invitation";
import { RepliesDemo, ScheduleDemo } from "@/components/home/demos";
import { ButtonLink, Ornament, h1, h2, lead, section, wrap } from "@/components/home/ui";
import { CreditsFooter, SiteHeader, TRY_HREF } from "@/components/site-chrome";
import { brand } from "@/lib/brand";

/* The home page (3 Dec 2026 refinement). It sells the invitation first and the replies second. Every picture of an
   invitation is a still made from the real template (scripts/make-previews.mjs); the schedule and the replies are small
   demonstrations drawn with sample data. Only weddings are offered, because only weddings are built. */

export const metadata: Metadata = {
  title: `${brand.name}: wedding invitations your guests can reply to`,
  description: "Create your invitation, share it with your guests and see who's coming. One link, no app to install, no guest accounts.",
};

const STEPS = [
  ["Make it yours.", "Choose a design and add your celebration details."],
  ["Send the invitation.", "Share the link through WhatsApp, email or your preferred messaging app."],
  ["See who's coming.", "Keep track of guest replies in one place."],
] as const;

const FAQ = [
  ["Do my guests need an account?", "No. They open your link and reply from their phone's browser."],
  ["Can I change the invitation after sharing it?", "Yes. Edit it any time. The link stays the same, so guests see the new details."],
  ["Can guests reply to individual wedding functions?", "Yes. They say which functions they're coming to and how many people are with them."],
  ["Can other guests see my guest list?", "No. Only the people managing the invitation can see replies."],
  ["Can I try a design before signing up?", "Yes. Add your names to a sample and see how it looks first."],
] as const;

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero: words first on a phone, then the invitation and a sample of the replies */}
        <section className={`${wrap} grid items-center gap-10 pb-12 pt-8 sm:pb-16 lg:grid-cols-12 lg:gap-8 lg:py-16`}>
          <div className="lg:col-span-6">
            <Ornament />
            <h1 className={`${h1} mt-5`}>Good things bring us together.</h1>
            <p className={`${lead} mt-6 max-w-[40ch]`}>Create your invitation, share it with your guests and see who&apos;s coming.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={TRY_HREF}>Create an invitation</ButtonLink>
              <ButtonLink href="/templates" kind="secondary">Explore designs</ButtonLink>
            </div>
            <p className="mt-5 text-[15px] text-muted">One link. No app to install. No guest accounts.</p>
          </div>
          <div className="lg:col-span-6">
            <div className="mx-auto grid max-w-[560px] items-end gap-4 sm:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:ml-auto">
              <HeroInvitation id="sealed-with-love" name="Sealed With Love" cover="/previews/sealed-with-love-cover.webp" clip="/previews/hero-sealed-with-love.webp" alt="The cover of the Sealed With Love wedding invitation: a sealed envelope for Meera and Dev" width={780} height={1280} />
              <div>
                <RepliesDemo compact />
                <p className="mt-2 text-[13px] text-muted">Sample replies, not real guests.</p>
              </div>
            </div>
          </div>
        </section>

        {/* The design (one design, three colours) */}
        <section id="designs" className={`${section} scroll-mt-16 bg-sage`}>
          <div className={wrap}>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className={h2}>Find your invitation.</h2>
                <p className={`${lead} mt-4 max-w-[48ch]`}>Explore our wedding invitation designs and make one your own.</p>
              </div>
              <ButtonLink href="/templates" kind="secondary">Explore all templates</ButtonLink>
            </div>
            <Suspense fallback={<div className="mt-10 h-[520px] rounded-2xl border border-line bg-white" />}>
              <DesignGrid limit={3} />
            </Suspense>
          </div>
        </section>

        {/* Personalise before signing in */}
        <section id="personalise" className={`${section} scroll-mt-16`}>
          <div className={`${wrap} grid items-center gap-10 lg:grid-cols-12 lg:gap-8`}>
            <div className="lg:col-span-5">
              <h2 className={h2}>Make it yours.</h2>
              <p className={`${lead} mt-5 max-w-[40ch]`}>
                Add your names, photos and celebration details. See how your invitation looks before creating an account.
              </p>
              <div className="mt-8">
                <ButtonLink href={TRY_HREF}>Personalize a design</ButtonLink>
              </div>
            </div>
            <div className="lg:col-span-7">
              <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,240px)]">
                <div role="img" aria-label="Three fields filled in: bride Meera, groom Dev, wedding date 13 February 2027" className="rounded-xl border border-line bg-white p-5">
                  <div aria-hidden="true" className="flex flex-col gap-3">
                    {[["Bride", "Meera"], ["Groom", "Dev"], ["Wedding date", "13 February 2027"]].map(([label, value]) => (
                      <p key={label} className="rounded-lg border border-field px-3 py-2">
                        <span className="block text-xs uppercase tracking-wide text-muted">{label}</span>
                        <span className="text-base">{value}</span>
                      </p>
                    ))}
                  </div>
                </div>
                <span aria-hidden="true" className="mx-auto rotate-90 text-2xl text-gold sm:rotate-0">→</span>
                <div className="mx-auto w-full max-w-[240px] overflow-hidden rounded-xl border border-line bg-surface">
                  <Image src="/previews/events-card.webp" alt="The events part of the invitation filled in with the same names, in the Rose colours" width={780} height={1280} loading="lazy" sizes="240px" className="block h-auto w-full" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className={`${section} bg-sage`}>
          <div className={wrap}>
            <h2 className={`${h2} max-w-[22ch]`}>Know who&apos;s coming, without chasing replies.</h2>
            <div className="mt-10 grid gap-10 md:grid-cols-2 md:gap-8">
              <div className="flex flex-col gap-5">
                <ScheduleDemo />
                <div>
                  <h3 className="font-display text-2xl">Every detail, one link.</h3>
                  <p className="mt-2 max-w-[42ch] text-base leading-relaxed">Give your guests the dates, venues, directions and schedule in one invitation.</p>
                  <Link href="/features" className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4">Explore invitations</Link>
                </div>
              </div>
              <div className="flex flex-col gap-5">
                <RepliesDemo />
                <div>
                  <h3 className="font-display text-2xl">Replies, made simple.</h3>
                  <p className="mt-2 max-w-[42ch] text-base leading-relaxed">See who&apos;s coming and how many guests to expect at each function.</p>
                  <Link href="/features" className="mt-3 inline-flex min-h-11 items-center font-medium underline underline-offset-4">Explore guest management</Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className={`${section} scroll-mt-16`}>
          <div className={wrap}>
            <h2 className={h2}>Three simple steps.</h2>
            <ol className="mt-10 grid gap-8 md:grid-cols-3">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="border-t border-ink pt-5">
                  <span className="font-display text-5xl text-gold">{i + 1}</span>
                  <h3 className="mt-3 font-display text-2xl">{title}</h3>
                  <p className="mt-2 max-w-[34ch] text-base leading-relaxed">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Questions */}
        <section id="faq" className={`${section} scroll-mt-16 bg-sage`}>
          <div className={`${wrap} grid gap-8 lg:grid-cols-12 lg:gap-6`}>
            <h2 className={`${h2} lg:col-span-5`}>A few things you might be wondering.</h2>
            <dl className="lg:col-span-6 lg:col-start-7">
              {FAQ.map(([q, a]) => (
                <div key={q} className="border-b border-ink/20 py-5 first:pt-0 last:border-0">
                  <dt className="text-lg font-medium">{q}</dt>
                  <dd className="mt-1.5 text-base leading-relaxed">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Close */}
        <section className="bg-night py-12 text-night-ink sm:py-16">
          <div className={`${wrap} flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between`}>
            <div>
              <h2 className={h2}>Have something to celebrate?</h2>
              <p className="mt-2 text-xl text-night-muted">Start with an invitation.</p>
            </div>
            <Link href="/templates" className="inline-flex min-h-14 items-center justify-center rounded-lg bg-night-ink px-6 text-lg font-medium text-night transition hover:-translate-y-px active:translate-y-px">
              Find your design
            </Link>
          </div>
        </section>
      </main>
      <CreditsFooter />
    </>
  );
}
