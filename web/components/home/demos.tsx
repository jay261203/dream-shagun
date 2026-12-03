/* Small, purpose-built marketing demonstrations drawn with sample names and numbers. They are pictures of the idea, not
   screens of the app, and they never hold real guest data. */

const SCHEDULE = [
  { day: "11", month: "Feb", name: "Mehendi", time: "11:30 am", place: "Family home" },
  { day: "12", month: "Feb", name: "Sangeet", time: "7:00 pm", place: "Vasant Lawns" },
  { day: "13", month: "Feb", name: "Pheras", time: "10:00 am", place: "Garden lawn" },
] as const;

/** An invitation's schedule: date, function, time and place, one line each. */
export function ScheduleDemo() {
  return (
    <div role="img" aria-label="A sample schedule: the mehendi on 11 February, the sangeet on 12 February and the pheras on 13 February, each with a time and a place" className="rounded-xl border border-line bg-white p-5">
      <ul aria-hidden="true" className="divide-y divide-line">
        {SCHEDULE.map((e) => (
          <li key={e.name} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
            <span className="flex size-14 shrink-0 flex-col items-center justify-center rounded-lg bg-sage leading-tight">
              <b className="text-xl font-medium">{e.day}</b>
              <span className="text-xs uppercase tracking-wide">{e.month}</span>
            </span>
            <span className="min-w-0 flex-1">
              <b className="block font-display text-xl font-normal">{e.name}</b>
              <span className="text-[15px] text-muted">{e.time} · {e.place}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const COUNTS = [
  { name: "Mehendi", coming: 42, maybe: 6, of: 60 },
  { name: "Sangeet", coming: 78, maybe: 9, of: 100 },
  { name: "Pheras", coming: 96, maybe: 4, of: 120 },
] as const;

/** Replies for each function: how many are coming and how many are unsure. Sample numbers. */
export function RepliesDemo({ compact = false }: { compact?: boolean }) {
  return (
    <div role="img" aria-label="Sample replies: 42 coming to the mehendi, 78 to the sangeet and 96 to the pheras" className="rounded-xl border border-line bg-white p-5">
      <p aria-hidden="true" className="flex items-baseline justify-between text-[15px] text-muted">
        <span>Replies by function</span>
        <span>Sample</span>
      </p>
      <ul aria-hidden="true" className={`mt-3 flex flex-col ${compact ? "gap-3" : "gap-4"}`}>
        {COUNTS.map((c) => (
          <li key={c.name}>
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <b className="font-medium">{c.name}</b>
              <span className="text-[15px]"><b className="text-xl font-medium">{c.coming}</b> coming{c.maybe ? <span className="text-muted">, {c.maybe} maybe</span> : null}</span>
            </p>
            <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-surface">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${(c.coming / c.of) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
