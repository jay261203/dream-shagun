import { Suspense, type ReactNode } from "react";

import { AppNav } from "@/components/app-nav";
import { PreviewPane } from "@/components/preview-pane";
import { WorkspaceSidebar, type WorkspaceKey, workspaceGroups } from "@/components/workspace-nav";
import { Logo } from "@/components/site-chrome";
import { createClient } from "@/lib/supabase/server";

/* The host's workspace for one invitation: one bar and one sidebar, grouped the way hosts think about it: look at it,
   edit it (Invitation), see what guests sent back (Guests), then share it. Everything about one invitation is here, so
   there is no second row of tabs. The cross-invitation Guests view is still in the top bar. Only modules that exist are
   listed. */

export type { WorkspaceKey };

/** The slim bar for signed-in pages (each page renders it, outside its loading boundary): the name and sign out, none of the marketing links. */
export function WorkspaceHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper print:hidden">
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-x-4 px-5 py-1 sm:px-8 sm:py-2">
        <div className="mr-auto sm:mr-0">
          <Logo />
        </div>
        <Suspense fallback={<div className="order-last min-h-11 basis-full sm:order-none sm:ml-4 sm:mr-auto sm:basis-auto" />}>
          <AppNav className="order-last basis-full sm:order-none sm:ml-4 sm:mr-auto sm:basis-auto" />
        </Suspense>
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

function longDate(value: string | null): string | null {
  const m = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!m) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
}

export async function WorkspaceShell({ weddingId, names, status, active, preview = false, children }: Props) {
  // Row-level security: only this invitation's family can read the rows. Anyone else gets nothing and the page's own
  // check has already sent them away.
  const supabase = await createClient();
  const [{ data }, { count: guestCount }, { count: messageCount }] = await Promise.all([
    supabase.from("weddings").select("slug, wedding_date").eq("id", weddingId).maybeSingle(),
    supabase.from("guests").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
    supabase.from("guestbook").select("id", { count: "exact", head: true }).eq("wedding_id", weddingId),
  ]);
  const live = status === "published";
  const date = longDate(data?.wedding_date ?? null);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-5 py-4 sm:px-8 lg:flex-row lg:gap-8 lg:py-8">
      <WorkspaceSidebar
        groups={workspaceGroups(weddingId, { replies: guestCount ?? undefined, guestbook: messageCount ?? undefined })}
        active={active}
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
