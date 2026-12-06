import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { WorkspaceSkeleton } from "@/components/workspace-skeleton";

import { GuestsShell } from "@/components/guests-shell";
import { pageTitle } from "@/lib/brand";
import { GIFT_COLUMNS, type GiftRow } from "@/lib/gifts";
import { loadMyInvitations } from "@/lib/my-invitations";
import { resolveInvitation } from "@/lib/resolve-invitation";
import { createClient } from "@/lib/supabase/server";

import { GiftRegister } from "./gift-register";

export const metadata: Metadata = { title: pageTitle("Gift register") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function GiftsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Suspense fallback={null}><WorkspaceSkeleton /></Suspense>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

/** The gift register is kept per invitation; which one is decided by resolveInvitation. */
async function Content({ searchParams }: { searchParams: SearchParams }) {
  const wanted = (await searchParams).invitation;
  const { invitations, userId } = await loadMyInvitations("/guests/gifts");
  const resolved = resolveInvitation(invitations, wanted, "/guests/gifts");
  if (resolved.kind === "redirect") redirect(resolved.to);
  const chosen = resolved.invitation;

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
