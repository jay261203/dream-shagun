import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { RepliesDemo } from "@/components/home/demos";
import { COVER, Ornament, h1, h2, lead, section, wrap } from "@/components/home/ui";
import { CreditsFooter, SiteHeader, TRY_HREF } from "@/components/site-chrome";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = {
  title: pageTitle("Features"),
  description: "What an invitation does: it looks like you, collects replies, holds every function and keeps guests' wishes.",
};

/* Every feature here is built and in the product today. Photo albums, guest groups and check-in are not listed until they ship. */
type Visual = { kind: "image"; src: string; alt: string; width: number; height: number } | { kind: "replies" };
const FEATURES: { title: string; text: string; visual: Visual; link?: { href: string; label: string } }[] = [
  { title: "An invitation that feels like you.", text: "Add your story, photos, event details and colours. Share an invitation that reflects your celebration.", visual: { kind: "image", src: COVER.src, alt: COVER.alt, width: COVER.width, height: COVER.height } },
  { title: "An invitation that opens.", text: "Some designs open with a sealed envelope, velvet curtains or palace doors. Guests tap once and the invitation unfolds on their phone, with no app and no sound unless they choose it.", visual: { kind: "image", src: "/previews/grand-reveal-cover.webp", alt: "The Grand Reveal invitation, red velvet curtains with a monogram and the words Tap to open the curtains", width: 780, height: 1280 }, link: { href: "/templates", label: "Preview the openings" } },
  { title: "See it with your names first.", text: "Type the two names and the date and watch the design change, before you sign in. Pick a colour, and your details come with you when you create the invitation.", visual: { kind: "image", src: "/previews/noor-cover.webp", alt: "A design shown with the names and date a visitor typed", width: 780, height: 1280 }, link: { href: "/templates", label: "Try a design" } },
  { title: "Know who's coming.", text: "Guests reply from the invitation. Keep track of responses without chasing messages, with each guest's food choice beside their name.", visual: { kind: "replies" } },
  { title: "One invitation, many celebrations.", text: "From the first function to the reception, give your guests every detail in one place, and let them answer for each one.", visual: { kind: "image", src: "/previews/events-card.webp", alt: "The events part of the invitation, each function with its time and place, in the Rose colours", width: 780, height: 1280 } },
  { title: "A place for their wishes.", text: "Let friends and family leave a personal message, even if they can't attend.", visual: { kind: "image", src: "/previews/guestbook-card.webp", alt: "The message form of the invitation in the Forest colours", width: 780, height: 1470 } },
];

export default function Features() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className={`${wrap} pb-2 pt-10 sm:pt-14`}>
          <Ornament />
          <h1 className={`${h1} mt-5 max-w-[16ch]`}>Everything an invitation can do.</h1>
          <p className={`${lead} mt-5 max-w-[48ch]`}>Made for the way people actually celebrate: many functions, many families, one link.</p>
        </section>
        {FEATURES.map((f, i) => (
          <section key={f.title} className={`${section} ${i % 2 === 0 ? "" : "bg-sage"}`}>
            <div className={`${wrap} grid items-center gap-8 lg:grid-cols-12 lg:gap-8`}>
              <div className={`lg:col-span-5 ${i % 2 === 0 ? "" : "lg:order-2 lg:col-start-8"}`}>
                <h2 className={h2}>{f.title}</h2>
                <p className="mt-4 max-w-[44ch] text-lg leading-relaxed">{f.text}</p>
                {f.link ? <Link href={f.link.href} className="mt-4 inline-flex min-h-11 items-center font-medium underline underline-offset-4">{f.link.label}</Link> : null}
              </div>
              <div className={`lg:col-span-6 ${i % 2 === 0 ? "lg:col-start-7" : "lg:order-1 lg:col-start-1"}`}>
                {f.visual.kind === "image" ? (
                  <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-2xl border border-line bg-surface">
                    <Image src={f.visual.src} alt={f.visual.alt} width={f.visual.width} height={f.visual.height} loading={i === 0 ? "eager" : "lazy"} sizes="320px" className="block h-auto w-full" />
                  </div>
                ) : (
                  <div className="mx-auto w-full max-w-[460px]">
                    <RepliesDemo />
                  </div>
                )}
              </div>
            </div>
          </section>
        ))}
        <section className="bg-night py-12 text-night-ink sm:py-16">
          <div className={`${wrap} flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between`}>
            <h2 className={h2}>Have something to celebrate?</h2>
            <Link href={TRY_HREF} className="inline-flex min-h-14 items-center justify-center rounded-lg bg-night-ink px-6 text-lg font-medium text-night transition hover:-translate-y-px active:translate-y-px">
              Create an invitation
            </Link>
          </div>
        </section>
      </main>
      <CreditsFooter />
    </>
  );
}
