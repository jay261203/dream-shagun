"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";

import { StatTile, StatusPill, btnPrimary, btnQuiet } from "@/components/app-ui";
import { type Invitee, type RepliedGuest, reconcile, reminderMessage, whatsappNumber } from "@/lib/guest-list";

type Props = { weddingId: string; slug: string; published: boolean; couple: string; initial: Invitee[]; replies: RepliedGuest[] };
type Filter = "all" | "waiting" | "replied";
type Notice = { kind: "ok" | "error"; text: string } | null;
type Draft = { name: string; phone: string; household: string };

const field = "flex flex-col rounded-xl border border-field bg-white px-3.5 py-2.5 focus-within:border-ink";
const label = "text-[11px] font-bold uppercase tracking-wide";
const input = "bg-transparent pt-0.5 text-base outline-none";

/** What the API said went wrong, in words for the host. */
async function problem(res: Response): Promise<string> {
  try {
    const body = await res.json();
    const d = body?.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d) && d[0]?.msg) return String(d[0].msg).replace(/^Value error, /, "");
  } catch {
    /* fall through */
  }
  return res.status === 401 ? "Please sign in again." : "That did not work. Please try again.";
}

const noSubscribe = () => () => {};
const endpoint = (weddingId: string, rest = "") => `/api/weddings/${weddingId}/invitees${rest}`;
const send = (url: string, method: string, body?: unknown) =>
  fetch(url, { method, headers: body === undefined ? undefined : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });

export function GuestList({ weddingId, slug, published, couple, initial, replies }: Props) {
  const [people, setPeople] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft>({ name: "", phone: "", household: "" });
  const [pasted, setPasted] = useState("");
  const [editing, setEditing] = useState<{ id: string } & Draft | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [allReviews, setAllReviews] = useState(false);
  // This site's address, for the link in a reminder; empty while the page is first drawn on the server.
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => "");

  const { matched, awaiting: waiting, unmatched } = useMemo(() => reconcile(people, replies), [people, replies]);
  const shown = people.filter((p) => {
    if (filter === "waiting" && matched.has(p.id)) return false;
    if (filter === "replied" && !matched.has(p.id)) return false;
    const q = query.trim().toLowerCase();
    return !q || [p.name, p.household ?? "", p.phone ?? ""].some((v) => v.toLowerCase().includes(q));
  });

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setNotice(null);
    try {
      await action();
    } catch {
      setNotice({ kind: "error", text: "Could not reach the server. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return setNotice({ kind: "error", text: "Type the person's name." });
    void run(async () => {
      const res = await send(endpoint(weddingId), "POST", { name: draft.name, phone: draft.phone, household: draft.household });
      if (!res.ok) return setNotice({ kind: "error", text: await problem(res) });
      const person: Invitee = await res.json();
      setPeople((all) => [...all, person]);
      setDraft({ name: "", phone: "", household: draft.household }); // keep the household for the next family member
      setNotice({ kind: "ok", text: `${person.name} added.` });
    });
  };

  const addMany = () =>
    run(async () => {
      const res = await send(endpoint(weddingId, "/bulk"), "POST", { text: pasted });
      if (!res.ok) return setNotice({ kind: "error", text: await problem(res) });
      const out: { added: number; skipped: string[] } = await res.json();
      const fresh = await fetch(`/api/weddings/${weddingId}/invitees`, { method: "GET" }).catch(() => null);
      if (fresh?.ok) setPeople(await fresh.json());
      else window.location.reload();
      setPasted("");
      setNotice({ kind: out.skipped.length ? "error" : "ok", text: `Added ${out.added} ${out.added === 1 ? "person" : "people"}.${out.skipped.length ? ` Could not read: ${out.skipped.join("; ")}` : ""}` });
    });

  const save = () =>
    editing &&
    run(async () => {
      const res = await send(endpoint(weddingId, `/${editing.id}`), "PUT", { name: editing.name, phone: editing.phone, household: editing.household });
      if (!res.ok) return setNotice({ kind: "error", text: await problem(res) });
      const person: Invitee = await res.json();
      setPeople((all) => all.map((p) => (p.id === person.id ? person : p)));
      setEditing(null);
    });

  const remove = (p: Invitee) =>
    run(async () => {
      const res = await send(endpoint(weddingId, `/${p.id}`), "DELETE");
      if (!res.ok && res.status !== 404) return setNotice({ kind: "error", text: await problem(res) });
      setPeople((all) => all.filter((x) => x.id !== p.id));
      setNotice({ kind: "ok", text: `${p.name} removed.` });
    });

  /** The host confirms that this reply is this person. Nothing else decides it when names are shared. */
  const confirmMatch = (person: Invitee, guest: RepliedGuest) =>
    run(async () => {
      const res = await send(endpoint(weddingId, `/${person.id}/match`), "PUT", { guest_id: guest.id });
      if (!res.ok) return setNotice({ kind: "error", text: await problem(res) });
      const updated: Invitee = await res.json();
      setPeople((all) => all.map((p) => (p.id === updated.id ? updated : p)));
      setNotice({ kind: "ok", text: `${guest.name} is now matched to ${person.name}.` });
    });

  /** A reply from someone who is not on the list: add them to it, already matched. */
  const addFromReply = (guest: RepliedGuest) =>
    run(async () => {
      const made = await send(endpoint(weddingId), "POST", { name: guest.name, phone: guest.phone ?? "", household: "" });
      if (!made.ok) return setNotice({ kind: "error", text: await problem(made) });
      const person: Invitee = await made.json();
      const linked = await send(endpoint(weddingId, `/${person.id}/match`), "PUT", { guest_id: guest.id });
      const finished: Invitee = linked.ok ? await linked.json() : person;
      setPeople((all) => [...all, finished]);
      setNotice({ kind: "ok", text: `${guest.name} added to your list.` });
    });

  const remindHref = (p: Invitee) => {
    const number = whatsappNumber(p.phone);
    if (!number || !origin || !published) return null;
    return `https://wa.me/${number}?text=${encodeURIComponent(reminderMessage(p.name, couple, `${origin}/w/${slug}`))}`;
  };

  const chip = (key: Filter, text: string, n: number) => (
    <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] ${filter === key ? "border-accent bg-accent font-medium text-white" : "border-line bg-white hover:bg-surface"}`}>
      {text} {n}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] text-muted">The people you mean to invite. See who has replied and remind the rest. Only the people managing this invitation can see this list.</p>

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="On your list" value={people.length} />
        <StatTile label="Matched replies" value={matched.size} hint="Replies that are people on your list" />
        <StatTile label="Awaiting reply" value={waiting.length} />
        <StatTile label="Unmatched replies" value={unmatched.length} hint={unmatched.length > 0 ? "Review them below" : undefined} />
      </ul>

      {!published ? (
        <p className="rounded-card bg-warn-bg px-4 py-3 text-[15px] text-warn-ink">
          This invitation is a draft. <Link href={`/editor/${weddingId}/publish`} className="font-medium underline">Publish it</Link> to send reminders with its link.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setAdding((v) => !v)} aria-expanded={adding} aria-controls="add-panel" className={btnPrimary}>{adding ? "Close" : "Add people"}</button>
        <p role="status" className={`text-[14px] ${notice?.kind === "error" ? "font-medium text-danger" : "text-muted"}`}>{notice?.text}</p>
      </div>

      {adding ? (
        <div id="add-panel" className="rounded-card border border-line bg-white p-4">
          <form onSubmit={add}>
            <h2 className="font-display text-xl">Add a person</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className={field}>
                <span className={label}>Name</span>
                <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} maxLength={80} autoComplete="off" className={input} />
              </label>
              <label className={field}>
                <span className={label}>Phone (optional)</span>
                <input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} maxLength={20} inputMode="tel" autoComplete="off" className={input} />
              </label>
              <label className={field}>
                <span className={label}>Family or group (optional)</span>
                <input value={draft.household} onChange={(e) => setDraft({ ...draft, household: e.target.value })} maxLength={60} autoComplete="off" className={input} />
              </label>
            </div>
            <button type="submit" disabled={busy} className={`${btnPrimary} mt-3`}>Add person</button>
          </form>
          <details className="mt-4 border-t border-line pt-3">
            <summary className="min-h-11 cursor-pointer text-[15px] font-medium leading-[44px]">Paste a list instead</summary>
            <p className="mt-1 text-[14px] text-muted">One person on each line: a name, or a name, phone and family separated by commas.</p>
            <textarea value={pasted} onChange={(e) => setPasted(e.target.value)} rows={5} maxLength={20000} placeholder={"Mehta family, 98765 43210, Mehta\nReddy uncle\nJoshi aunty, 91234 56789"} className="mt-2 w-full rounded-xl border border-field bg-white p-3 text-base outline-none focus:border-ink" />
            <button type="button" disabled={busy || !pasted.trim()} onClick={addMany} className={`${btnQuiet} mt-2`}>Add these people</button>
          </details>
        </div>
      ) : null}

      {unmatched.length > 0 ? (
        <section aria-labelledby="review" className="rounded-card border border-line bg-white p-4">
          <h2 id="review" className="font-display text-xl">Replies to review</h2>
          <p className="mt-1 text-[14px] text-muted">These replies are not matched to anyone on your list. Names are not unique, so nothing is matched for you when it could be wrong. Say who each one is, or add them to the list.</p>
          <ul className="mt-3 flex flex-col gap-3">
            {(allReviews ? unmatched : unmatched.slice(0, 5)).map(({ guest, candidates }) => (
              <li key={guest.id} className="rounded-xl border border-line p-3">
                <p className="font-medium">{guest.name}</p>
                <p className="text-[14px] text-muted">{guest.phone ?? "No phone given"}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {candidates.map((c) => (
                    <button key={c.id} type="button" disabled={busy} onClick={() => confirmMatch(c, guest)} className={btnQuiet}>
                      This is {c.name}{c.household ? ` (${c.household})` : ""}
                    </button>
                  ))}
                  <button type="button" disabled={busy} onClick={() => addFromReply(guest)} className={btnQuiet}>Add to my list</button>
                </div>
              </li>
            ))}
          </ul>
          {unmatched.length > 5 ? (
            <button type="button" onClick={() => setAllReviews((v) => !v)} className={`${btnQuiet} mt-3`}>{allReviews ? "Show fewer" : `Show all ${unmatched.length}`}</button>
          ) : null}
        </section>
      ) : null}

      {people.length === 0 ? (
        <div className="rounded-card border border-dashed border-field p-6 text-muted">
          <p className="font-medium text-ink">Your list is empty.</p>
          <p className="mt-1">Add the people you are inviting, one at a time or pasted from a note. Then you can see who has not replied and send them a reminder on WhatsApp.</p>
        </div>
      ) : (
        <section aria-label="People" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {chip("all", "All", people.length)}
            {chip("waiting", "Awaiting", waiting.length)}
            {chip("replied", "Replied", matched.size)}
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or phone" aria-label="Search the list" className="ml-auto min-h-11 w-full rounded-xl border border-field bg-white px-3.5 text-base outline-none focus:border-ink sm:w-64" />
          </div>
          {shown.length === 0 ? (
            <p className="rounded-card border border-line bg-white p-5 text-muted">No one matches.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {shown.map((p) => {
                const has = matched.has(p.id);
                const href = remindHref(p);
                const isEditing = editing?.id === p.id;
                return (
                  <li key={p.id} className="rounded-card border border-line bg-white p-3">
                    {isEditing && editing ? (
                      <div className="flex flex-col gap-3">
                        <div className="grid gap-3 sm:grid-cols-3">
                          <input aria-label="Name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={80} className="min-h-11 rounded-xl border border-field px-3 text-base outline-none focus:border-ink" />
                          <input aria-label="Phone" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} maxLength={20} inputMode="tel" className="min-h-11 rounded-xl border border-field px-3 text-base outline-none focus:border-ink" />
                          <input aria-label="Family or group" value={editing.household} onChange={(e) => setEditing({ ...editing, household: e.target.value })} maxLength={60} className="min-h-11 rounded-xl border border-field px-3 text-base outline-none focus:border-ink" />
                        </div>
                        <div className="flex gap-2">
                          <button type="button" disabled={busy} onClick={save} className={btnPrimary}>Save</button>
                          <button type="button" onClick={() => setEditing(null)} className={btnQuiet}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="min-w-0 flex-1 basis-48">
                          <p className="truncate font-medium">{p.name}</p>
                          <p className="truncate text-[14px] text-muted">{[p.household, p.phone].filter(Boolean).join(" · ") || "No phone or group"}</p>
                        </div>
                        <StatusPill tone={has ? "ok" : "quiet"}>{has ? "Replied" : "Awaiting reply"}</StatusPill>
                        <div className="flex flex-wrap gap-2">
                          {!has && href ? (
                            <a href={href} target="_blank" rel="noopener noreferrer" className={btnQuiet}>Remind on WhatsApp</a>
                          ) : null}
                          <button type="button" onClick={() => setEditing({ id: p.id, name: p.name, phone: p.phone ?? "", household: p.household ?? "" })} className={btnQuiet}>Edit</button>
                          <button type="button" disabled={busy} onClick={() => remove(p)} aria-label={`Remove ${p.name}`} className={btnQuiet}>Remove</button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
