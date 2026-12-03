import Link from "next/link";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site-chrome";

/** What came back from the guests, kept apart from editing the invitation. */
const TABS = [
  { key: "replies", label: "Replies" },
  { key: "messages", label: "Messages" },
  { key: "gifts", label: "Gifts" },
] as const;

export type GuestsTab = (typeof TABS)[number]["key"];

type Props = { weddingId: string; slug: string; names: string; status: string; active: GuestsTab; children: ReactNode };

/** Header and tabs for an invitation's replies, messages and gift register. Full width: no preview beside lists. */
export function GuestsShell({ weddingId, slug, names, status, active, children }: Props) {
  const live = status === "published";
  return (
    <>
      <div className="border-b border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 pt-4 sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/dashboard" className="inline-flex min-h-12 items-center text-[15px] font-medium text-muted hover:text-ink">
                ← Your invitations
              </Link>
              <span className="text-base font-medium">{names}</span>
              <span className={`inline-flex min-h-7 items-center rounded-full border px-3 text-[13px] font-medium ${live ? "border-[#b6dfc0] bg-[#e7f4ea] text-[#1b4a2a]" : "border-line bg-surface"}`}>
                {live ? "Live" : "Draft"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {live ? (
                <Link href={`/w/${slug}`} className="inline-flex min-h-12 items-center px-3 text-[15px] font-medium underline underline-offset-4">
                  View invitation
                </Link>
              ) : null}
              <Link href={`/editor/${weddingId}/events`} className="inline-flex min-h-12 items-center rounded-lg border border-ink px-5 text-[15px] font-medium hover:bg-surface">
                Edit invitation
              </Link>
            </div>
          </div>
          <nav aria-label="Guests" className="-mb-px flex gap-1 overflow-x-auto">
            {TABS.map((t) => (
              <Link
                key={t.key}
                href={`/invitations/${weddingId}/${t.key}`}
                aria-current={t.key === active ? "page" : undefined}
                className={`inline-flex min-h-12 shrink-0 items-center border-b-2 px-4 text-base ${t.key === active ? "border-ink font-medium" : "border-transparent text-muted hover:text-ink"}`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-10">{children}</main>
      <SiteFooter />
    </>
  );
}
