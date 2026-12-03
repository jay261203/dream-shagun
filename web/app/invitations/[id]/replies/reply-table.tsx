"use client";

import { useMemo, useState } from "react";

import { foodLabel } from "@/lib/replies";

export type TableGuest = {
  id: string;
  name: string;
  phone: string | null;
  food: string | null;
  allergies: string | null;
  answers: { eventId: string; response: "yes" | "maybe" | "no"; people: number }[];
};
type EventOption = { id: string; name: string };
type Status = "yes" | "maybe" | "no" | "none";

const PAGE = 50;
const LABEL: Record<Status, string> = { yes: "Coming", maybe: "Maybe", no: "Can't come", none: "Not replied" };
const STYLE: Record<Status, string> = {
  yes: "bg-[#e1f0e4] text-[#1b4a2a]",
  maybe: "bg-[#fbe9d6] text-[#7a3d0c]",
  no: "bg-[#f8e0dc] text-[#8a1f15]",
  none: "bg-surface text-muted",
};

/** A guest's answer for one event, or "none" if they did not answer that one. */
function answerFor(g: TableGuest, eventId: string): { status: Status; people: number } {
  const a = g.answers.find((x) => x.eventId === eventId);
  return a ? { status: a.response, people: a.response === "no" ? 0 : a.people } : { status: "none", people: 0 };
}

/**
 * The replies as a table that stays short: one row per guest for the chosen event, with a search box, filters and a
 * "show more" step so a few hundred guests are still easy to scan. On a phone each row becomes a compact card.
 */
export function ReplyTable({ events, guests }: { events: EventOption[]; guests: TableGuest[] }) {
  const [eventId, setEventId] = useState(events[0]?.id ?? "");
  const [filter, setFilter] = useState<Status | "all">("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [copied, setCopied] = useState(false);

  const rows = useMemo(() => guests.map((g) => ({ g, ...answerFor(g, eventId) })), [guests, eventId]);
  const tally = useMemo(() => {
    const t = { all: rows.length, yes: 0, maybe: 0, no: 0, none: 0, coming: 0, maybePeople: 0 };
    for (const r of rows) {
      t[r.status] += 1;
      if (r.status === "yes") t.coming += r.people;
      if (r.status === "maybe") t.maybePeople += r.people;
    }
    return t;
  }, [rows]);

  const q = query.trim().toLowerCase();
  const visible = rows.filter((r) => (filter === "all" || r.status === filter) && (!q || r.g.name.toLowerCase().includes(q) || (r.g.phone ?? "").includes(q)));

  async function copy() {
    const eventName = events.find((e) => e.id === eventId)?.name ?? "";
    const lines = [["Event", "Guest", "Phone", "Reply", "People", "Food", "Allergies"].join("\t")];
    for (const r of rows) lines.push([eventName, r.g.name, r.g.phone ?? "", LABEL[r.status], r.people || "", foodLabel(r.g.food) ?? "", r.g.allergies ?? ""].join("\t"));
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the browser refused clipboard access; the table is still on screen */
    }
  }

  const chip = (key: Status | "all", label: string, n: number) => (
    <button
      key={key}
      type="button"
      onClick={() => { setFilter(key); setShown(PAGE); }}
      aria-pressed={filter === key}
      className={`inline-flex min-h-11 items-center rounded-lg px-4 text-[15px] ${filter === key ? "bg-accent font-medium text-white" : "bg-surface hover:bg-sage"}`}
    >
      {label} {n}
    </button>
  );

  const tiles = [
    ["Confirmed headcount", tally.coming],
    ["Maybe headcount", tally.maybePeople],
    ["Can't come", tally.no],
    ["Not replied to this event", tally.none],
  ] as const;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="flex items-center gap-3 text-[15px]">
          <span className="text-muted">Event</span>
          <select value={eventId} onChange={(e) => { setEventId(e.target.value); setShown(PAGE); }} className="min-h-12 rounded-lg border border-field bg-white px-3">
            {events.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={copy} className="inline-flex min-h-12 items-center rounded-lg border border-line px-5 text-[15px] font-medium hover:bg-surface">
          {copied ? "Copied" : "Copy as a table"}
        </button>
      </div>

      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map(([label, n]) => (
          <li key={label} className="rounded-xl border border-line bg-white p-4">
            <p className="text-[15px] text-muted">{label}</p>
            <p className="mt-1 text-3xl font-medium">{n}</p>
          </li>
        ))}
      </ul>

      <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
        <input
          type="search"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }}
          placeholder="Search by name or phone"
          aria-label="Search guests"
          className="min-h-12 w-full rounded-lg border border-field px-4 text-base"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {chip("all", "All", tally.all)}
          {chip("yes", "Coming", tally.yes)}
          {chip("maybe", "Maybe", tally.maybe)}
          {chip("no", "Can't come", tally.no)}
          {chip("none", "Not replied", tally.none)}
        </div>

        <div role="table" aria-label="Replies" className="mt-4 text-[15px]">
          <div role="row" className="hidden grid-cols-[2fr_1.2fr_70px_1.2fr] gap-3 border-b border-line pb-2 text-muted md:grid">
            <span role="columnheader">Guest</span>
            <span role="columnheader">Reply</span>
            <span role="columnheader" className="text-right">People</span>
            <span role="columnheader">Food</span>
          </div>
          {visible.length === 0 ? (
            <p className="py-8 text-center text-muted">{guests.length === 0 ? "No replies yet. They appear here as guests answer from the invitation link." : "No guests match."}</p>
          ) : (
            visible.slice(0, shown).map((r) => (
              <div key={r.g.id} role="row" className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-b border-line py-3 last:border-0 md:grid-cols-[2fr_1.2fr_70px_1.2fr]">
                <span role="cell" className="min-w-0">
                  <b className="block truncate font-medium">{r.g.name}</b>
                  {r.g.phone ? <span className="block truncate text-[13px] text-muted">{r.g.phone}</span> : null}
                </span>
                <span role="cell" className="justify-self-end md:justify-self-start">
                  <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-[13px] font-medium ${STYLE[r.status]}`}>{LABEL[r.status]}</span>
                </span>
                <span role="cell" className="text-muted md:text-right md:text-ink">
                  {r.people > 0 ? <><span className="md:hidden">People: </span>{r.people}</> : <span aria-label="none">&mdash;</span>}
                </span>
                <span role="cell" className="justify-self-end text-muted md:justify-self-start md:text-ink">
                  {foodLabel(r.g.food) ?? <span aria-label="none">&mdash;</span>}
                  {r.g.allergies ? <span className="block text-[13px] text-muted">Allergies: {r.g.allergies}</span> : null}
                </span>
              </div>
            ))
          )}
        </div>
        {visible.length > shown ? (
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-lg border border-line text-[15px] font-medium hover:bg-surface">
            Show {Math.min(PAGE, visible.length - shown)} more of {visible.length - shown}
          </button>
        ) : null}
      </div>
    </div>
  );
}
