import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { WorkspaceSkeleton } from "@/components/workspace-skeleton";

import { GuestsShell } from "@/components/guests-shell";
import { pageTitle } from "@/lib/brand";
import { invitationNames, loadMyInvitations } from "@/lib/my-invitations";
import { repliesByGuest, type ReplyGuest, type ReplyRow } from "@/lib/replies";
import { createClient } from "@/lib/supabase/server";

import { ReplyTable, type TableGuest } from "./reply-table";

export const metadata: Metadata = { title: pageTitle("Guests") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function GuestsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Suspense fallback={null}><WorkspaceSkeleton /></Suspense>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const wanted = (await searchParams).invitation;
  const { invitations } = await loadMyInvitations("/guests");
  const selected = invitations.find((w) => w.id === (Array.isArray(wanted) ? wanted[0] : wanted)) ?? null;
  // Guests are always one invitation's: the one in the address, else straight to the only one, else the dashboard to choose.
  if (!selected) redirect(invitations.length === 1 ? `/guests?invitation=${invitations[0].id}` : "/dashboard");
  // Row-level security lets only each invitation's hosts read these rows.
  const supabase = await createClient();
  const ids = [selected.id];
  const [{ data: events }, { data: guests }] = await Promise.all([
    supabase.from("events").select("id, wedding_id, name").in("wedding_id", ids).order("sort_order", { ascending: true }).order("starts_at", { ascending: true }),
    supabase.from("guests").select("id, wedding_id, display_name, phone, created_at").in("wedding_id", ids),
  ]);
  const guestIds = (guests ?? []).map((g) => g.id);
  const { data: rows } = guestIds.length ? await supabase.from("rsvps").select("guest_id, event_id, response, party_size, food_choice, allergies").in("guest_id", guestIds) : { data: [] };
  const rsvps = (rows ?? []) as ReplyRow[];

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
