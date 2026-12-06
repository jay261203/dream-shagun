"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { clearDraft, loadDraft } from "@/lib/draft";
import { MAX_NAME_LENGTH, validDate } from "@/lib/templates/preview";

export type CreateTemplate = { id: string; name: string; preview: string | null };
type Errors = { bride?: string; groom?: string; date?: string; template?: string; form?: string };

const box = "flex flex-col rounded-2xl border border-field px-4 py-3 focus-within:border-ink";
const label = "text-xs font-bold uppercase tracking-wide";
const input = "bg-transparent pt-1 text-lg outline-none";
const err = "text-sm font-semibold text-danger";

function longDate(value: string): string {
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

/**
 * Create an invitation: pick a design (unless one was already chosen), the two names and the date, then go straight to the editor.
 * Someone who tried a design before signing in has all of that already, so they only confirm it. The link address, the
 * side and the gifts are not asked here: the link is made from the names and can be changed on Publish and share.
 */
export function CreateForm({ templates }: { templates: CreateTemplate[] }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [fromDraft, setFromDraft] = useState(false);
  const [editing, setEditing] = useState(false);
  const [bride, setBride] = useState("");
  const [groom, setGroom] = useState("");
  const [date, setDate] = useState("");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [colorPreset, setColorPreset] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  // What the visitor typed on "Try with your names" comes with them. Browser storage can only be read after the first render.
  useEffect(() => {
    const draft = loadDraft();
    /* eslint-disable react-hooks/set-state-in-effect -- restoring browser storage, which the server cannot read */
    if (draft && templates.some((t) => t.id === draft.template_id)) {
      setBride(draft.bride_name);
      setGroom(draft.groom_name);
      setDate(draft.wedding_date);
      setTemplateId(draft.template_id);
      setColorPreset(draft.color_preset);
      setFromDraft(true);
    }
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [templates]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const next: Errors = {};
    if (!templateId) next.template = "Choose a design.";
    if (!bride.trim()) next.bride = "Enter the bride's name.";
    if (!groom.trim()) next.groom = "Enter the groom's name.";
    if (!validDate(date)) next.date = "Pick the wedding date.";
    setErrors(next);
    if (Object.keys(next).length > 0) {
      setEditing(true);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/weddings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bride_name: bride.trim(), groom_name: groom.trim(), wedding_date: date, template_id: templateId, color_preset: colorPreset }),
      });
      if (res.status === 401) return router.push("/login?next=/create");
      if (!res.ok) {
        setErrors({ form: res.status === 422 ? "Something in the form was not accepted. Check it and try again." : "We could not create your invitation. Please try again in a moment." });
        return;
      }
      const created = (await res.json()) as { id: string };
      clearDraft();
      router.push(`/editor/${created.id}/story`);
    } catch {
      setErrors({ form: "We could not reach the server. Check your connection and try again." });
    } finally {
      setSubmitting(false);
    }
  }

  if (!ready) return <div className="min-h-40" aria-busy="true" />;

  const chosen = templates.find((t) => t.id === templateId);
  const showFields = !fromDraft || editing;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl leading-[1.1] tracking-tight">{fromDraft ? "Create your invitation" : "New invitation"}</h1>
        <p className="text-[17px] text-muted">{fromDraft ? "This is what you set up. Check it, then we will open the editor." : "Choose a design and tell us who is getting married. You can change everything later."}</p>
      </div>

      {fromDraft && chosen ? (
        <div className="flex items-center gap-4 rounded-card border border-line bg-white p-4">
          {chosen.preview ? <Image src={chosen.preview} alt="" width={64} height={80} className="h-20 w-16 rounded-lg object-cover" /> : null}
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl leading-tight">{bride.trim()} and {groom.trim()}</p>
            <p className="text-[15px] text-muted">{validDate(date) ? longDate(date) : "Date to set"} · {chosen.name}</p>
          </div>
          <button type="button" onClick={() => setEditing((v) => !v)} aria-expanded={editing} className="inline-flex min-h-11 items-center px-2 text-[15px] font-medium underline underline-offset-4">{editing ? "Done" : "Change"}</button>
        </div>
      ) : null}

      {!fromDraft || editing ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[15px] font-bold">Design</legend>
          <div role="radiogroup" aria-label="Design" className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {templates.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={templateId === t.id} onClick={() => { setTemplateId(t.id); setColorPreset(null); }} className={`flex flex-col gap-1.5 rounded-xl border p-1.5 text-left text-[13px] ${templateId === t.id ? "border-2 border-ink bg-surface font-bold" : "border-line"}`}>
                {t.preview ? <Image src={t.preview} alt="" width={120} height={150} className="aspect-[4/5] w-full rounded-lg object-cover" /> : <span className="aspect-[4/5] w-full rounded-lg bg-surface" />}
                <span className="px-1 pb-0.5 leading-tight">{t.name}</span>
              </button>
            ))}
          </div>
          {errors.template ? <p className={err}>{errors.template}</p> : null}
        </fieldset>
      ) : null}

      {showFields ? (
        <div className="flex flex-col gap-3">
          <div className="flex gap-3">
            <label className={`${box} flex-1`}>
              <span className={label}>Bride</span>
              <input value={bride} onChange={(e) => setBride(e.target.value)} maxLength={MAX_NAME_LENGTH} autoComplete="off" aria-invalid={errors.bride ? true : undefined} className={input} />
            </label>
            <label className={`${box} flex-1`}>
              <span className={label}>Groom</span>
              <input value={groom} onChange={(e) => setGroom(e.target.value)} maxLength={MAX_NAME_LENGTH} autoComplete="off" aria-invalid={errors.groom ? true : undefined} className={input} />
            </label>
          </div>
          {errors.bride ? <p className={err}>{errors.bride}</p> : null}
          {errors.groom ? <p className={err}>{errors.groom}</p> : null}
          <label className={box}>
            <span className={label}>Wedding date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={errors.date ? true : undefined} className={input} />
          </label>
          {errors.date ? <p className={err}>{errors.date}</p> : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-2.5">
        {errors.form ? <p role="alert" className={`${err} text-center`}>{errors.form}</p> : null}
        <button type="submit" disabled={submitting} className="inline-flex min-h-14 items-center justify-center rounded-xl bg-accent text-[17px] font-bold text-white transition hover:-translate-y-px hover:bg-accent-dark active:translate-y-px disabled:opacity-60">
          {submitting ? "Creating..." : "Create invitation"}
        </button>
        <p className="text-center text-[13px] text-muted">Next: add your story, events and photos. The link address and gifts are set later, when you share.</p>
      </div>
    </form>
  );
}
