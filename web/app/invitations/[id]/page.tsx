import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { WorkspaceHeader, WorkspaceShell } from "@/components/workspace";
import { pageTitle } from "@/lib/brand";
import { loadEditorWedding } from "@/lib/editor-context";
import { countsByEvent, type ReplyRow } from "@/lib/replies";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: pageTitle("Overview") };

export default function OverviewPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <WorkspaceHeader />
      <Suspense fallback={<main className="flex-1 px-5 py-16 text-center text-muted">Loading...</main>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" });
const month = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "Asia/Kolkata" });
const time = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const longDay = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const w = await loadEditorWedding(id, "", "invitations");
  const live = w.status === "published";

  const supabase = await createClient();
  const [{ data: events }, { data: guests }, { count: messages }] = await Promise.all([
    supabase.from("events").select("id, name, starts_at").eq("wedding_id", id).order("starts_at", { ascending: true }),
    supabase.from("guests").select("id").eq("wedding_id", id),
    supabase.from("guestbook").select("id", { count: "exact", head: true }).eq("wedding_id", id),
  ]);
  const guestIds = (guests ?? []).map((g) => g.id);
  const { data: rows } = guestIds.length ? await supabase.from("rsvps").select("guest_id, event_id, response, party_size, food_choice, allergies").in("guest_id", guestIds) : { data: [] };
  const eventList = events ?? [];
  const counts = countsByEvent(eventList, (rows ?? []) as ReplyRow[]);
  const countOf = (eventId: string) => counts.find((c) => c.event.id === eventId);
  const m = w.wedding_date ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(w.wedding_date) : null;
  const dateText = m ? longDay.format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))) : null;

  const tiles = [
    ["Replies received", String(guestIds.length)],
    ["Functions", String(eventList.length)],
    ["Guestbook messages", String(messages ?? 0)],
    ["Invitation", live ? "Published" : "Draft"],
  ];
  const btn = "inline-flex min-h-12 items-center justify-center rounded-lg px-5 text-[15px] font-medium transition hover:-translate-y-px active:translate-y-px";

  return (
    <WorkspaceShell weddingId={id} names={`${w.bride_name} and ${w.groom_name}`} status={w.status} active="overview">
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-[15px] text-muted">Workspace / Overview</p>
          <h1 className="mt-1 font-display text-4xl tracking-tight">{w.bride_name} and {w.groom_name}</h1>
          {dateText ? <p className="mt-1 text-[15px] text-muted">{dateText}</p> : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {live ? (
              <>
                <Link href={`/editor/${id}/publish`} className={`${btn} bg-accent text-white hover:bg-accent-dark`}>Share invitation</Link>
                <Link href={`/w/${w.slug}`} className={`${btn} border border-line hover:bg-surface`}>View invitation</Link>
              </>
            ) : (
              <>
                <Link href={`/editor/${id}/publish`} className={`${btn} bg-accent text-white hover:bg-accent-dark`}>Publish invitation</Link>
                <Link href={`/editor/${id}/story`} className={`${btn} border border-line hover:bg-surface`}>Continue editing</Link>
              </>
            )}
          </div>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map(([label, value]) => (
            <li key={label} className="rounded-xl border border-line bg-white p-5">
              <p className="text-[15px] text-muted">{label}</p>
              <p className="mt-1 text-3xl font-medium">{value}</p>
            </li>
          ))}
        </ul>

        <section className="rounded-xl border border-line bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium">Your events</h2>
            <Link href={`/editor/${id}/events`} className="inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4">Edit events</Link>
          </div>
          {eventList.length === 0 ? (
            <p className="mt-3 text-muted">No events yet. Add the first function and guests can reply to it.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {eventList.map((e) => {
                const c = countOf(e.id);
                const when = new Date(e.starts_at);
                return (
                  <li key={e.id} className="flex items-center gap-4 py-3">
                    <span className="flex size-14 shrink-0 flex-col items-center justify-center rounded-lg bg-sage leading-tight">
                      <b className="text-lg font-medium">{day.format(when)}</b>
                      <span className="text-xs uppercase">{month.format(when)}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate font-medium">{e.name}</b>
                      <span className="text-[15px] text-muted">{time.format(when)}</span>
                    </span>
                    <span className="text-right">
                      <b className="block text-xl font-medium">{c?.coming ?? 0}</b>
                      <span className="text-[15px] text-muted">coming{c && c.maybe > 0 ? `, ${c.maybe} maybe` : ""}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {!live ? (
          <p className="rounded-xl bg-sage px-5 py-4 text-[15px]">
            This invitation is a draft, so guests cannot see it yet. Finish the details, then publish it to get your link.
          </p>
        ) : null}
      </div>
    </WorkspaceShell>
  );
}
