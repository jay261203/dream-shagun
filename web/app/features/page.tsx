import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { LookFrame } from "@/components/home/look-frame";
import { Ornament, h1, h2, section, wrap } from "@/components/home/ui";
import { CreditsFooter, SiteHeader, TRY_HREF } from "@/components/site-chrome";
import { pageTitle } from "@/lib/brand";

export const metadata: Metadata = {
  title: pageTitle("Features"),
  description: "What an invitation does: it looks like you, collects replies, holds every function and keeps guests' wishes.",
};

/* Every feature here is built and in the product today. Photo albums, guest groups and check-in are not listed until they ship. */
const FEATURES = [
  { title: "An invitation that feels like you.", text: "Add your story, photos, event details and colours. Share an invitation that reflects your celebration.", live: { color: "marigold", offset: 0 }, alt: "The Marigold invitation cover with the couple's names and date" },
  { title: "Know who's coming.", text: "Guests reply from the invitation. Keep track of responses without chasing messages, with each guest's food choice beside their name.", live: null, img: "/home/host-replies.png", alt: "The Replies screen with the number coming to each function" },
  { title: "One invitation, many celebrations.", text: "From the first function to the reception, give your guests every detail in one place, and let them answer for each one.", live: { color: "rose", offset: 1166 }, alt: "The events part of the invitation with each function's time and place" },
  { title: "A place for their wishes.", text: "Let friends and family leave a personal message, even if they can't attend.", live: { color: "forest", offset: 3830 }, alt: "The guest messages part of the Forest invitation" },
  { title: "Gift details, only when you want them.", text: "Add a UPI code or a note about gifts. No amount is ever asked of a guest, and you can switch it off.", live: null, img: "/home/gift-page.png", alt: "The optional gift page with a QR code and an Open my UPI app button" },
] as const;

export default function Features() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className={`${wrap} pb-8 pt-12 sm:pt-16`}>
          <Ornament />
          <h1 className={`${h1} mt-5 max-w-[16ch]`}>Everything an invitation can do.</h1>
          <p className="mt-6 max-w-[52ch] text-lg leading-relaxed">Made for the way people actually celebrate: many functions, many families, one link.</p>
        </section>
        {FEATURES.map((f, i) => (
          <section key={f.title} className={`${section} ${i % 2 === 0 ? "" : "bg-sage"}`}>
            <div className={`${wrap} grid items-center gap-10 lg:grid-cols-12 lg:gap-8`}>
              <div className={`lg:col-span-5 ${i % 2 === 0 ? "" : "lg:order-2 lg:col-start-8"}`}>
                <h2 className={h2}>{f.title}</h2>
                <p className="mt-5 max-w-[44ch] text-lg leading-relaxed">{f.text}</p>
              </div>
              <div className={`lg:col-span-6 ${i % 2 === 0 ? "lg:col-start-7" : "lg:order-1 lg:col-start-1"}`}>
                {f.live ? (
                  <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[2rem] border-[8px] border-accent bg-accent shadow-[0_20px_50px_rgb(36_61_50/0.2)]">
                    <LookFrame template="marigold" color={f.live.color} offset={f.live.offset} title={f.alt} />
                  </div>
                ) : (
                  <div className="relative mx-auto h-[420px] w-full max-w-[560px] overflow-hidden rounded-2xl border border-line bg-surface sm:h-[480px]">
                    <Image src={f.img} alt={f.alt} fill unoptimized sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover object-top" />
                  </div>
                )}
              </div>
            </div>
          </section>
        ))}
        <section className="bg-night py-20 text-night-ink sm:py-24">
          <div className={`${wrap} flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between`}>
            <h2 className={h2}>Have something to celebrate?</h2>
            <Link href={TRY_HREF} className="inline-flex min-h-14 items-center justify-center rounded-lg bg-night-ink px-6 text-lg font-medium text-night transition hover:-translate-y-px active:translate-y-px">Create an invitation</Link>
          </div>
        </section>
      </main>
      <CreditsFooter />
    </>
  );
}
