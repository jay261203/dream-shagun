import type { Metadata } from "next";
import { Suspense } from "react";

import { GuestsShell } from "@/components/guests-shell";
import { WorkspaceHeader } from "@/components/workspace";
import { loadEditorWedding } from "@/lib/editor-context";
import { repliesByGuest, type ReplyGuest, type ReplyRow } from "@/lib/replies";
import { createClient } from "@/lib/supabase/server";
import { pageTitle } from "@/lib/brand";

import { ReplyTable, type TableGuest } from "./reply-table";

export const metadata: Metadata = { title: pageTitle("Replies") };

export default function RepliesPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <WorkspaceHeader />
      <Suspense fallback={<main className="flex-1 px-5 py-16 text-center text-muted">Loading replies...</main>}>
        <Content params={params} />
      </Suspense>
    </>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const w = await loadEditorWedding(id, "replies", "invitations");

  // Row-level security lets only this wedding's family read guests and replies, so no extra check is needed here.
  const supabase = await createClient();
  const [{ data: events }, { data: guests }] = await Promise.all([
    supabase.from("events").select("id, name").eq("wedding_id", id).order("sort_order", { ascending: true }).order("starts_at", { ascending: true }),
    supabase.from("guests").select("id, display_name, phone, created_at").eq("wedding_id", id),
  ]);
  const guestIds = (guests ?? []).map((g) => g.id);
  const { data: rows } = guestIds.length
    ? await supabase.from("rsvps").select("guest_id, event_id, response, party_size, food_choice, allergies").in("guest_id", guestIds)
    : { data: [] };

  const eventList = events ?? [];
  const replies = repliesByGuest(eventList, (guests ?? []) as ReplyGuest[], (rows ?? []) as ReplyRow[]);
  const tableGuests: TableGuest[] = replies.map(({ guest, food, allergies }) => ({
    id: guest.id,
    name: guest.display_name,
    phone: guest.phone,
    food,
    allergies,
    answers: ((rows ?? []) as ReplyRow[]).filter((r) => r.guest_id === guest.id).map((r) => ({ eventId: r.event_id, response: r.response, people: r.party_size })),
  }));

  return (
    <GuestsShell weddingId={id} names={`${w.bride_name} and ${w.groom_name}`} status={w.status} active="replies">
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="font-display text-3xl tracking-tight">Replies</h1>
          <p className="mt-1 text-[15px] text-muted">See who is joining your celebrations. Only the family can see this page.</p>
        </div>
        {eventList.length === 0 ? (
          <p className="rounded-xl border border-line bg-white p-6 text-muted">Add an event first. Guests reply to each event, and their answers appear here.</p>
        ) : (
          <ReplyTable events={eventList} guests={tableGuests} />
        )}
      </div>
    </GuestsShell>
  );
}
