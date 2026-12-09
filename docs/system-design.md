# System design (7 Dec 2026)

How Gatherbell works today, where it is weak, and the design to move to. Written from the code on `main`. Nothing here has been load tested. Page-by-page navigation is in [information-architecture.md](information-architecture.md); the older [architecture.md](architecture.md) is out of date in places (blessing flow, React slots, "not built yet").

## 1. Requirements

**Functional**

- A visitor tries a design with their own names without signing in.
- A host signs in with Google, creates, edits, previews, publishes, unpublishes and deletes invitations.
- A guest opens a link (usually from WhatsApp), reads it, replies per event, changes the reply, leaves a message. No account.
- A host sees replies, a guest list matched to replies, catering numbers, messages and (optionally) a gift register.

**Non-functional**

| Need | Target | Why |
| --- | --- | --- |
| Guest page availability | Up on the day, even if the API is not | A wedding date cannot move |
| First paint on a phone | Real content in the first HTML | Mobile data; WhatsApp link preview |
| Privacy | Guest list, phones, replies, money readable only by that invitation's hosts | Personal data |
| Cost | Near zero until the first real event | Side project |
| Scale | Hundreds of invitations, bursts of a few hundred views each | See section 8 |

**Constraints:** one developer; Next.js 16, FastAPI, Supabase, Handlebars templates; Vercel, Render and Supabase for staging (not yet deployed).

## 2. Components

```
                 ┌──────────────────────── Vercel ─────────────────────────┐
 Guest phone ───►│ CDN ─► /w/[slug]      renders the invitation ───────────┼──► Supabase REST (public key,
                 │        /t/[id]/...    template assets and effects.js    │     row-level security)
                 │        /guest/*.js    reply, guestbook, gift, share     │
                 │        /api/w/[slug]/*  guest writes ──┐                │
 Host browser ──►│        /dashboard, /editor, /guests ───┼── reads ───────┼──► Supabase REST (host's login)
                 │        /api/weddings/*  host writes ───┤                │
                 │        proxy.ts  refreshes the login   │                │
                 └────────────────────────────────────────┼────────────────┘
                                                          ▼
                                              ┌──── Render: FastAPI ────┐      ┌───── Supabase ──────┐
                                              │ checks token, membership│─────►│ Postgres (RLS)      │
                                              │ validates, rate limits  │ svc  │ Auth (Google)       │
                                              │ re-draws photos         │ key  │ Storage (photos)    │
                                              └─────────────────────────┘      └─────────────────────┘
```

The rule that shapes everything: **reads go straight to Supabase and the database decides who may see what; writes go through the API, which holds the only service key.**

## 3. Current flows

### 3.1 Guest opens a link

```
GET /w/<slug>
  1. CDN: a copy under 60 s old is served; up to 300 s older may be served once while a new one is made
  2. getPublishedWedding: weddings (public columns, status=published), then events and moments in parallel
  3. loadTemplate: manifest, HTML, CSS from templates/<id>/ (checked, then cached in memory)
  4. renderWedding: Handlebars fills and escapes -> remove switched-off or empty sections
     -> colours and fonts as CSS variables -> WhatsApp share tags
  5. Respond with a strict Content-Security-Policy (scripts only from our origin, no framing)
```

The API is not on this path, so a sleeping or broken API does not blank the invitation. A draft and a missing link look the same (404).

### 3.2 Guest replies

```
rsvp.js ─POST /api/w/<slug>/rsvp─► Next route ─(adds X-Forwarded-For)─► FastAPI
  published? -> deadline (India date) open? -> 10 per 10 min per address+invitation
  -> events belong to this invitation? -> under 800 guests?
  -> insert guest with a random edit code -> insert one rsvp row per event
rsvp.js keeps the code in localStorage; GET and PUT .../rsvp/<code> read and change that reply only.
```

Guestbook messages and gift notes follow the same shape with their own limits.

### 3.3 Host signs in, creates and publishes

