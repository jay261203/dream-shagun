"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { finalSlug, isValidSlug, typingSlug } from "@/lib/slug";

type Props = { weddingId: string; slug: string; origin: string };

/** The invitation's link name, chosen here (not when creating) and only while the invitation is still a draft. */
export function SlugEditor({ weddingId, slug, origin }: Props) {
  const router = useRouter();
  const [value, setValue] = useState(slug);
  const [saved, setSaved] = useState(slug);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "ok" | "error"; text: string; suggestions?: string[] } | null>(null);
  const clean = finalSlug(value);
  const host = origin.replace(/^https?:\/\//, "");

  async function save(next: string) {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(`/api/weddings/${weddingId}/slug`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: next }) });
      if (res.ok) {
        setSaved(next);
        setValue(next);
        setNote({ kind: "ok", text: "Link saved." });
        router.refresh();
        return;
      }
      const d = (await res.json().catch(() => null))?.detail;
      if (res.status === 409 && typeof d === "object" && d) setNote({ kind: "error", text: "That link name is taken.", suggestions: d.suggestions ?? [] });
      else setNote({ kind: "error", text: typeof d === "string" ? d : "That did not work. Please try again." });
    } catch {
      setNote({ kind: "error", text: "Could not reach the server. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-[20px] border border-line p-6" aria-labelledby="slug">
      <h2 id="slug" className="text-xl font-bold">Link address</h2>
      <p className="text-[15px] text-muted">The address guests will open. Change it now; once you publish, it stays the same because guests may already have it.</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-1 basis-72 flex-col rounded-xl border border-field bg-white px-3.5 py-2.5 focus-within:border-ink">
          <span className="text-[11px] font-bold uppercase tracking-wide">Link name</span>
          <span className="flex items-baseline pt-0.5">
            <span className="whitespace-nowrap text-[15px] text-muted">{host}/w/</span>
            <input value={value} onChange={(e) => setValue(typingSlug(e.target.value))} autoComplete="off" spellCheck={false} aria-invalid={clean !== "" && !isValidSlug(clean)} className="min-w-0 flex-1 bg-transparent text-base outline-none" />
          </span>
        </label>
        <button type="button" disabled={busy || clean === saved || !isValidSlug(clean)} onClick={() => save(clean)} className="inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-[15px] font-bold text-white hover:bg-accent-dark disabled:opacity-50">Save link</button>
      </div>
      {clean && !isValidSlug(clean) ? <p className="text-[14px] text-muted">Use 3 or more letters or numbers. Words can be joined with a dash.</p> : null}
      <p role="status" className={`text-[14px] ${note?.kind === "error" ? "font-semibold text-danger" : "text-muted"}`}>{note?.text}</p>
      {note?.suggestions?.length ? (
        <div className="flex flex-wrap gap-2">
          {note.suggestions.map((s) => (
            <button key={s} type="button" onClick={() => setValue(s)} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-[15px] font-medium hover:bg-surface">{s}</button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
