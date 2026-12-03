"use client";

import { useMemo, useState } from "react";

import { StatTile, StatusPill, type Tone } from "@/components/app-ui";
import { foodLabel } from "@/lib/replies";

export type AllGuest = {
  id: string;
  name: string;
  phone: string | null;
  invitation: string;
  food: string | null;
  allergies: string | null;
  /** One answer per event the guest replied to. */
  answers: { response: "yes" | "maybe" | "no"; people: number }[];
  /** How many events the invitation has. */
  eventCount: number;
};

type Kind = "yes" | "maybe" | "no";
const PAGE = 50;

/** One word for a guest across all of their answers: coming if they said yes to anything, else maybe, else can't come. */
function kindOf(g: AllGuest): Kind {
  if (g.answers.some((a) => a.response === "yes")) return "yes";
  if (g.answers.some((a) => a.response === "maybe")) return "maybe";
  return "no";
}
const peopleOf = (g: AllGuest) => Math.max(0, ...g.answers.filter((a) => a.response !== "no").map((a) => a.people));
const TONE: Record<Kind, Tone> = { yes: "ok", maybe: "warn", no: "bad" };
const LABEL: Record<Kind, string> = { yes: "Coming", maybe: "Maybe", no: "Can't come" };

function summary(g: AllGuest): string {
  const yes = g.answers.filter((a) => a.response === "yes").length;
  if (yes > 0) return `Coming to ${yes} of ${g.eventCount}`;
  const maybe = g.answers.filter((a) => a.response === "maybe").length;
  return maybe > 0 ? `Maybe for ${maybe} of ${g.eventCount}` : "Can't come";
}

/** Replies from every invitation in one list: search, a filter and "show more", so hundreds of guests stay easy to scan. */
export function AllGuestsTable({ guests }: { guests: AllGuest[] }) {
  const [filter, setFilter] = useState<Kind | "all">("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  const rows = useMemo(() => guests.map((g) => ({ g, kind: kindOf(g), people: peopleOf(g) })), [guests]);
  const tally = useMemo(() => {
    const t = { yes: 0, maybe: 0, no: 0, headcount: 0 };
    for (const r of rows) {
      t[r.kind] += 1;
      if (r.kind === "yes") t.headcount += r.people;
    }
    return t;
  }, [rows]);

  const q = query.trim().toLowerCase();
  const visible = rows.filter((r) => (filter === "all" || r.kind === filter) && (!q || r.g.name.toLowerCase().includes(q) || (r.g.phone ?? "").includes(q) || r.g.invitation.toLowerCase().includes(q)));

  const chip = (key: Kind | "all", label: string, n: number) => (
    <button key={key} type="button" aria-pressed={filter === key} onClick={() => { setFilter(key); setShown(PAGE); }} className={`inline-flex min-h-11 items-center rounded-control px-4 text-[15px] ${filter === key ? "bg-accent font-medium text-white" : "bg-surface hover:bg-sage"}`}>
      {label} {n}
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Guests replied" value={rows.length} />
        <StatTile label="Coming" value={tally.yes} hint={`${tally.headcount} people`} />
        <StatTile label="Maybe" value={tally.maybe} />
        <StatTile label="Can't come" value={tally.no} />
      </ul>
      <div className="rounded-card border border-line bg-white p-4">
        <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} placeholder="Search by name, phone or invitation" aria-label="Search guests" className="min-h-11 w-full rounded-control border border-field px-4 text-base" />
        <div className="mt-3 flex flex-wrap gap-2">
          {chip("all", "All", rows.length)}
          {chip("yes", "Coming", tally.yes)}
          {chip("maybe", "Maybe", tally.maybe)}
          {chip("no", "Can't come", tally.no)}
        </div>
        <div role="table" aria-label="Replies from all invitations" className="mt-3 text-[15px]">
          <div role="row" className="hidden grid-cols-[1.6fr_1.4fr_1.4fr_60px_1fr] gap-3 border-b border-line pb-2 text-muted md:grid">
            <span role="columnheader">Guest</span>
            <span role="columnheader">Invitation</span>
            <span role="columnheader">Reply</span>
            <span role="columnheader" className="text-right">People</span>
            <span role="columnheader">Food</span>
          </div>
          {visible.length === 0 ? (
            <p className="py-8 text-center text-muted">{guests.length === 0 ? "No replies yet. They appear here as guests answer from an invitation link." : "No guests match."}</p>
          ) : (
            visible.slice(0, shown).map((r) => (
              <div key={r.g.id} role="row" className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 border-b border-line py-2.5 last:border-0 md:grid-cols-[1.6fr_1.4fr_1.4fr_60px_1fr]">
                <span role="cell" className="min-w-0">
                  <b className="block truncate font-medium">{r.g.name}</b>
                  {r.g.phone ? <span className="block truncate text-[13px] text-muted">{r.g.phone}</span> : null}
                </span>
                <span role="cell" className="col-start-1 truncate text-[14px] text-muted md:col-start-auto md:text-[15px] md:text-ink">{r.g.invitation}</span>
                <span role="cell" className="col-start-2 row-start-1 flex flex-col items-end gap-0.5 md:col-start-auto md:row-start-auto md:items-start">
                  <StatusPill tone={TONE[r.kind]}>{LABEL[r.kind]}</StatusPill>
                  <span className="text-[13px] text-muted">{summary(r.g)}</span>
                </span>
                <span role="cell" className="hidden text-right md:block">{r.people > 0 ? r.people : <span aria-label="none">&mdash;</span>}</span>
                <span role="cell" className="hidden md:block">{foodLabel(r.g.food) ?? <span aria-label="none">&mdash;</span>}</span>
              </div>
            ))
          )}
        </div>
        {visible.length > shown ? (
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-control border border-line text-[15px] font-medium hover:bg-surface">
            Show {Math.min(PAGE, visible.length - shown)} more of {visible.length - shown}
          </button>
        ) : null}
      </div>
    </div>
  );
}
