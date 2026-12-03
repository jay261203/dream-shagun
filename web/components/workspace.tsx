import Link from "next/link";
import type { ReactNode } from "react";

import { PreviewPane } from "@/components/preview-pane";
import { Logo } from "@/components/site-chrome";
import { createClient } from "@/lib/supabase/server";

/* The host's workspace: one bar and one sidebar for everything about an invitation, so editing, events, replies and
   guest messages feel like one place (3 Dec 2026). Only modules that exist are listed; the gift register appears only
   when the invitation has gifts switched on. */

export type WorkspaceKey = "overview" | "story" | "journey" | "sections" | "look" | "wishes" | "events" | "publish" | "replies" | "messages" | "gifts";

/** The editing pages that live under the "Invitation" item, shown as tabs inside it. */
const INVITATION_TABS = [
  { key: "story", label: "Couple and story" },
  { key: "journey", label: "Our journey" },
  { key: "sections", label: "Sections" },
  { key: "look", label: "Look and music" },
  { key: "wishes", label: "Gifts and wishes" },
] as const;

const isInvitationTab = (k: WorkspaceKey) => INVITATION_TABS.some((t) => t.key === k);

/** The slim bar for signed-in pages (each page renders it, outside its loading boundary): the name and sign out, none of the marketing links. */
export function WorkspaceHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-5 py-2 sm:px-8">
        <Logo />
        <form action="/auth/signout" method="post">
          <button type="submit" className="inline-flex min-h-11 items-center rounded-lg px-4 text-[15px] font-medium hover:bg-surface">
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}

type Props = {
  weddingId: string;
  names: string;
  status: string;
  active: WorkspaceKey;
  /** Show the live phone preview beside the page (the editing pages). */
  preview?: boolean;
  children: ReactNode;
};

type Item = { key: WorkspaceKey; label: string; href: string; on: boolean };

function longDate(value: string | null): string | null {
  const m = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!m) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
}

export async function WorkspaceShell({ weddingId, names, status, active, preview = false, children }: Props) {
  // Row-level security: only this invitation's family can read the row. Anyone else gets nothing and the page's own check
  // has already sent them away.
  const supabase = await createClient();
  const { data } = await supabase.from("weddings").select("slug, wedding_date, gift_mode").eq("id", weddingId).maybeSingle();
  const live = status === "published";
  const base = `/invitations/${weddingId}`;
  const edit = `/editor/${weddingId}`;

  const groups: { title: string | null; items: Item[] }[] = [
    {
      title: "Workspace",
      items: [
        { key: "overview", label: "Overview", href: base, on: active === "overview" },
        { key: "story", label: "Invitation", href: `${edit}/story`, on: isInvitationTab(active) },
        { key: "events", label: "Events", href: `${edit}/events`, on: active === "events" },
        { key: "publish", label: "Publish and share", href: `${edit}/publish`, on: active === "publish" },
      ],
    },
    {
      title: "Guests",
      items: [
        { key: "replies", label: "Replies", href: `${base}/replies`, on: active === "replies" },
        { key: "messages", label: "Guestbook", href: `${base}/messages`, on: active === "messages" },
      ],
    },
  ];
  if ((data?.gift_mode ?? "off") !== "off" || active === "gifts") {
    groups.push({ title: "Extras", items: [{ key: "gifts", label: "Gift register", href: `${base}/gifts`, on: active === "gifts" }] });
  }

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-5 py-4 sm:px-8 lg:flex-row lg:gap-8 lg:py-8">
        <aside className="lg:sticky lg:top-24 lg:w-60 lg:shrink-0 lg:self-start">
          <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-[15px] text-muted hover:text-ink">
            <span aria-hidden="true">←</span> All invitations
          </Link>
          <div className="mt-2 hidden rounded-xl bg-sage px-4 py-3 lg:block">
            <p className="font-display text-xl leading-tight">{names}</p>
            {longDate(data?.wedding_date ?? null) ? <p className="mt-1 text-[15px]">{longDate(data?.wedding_date ?? null)}</p> : null}
            <p className="mt-1 flex items-center gap-2 text-[14px]">
              <span aria-hidden="true" className={`size-2 rounded-full ${live ? "bg-accent" : "bg-gold"}`} />
              {live ? "Published" : "Draft"}
            </p>
          </div>
          <nav aria-label="Invitation workspace" className="mt-2 flex gap-1 overflow-x-auto lg:mt-5 lg:flex-col lg:gap-0 lg:overflow-visible">
            {groups.map((g) => (
              <div key={g.title} className="flex gap-1 lg:mb-4 lg:flex-col lg:gap-0">
                <p className="hidden px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wide text-muted lg:block">{g.title}</p>
                {g.items.map((i) => (
                  <Link
                    key={i.key}
                    href={i.href}
                    aria-current={i.on ? "page" : undefined}
                    className={`inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-[15px] ${i.on ? "bg-sage font-medium" : "hover:bg-surface"}`}
                  >
                    {i.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-6 xl:flex-row xl:gap-8">
          <main className="min-w-0 flex-1">
            {isInvitationTab(active) ? (
              <nav aria-label="Invitation sections" className="-mt-1 mb-6 flex gap-1 overflow-x-auto border-b border-line">
                {INVITATION_TABS.map((t) => (
                  <Link
                    key={t.key}
                    href={`${edit}/${t.key}`}
                    aria-current={t.key === active ? "page" : undefined}
                    className={`inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 text-[15px] ${t.key === active ? "-mb-px border-accent font-medium" : "-mb-px border-transparent text-muted hover:text-ink"}`}
                  >
                    {t.label}
                  </Link>
                ))}
              </nav>
            ) : null}
            {children}
          </main>
          {preview ? <PreviewPane weddingId={weddingId} /> : null}
        </div>
      </div>
    </>
  );
}
