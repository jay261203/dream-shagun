import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StatusPill, btnPrimary, btnQuiet } from "@/components/app-ui";
import { WorkspaceHeader } from "@/components/workspace";
import { pageTitle } from "@/lib/brand";
import { type MyInvitation, loadMyInvitations } from "@/lib/my-invitations";
import { createClient } from "@/lib/supabase/server";
import { listTemplates } from "@/lib/templates/list";

export const metadata: Metadata = { title: pageTitle("Your invitations") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const FILTERS = [
  ["all", "All"],
  ["published", "Published"],
  ["drafts", "Drafts"],
  ["past", "Past"],
] as const;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function shortDate(value: string | null): string | null {
  const m = value ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (!m) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
}

export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <WorkspaceHeader />
      <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-5 px-5 py-6 sm:px-8 sm:py-8">
        <Suspense fallback={<p className="text-muted">Loading your invitations...</p>}>
          <Invitations searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Invitations({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const created = first(params.created);
  const show = FILTERS.some(([k]) => k === first(params.show)) ? first(params.show) : "all";
  const { invitations: all, error } = await loadMyInvitations("/dashboard");

  const supabase = await createClient();
  const [{ data: guestRows }, templates] = await Promise.all([
    all.length ? supabase.from("guests").select("wedding_id").in("wedding_id", all.map((w) => w.id)) : Promise.resolve({ data: [] as { wedding_id: string }[] }),
    listTemplates(),
  ]);
  const replies = new Map<string, number>();
  for (const g of guestRows ?? []) replies.set(g.wedding_id, (replies.get(g.wedding_id) ?? 0) + 1);
  /** The invitation's main colour, for the small tile beside its name. */
  const colourOf = (w: MyInvitation) => {
    const t = templates.find((x) => x.id === w.template_id) ?? templates[0];
    return (t?.colors.find((c) => c.id === w.color_preset) ?? t?.colors[0])?.color ?? "#243d32";
  };

  const today = new Date().toISOString().slice(0, 10);
  const isPast = (w: MyInvitation) => w.wedding_date !== null && w.wedding_date < today;
  const list = all.filter((w) => (show === "published" ? w.status === "published" && !isPast(w) : show === "drafts" ? w.status !== "published" : show === "past" ? isPast(w) : true));

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl tracking-tight">Your invitations</h1>
        <Link href="/create" className={btnPrimary}>+ Create invitation</Link>
      </div>

      {created ? (
        <p role="status" className="rounded-card bg-sage px-4 py-3 text-[15px] font-medium">Your invitation was created. It is a draft, so guests cannot see it yet.</p>
      ) : null}

      <nav aria-label="Filter" className="flex flex-wrap gap-1 text-[15px]">
        {FILTERS.map(([key, label]) => (
          <Link key={key} href={key === "all" ? "/dashboard" : `/dashboard?show=${key}`} aria-current={show === key ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 ${show === key ? "bg-sage font-medium" : "text-muted hover:bg-surface"}`}>
            {label} {key === "all" ? all.length : ""}
          </Link>
        ))}
      </nav>

      {error ? (
        <p role="alert" className="font-medium text-danger">We could not load your invitations. Please refresh the page.</p>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-field p-6">
          <p className="text-muted">{all.length === 0 ? "You have no invitations yet. Pick a design and add your names." : "Nothing here yet."}</p>
          {all.length === 0 ? <Link href="/create" className={btnPrimary}>Create invitation</Link> : null}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((w) => {
            const live = w.status === "published";
            const n = replies.get(w.id) ?? 0;
            return (
              <li key={w.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card border border-line bg-white p-3 sm:flex-nowrap">
                <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center rounded-lg font-display text-xl text-white" style={{ background: colourOf(w) }}>
                  {w.bride_name.charAt(0)}&amp;{w.groom_name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1 basis-40">
                  <h2 className="truncate font-display text-xl leading-tight">{w.bride_name} &amp; {w.groom_name}</h2>
                  <p className="truncate text-[14px] text-muted">{["Wedding", shortDate(w.wedding_date)].filter(Boolean).join(" · ")}</p>
                </div>
                <StatusPill tone={live ? "ok" : "quiet"}>{live ? "Published" : "Draft"}</StatusPill>
                <p className="w-24 text-[14px] text-muted sm:text-right">{live ? `${n} ${n === 1 ? "reply" : "replies"}` : "Not live yet"}</p>
                <div className="flex w-full gap-2 sm:w-auto">
                  <Link href={`/invitations/${w.id}`} className={`${live ? btnPrimary : btnQuiet} flex-1 sm:flex-none`}>Manage</Link>
                  {live ? <Link href={`/guests?invitation=${w.id}`} className={`${btnQuiet} flex-1 sm:flex-none`}>Replies</Link> : <Link href={`/editor/${w.id}/story`} className={`${btnQuiet} flex-1 sm:flex-none`}>Edit</Link>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
