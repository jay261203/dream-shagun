"use client";

import { useState } from "react";

import { StatusPill, btnPrimary, btnQuiet, card } from "@/components/app-ui";
import { cateringText, type CateringEvent } from "@/lib/replies";

/** The numbers for the caterer, event by event, to copy as text or print. Nothing here is estimated: it is the replies, added up. */
export function CateringView({ title, summary }: { title: string; summary: CateringEvent[] }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(cateringText(title, summary));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      /* the browser refused clipboard access; the numbers are still on the page to print */
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-[15px] text-muted">Counted from guest replies only. People who said Maybe are shown apart and are not in the meals.</p>
        <div className="flex gap-2">
          <button type="button" onClick={copy} className={btnQuiet}>{copied ? "Copied" : "Copy summary"}</button>
          <button type="button" onClick={() => window.print()} className={btnPrimary}>Print</button>
        </div>
      </div>
      <h2 className="hidden font-display text-2xl print:block">Guest numbers for {title}</h2>
      {summary.map((c) => {
        const meals: [string, number][] = [["Vegetarian", c.meals.veg], ["Jain", c.meals.jain], ["Other", c.meals.other], ["Not said", c.meals.unspecified]];
        return (
          <section key={c.event.id} className={`${card} break-inside-avoid p-4`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-xl">{c.event.name}</h2>
              <p className="flex flex-wrap items-center gap-2 text-[15px]">
                <StatusPill tone="ok">{c.coming} coming</StatusPill>
                <StatusPill tone="warn">{c.maybe} maybe</StatusPill>
                <StatusPill tone="bad">{c.notComing} not coming</StatusPill>
              </p>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {meals.map(([label, n]) => (
                <div key={label} className="rounded-lg bg-surface px-3 py-2">
                  <dt className="text-[14px] text-muted">{label}</dt>
                  <dd className="text-xl font-medium">{n}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3">
              <h3 className="text-[15px] font-medium">Allergies</h3>
              {c.allergies.length === 0 ? (
                <p className="text-[15px] text-muted">None written by guests.</p>
              ) : (
                <ul className="mt-1 divide-y divide-line text-[15px]">
                  {c.allergies.map((a, i) => (
                    <li key={`${a.guest}-${i}`} className="flex flex-wrap gap-x-3 py-1.5">
                      <b className="font-medium">{a.guest}</b>
                      <span className="text-muted">{a.people} {a.people === 1 ? "person" : "people"}{a.response === "maybe" ? ", maybe" : ""}</span>
                      <span>{a.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
