import Link from "next/link";
import type { ReactNode } from "react";

import { PreviewPane } from "@/components/preview-pane";
import { Logo } from "@/components/site-chrome";
import { WorkspaceSidebar, type WorkspaceKey, modeOf, workspaceGroups } from "@/components/workspace-nav";
import { createClient } from "@/lib/supabase/server";

/* An invitation's workspace has two separate parts, switched at the top of the sidebar: Manage (look at it, edit it,
   publish and share it) and Guests (replies, guestbook, catering, gift register). Everything about one invitation is in
   here; the dashboard is the only place outside it. Only modules that exist are listed. */

export type { WorkspaceKey };

/** The slim bar for signed-in pages: the name (back to the dashboard), Create invitation and sign out. There are no other
    places to go: the dashboard is home, and each invitation has its own Manage and Guests inside it. */
export function WorkspaceHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper print:hidden">
      <div className="mx-auto flex w-full max-w-[1440px] items-center gap-0.5 px-4 py-1 sm:gap-2 sm:px-8 sm:py-2">
        <div className="mr-auto">
          <Logo href="/dashboard" compact />
        </div>
        <Link href="/templates" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 text-[15px] font-medium hover:bg-surface sm:px-4">
          Templates
        </Link>
        <Link href="/create" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 text-[15px] font-medium hover:bg-surface sm:px-4" aria-label="Create invitation">
          <span aria-hidden="true" className="mr-1.5">+</span> <span className="sm:hidden">New</span><span className="hidden sm:inline">Create invitation</span>
        </Link>
        <form action="/auth/signout" method="post">
          <button type="submit" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 text-[15px] font-medium hover:bg-surface sm:px-4">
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

function longDate(value: string | null): string | null {
  const m = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!m) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
}

export async function WorkspaceShell({ weddingId, names, status, active, preview = false, children }: Props) {
  // Row-level security: only this invitation's family can read the rows. Anyone else gets nothing and the page's own
  // check has already sent them away.
  const supabase = await createClient();
  const [{ data }, { count: guestCount }, { count: messageCount }, { count: listCount }, { count: giftCount }] = await Promise.all([
    supabase.from("weddings").select("slug, wedding_date, gift_mode").eq("id", weddingId).maybeSingle(),
    supabase.from("guests").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
    supabase.from("guestbook").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
    supabase.from("invitees").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
    supabase.from("blessings").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
  ]);
  const live = status === "published";
  const date = longDate(data?.wedding_date ?? null);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-5 py-4 sm:px-8 lg:flex-row lg:gap-8 lg:py-8">
      <WorkspaceSidebar
        groups={workspaceGroups(weddingId, modeOf(active), { list: listCount ?? undefined, replies: guestCount ?? undefined, guestbook: messageCount ?? undefined, showGifts: active === "gifts" || (data?.gift_mode ?? "off") !== "off" || (giftCount ?? 0) > 0 })}
        active={active}
        weddingId={weddingId}
        names={names}
        card={
          <div className="rounded-xl bg-sage px-4 py-3">
            <p className="font-display text-xl leading-tight">{names}</p>
            {date ? <p className="mt-1 text-[15px]">{date}</p> : null}
            <p className="mt-1 flex items-center gap-2 text-[14px]">
              <span aria-hidden="true" className={`size-2 rounded-full ${live ? "bg-accent" : "bg-gold"}`} />
              {live ? "Published" : "Draft"}
            </p>
          </div>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col gap-6 xl:flex-row xl:gap-8">
        <main className="min-w-0 flex-1">{children}</main>
        {preview ? <PreviewPane weddingId={weddingId} /> : null}
      </div>
    </div>
  );
}
