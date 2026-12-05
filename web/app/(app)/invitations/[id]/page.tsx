import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { WorkspaceSkeleton } from "@/components/workspace-skeleton";

import { StatTile, StatusPill, btnPrimary, btnQuiet, card } from "@/components/app-ui";
import { CopyLink } from "@/components/copy-link";
import { WorkspaceShell } from "@/components/workspace";
import { pageTitle } from "@/lib/brand";
import { loadEditorWedding } from "@/lib/editor-context";
import { countsByEvent, type ReplyRow } from "@/lib/replies";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: pageTitle("Overview") };

export default function OverviewPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <Suspense fallback={<Suspense fallback={null}><WorkspaceSkeleton /></Suspense>}>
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
  const [{ data: events }, { data: guests }, { count: messages }, { count: listed }] = await Promise.all([
    supabase.from("events").select("id, name, starts_at").eq("wedding_id", id).order("starts_at", { ascending: true }),
    supabase.from("guests").select("id").eq("wedding_id", id),
    supabase.from("guestbook").select("id", { count: "exact", head: true }).eq("wedding_id", id),
    supabase.from("invitees").select("id", { count: "exact", head: true }).eq("wedding_id", id),
  ]);
  const guestIds = (guests ?? []).map((g) => g.id);
  const { data: rows } = guestIds.length ? await supabase.from("rsvps").select("guest_id, event_id, response, party_size, food_choice, allergies").in("guest_id", guestIds) : { data: [] };
  const eventList = events ?? [];
  const counts = countsByEvent(eventList, (rows ?? []) as ReplyRow[]);
  const countOf = (eventId: string) => counts.find((c) => c.event.id === eventId);
  const m = w.wedding_date ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(w.wedding_date) : null;
  const dateText = m ? longDay.format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))) : null;

  const comingNow = counts.reduce((max, c) => Math.max(max, c.coming), 0);
  // What to do next, in order, each one a link to the page that does it. It stays until everything is done.
  const steps: { label: string; done: boolean; href: string }[] = [
    { label: "Add your names and date", done: Boolean(w.bride_name && w.groom_name && w.wedding_date), href: `/editor/${id}/story` },
    { label: "Add at least one event", done: eventList.length > 0, href: `/editor/${id}/events` },
    { label: "Publish to get your link", done: live, href: `/editor/${id}/publish` },
    { label: "Add the people you are inviting", done: (listed ?? 0) > 0, href: `/guests/list?invitation=${id}` },
    { label: "Send the link and collect replies", done: guestIds.length > 0, href: `/editor/${id}/publish` },
  ];
  const nextStep = steps.find((x) => !x.done);

  return (
    <WorkspaceShell weddingId={id} names={`${w.bride_name} and ${w.groom_name}`} status={w.status} active="overview">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[14px] text-muted">Manage invitation</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl tracking-tight sm:text-4xl">{w.bride_name} and {w.groom_name}</h1>
              <StatusPill tone={live ? "ok" : "quiet"}>{live ? "Published" : "Draft"}</StatusPill>
            </div>
            {dateText ? <p className="mt-1 text-[15px] text-muted">{dateText}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {live ? <Link href={`/w/${w.slug}`} className={btnQuiet}>View invitation</Link> : <Link href={`/editor/${id}/story`} className={btnQuiet}>Continue editing</Link>}
            <Link href={`/editor/${id}/publish`} className={btnPrimary}>{live ? "Share invitation" : "Publish invitation"}</Link>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile label="Replies" value={guestIds.length} />
          <StatTile label="Most coming to one event" value={comingNow} />
          <StatTile label="Events" value={eventList.length} />
          <StatTile label="Guestbook messages" value={messages ?? 0} />
        </ul>

        <div className="grid gap-5 lg:grid-cols-3">
          <section className={`${card} p-4 lg:col-span-2`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-medium">Events</h2>
              <Link href={`/editor/${id}/events`} className="inline-flex min-h-11 items-center text-[15px] font-medium underline underline-offset-4">Edit events</Link>
            </div>
            {eventList.length === 0 ? (
              <p className="py-3 text-muted">No events yet. Add the first function and guests can reply to it.</p>
            ) : (
              <ul className="divide-y divide-line">
                {eventList.map((e) => {
                  const c = countOf(e.id);
                  const when = new Date(e.starts_at);
                  return (
                    <li key={e.id} className="flex items-center gap-3 py-2.5">
                      <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-sage leading-tight">
                        <b className="font-medium">{day.format(when)}</b>
                        <span className="text-[11px] uppercase">{month.format(when)}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block truncate font-medium">{e.name}</b>
                        <span className="text-[14px] text-muted">{time.format(when)}</span>
                      </span>
                      <span className="text-right text-[14px] text-muted">
                        <b className="mr-1 text-lg font-medium text-ink">{c?.coming ?? 0}</b>coming{c && c.maybe > 0 ? `, ${c.maybe} maybe` : ""}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="flex flex-col gap-5">
            {nextStep ? (
              <section className={`${card} p-4`}>
                <h2 className="text-lg font-medium">Next steps</h2>
                <ol className="mt-2 flex flex-col gap-0.5 text-[15px]">
                  {steps.map((x) => (
                    <li key={x.label}>
                      <Link href={x.href} aria-current={x === nextStep ? "step" : undefined} className={`flex min-h-11 items-center gap-2 rounded-lg px-1.5 hover:bg-surface ${x === nextStep ? "font-medium" : ""}`}>
                        <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full text-xs ${x.done ? "bg-accent text-white" : x === nextStep ? "border-2 border-accent" : "border border-field"}`}>{x.done ? "✓" : ""}</span>
                        <span className={x.done ? "text-muted line-through decoration-muted/50" : ""}>{x.label}</span>
                        <span className="sr-only">{x.done ? " (done)" : ""}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
            {live ? (
              <section className={`${card} flex flex-col gap-3 p-4`}>
                <h2 className="text-lg font-medium">Your link</h2>
                <CopyLink path={`/w/${w.slug}`} />
                <p className="text-[14px] text-muted">Send it on WhatsApp, email or anywhere. Guests need no account.</p>
              </section>
            ) : null}
            <section className={`${card} flex flex-col gap-3 p-4`}>
              <h2 className="text-lg font-medium">Guests</h2>
              <p className="text-[15px] text-muted">{listed ?? 0} on your guest list, {guestIds.length} {guestIds.length === 1 ? "reply" : "replies"} and {messages ?? 0} {(messages ?? 0) === 1 ? "message" : "messages"} so far.</p>
              <Link href={`/guests/list?invitation=${id}`} className={btnQuiet}>Open guest list</Link>
            </section>
          </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
