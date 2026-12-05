import Link from "next/link";
import type { ReactNode } from "react";

import { WorkspaceShell } from "@/components/workspace";
import { type MyInvitation, invitationNames } from "@/lib/my-invitations";

const TABS = [
  { key: "replies", label: "Replies", path: "/guests" },
  { key: "guestbook", label: "Guestbook", path: "/guests/guestbook" },
  { key: "catering", label: "Catering", path: "/guests/catering" },
  { key: "gifts", label: "Gift register", path: "/guests/gifts" },
] as const;

export type GuestsTab = (typeof TABS)[number]["key"];

type Props = {
  active: GuestsTab;
  invitations: MyInvitation[];
  /** The chosen invitation's id, or null for all of them (not offered for the gift register). */
  selected: string | null;
  children: ReactNode;
};

/** "Meera and Dev, 13 Feb 2027": the date tells apart invitations for the same couple. */
function chipLabel(w: MyInvitation): string {
  const m = w.wedding_date ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(w.wedding_date) : null;
  const date = m ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))) : null;
  return date ? `${invitationNames(w)}, ${date}` : invitationNames(w);
}

/**
 * The Guests area: everything guests sent back, across all of the host's invitations, kept apart from managing one
 * invitation. Tabs choose what to look at; the chips choose which invitation.
 */
export function GuestsShell({ active, invitations, selected, children }: Props) {
  // One invitation chosen: show it inside that invitation's workspace, with the same sidebar as editing, so Replies and
  // Guestbook are a click from the editor and the other way round.
  const chosen = selected ? invitations.find((w) => w.id === selected) : undefined;
  if (chosen) {
    const label = TABS.find((t) => t.key === active)?.label ?? "Guests";
    return (
      <WorkspaceShell weddingId={chosen.id} names={invitationNames(chosen)} status={chosen.status} active={active}>
        <h1 className="mb-5 font-display text-4xl tracking-tight print:hidden">{label}</h1>
        {children}
      </WorkspaceShell>
    );
  }
  /** The gift register and catering numbers belong to one invitation, so "All invitations" is not offered there. */
  const oneOnly = active === "gifts" || active === "catering";
  const path = TABS.find((t) => t.key === active)?.path ?? "/guests";
  const chip = (href: string, label: string, on: boolean) => (
    <Link key={href} href={href} aria-current={on ? "true" : undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] ${on ? "border-accent bg-accent font-medium text-white" : "border-line bg-white hover:bg-surface"}`}>
      {label}
    </Link>
  );
  return (
    <>
      <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-5 px-5 py-6 sm:px-8 sm:py-8">
        <div className="print:hidden">
          <h1 className="font-display text-4xl tracking-tight">Guests</h1>
          <p className="mt-1 text-[15px] text-muted">Everything your guests sent back. Only the people managing an invitation can see it.</p>
        </div>
        <nav aria-label="Guests" className="-mb-2 flex print:hidden gap-1 overflow-x-auto border-b border-line">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={selected ? `${t.path}?invitation=${selected}` : t.path}
              aria-current={t.key === active ? "page" : undefined}
              className={`-mb-px inline-flex min-h-11 shrink-0 items-center border-b-2 px-4 text-[15px] ${t.key === active ? "border-accent font-medium" : "border-transparent text-muted hover:text-ink"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        {invitations.length > 1 || (oneOnly && invitations.length > 0) ? (
          <div role="group" aria-label="Invitation" className="flex flex-wrap gap-2 print:hidden">
            {oneOnly ? null : chip(path, "All invitations", selected === null)}
            {invitations.map((w) => chip(`${path}?invitation=${w.id}`, chipLabel(w), selected === w.id))}
          </div>
        ) : null}
        {children}
      </main>
    </>
  );
}