```
/login -> Google -> Supabase -> /auth/callback (session in cookies)
/create (draft from the try page) -> POST /api/weddings -> forwardToApi (Bearer token)
   -> FastAPI verifies the token (HS256, or ES256/RS256 via JWKS)
   -> create_wedding(): invitation and owner membership in one database transaction
/editor/... autosave -> PATCH /details -> require_member (404 for strangers) -> update
   the phone preview re-renders /editor/[id]/preview with the host's own login (no-store, noindex)
/publish -> names, date and one event present? -> status = published
```

### 3.4 Host uploads a photo

```
browser shrinks -> /api/weddings/<id>/photos -> FastAPI: size cap -> re-draw as JPEG <= 1600 px
(removes GPS) -> cap of 40 -> public bucket wedding-photos/<wedding id>/<random>.jpg
```

## 4. Data and access

```
weddings ─┬─< family_members >── auth.users      who may manage it (owner, helper)
          ├─< events ───────────< rsvps >── guests   a guest row is one reply (with edit_code)
          ├─< guests
          ├─< invitees ──(guest_id, confirmed match)──► guests    the host's own list
          ├─< moments, guestbook, wishes
          └─< blessings                               gift register
```

| Data | Public key (guest page) | Signed-in stranger | Host of this invitation |
| --- | --- | --- | --- |
| Published invitation, events, moments | read, safe columns only | same | read |
| Drafts | nothing | nothing | read |
| UPI IDs and payee names | nothing | nothing | `my_gift_sides()` |
| guests, rsvps, invitees, guestbook, blessings | nothing | nothing | read |
| Any write | no | no | no (API only) |

Two locks exist: row-level security for reads, and `require_member` in the API, which matters because the service key skips row-level security. Checked by the database tests and `scripts/privacy-probe.mjs` (84 of 84).

## 5. API contracts

| Group | Routes | Auth |
| --- | --- | --- |
| Public | `POST /weddings/{slug}/rsvp`, `GET,PUT .../rsvp/{code}`, `POST .../guestbook`, `GET .../gift`, `POST .../gift-notes` | none; validated and rate limited |
| Invitation | `POST /weddings`, `GET /weddings/slug-check`, `PATCH .../{id}/details`, `PUT .../slug`, `DELETE .../{id}`, `POST .../publish`, `.../unpublish` | host |
| Content | `.../events`, `.../moments`, `.../photos`, `.../sides/{side}` | host |
| People | `.../invitees` (add, bulk, edit, match, delete), `.../gifts` | host |
| Ops | `GET /health` | none |

Errors are `{"detail": ...}` with 401, 404 (also used instead of 403 so existence is not revealed), 413, 422, 429, 500. Unhandled errors are logged and return no detail.

## 6. Caching

| What | Where | Rule |
| --- | --- | --- |
| Guest page | CDN | `s-maxage=60, stale-while-revalidate=300` |
| Draft preview, API answers | nowhere | `no-store` |
| Template files | server memory (production) | for the life of the instance |
| `effects.js`, guest scripts | browser | address carries a content hash |
| Login signing keys | API memory | 10 minutes |

Consequence: after unpublishing, deleting or correcting a venue, guests can see the old page for a few minutes.

## 7. Where it is weak

Found by reading the code. In order of how much they could hurt at a real event.

**Update, 7 Dec 2026:** items 1 to 6 are fixed in the code (DS-48, DS-49, DS-50), not yet deployed. The table and section 3.2 describe how things were before. Item 4's "one process answers nobody" and the guest limit race are fixed; the 40-photo cap is still check-then-write. Items 7 and 8 are DS-51.

