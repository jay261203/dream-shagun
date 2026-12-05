import type { Metadata } from "next";
import { Suspense } from "react";

import { WorkspaceSkeleton } from "@/components/workspace-skeleton";

import { GuestsShell } from "@/components/guests-shell";
import { pageTitle } from "@/lib/brand";
import { invitationNames, loadMyInvitations } from "@/lib/my-invitations";
import { cateringSummary, type ReplyGuest, type ReplyRow } from "@/lib/replies";
import { createClient } from "@/lib/supabase/server";

import { CateringView } from "./catering-view";

export const metadata: Metadata = { title: pageTitle("Catering numbers") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function CateringPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Suspense fallback={null}><WorkspaceSkeleton /></Suspense>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

/** Catering is per invitation (a caterer works for one celebration), so one is always chosen: the one in the address, else the first. */
async function Content({ searchParams }: { searchParams: SearchParams }) {
  const wanted = (await searchParams).invitation;
  const { invitations } = await loadMyInvitations("/guests/catering");
  const chosen = invitations.find((w) => w.id === (Array.isArray(wanted) ? wanted[0] : wanted)) ?? invitations[0] ?? null;

  if (!chosen) {
    return (
      <GuestsShell active="catering" invitations={[]} selected={null}>
        <p className="rounded-card border border-line bg-white p-6 text-muted">You have no invitations yet.</p>
      </GuestsShell>
    );
  }

  // Row-level security lets only this invitation's hosts read guests and replies, so anyone else gets no rows.
  const supabase = await createClient();
  const [{ data: events }, { data: guests }] = await Promise.all([
    supabase.from("events").select("id, name").eq("wedding_id", chosen.id).order("sort_order", { ascending: true }).order("starts_at", { ascending: true }),
    supabase.from("guests").select("id, display_name, phone, created_at").eq("wedding_id", chosen.id),
  ]);
  const guestIds = (guests ?? []).map((g) => g.id);
  const { data: rows } = guestIds.length ? await supabase.from("rsvps").select("guest_id, event_id, response, party_size, food_choice, allergies").in("guest_id", guestIds) : { data: [] };
  const summary = cateringSummary(events ?? [], (guests ?? []) as ReplyGuest[], (rows ?? []) as ReplyRow[]);

  return (
    <GuestsShell active="catering" invitations={invitations} selected={chosen.id}>
      {summary.length === 0 ? (
        <p className="rounded-card border border-line bg-white p-6 text-muted">{invitationNames(chosen)} has no events yet. Add an event and the numbers appear here as guests reply.</p>
      ) : (
        <CateringView title={invitationNames(chosen)} summary={summary} />
      )}
    </GuestsShell>
  );
}
