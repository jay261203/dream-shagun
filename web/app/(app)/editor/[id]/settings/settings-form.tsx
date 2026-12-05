"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { StatusPill, btnPrimary, btnQuiet, card } from "@/components/app-ui";

type Props = { weddingId: string; names: string; published: boolean; url: string; deadline: string | null };

async function message(res: Response): Promise<string> {
  try {
    const d = (await res.json())?.detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d) && d[0]?.msg) return String(d[0].msg).replace(/^Value error, /, "");
  } catch {
    /* fall through */
  }
  return "That did not work. Please try again.";
}

export function SettingsForm({ weddingId, names, published, url, deadline }: Props) {
  const [date, setDate] = useState(deadline ?? "");
  const [saved, setSaved] = useState(deadline ?? "");
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleteError, setDeleteError] = useState("");

  async function saveDeadline(value: string) {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(`/api/weddings/${weddingId}/details`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ rsvp_deadline: value || null }) });
      if (!res.ok) return setNote({ kind: "error", text: await message(res) });
      setSaved(value);
      setDate(value);
      setNote({ kind: "ok", text: value ? "Saved. Guests cannot reply after this date." : "Saved. Guests can reply at any time." });
    } catch {
      setNote({ kind: "error", text: "Could not reach the server. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      /* the link is shown, so it can be copied by hand */
    }
  }

  async function remove() {
    setBusy(true);
    setDeleteError("");
    try {
      const res = await fetch(`/api/weddings/${weddingId}`, { method: "DELETE" });
      if (!res.ok) return setDeleteError(await message(res));
      router.push("/dashboard");
      router.refresh();
    } catch {
      setDeleteError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      <section className={`${card} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl">Invitation link</h2>
          <StatusPill tone={published ? "ok" : "warn"}>{published ? "Published" : "Draft"}</StatusPill>
        </div>
        <p className="mt-2 break-all rounded-xl bg-surface px-4 py-3 text-[15px]">{url}</p>
        <p className="mt-2 text-[14px] text-muted">The link cannot be changed once guests may have it. {published ? "Guests with the link can see the invitation." : "Nobody can open it until you publish."}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={copy} className={btnQuiet}>Copy link</button>
          <Link href={`/editor/${weddingId}/publish`} className={btnQuiet}>{published ? "Share or take offline" : "Publish"}</Link>
          <span role="status" className="text-[14px] text-muted">{copied ? "Link copied." : ""}</span>
        </div>
      </section>

      <section className={`${card} p-5`}>
        <h2 className="font-display text-2xl">Reply deadline</h2>
        <p className="mt-1 text-[14px] text-muted">After this date guests can still read the invitation but cannot send a reply. Leave it empty to accept replies at any time.</p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="flex flex-col rounded-xl border border-field bg-white px-3.5 py-2.5 focus-within:border-ink">
            <span className="text-[11px] font-bold uppercase tracking-wide">Last day to reply</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} min="2000-01-01" max="2100-12-31" className="bg-transparent pt-0.5 text-base outline-none" />
          </label>
          <button type="button" disabled={busy || date === saved} onClick={() => saveDeadline(date)} className={btnPrimary}>Save deadline</button>
          {saved ? <button type="button" disabled={busy} onClick={() => saveDeadline("")} className={btnQuiet}>Remove deadline</button> : null}
        </div>
        <p role="status" className={`mt-2 text-[14px] ${note?.kind === "error" ? "font-medium text-danger" : "text-muted"}`}>{note?.text}</p>
      </section>

      <section className="rounded-card border border-bad-ink/30 bg-white p-5">
        <h2 className="font-display text-2xl">Delete this invitation</h2>
        <p className="mt-1 text-[14px] text-muted">This removes the invitation, its events, every reply, the guest list, the guestbook, the gift register and the photos. It cannot be undone. Only the person who made the invitation can do this.</p>
        <label className="mt-3 flex max-w-sm flex-col rounded-xl border border-field bg-white px-3.5 py-2.5 focus-within:border-ink">
          <span className="text-[11px] font-bold uppercase tracking-wide">Type {names} to confirm</span>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" className="bg-transparent pt-0.5 text-base outline-none" />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy || typed.trim() !== names} onClick={remove} className="inline-flex min-h-11 items-center rounded-control bg-bad-ink px-4 text-[15px] font-medium text-white disabled:opacity-40">Delete invitation</button>
          <p role="alert" className="text-[14px] font-medium text-danger">{deleteError}</p>
        </div>
      </section>
    </div>
  );
}