| # | Weakness | What happens | Fix |
| --- | --- | --- | --- |
| 1 | A reply is several separate database calls (guest, then each event) | A failure midway leaves a guest with half a reply; the retry creates a second guest. Changing a reply can be left half done | One Postgres function `save_rsvp()` that does it in a transaction |
| 2 | No idempotency on public POSTs | Double tap or retry on a weak network makes duplicate replies | The browser sends a random request id; unique per invitation |
| 3 | The reply limit is per network address | Many Indian mobile users and a venue's Wi-Fi share one address, so real guests can be refused | Raise the limit and add a per-invitation ceiling; show a clear retry message |
| 4 | `upload_photo` is `async` but does image work and database calls that block | While one photo is processed, the single API process answers nobody | Make it a plain `def`, or run the blocking part in a thread pool |
| 5 | No timeout on web-to-API calls | With a sleeping API a guest waits with no answer, then may retry | `AbortSignal.timeout` plus a friendly message; always-on API before a real event |
| 6 | The API is public and trusts `X-Forwarded-For` | Someone calling it directly can fake addresses and skip the limit | A secret header from the web server; trust the address only with it |
| 7 | No error tracking, uptime check or alert | A broken reply form is discovered by the family | Error tracking on both services; uptime checks on `/health` and one test invitation |
| 8 | Backups not set up or rehearsed | A bad migration or delete loses the guest list | Check the Supabase plan's backups; export before migrations; try one restore |
| 9 | Photos are in a public bucket | Anyone with a photo's address can see it, even for a draft or unpublished invitation | Accept and say so in Privacy, or move to signed addresses |
| 10 | The reply limit lives in memory | Resets on restart; not shared if there are two instances | Fine with one instance; move to the database or Redis before adding a second |

Smaller: the 800-guest and 40-photo caps are check-then-write, so two simultaneous requests can pass them; the API's CORS list omits `PUT` (unused today, since browsers never call the API directly).

## 8. Load and capacity (assumptions, not measurements)

- One wedding: about 300 guests, 1,000 to 2,000 page views, most within an hour of the WhatsApp message and again near the reply deadline.
- Peak per invitation: about 300 views in 10 minutes (under 1 per second). The CDN turns that into roughly one render a minute per invitation, each about 3 database reads.
- Writes: a few hundred per invitation in total.
- 100 invitations in one busy weekend is still a few requests per second. One API instance and a small database are enough.
- What runs out first is not CPU: photo storage (40 photos at up to 2 MB is 80 MB per invitation at worst, usually far less) and bandwidth for template artwork. Measure the first real event.

Scale up (bigger instance) before scaling out. Scaling the API out needs item 10 first.

## 9. Target design

The shape stays. It is right for this size.

```
Phase A, before a real wedding
  save_rsvp() transaction + request id        (1, 2)
  kinder reply limit + web-to-API secret      (3, 6)
  non-blocking photo upload + timeouts        (4, 5)
  error tracking, uptime checks, backups      (7, 8)
  always-on API, paid database

Phase B, with paying hosts
  publish/unpublish clears the cached page at once
  personal guest links (/w/<slug>?g=<code>, DS-43): replies attach to the right person
  a staging project separate from production

Phase C, only if needed
  job queue for reminders and thank-you messages
  shared rate-limit store, second API instance
  signed photo addresses, image variants
```

Reply path after phase A:

```
rsvp.js (request id) ─► Next route (secret header, 15 s timeout) ─► FastAPI (validate, limit)
        ─► rpc save_rsvp(wedding, name, phone, replies[], request_id)   one transaction
        ─► 201 with the edit code; a repeat of the same request id returns the same reply
```

## 10. Trade-offs

| Decision | Gain | Cost | Revisit when |
| --- | --- | --- | --- |
| Next.js and FastAPI both | Rules and the service key in one place | Two deploys, an extra hop, cold starts | The API stays small enough to fold into Next.js, or heavy jobs justify it more |
| Reads direct, writes via API | Fast guest page that survives an API outage; strict writes | Access rules written twice (policies and `require_member`) | Any new table: add both, plus tests |
| Server-rendered HTML templates, not React | Light, safe (escaping, CSP), new designs without app code | Guest features are hand-written JavaScript | Guest pages need rich interaction |
| CDN cache of 60 s + 300 s stale | Survives a burst | Changes appear late | Hosts complain, or phase B |
| Match replies by phone, name, host confirmation | No per-guest links needed | Manual review | DS-43 |
| Direct UPI, no gateway | No money held, no licence | No payment confirmation | Only with legal advice |
