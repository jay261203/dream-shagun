import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { WorkspaceSkeleton } from "@/components/workspace-skeleton";

import { GuestsShell } from "@/components/guests-shell";
import { pageTitle } from "@/lib/brand";
import { invitationNames, loadMyInvitations } from "@/lib/my-invitations";
import { resolveInvitation } from "@/lib/resolve-invitation";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: pageTitle("Guestbook") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const when = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default function GuestbookPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Suspense fallback={null}><WorkspaceSkeleton /></Suspense>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const wanted = (await searchParams).invitation;
  const { invitations } = await loadMyInvitations("/guests/guestbook");
  const resolved = resolveInvitation(invitations, wanted, "/guests/guestbook");
  if (resolved.kind === "redirect") redirect(resolved.to);
  const selected = resolved.invitation;
  const ids = [selected.id];

  // Row-level security lets only each invitation's hosts read its messages.
  const supabase = await createClient();
  const { data } = ids.length ? await supabase.from("guestbook").select("id, wedding_id, guest_name, message, created_at").in("wedding_id", ids).order("created_at", { ascending: false }) : { data: [] };
  const messages = data ?? [];
  const nameOf = new Map(invitations.map((w) => [w.id, invitationNames(w)]));

  return (
    <GuestsShell active="guestbook" invitations={invitations} selected={selected?.id ?? null}>
      {messages.length > 0 ? <p className="mb-3 text-[15px] text-muted">{messages.length === 1 ? "1 message" : `${messages.length} messages`}. Only the people managing {selected ? "this invitation" : "your invitations"} can read them.</p> : null}
      {messages.length === 0 ? (
        <p className="rounded-card border border-line bg-white p-6 text-muted">No messages yet. They appear here when guests leave one on an invitation.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {messages.map((m) => (
            <li key={m.id} className="flex flex-col gap-2 rounded-card border border-line bg-white p-4">
              <p className="whitespace-pre-wrap text-base">{m.message}</p>
              <p className="mt-auto text-[14px] text-muted">
                <b className="font-medium text-ink">{m.guest_name}</b> · {when.format(new Date(m.created_at))}
                {!selected ? <> · {nameOf.get(m.wedding_id)}</> : null}
              </p>
            </li>
          ))}
        </ul>
      )}
    </GuestsShell>
  );
}
