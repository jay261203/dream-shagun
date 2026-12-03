import Image from "next/image";
import Link from "next/link";

import { ButtonLink, LOOKS, Ornament, h1, h2, section, wrap } from "@/components/home/ui";
import { LookFrame } from "@/components/home/look-frame";
import { HeroCollage } from "@/components/home/hero-collage";
import { WordHighlight } from "@/components/home/word-highlight";
import { CreditsFooter, SiteHeader, TRY_HREF } from "@/components/site-chrome";

/* The home page (3 Dec 2026): it sells the invitation first and the replies second. Detail about replies lives on
   /features. Every picture is the product's own output. Only weddings are offered, because only weddings are built. */

const PREVIEW = "/preview/marigold?bride=Meera&groom=Dev&date=2027-02-13";

const STEPS = [
  ["Make it yours.", "Choose an invitation and add your celebration details."],
  ["Share it with your people.", "Send the link through WhatsApp, email or wherever you stay in touch."],
  ["See who's coming.", "Keep track of replies without going through individual messages."],
] as const;

const FAQ = [
  ["Do my guests need an account?", "No. Guests open your invitation and reply from their browser."],
  ["Can I change the details after sharing my invitation?", "Yes. Update your invitation and guests see the new details on the same link."],
  ["Can guests reply to individual wedding functions?", "Yes. They tell you which functions they are coming to and how many people are with them."],
  ["Can other guests see my guest list?", "No. Replies are private to the people managing the invitation."],
  ["Can I try a design before signing up?", "Yes. Add your names to a sample invitation to see how it looks, then decide."],
] as const;

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className={`${wrap} grid gap-10 pb-16 pt-10 lg:min-h-[calc(100svh-73px)] lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-12`}>
          <div className="lg:col-span-6">
            <Ornament />
            <h1 className={`${h1} mt-5`}>Good things bring us together.</h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed sm:text-xl">
              Create an invitation that feels like you. Share it with the people you love and keep track of who&apos;s coming.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={TRY_HREF}>Create an invitation</ButtonLink>
              <ButtonLink href="/templates" kind="secondary">Explore designs</ButtonLink>
            </div>
            <p className="mt-6 text-[15px] text-muted">One link. No app to install. No guest accounts.</p>
          </div>
          <div className="lg:col-span-6 lg:h-[min(700px,calc(100svh-150px))]">
            <HeroCollage />
          </div>
        </section>

        {/* Designs, with the one occasion that is built */}
        <section id="designs" className={`${section} scroll-mt-16 bg-sage`}>
          <div className={wrap}>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className={h2}>Find an invitation that feels like you.</h2>
                <p className="mt-4 max-w-[52ch] text-lg leading-relaxed">
                  Weddings today, with birthdays, baby showers and anniversaries on the way. One design, three colour looks, and your own names on every one.
                </p>
              </div>
              <ButtonLink href="/templates" kind="secondary">Explore all templates</ButtonLink>
            </div>
            <ul className="mt-12 grid gap-6 md:grid-cols-3">
              {LOOKS.map((l) => (
                <li key={l.name}>
                  <Link href="/templates/marigold" className="group block overflow-hidden rounded-2xl border border-line bg-white transition hover:-translate-y-0.5">
                    <LookFrame template="marigold" color={l.id} offset={800} title={`The ${l.name} colours of the invitation`} />
                    <div className="flex items-baseline justify-between px-5 py-4">
                      <h3 className="font-display text-2xl">{l.name}</h3>
                      <span className="text-[15px] text-muted">Wedding</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Make it yours: the live invitation */}
        <section id="invitation" className={`${section} scroll-mt-16`}>
          <div className={`${wrap} grid items-center gap-12 lg:grid-cols-12 lg:gap-8`}>
            <div className="lg:col-span-5">
              <h2 className={h2}>Make it yours.</h2>
              <p className="mt-5 max-w-[44ch] text-lg leading-relaxed">
                Start with a design you love. Add your names, photos, dates and all the little details that make your celebration yours.
              </p>
              <p className="mt-4 max-w-[44ch] text-lg leading-relaxed">Try a design before you create an account.</p>
              <div className="mt-8">
                <ButtonLink href={TRY_HREF}>Personalize this design</ButtonLink>
              </div>
            </div>
            <div className="lg:col-span-6 lg:col-start-7">
              <div className="mx-auto w-full max-w-[400px] overflow-hidden rounded-[2.25rem] border-[10px] border-accent bg-accent shadow-[0_24px_60px_rgb(36_61_50/0.25)]">
                <iframe src={PREVIEW} title="Meera and Dev's invitation, live" tabIndex={-1} loading="lazy" className="block h-[640px] w-full rounded-[1.5rem] border-0 bg-white" />
              </div>
            </div>
          </div>
        </section>

        {/* Know who's coming: the statement and two feature cards */}
        <section className={`${section} bg-sage`}>
          <div className={wrap}>
            <WordHighlight
              className="font-display text-[28px] leading-[1.25] tracking-[-0.01em] sm:text-[44px] lg:max-w-[22ch]"
              accent="coming"
              text="Spend less time asking who's coming. Guests reply from their phones, and you see the count for every function."
            />
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {[
                { title: "Everything your guests need, in one place.", text: "Dates, venues, directions and replies on one invitation. If plans change, update it without sending another link.", img: "/home/inv-rose-events.png", alt: "The events part of the invitation, each function with its time and place" },
                { title: "Know who's coming.", text: "See who is coming, who can't make it and how many people to expect, function by function.", img: "/home/host-replies.png", alt: "The Replies screen with the number coming to each function" },
              ].map((c) => (
                <Link key={c.title} href="/features" className="group grid overflow-hidden rounded-2xl border border-line bg-white transition hover:-translate-y-0.5 sm:grid-cols-2">
                  <div className="p-6 sm:p-8">
                    <h3 className="font-display text-2xl leading-tight">{c.title}</h3>
                    <p className="mt-3 text-base leading-relaxed">{c.text}</p>
                    <span className="mt-5 inline-flex min-h-11 items-center font-medium underline underline-offset-4">See how invitations work</span>
                  </div>
                  <div className="relative min-h-[260px] overflow-hidden bg-surface">
                    <Image src={c.img} alt={c.alt} fill unoptimized sizes="(min-width: 768px) 22vw, 100vw" className="object-cover object-top transition duration-500 group-hover:scale-[1.03]" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Three steps */}
        <section id="how" className={`${section} scroll-mt-16`}>
          <div className={wrap}>
            <h2 className={h2}>Three simple steps.</h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="border-t border-ink pt-5">
                  <span className="font-display text-5xl text-gold">{i + 1}</span>
                  <h3 className="mt-4 font-display text-2xl">{title}</h3>
                  <p className="mt-2 max-w-[34ch] text-base leading-relaxed">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Questions */}
        <section id="faq" className={`${section} scroll-mt-16 bg-sage`}>
          <div className={`${wrap} grid gap-10 lg:grid-cols-12 lg:gap-6`}>
            <h2 className={`${h2} lg:col-span-5`}>A few things you might be wondering.</h2>
            <dl className="lg:col-span-6 lg:col-start-7">
              {FAQ.map(([q, a]) => (
                <div key={q} className="border-b border-ink/20 py-5 first:pt-0">
                  <dt className="text-lg font-medium">{q}</dt>
                  <dd className="mt-1.5 text-base leading-relaxed">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Close */}
        <section className="bg-night py-20 text-night-ink sm:py-24">
          <div className={`${wrap} flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between`}>
            <div>
              <Ornament />
              <h2 className={`${h2} mt-5`}>Have something to celebrate?</h2>
              <p className="mt-3 text-xl text-night-muted">Start with an invitation.</p>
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
