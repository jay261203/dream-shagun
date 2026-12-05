import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { GuestsShell } from "@/components/guests-shell";
import { WorkspaceSkeleton } from "@/components/workspace-skeleton";
import { pageTitle } from "@/lib/brand";
import { invitationNames, loadMyInvitations } from "@/lib/my-invitations";
import { createClient } from "@/lib/supabase/server";

import { GuestList } from "./guest-list";

export const metadata: Metadata = { title: pageTitle("Guest list") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function GuestListPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Suspense fallback={null}><WorkspaceSkeleton /></Suspense>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const wanted = (await searchParams).invitation;
  const { invitations } = await loadMyInvitations("/guests/list");
  const selected = invitations.find((w) => w.id === (Array.isArray(wanted) ? wanted[0] : wanted)) ?? null;
  if (!selected) redirect(invitations.length === 1 ? `/guests/list?invitation=${invitations[0].id}` : "/dashboard");

  // Row-level security lets only this invitation's hosts read the list and the replies.
  const supabase = await createClient();
  const [{ data: people }, { data: guests }] = await Promise.all([
    supabase.from("invitees").select("id, name, phone, household").eq("wedding_id", selected.id).order("created_at", { ascending: true }),
    supabase.from("guests").select("display_name, phone").eq("wedding_id", selected.id),
  ]);

  return (
    <GuestsShell active="list" invitations={invitations} selected={selected.id}>
      <GuestList
        weddingId={selected.id}
        slug={selected.slug}
        published={selected.status === "published"}
        couple={invitationNames(selected)}
        initial={people ?? []}
        replied={(guests ?? []).map((g) => ({ name: g.display_name, phone: g.phone }))}
      />
    </GuestsShell>
  );
}
