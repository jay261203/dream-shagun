import type { Metadata } from "next";
import { Suspense } from "react";

import { GuestsShell } from "@/components/guests-shell";
import { WorkspaceHeader } from "@/components/workspace";
import { pageTitle } from "@/lib/brand";
import { GIFT_COLUMNS, type GiftRow } from "@/lib/gifts";
import { loadMyInvitations } from "@/lib/my-invitations";
import { createClient } from "@/lib/supabase/server";

import { GiftRegister } from "./gift-register";

export const metadata: Metadata = { title: pageTitle("Gift register") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function GiftsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<><WorkspaceHeader /><main className="flex-1 px-5 py-16 text-center text-muted">Loading the register...</main></>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

/** The gift register is kept per invitation, so one is always chosen: the one in the address, else the first with gifts on. */
async function Content({ searchParams }: { searchParams: SearchParams }) {
  const wanted = (await searchParams).invitation;
  const { invitations, userId } = await loadMyInvitations("/guests/gifts");
  const chosen = invitations.find((w) => w.id === (Array.isArray(wanted) ? wanted[0] : wanted)) ?? invitations.find((w) => w.gift_mode !== "off") ?? invitations[0] ?? null;

  if (!chosen) {
    return (
      <GuestsShell active="gifts" invitations={[]} selected={null}>
        <p className="rounded-card border border-line bg-white p-6 text-muted">You have no invitations yet.</p>
      </GuestsShell>
    );
  }

  // Row-level security lets only this invitation's hosts read the register, so a guest or another host gets no rows.
  const supabase = await createClient();
  const [{ data: rows }, { data: me }] = await Promise.all([
    supabase.from("blessings").select(GIFT_COLUMNS).eq("wedding_id", chosen.id).order("created_at", { ascending: false }),
    supabase.from("family_members").select("id").eq("wedding_id", chosen.id).eq("user_id", userId).maybeSingle(),
  ]);

  return (
    <GuestsShell active="gifts" invitations={invitations} selected={chosen.id}>
      <GiftRegister weddingId={chosen.id} rows={(rows ?? []) as GiftRow[]} myMemberId={me?.id ?? null} brideName={chosen.bride_name} groomName={chosen.groom_name} />
    </GuestsShell>
  );
}
