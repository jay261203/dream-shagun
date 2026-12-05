import type { ReactNode } from "react";

import { CreditsFooter, SiteHeader } from "@/components/site-chrome";
import { Ornament, h1, wrap } from "@/components/home/ui";

/** A plain reading page (help, about, privacy...): the site header and footer around one readable column. */
export function DocPage({ title, intro, updated, children }: { title: string; intro: string; updated?: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className={`${wrap} pb-16 pt-10 sm:pt-14`}>
        <div className="max-w-[68ch]">
          <Ornament />
          <h1 className={`${h1} mt-5`}>{title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{intro}</p>
          {updated ? <p className="mt-2 text-[14px] text-muted">Last updated {updated}.</p> : null}
          <div className="mt-8 flex flex-col gap-8">{children}</div>
        </div>
      </main>
      <CreditsFooter />
    </>
  );
}

export function DocSection({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="font-display text-2xl tracking-tight sm:text-3xl">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 text-[17px] leading-relaxed [&_a]:font-medium [&_a]:underline [&_li]:ml-5 [&_li]:pl-1 [&_ul>li]:list-disc [&_ol>li]:list-decimal [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5 [&_ol]:flex [&_ol]:flex-col [&_ol]:gap-1.5">{children}</div>
    </section>
  );
}
