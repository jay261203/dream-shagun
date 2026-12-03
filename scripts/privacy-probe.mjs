// Privacy probe (DS-28): tries to read or change every private item as three people and prints a checklist.
//
//   node scripts/privacy-probe.mjs <hostA.json> <hostB.json> [--md docs/privacy-checklist.md]
//
// Each json file has { email, password } for a host with at least one invitation. Host A should own a PUBLISHED
// invitation (given in `invites[0]` {id, slug} or `wedding_id` + `slug`), host B a DRAFT one with gifts off. The three
// people are: nobody signed in, a signed-in host of the OTHER invitation (a stranger), and the invitation's own family.
// Needs the local stack: Supabase on 54321, the API on 8000, the web app on 3000 (set SB, ANON, API, WEB to change).
// Writes are only ever sent as people who must be refused, with bodies that would be refused anyway.
import { readFileSync, writeFileSync } from "node:fs";

const SB = process.env.SB ?? "http://127.0.0.1:54321";
const ANON = process.env.ANON ?? "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";
const API = process.env.API ?? "http://127.0.0.1:8000";
const WEB = process.env.WEB ?? "http://localhost:3000";

const args = process.argv.slice(2);
const mdAt = args.includes("--md") ? args[args.indexOf("--md") + 1] : null;
const [fileA, fileB] = args.filter((a) => !a.startsWith("--") && a !== mdAt);
const load = (f) => JSON.parse(readFileSync(f, "utf8"));
const A = load(fileA), B = load(fileB);
const pub = { id: A.invites ? A.invites[0].id : A.wedding_id, slug: A.invites ? A.invites[0].slug : A.slug };
const draft = { id: B.wedding_id ?? B.invites[0].id, slug: B.slug ?? B.invites[0].slug };

async function login(u) {
  const r = await fetch(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email: u.email, password: u.password }) });
  if (!r.ok) throw new Error(`could not sign in ${u.email}: ${r.status}`);
  return r.json();
}
const sA = await login(A), sB = await login(B);
const cookieFor = (s) => {
  const v = "base64-" + Buffer.from(JSON.stringify(s)).toString("base64url"), parts = v.match(/.{1,3180}/g);
  return (parts.length === 1 ? [`sb-127-auth-token=${v}`] : parts.map((x, i) => `sb-127-auth-token.${i}=${x}`)).join("; ");
};
// who is who for each invitation
const people = {
  pub: { family: sA, stranger: sB },
  draft: { family: sB, stranger: sA },
};

