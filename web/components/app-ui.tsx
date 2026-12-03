import type { ReactNode } from "react";

/* Shared pieces of the signed-in app. They use only the semantic tokens in globals.css (ok, warn, bad, accent, sage,
   line), so a status or a button looks the same on the invitations list, the overview and the guests pages. */

export type Tone = "ok" | "warn" | "bad" | "quiet";

const TONE: Record<Tone, string> = {
  ok: "bg-ok-bg text-ok-ink",
  warn: "bg-warn-bg text-warn-ink",
  bad: "bg-bad-bg text-bad-ink",
  quiet: "bg-surface text-muted",
};

export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-flex min-h-7 items-center whitespace-nowrap rounded-full px-3 text-[13px] font-medium ${TONE[tone]}`}>{children}</span>;
}

export function StatTile({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <li className="rounded-card border border-line bg-white px-4 py-3">
      <p className="text-[14px] text-muted">{label}</p>
      <p className="text-2xl font-medium leading-tight">{value}</p>
      {hint ? <p className="text-[13px] text-muted">{hint}</p> : null}
    </li>
  );
}

const button = "inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-control px-4 text-[15px] font-medium transition hover:-translate-y-px active:translate-y-px";
export const btnPrimary = `${button} bg-accent text-white hover:bg-accent-dark`;
export const btnQuiet = `${button} border border-line bg-white hover:bg-surface`;
export const card = "rounded-card border border-line bg-white";
