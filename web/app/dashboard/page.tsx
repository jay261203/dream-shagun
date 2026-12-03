import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LookFrame } from "@/components/home/look-frame";
import { WorkspaceHeader } from "@/components/workspace";
import { pageTitle } from "@/lib/brand";
import { createClient, currentClaims } from "@/lib/supabase/server";

export const metadata: Metadata = { title: pageTitle("Your invitations") };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type Wedding = { id: string; slug: string; status: string; bride_name: string; groom_name: string; wedding_date: string | null; template_id: string | null; color_preset: string | null };
type Membership = { weddings: Wedding | Wedding[] | null };

const FILTERS = [
  ["all", "All invitations"],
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
      <main className="mx-auto flex w-full max-w-[1100px] flex-1 flex-col gap-6 px-5 py-8 sm:px-8 sm:py-10">
        <Suspense fallback={<p className="text-muted">Loading your invitations...</p>}>
          <Invitations searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Invitations({ searchParams }: { searchParams: SearchParams }) {
  const claims = await currentClaims().catch(() => null);
  if (!claims) redirect("/login?next=/dashboard");

  const params = await searchParams;
  const created = first(params.created);
  const show = FILTERS.some(([k]) => k === first(params.show)) ? first(params.show) : "all";
  // Row-level security means this returns only the invitations this person belongs to.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("family_members")
    .select("weddings(id, slug, status, bride_name, groom_name, wedding_date, template_id, color_preset)")
    .order("created_at", { ascending: false });

  const all = ((data ?? []) as unknown as Membership[])
    .map((m) => (Array.isArray(m.weddings) ? m.weddings[0] : m.weddings))
    .filter((w): w is Wedding => Boolean(w));

  const { data: guestRows } = all.length ? await supabase.from("guests").select("wedding_id").in("wedding_id", all.map((w) => w.id)) : { data: [] };
  const replies = new Map<string, number>();
  for (const g of guestRows ?? []) replies.set(g.wedding_id, (replies.get(g.wedding_id) ?? 0) + 1);

  const today = new Date().toISOString().slice(0, 10);
  const isPast = (w: Wedding) => w.wedding_date !== null && w.wedding_date < today;
  const list = all.filter((w) => (show === "published" ? w.status === "published" && !isPast(w) : show === "drafts" ? w.status !== "published" : show === "past" ? isPast(w) : true));

  const create = "inline-flex min-h-12 items-center justify-center rounded-lg bg-accent px-5 text-[15px] font-medium text-white transition hover:-translate-y-px hover:bg-accent-dark active:translate-y-px";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl tracking-tight">Your invitations</h1>
          <p className="mt-1 text-[15px] text-muted">Create and manage your celebrations.</p>
        </div>
        <Link href="/create" className={create}>+ Create invitation</Link>
      </div>

      {created ? (
        <p role="status" className="rounded-xl bg-sage px-5 py-4 text-[15px] font-medium">
          Your invitation was created. It is a draft, so guests cannot see it yet.
        </p>
      ) : null}

      <nav aria-label="Filter" className="flex flex-wrap gap-1 text-[15px]">
        {FILTERS.map(([key, label]) => (
          <Link
            key={key}
            href={key === "all" ? "/dashboard" : `/dashboard?show=${key}`}
            aria-current={show === key ? "page" : undefined}
            className={`inline-flex min-h-11 items-center rounded-lg px-4 ${show === key ? "bg-sage font-medium" : "text-muted hover:bg-surface"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {error ? (
        <p role="alert" className="font-medium text-danger">We could not load your invitations. Please refresh the page.</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((w) => {
            const live = w.status === "published";
            const n = replies.get(w.id) ?? 0;
            return (
              <li key={w.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-white">
                <LookFrame template={w.template_id ?? "marigold"} color={w.color_preset ?? "marigold"} src={`/editor/${w.id}/preview`} title={`${w.bride_name} and ${w.groom_name}'s invitation`} />
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <span className={`inline-flex min-h-7 w-fit items-center rounded-full px-3 text-[13px] font-medium ${live ? "bg-[#e1f0e4] text-[#1b4a2a]" : "bg-surface"}`}>{live ? "Published" : "Draft"}</span>
                  <div>
                    <h2 className="font-display text-2xl leading-tight">{w.bride_name} &amp; {w.groom_name}</h2>
                    <p className="mt-1 text-[15px] text-muted">{["Wedding", shortDate(w.wedding_date)].filter(Boolean).join(" · ")}</p>
                  </div>
                  <p className="mt-auto border-t border-line pt-3 text-[15px] text-muted">{live ? `${n} ${n === 1 ? "reply" : "replies"} received` : "Not published yet"}</p>
                  <Link
                    href={live ? `/invitations/${w.id}` : `/editor/${w.id}/story`}
                    className={`inline-flex min-h-12 items-center justify-center rounded-lg text-[15px] font-medium transition hover:-translate-y-px active:translate-y-px ${live ? "bg-accent text-white hover:bg-accent-dark" : "border border-line hover:bg-surface"}`}
                  >
                    {live ? "Manage invitation" : "Continue editing"}
                  </Link>
                </div>
              </li>
            );
          })}
          {show === "all" ? (
            <li>
              <Link href="/create" className="flex h-full min-h-[220px] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-field p-6 text-center transition hover:-translate-y-0.5 hover:bg-surface">
                <span aria-hidden="true" className="text-3xl text-muted">+</span>
                <b className="font-medium">Create an invitation</b>
                <span className="text-[15px] text-muted">Start with a template</span>
              </Link>
            </li>
          ) : list.length === 0 ? (
            <li className="text-muted">Nothing here yet.</li>
          ) : null}
        </ul>
      )}
    </>
  );
}