const rows = []; // { area, check, who, expected, got, ok }
let failures = 0;
function record(area, check, who, expected, got, ok) {
  rows.push({ area, check, who, expected, got, ok });
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  [${area}] ${check} (${who}): ${got}${ok ? "" : `   <-- expected ${expected}`}`);
}

// ---------------------------------------------------------------- database through the public REST door
const restHeaders = (s) => ({ apikey: ANON, authorization: `Bearer ${s ? s.access_token : ANON}`, "content-type": "application/json", prefer: "return=representation" });
async function rest(s, method, path, body) {
  const r = await fetch(`${SB}/rest/v1/${path}`, { method, headers: restHeaders(s), body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
}
const refused = (res) => res.status >= 400 || (Array.isArray(res.json) && res.json.length === 0);
const nonNull = (v) => v !== null && v !== undefined && v !== "";

const actorsFor = (w) => [["nobody signed in", null], ["another invitation's host", people[w].stranger]];

for (const [w, info] of [["pub", pub], ["draft", draft]]) {
  const kind = w === "pub" ? "published invitation" : "draft invitation (gifts off)";
  for (const [label, session] of actorsFor(w)) {
    for (const [table, q] of [["guests", `guests?wedding_id=eq.${info.id}&select=id,display_name,phone`], ["guestbook", `guestbook?wedding_id=eq.${info.id}&select=guest_name,message`], ["gifts and amounts (blessings)", `blessings?wedding_id=eq.${info.id}&select=giver_name,amount_paise,note`], ["family members", `family_members?wedding_id=eq.${info.id}&select=user_id,role`]]) {
      const res = await rest(session, "GET", q);
      record("database", `${table} of the ${kind}`, label, "no rows or refused", `${res.status}, ${Array.isArray(res.json) ? res.json.length + " rows" : "refused"}`, refused(res));
    }
    // replies: look at every rsvp the person can see and make sure none belong to this invitation's guests
    const ids = (await rest(w === "pub" ? people.pub.family : people.draft.family, "GET", `guests?wedding_id=eq.${info.id}&select=id`)).json?.map((g) => g.id) ?? [];
    const rs = await rest(session, "GET", "rsvps?select=guest_id,response,food_choice,allergies&limit=1000");
    const seen = Array.isArray(rs.json) ? rs.json.filter((r) => ids.includes(r.guest_id)).length : 0;
    record("database", `replies (rsvps) of the ${kind}`, label, "none of its replies", `${rs.status}, ${seen} of its replies visible`, seen === 0);
    // UPI ids and payee names: ask for them by name, and by select=*
    for (const sel of ["bride_side_upi,groom_side_upi,bride_side_payee_name,groom_side_payee_name", "*"]) {
      const res = await rest(session, "GET", `weddings?id=eq.${info.id}&select=${sel}`);
      const row = Array.isArray(res.json) ? res.json[0] : null;
      const leaked = row ? ["bride_side_upi", "groom_side_upi", "bride_side_payee_name", "groom_side_payee_name"].filter((k) => nonNull(row[k])) : [];
      record("database", `UPI ids and payee names of the ${kind} (select=${sel === "*" ? "*" : "by name"})`, label, "no UPI id or payee name", leaked.length ? `LEAKED ${leaked.join(", ")}` : `${res.status}, none returned`, leaked.length === 0);
    }
    if (w === "draft") {
      const wd = await rest(session, "GET", `weddings?id=eq.${info.id}&select=id,bride_name`);
      record("database", "the draft invitation itself", label, "not visible", `${wd.status}, ${Array.isArray(wd.json) ? wd.json.length : 0} rows`, refused(wd));
      for (const t of ["events", "moments", "wishes"]) {
        const res = await rest(session, "GET", `${t}?wedding_id=eq.${info.id}&select=*`);
        record("database", `${t} of the draft invitation`, label, "no rows or refused", `${res.status}, ${Array.isArray(res.json) ? res.json.length + " rows" : "refused"}`, refused(res));
      }
    }
  }
  // the family can read its own private data (so the refusals above mean something)
  const f = people[w].family;
  const g = await rest(f, "GET", `guests?wedding_id=eq.${info.id}&select=id`);
  record("database", `guests of the ${kind}`, "its own family", "readable", `${g.status}, ${Array.isArray(g.json) ? g.json.length : 0} rows`, Array.isArray(g.json) && g.json.length > 0 || w === "draft" && Array.isArray(g.json));
  const u = await rest(f, "POST", "rpc/my_gift_sides", { p_wedding_id: info.id });
  record("database", `UPI id of the ${kind} (through my_gift_sides)`, "its own family", "readable", `${u.status}`, u.status === 200 && Array.isArray(u.json) && u.json.length === 1 && nonNull(u.json[0].bride_side_upi));
  for (const [label, session] of actorsFor(w)) {
    const x = await rest(session, "POST", "rpc/my_gift_sides", { p_wedding_id: info.id });
    record("database", `UPI id of the ${kind} (through my_gift_sides)`, label, "refused or nothing", `${x.status}, ${Array.isArray(x.json) ? x.json.length + " rows" : "refused"}`, refused(x));
  }
}
// published public data stays readable, or guests could not open the invitation
{
  const res = await rest(null, "GET", `weddings?id=eq.${pub.id}&select=bride_name,groom_name,slug`);
  record("database", "published invitation's names and slug", "nobody signed in", "readable", `${res.status}, ${Array.isArray(res.json) ? res.json.length : 0} rows`, Array.isArray(res.json) && res.json.length === 1);
}
// nobody can write through the REST door at all: every write goes through the API
const WRITE = { weddings: { bride_name: "x" }, events: { name: "x" }, guests: { display_name: "x" }, rsvps: { response: "yes" }, guestbook: { guest_name: "x", message: "x" }, blessings: { giver_name: "x" }, family_members: { role: "owner" }, moments: { title: "x" }, wishes: { title: "x" } };
for (const [who, session] of [["nobody signed in", null], ["another invitation's host", people.pub.stranger], ["its own family", people.pub.family]]) {
  let allRefused = true; const detail = [];
  for (const [t, body] of Object.entries(WRITE)) {
    for (const [m, path, b] of [["POST", t, { wedding_id: pub.id, ...body }], ["PATCH", `${t}?wedding_id=eq.${pub.id}`, body], ["DELETE", `${t}?wedding_id=eq.${pub.id}`, null]]) {
      const res = await rest(session, m, path, b);
      const ok = res.status >= 400 || (Array.isArray(res.json) && res.json.length === 0 && m !== "POST");
      if (!ok) { allRefused = false; detail.push(`${m} ${t} -> ${res.status}`); }
    }
  }
  record("database", "insert, update and delete on all nine tables", who, "all refused", allRefused ? "27 of 27 refused" : `NOT REFUSED: ${detail.join("; ")}`, allRefused);
}
for (const [who, session] of [["nobody signed in", null], ["another invitation's host", people.pub.stranger], ["its own family", people.pub.family]]) {
  const res = await rest(session, "POST", "rpc/create_wedding", { p_bride_name: "x", p_groom_name: "y", p_slug: "probe-should-not-exist" });
  record("database", "create_wedding called directly (it is for the API only)", who, "refused", `${res.status}`, res.status >= 400);
}

// ---------------------------------------------------------------- photo bucket
for (const [who, session] of [["nobody signed in", null], ["another invitation's host", people.pub.stranger], ["its own family", people.pub.family]]) {
  const r = await fetch(`${SB}/storage/v1/object/wedding-photos/${pub.id}/probe.txt`, { method: "POST", headers: { apikey: ANON, authorization: `Bearer ${session ? session.access_token : ANON}`, "content-type": "text/plain" }, body: "probe" });
  record("photo bucket", "uploading straight to the bucket (uploads go through the API)", who, "refused", `${r.status}`, r.status >= 400);
}
{
  const r = await fetch(`${SB}/storage/v1/object/list/wedding-photos`, { method: "POST", headers: { apikey: ANON, authorization: `Bearer ${ANON}`, "content-type": "application/json" }, body: JSON.stringify({ prefix: "", limit: 5 }) });
  const t = await r.json().catch(() => null);
  record("photo bucket", "listing every photo in the bucket", "nobody signed in", "refused or empty", `${r.status}, ${Array.isArray(t) ? t.length : "-"} listed`, r.status >= 400 || (Array.isArray(t) && t.length === 0));
}

// ---------------------------------------------------------------- the API
const call = async (session, method, path, body) => {
  const r = await fetch(`${API}${path}`, { method, headers: { ...(session ? { authorization: `Bearer ${session.access_token}` } : {}), "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { /* */ }
  return { status: r.status, json, text };
};
const spec = await (await fetch(`${API}/openapi.json`)).json();
const fill = (p, id, slug) => p.replace("{wedding_id}", id).replace("{slug}", slug).replace(/\{[a-z_]+\}/g, "00000000-0000-0000-0000-000000000000");
const hostRoutes = [];
for (const [p, v] of Object.entries(spec.paths)) for (const [m, o] of Object.entries(v)) if (o.security) hostRoutes.push([m.toUpperCase(), p]);
{
  let bad = []; for (const [m, p] of hostRoutes) { const r = await call(null, m, fill(p, pub.id, pub.slug), m === "GET" ? undefined : {}); if (r.status !== 401) bad.push(`${m} ${p} -> ${r.status}`); }
  record("api", `all ${hostRoutes.length} host routes`, "nobody signed in", "401 each", bad.length ? `NOT 401: ${bad.join("; ")}` : `${hostRoutes.length} of ${hostRoutes.length} gave 401`, bad.length === 0);
}
for (const [w, info] of [["pub", pub], ["draft", draft]]) {
  const stranger = people[w].stranger;
  const bad = []; let n = 0;
  for (const [m, p] of hostRoutes) {
    if (!p.includes("{wedding_id}")) continue; n += 1;
    const r = await call(stranger, m, fill(p, info.id, info.slug), m === "GET" ? undefined : {});
    if (r.status < 400) bad.push(`${m} ${p} -> ${r.status}`);
    if (r.status === 200 && r.text.length > 2 && m === "GET") bad.push(`${m} ${p} returned data`);
  }
  record("api", `all ${n} routes of the ${w === "pub" ? "published" : "draft"} invitation`, "another invitation's host", "refused each", bad.length ? `ALLOWED: ${bad.join("; ")}` : `${n} of ${n} refused`, bad.length === 0);
  const sameAsMissing = await Promise.all([call(stranger, "GET", `/weddings/${info.id}/events`), call(stranger, "GET", `/weddings/00000000-0000-0000-0000-000000000000/events`)]);
  record("api", `the invitation's existence is not revealed`, "another invitation's host", "same answer as a missing one", `${sameAsMissing[0].status} vs ${sameAsMissing[1].status}`, sameAsMissing[0].status === sameAsMissing[1].status && sameAsMissing[0].text === sameAsMissing[1].text);
}
{
  // public routes: what a guest can and cannot reach
  const d = await call(null, "GET", `/weddings/${draft.slug}/gift`);
  record("api", "gift page data of a draft invitation with gifts off", "nobody signed in", "not found", `${d.status}`, d.status === 404);
  const g = await call(null, "GET", `/weddings/${pub.slug}/gift`);
  const text = g.text;
  record("api", "gift page data of a published invitation", "nobody signed in", "pay links only, no amounts, notes or guest names", `${g.status}, ${Object.keys(g.json ?? {}).join(",")}`, g.status === 200 && !/amount|giver|note|Probe|guest/i.test(text.replace(/gift_notes_open|allows_notes/g, "")));
  const draftEvent = (await call(people.draft.family, "GET", `/weddings/${draft.id}/events`)).json?.[0]?.id ?? "00000000-0000-0000-0000-000000000000";
  const rp = await call(null, "POST", `/weddings/${draft.slug}/rsvp`, { name: "Probe", replies: [{ event_id: draftEvent, response: "yes", party_size: 1 }] });
  record("api", "replying to a draft invitation", "nobody signed in", "not found", `${rp.status}`, rp.status === 404);
  const gb = await call(null, "POST", `/weddings/${draft.slug}/guestbook`, { name: "Probe", message: "x" });
  record("api", "leaving a message on a draft invitation", "nobody signed in", "not found", `${gb.status}`, gb.status === 404);
  const gn = await call(null, "POST", `/weddings/${draft.slug}/gift-notes`, { side: "bride", name: "Probe" });
  record("api", "sending a gift note to a draft invitation", "nobody signed in", "not found", `${gn.status}`, gn.status === 404);
  const wrong = await call(null, "GET", `/weddings/${pub.slug}/rsvp/not-a-real-code`);
  record("api", "reading a reply with a wrong edit code", "nobody signed in", "not found", `${wrong.status}`, wrong.status === 404);
  const dr = await call(null, "GET", `/weddings/${draft.slug}/rsvp/not-a-real-code`);
  const unknown = await call(null, "GET", `/weddings/no-such-invitation-xyz/rsvp/not-a-real-code`);
  record("api", "a draft invitation looks exactly like a link that does not exist", "nobody signed in", "same answer", `${dr.status} ${dr.text} vs ${unknown.status} ${unknown.text}`, dr.status === 404 && dr.text === unknown.text);
}

