import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { WorkspaceHeader } from "@/components/workspace";
import { GuestsShell } from "@/components/guests-shell";
import { btnPrimary } from "@/components/app-ui";
import { pageTitle } from "@/lib/brand";
import { invitationNames, loadMyInvitations } from "@/lib/my-invitations";
import { repliesByGuest, type ReplyGuest, type ReplyRow } from "@/lib/replies";
import { createClient } from "@/lib/supabase/server";

import { AllGuestsTable, type AllGuest } from "./all-guests-table";
import { ReplyTable, type TableGuest } from "./reply-table";

export const metadata: Metadata = { title: pageTitle("Guests") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function GuestsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<><WorkspaceHeader /><main className="flex-1 px-5 py-16 text-center text-muted">Loading replies...</main></>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const wanted = (await searchParams).invitation;
  const { invitations } = await loadMyInvitations("/guests");
  const selected = invitations.find((w) => w.id === (Array.isArray(wanted) ? wanted[0] : wanted)) ?? null;
  const scope = selected ? [selected] : invitations;

  if (invitations.length === 0) {
    return (
      <GuestsShell active="replies" invitations={[]} selected={null}>
        <div className="flex flex-col items-start gap-3 rounded-card border border-line bg-white p-6">
          <p className="text-muted">You have no invitations yet. Replies show up here once you share one.</p>
          <Link href="/create" className={btnPrimary}>Create invitation</Link>
        </div>
      </GuestsShell>
    );
  }

  // Row-level security lets only each invitation's hosts read these rows.
  const supabase = await createClient();
  const ids = scope.map((w) => w.id);
  const [{ data: events }, { data: guests }] = await Promise.all([
    supabase.from("events").select("id, wedding_id, name").in("wedding_id", ids).order("sort_order", { ascending: true }).order("starts_at", { ascending: true }),
    supabase.from("guests").select("id, wedding_id, display_name, phone, created_at").in("wedding_id", ids),
  ]);
  const guestIds = (guests ?? []).map((g) => g.id);
  const { data: rows } = guestIds.length ? await supabase.from("rsvps").select("guest_id, event_id, response, party_size, food_choice, allergies").in("guest_id", guestIds) : { data: [] };
  const rsvps = (rows ?? []) as ReplyRow[];

  if (selected) {
    const eventList = (events ?? []).map((e) => ({ id: e.id, name: e.name }));
    const replies = repliesByGuest(eventList, (guests ?? []) as ReplyGuest[], rsvps);
    const tableGuests: TableGuest[] = replies.map(({ guest, food, allergies }) => ({
      id: guest.id, name: guest.display_name, phone: guest.phone, food, allergies,
      answers: rsvps.filter((r) => r.guest_id === guest.id).map((r) => ({ eventId: r.event_id, response: r.response, people: r.party_size })),
    }));
    return (
      <GuestsShell active="replies" invitations={invitations} selected={selected.id}>
        {eventList.length === 0 ? (
          <p className="rounded-card border border-line bg-white p-6 text-muted">{invitationNames(selected)} has no events yet. Guests reply to each event, and their answers appear here.</p>
        ) : (
          <ReplyTable events={eventList} guests={tableGuests} />
        )}
      </GuestsShell>
    );
  }

  const nameOf = new Map(invitations.map((w) => [w.id, invitationNames(w)]));
  const eventCount = new Map<string, number>();
  for (const e of events ?? []) eventCount.set(e.wedding_id, (eventCount.get(e.wedding_id) ?? 0) + 1);
  const all: AllGuest[] = (guests ?? [])
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((g) => {
      const mine = rsvps.filter((r) => r.guest_id === g.id);
      return {
        id: g.id, name: g.display_name, phone: g.phone, invitation: nameOf.get(g.wedding_id) ?? "",
        food: mine.find((r) => r.food_choice)?.food_choice ?? null, allergies: mine.find((r) => r.allergies)?.allergies ?? null,
        answers: mine.map((r) => ({ response: r.response, people: r.party_size })), eventCount: eventCount.get(g.wedding_id) ?? mine.length,
      };
    })
    .filter((g) => g.answers.length > 0);

  return (
    <GuestsShell active="replies" invitations={invitations} selected={null}>
      <AllGuestsTable guests={all} />
    </GuestsShell>
  );
}
