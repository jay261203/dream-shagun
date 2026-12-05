import type { ReactNode } from "react";

import { WorkspaceShell } from "@/components/workspace";
import { type MyInvitation, invitationNames } from "@/lib/my-invitations";

const LABELS = { list: "Guest list", replies: "Replies", guestbook: "Guestbook", catering: "Catering", gifts: "Gift register" } as const;

export type GuestsTab = keyof typeof LABELS;

type Props = {
  active: GuestsTab;
  invitations: MyInvitation[];
  /** The invitation these guests belong to. Guests are always seen one invitation at a time, from its Guests part. */
  selected: string | null;
  children: ReactNode;
};

/**
 * One invitation's Guests part: the same workspace as Manage, with the sidebar switched to Replies, Guestbook, Catering
 * and Gift register. There is no view across invitations; the dashboard is where you choose one.
 */
export function GuestsShell({ active, invitations, selected, children }: Props) {
  const chosen = selected ? invitations.find((w) => w.id === selected) : undefined;
  if (!chosen) {
    return (
      <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-5 px-5 py-6 sm:px-8 sm:py-8">
        <h1 className="font-display text-4xl tracking-tight">{LABELS[active]}</h1>
        {children}
      </main>
    );
  }
  return (
    <WorkspaceShell weddingId={chosen.id} names={invitationNames(chosen)} status={chosen.status} active={active}>
      <h1 className="mb-5 font-display text-4xl tracking-tight print:hidden">{LABELS[active]}</h1>
      {children}
    </WorkspaceShell>
  );
}