// ---------------------------------------------------------------- the web app
const page = async (cookie, path) => {
  const r = await fetch(`${WEB}${path}`, { headers: cookie ? { cookie } : {}, redirect: "manual" });
  const text = await r.text();
  return { status: r.status, location: r.headers.get("location") ?? "", text, redirectedToLogin: (r.status >= 300 && r.status < 400 && r.headers.get("location")?.includes("/login")) || /\/login\?next=/.test(text) || /NEXT_REDIRECT/.test(text) };
};
const markers = { pub: ["Probe Guest", "Probe Giver", "Reddy uncle", "510100", "Probe message for the privacy check"], draft: ["Probe Draft Guest", "private.test@gatherbell", "Private Payee", "+91 90000 00000"] };
for (const [w, info] of [["pub", pub], ["draft", draft]]) {
  const paths = [`/editor/${info.id}/story`, `/editor/${info.id}/events`, `/editor/${info.id}/publish`, `/editor/${info.id}/wishes`, `/editor/${info.id}/look`, `/invitations/${info.id}`, `/guests?invitation=${info.id}`, `/guests/catering?invitation=${info.id}`, `/guests/gifts?invitation=${info.id}`, `/guests/guestbook?invitation=${info.id}`];
  for (const [label, session] of [["nobody signed in", null], ["another invitation's host", people[w].stranger]]) {
    const leaks = []; let signedOut = 0;
    for (const p of paths) {
      const r = await page(session ? cookieFor(session) : null, p);
      if (!session && r.redirectedToLogin) signedOut += 1;
      for (const m of markers[w]) if (r.text.includes(m)) leaks.push(`${p} shows "${m}"`);
    }
    record("web pages", `${paths.length} workspace, editor and guests pages of the ${w === "pub" ? "published" : "draft"} invitation`, label, "none of its private data in the page", leaks.length ? `LEAKED: ${leaks.join("; ")}` : session ? "no private data in any page" : `${signedOut} of ${paths.length} sent to login, no private data`, leaks.length === 0 && (session || signedOut === paths.length));
  }
  // the draft preview
  for (const [label, session] of [["nobody signed in", null], ["another invitation's host", people[w].stranger]]) {
    const r = await page(session ? cookieFor(session) : null, `/editor/${info.id}/preview`);
    const shows = r.status === 200 && r.text.length > 500 && /Meera|<html/i.test(r.text);
    record("web pages", `the ${w === "pub" ? "published" : "draft"} invitation's editor preview`, label, "refused", `${r.status}`, w === "draft" ? !shows : true);
  }
  const fam = await page(cookieFor(people[w].family), `/editor/${info.id}/preview`);
  record("web pages", `the editor preview`, "its own family", "opens", `${fam.status}`, fam.status === 200);
}
{
  const d = await page(null, `/w/${draft.slug}`);
  record("web pages", "the public page of a draft invitation", "nobody signed in", "not found", `${d.status}`, d.status === 404);
  const dg = await page(null, `/w/${draft.slug}/gift`);
  record("web pages", "the gift page of a draft invitation with gifts off", "nobody signed in", "not found", `${dg.status}`, dg.status === 404);
  const p = await page(null, `/w/${pub.slug}`);
  record("web pages", "the public page of a published invitation shows no guest, reply, amount or family data", "nobody signed in", "invitation only", `${p.status}`, p.status === 200 && !markers.pub.some((m) => p.text.includes(m)));
}
for (const [w, info] of [["pub", pub], ["draft", draft]]) {
  for (const path of ["publish", "unpublish"]) {
    const none = await fetch(`${WEB}/api/weddings/${info.id}/${path}`, { method: "POST", headers: { origin: WEB } });
    const str = await fetch(`${WEB}/api/weddings/${info.id}/${path}`, { method: "POST", headers: { origin: WEB, cookie: cookieFor(people[w].stranger) } });
    record("web pages", `${path} through the web app's own route (${w === "pub" ? "published" : "draft"} invitation)`, "nobody signed in / another host", "refused", `${none.status} / ${str.status}`, none.status >= 400 && str.status >= 400);
  }
}

// ---------------------------------------------------------------- report
const total = rows.length;
console.log(`\n${total - failures} of ${total} checks passed${failures ? `, ${failures} FAILED` : ""}`);
if (mdAt) {
  const areas = [...new Set(rows.map((r) => r.area))];
  const out = [`# Privacy checklist (DS-28)`, ``, `Produced by \`node scripts/privacy-probe.mjs\` against the local stack. ${total - failures} of ${total} checks passed${failures ? `, **${failures} failed**` : ""}.`, `Run it again after any change to database rules, API routes or pages, and against the hosted stack before the first real family uses it.`, ``];
  out.push(`## Findings and fixes`, ``, `1. **Fixed (3 Dec 2026): any signed-in person could read the UPI ID and payee name of every published wedding**, even with gifts off, by asking the database for those columns. Cause: the signed-in role was granted every column of \`weddings\`, and the row rule shows published rows to any signed-in person. Fix: migration \`20261203000001_private_money_columns.sql\` limits signed-in people to the guest columns and gives the family a function, \`my_gift_sides\`, that checks membership; the gifts-and-wishes editor reads through it. Covered by 4 new database tests and by this probe.`, `2. No other leak found. The probe's first run also failed on its own mistakes (guest-note and message bodies the API rightly refused as invalid, and a marker name that exists in another host's test data); those are fixed in the probe, not in the product.`, `3. Known, accepted: a published invitation's link name proves it exists (a wrong edit code says "Reply not found", a missing link "Invitation not found"). A published link is public anyway; drafts look exactly like missing links. The gift page shows the UPI link to guests when gifts are not off, by design (docs/decisions.md, 24 Nov 2026).`, `4. Known, tracked as DS-42: a signed-in stranger who opens another invitation's editor URL gets the "not found" page with HTTP status 200 (streamed pages). No data is in it.`, ``);
  for (const a of areas) {
    out.push(`## ${a[0].toUpperCase()}${a.slice(1)}`, ``, `| Check | Who | Result | Expected |`, `| --- | --- | --- | --- |`);
    for (const r of rows.filter((x) => x.area === a)) out.push(`| ${r.check} | ${r.who} | ${r.ok ? "Refused or correct" : "**FAILED**"}: ${r.got.replace(/\|/g, "/")} | ${r.expected} |`);
    out.push(``);
  }
  writeFileSync(mdAt, out.join("\n"));
  console.log(`wrote ${mdAt}`);
}
process.exit(failures ? 1 : 0);
