# Dream Shagun (working name)

Single source of truth for the build. Keep this file at the root of the repo and update it as work is done.

Last updated: 9 Dec 2026

---

## 1. What we are building

A wedding invitation link, opened from WhatsApp with nothing to install, where:

- **Guests** open a digital invitation, read the couple's journey, see the events, RSVP, and send a blessing with Shagun by UPI and a personal note.
- **Everyone** shares and keeps the wedding photos in one album on the same link, grouped by event.
- **The family** builds the invitation, sees replies, and keeps one ledger of every gift (UPI, cash envelope or physical gift).
- **Later (phase 4)** the family also manages budget, expenses, checklist and vendors, and photographers or planners get a partner workspace.

## 1a. Product flow

**Family (the buyer)**

1. Lands on the home page and browses the template gallery, filtered by tradition, style and language. No login.
2. Opens a template as a full live preview with sample data.
3. Taps "Try with your names", enters both names and the date, and sees the same template with their details. Still no login.
4. Taps "Save and continue" and signs in with Google. The draft is saved.
5. Editor: fills events, journey moments and photos; switches sections on or off; picks a colour preset, font pair and music. A phone-sized live preview sits beside the form.
6. Shares the draft link with family for a check (marked "Draft", not for guests).
7. Publishes: picks a plan, pays if the plan is paid, and gets the live link, a ready WhatsApp message and a QR code.
8. After publishing, the dashboard shows replies, the Shagun ledger and the album.

**Guest**

1. Taps the link in WhatsApp and sees an opening animation (an envelope or doors) with the couple's names.
2. Scrolls: couple, journey, events with map buttons and countdown.
3. Replies per event.
4. Sends a blessing (optional).
5. Sees and adds photos once the album is open.

Two kinds of money, kept apart: guests' Shagun goes straight to the family by UPI and never touches us; the family's payment for a plan comes to us through a payment gateway like any online purchase.

## 1b. Template system

Templates are plain HTML and CSS so new looks can be added without touching product code.

```
templates/<template-id>/
├── manifest.json   # name, tradition, style, languages, preview image, colour presets,
│                   # font pairs, sections supported, default music, licence
├── template.html   # HTML with placeholders and slots
├── styles.css      # uses CSS variables for colours and fonts
├── effects.js      # optional: opening animation, scroll reveals, petals
└── assets/
```

- **Placeholders** use Handlebars: `{{bride_name}}`, `{{groom_name}}`, `{{#each events}}...{{/each}}`, `{{#each moments}}...{{/each}}`. Handlebars escapes values by default, which stops injected HTML.
- **Sections** are marked `<section data-section="journey">` so the editor can switch them on or off.
- **Slots** are empty elements such as `<div data-slot="rsvp"></div>`, `data-slot="blessing"`, `data-slot="album"`, `data-slot="countdown"`. Our own React components mount into them, so RSVP, blessing and album work the same in every template.
- **Themes**: each colour preset and font pair in the manifest sets CSS variables (`--color-primary`, `--font-heading`), so one template gives several looks.
- **Rendering**: the server fills the template for `/w/[slug]` and sends finished HTML, so the WhatsApp preview and first paint are fast.

**Dynamic effects, with limits**

- Opening animation, scroll-reveal, countdown, floating petals or lights, and a music button.
- Music starts by itself and the guest can stop it (changed 3 Dec 2026 at the owner's request). Browsers block sound until the guest touches the page, so it tries at once and otherwise starts on the first tap; the Pause button is always on screen, a guest who stopped it is never restarted, and previews inside our own pages stay quiet. The family can switch music off for the whole invitation.
- Honour the phone's reduced-motion setting, and keep the first load light (aim under about 1.5 MB) because guests open it on mobile data.
- `effects.js` may not call any outside server.

**Where templates come from**

- We design our own, or adapt open-licensed HTML templates (MIT, CC0 or similar) and record the licence in the manifest.
- Never copy the designs, images or code of another invitation product. Reference sites such as myinvitations.io are for studying the flow, not for taking templates.
- Images and music need their own licence check too.

## 2. Rules that do not change

1. **We never hold money.** Payment goes from the guest's UPI app straight to the family's account.
2. **A blessing, not a fundraiser.** No target amounts, no progress bars, no totals shown to guests.
3. **Amounts are private.** A guest never sees what another guest gave.
4. **Guests never log in.** Only family members log in (Google sign-in first; phone OTP later).
5. **Only the family's "Received" tap counts** towards ledger totals. A guest's "I paid" is a claim, not proof.
6. **Bride's side and groom's side are separate** for UPI IDs, ledger and (later) expenses.
7. **One phase at a time.** Nothing from a later phase is built until the current phase passes its test.
8. **Photos are the family's.** The album is seen only through the wedding link, guest uploads appear only after a family member approves them, and the family can hide or delete any photo.

## 3. Tech stack

| Part | Choice |
| --- | --- |
| Guest page and family dashboard | Next.js (App Router, TypeScript, Tailwind) |
| API | FastAPI (Python 3.12) |
| Database, auth, file storage | Supabase (Postgres, Google sign-in, storage buckets) |
| Payment | UPI deep link and QR code generated by us; no gateway |
| Containers | Docker: one Dockerfile per service (`dev` and `prod` targets) and `docker-compose.yml` for local; Supabase runs through its CLI |
| Hosting | Vercel (web), Render or Railway (API, `prod` image) |
| Analytics | PostHog (optional, after phase 1) |

## 4. Repo layout

```
dream-shagun/
├── PROJECT.md            # this file
├── README.md             # how to run locally
├── docker-compose.yml    # local web + api with hot reload
├── web/                  # Next.js app (Dockerfile)
│   ├── app/
│   │   ├── w/[slug]/             # guest page (public)
│   │   ├── w/[slug]/bless/       # blessing flow
│   │   ├── dashboard/            # family dashboard (login required)
│   │   └── login/
│   ├── components/
│   └── lib/
├── api/                  # FastAPI app (Dockerfile)
│   ├── app/
│   │   ├── main.py
│   │   ├── routers/              # weddings, events, rsvp, blessings, ledger
│   │   ├── models/               # Pydantic schemas
│   │   ├── services/             # upi.py, qr.py, auth.py
│   │   └── db.py
│   └── tests/
├── templates/            # one folder per invitation template (see section 1b)
├── supabase/
│   └── migrations/       # SQL files, one per change, numbered
└── docs/
    ├── architecture.md   # how the system fits together, Docker, deployment, trade-offs
    ├── decisions.md      # one line per decision, with date
    └── upi-test.md       # results of the phase 0 test
```

## 5. How we manage the work

- **Tasks live in this file** (sections 9 to 11) as checkboxes. Tick them here in the same commit that finishes the work.
- **One branch per task**, named `p1-rsvp`, `p1-ledger` and so on. Merge to `main` only when it works on a real phone.
- **Commit messages** start with the task number: `P1-06 blessing form`.
- **Weekly check (15 minutes, same day each week):** what shipped, what is blocked, is the phase test closer.
- **Decisions** go in `docs/decisions.md` with the date, so we do not re-argue them.
- **Scope rule:** a new idea goes to section 12 (Parking lot), not into the current phase.

### Definition of done for any task

- Works on an Android phone and an iPhone in the browser, opened from a WhatsApp link.
- Works on a slow connection (test with browser throttling).
- No ledger data is readable without a family login for that wedding.
- API route has at least one test.
- This file is updated.

## 6. Data model (phase 1 to 3)

Every table has `id uuid primary key`, `created_at timestamptz default now()`.

| Table | Columns |
| --- | --- |
| `weddings` | `slug` (unique), `status` (`draft`/`published`), `bride_name`, `groom_name`, `story`, `cover_photo_url`, `template_id`, `color_preset`, `font_pair`, `music_url`, `sections_enabled text[]`, `languages text[]`, `bride_side_upi`, `groom_side_upi`, `bride_side_payee_name`, `groom_side_payee_name`, `blessings_enabled bool`, `rsvp_deadline date` (nullable), `wedding_date date` (nullable) |
| `family_members` | `wedding_id`, `user_id` (Supabase auth), `email`, `phone` (nullable), `side` (`bride`/`groom`), `role` (`owner`/`helper`) |
| `events` | `wedding_id`, `name`, `starts_at`, `venue_name`, `venue_address`, `map_url`, `sort_order`, `kind`, `dress_code` (nullable), `note` (nullable) |
| `guests` | `wedding_id`, `display_name`, `phone` (nullable), `side`, `link_code` (unique, nullable), `source` (`open`/`personal`/`family_added`) |
| `rsvps` | `guest_id`, `event_id`, `response` (`yes`/`maybe`/`no`; `attending` is computed from it), `party_size int`, `food_choice` (`veg`/`jain`/`other`), `allergies` (nullable) |
| `wishes` | `wedding_id`, `title`, `image_url`, `sort_order` (no target amount, ever) |
| `blessings` | `wedding_id`, `guest_id` (nullable), `giver_name`, `wish_id` (nullable), `amount_paise int`, `note`, `media_url` (nullable), `method` (`upi`/`cash`/`gift`), `status` (`claimed`/`received`/`rejected`), `side`, `received_by` (family_member id), `received_at` |
| `thank_yous` | `blessing_id`, `message`, `photo_url`, `sent_at` |
| `moments` | `wedding_id`, `title`, `happened_on date`, `caption`, `photo_url`, `sort_order` (the "Our journey" timeline) |
| `photos` | `wedding_id`, `event_id` (nullable), `storage_path`, `thumb_path`, `width`, `height`, `bytes`, `uploaded_by` (`family`/`guest`/`partner`), `uploader_name`, `status` (`pending`/`approved`/`hidden`) |

Photos: resize on upload to a web size (about 2,000 px on the long side) plus a thumbnail, and keep a running `bytes` total per wedding with a cap. Free storage tiers are small, so check the current Supabase limit before phase 2 and move to cheaper object storage if needed.

Row-level security: public can read `weddings`, `events`, `wishes` by slug, and insert `rsvps` and `blessings`. Only `family_members` of that wedding can read `guests`, `rsvps`, `blessings`, `thank_yous`.

Store money as integer paise. Never use floats for amounts.

## 7. UPI link and QR

Standard UPI deep link, built on the server in `api/app/services/upi.py`:

```
upi://pay?pa=<payee UPI ID>&pn=<payee name>&am=<amount in rupees, 2 decimals>&cu=INR&tn=<short note>
```

- URL-encode every value.
- `tn` should be short, for example `Shagun from Mehta family`.
- The QR code encodes the same string.
- On a phone show a "Pay with UPI" button (the link), plus the QR and a "Copy UPI ID" button as fallbacks. On desktop show the QR.
- We get no callback. After the guest returns, ask "Did the payment go through?" and save the blessing with status `claimed`.

**Status:** per-app results were not recorded in Phase 0. The pay screen uses the default layout in `docs/decisions.md`, and UPI stays optional for guests. Offer all three methods so one failing leaves the others.

## 8. API routes (phase 1)

| Method | Route | Who | Purpose |
| --- | --- | --- | --- |
| GET | `/weddings/{slug}` | public | Invitation data: couple, events, wishes |
| POST | `/weddings` | family | Create a wedding |
| PATCH | `/weddings/{id}` | family | Edit details and UPI IDs |
| POST | `/weddings/{id}/events` | family | Add an event |
| POST | `/weddings/{slug}/rsvp` | public | Save a guest's replies |
| POST | `/weddings/{slug}/blessings/intent` | public | Returns UPI link and QR for chosen side and amount |
| POST | `/weddings/{slug}/blessings` | public | Save a claimed blessing with note |
| GET | `/weddings/{id}/ledger` | family | List blessings with totals of `received` only |
| POST | `/blessings/{id}/receive` | family | Mark received |
| POST | `/blessings/{id}/reject` | family | Mark not received |
| GET | `/weddings/{id}/rsvps` | family | Replies and headcount per event |

Rate-limit the public POST routes by IP and wedding.

## 9. Phase 0: UPI check (week 1)

Test: we know which of button, QR and copy-ID work, and section 7 is updated to match.

- [x] P0-01 Create the GitHub repo with the layout in section 4
- [x] P0-02 Create the Supabase project (India region if available) and save keys in `.env.local`, never in git
- [x] P0-03 Build one static page with a UPI button, a QR and a copy-ID button pointing at your own UPI ID for ₹1
- [x] P0-04 Test on Google Pay, PhonePe and Paytm, on Android and iPhone, opened from a WhatsApp message; record results in `docs/upi-test.md`
- [x] P0-05 Decide the payment screen layout from the results and note it in `docs/decisions.md`
- [x] P0-06 First wedding (TEST DATA, replace with the real family before Phase 1 ends): Aarav Mehta and Diya Shah, 14 Feb 2027, contact +91 90000 00000, Shagun goes to the couple. Not a real family yet.
- [x] P0-07 Check your employment contract for side-project and IP clauses

## 10. Phase 1: invitation and blessing (weeks 2 to 5, four sprints)

Sprint 1: P1-01 to P1-03, P1-T1 to P1-T3. Sprint 2: P1-04, P1-05, P1-05a, P1-T4, P1-T5. (Sprints 0 to 2 are closed in Jira with all their tickets Done. Sprint 3 is active from 24 Nov to 4 Dec with DS-21 to DS-25 (DS-25 was pulled in from Sprint 4 on 27 Nov); Sprint 4 has DS-26 to DS-30.) Sprint 3: P1-06 to P1-09. Sprint 4: P1-10 to P1-15.

- [x] P1-T1 Template format and server renderer: manifest, Handlebars placeholders, section switches, slots, CSS-variable themes. `GET /w/[slug]` renders published weddings; `GET /t/[id]/...` serves a template's effects.js and assets
- [x] P1-T2 First template of our own, with opening animation, scroll reveals, countdown and music button. Marigold is in `templates/marigold/`; the countdown slot is filled later with the guest components. Still to check on a real Android phone and an iPhone
- [x] P1-T3 Template gallery with full live preview and "Try with your names" before login. Gallery with filters (`/`), `/templates/[id]` with the live phone preview, `/preview/[id]`, the draft saved in the browser and handed to the new wedding by `/create`
- [x] P1-T4 (DS-19) Editor with phone-sized live preview: sections on or off, colour preset, font pair, music. Built: `/editor/[id]/story`, `/sections`, `/look` with autosave ("Saved a moment ago"), `PATCH /weddings/{id}/details`, `music_enabled` column, family-only draft preview at `/editor/[id]/preview` shown in a phone frame beside every editor screen (below it on small screens). Checked with real sign-ins: a name change reached the preview in 0.8 s, colour, font, music and section switches persist and reach the guest page, outsider gets 404. Not yet checked on a phone
- [x] P1-T5 (DS-20) Draft link and Publish step (free plan only for now; paid plans arrive in P3-06). Built: `/editor/[id]/publish` (checklist of names, date and one event; publish; link, WhatsApp message, QR code; unpublish with confirm), `POST /weddings/{id}/publish` and `/unpublish`, private draft link `/editor/[id]/preview?banner=1` for signed-in family. Checked with real sign-ins: empty wedding refused with the list of what is missing, published link opens with no login, unpublish gives 404 again and keeps everything, QR decodes to the link, outsider gets 404. Not yet checked: a phone, and the live link on a CDN (the guest page is cached up to 60 s, so unpublishing can take a minute to show there)

Test: one real wedding uses it, at least 10 guests reply to it, and the family reads the guests' messages. (Changed 24 Nov 2026; it used to count 10 guests sending a blessing, which no longer measures a general invitation product.)

- [x] P1-01 Migrations for `weddings`, `family_members`, `events`, `guests`, `rsvps`, `wishes`, `blessings` with row-level security
- [x] P1-02 FastAPI skeleton: health route, Supabase client, auth dependency, test setup
- [x] P1-03 Google login and "create wedding" form (names, slug, cover photo, story). Built: `POST /weddings`, `GET /weddings/slug-check`, `create_wedding()`; `/login` (Google button), `/auth/callback`, `/create` (draft carried over, link-name check, side), `/dashboard`, sign-out; tokens verified with HS256 or the project's JWKS. Checked with a real Google login on a computer. Not yet checked on phones (needs the hosted Supabase, see `docs/google-login.md`)
- [x] P1-04 (DS-16) Events editor (add, edit, reorder; map link; `kind`, `dress_code`, `note`; see `docs/invitation-spec.md`). Built: `/editor/[id]/events`, events API with family-membership check (outsiders get 404), times entered as India time and stored UTC, max 20 events. Checked with real sign-ins: owner adds/edits/deletes/reorders, a second user is refused on page and API, guest page shows the saved order. Events cannot be written by clients directly (3 database tests)
- [x] P1-05 (DS-17) Guest page `/w/[slug]`: one template, countdown, events with map buttons, WhatsApp preview image and title. Built: countdown to the earliest event (stops at zero), "Add to calendar" (.ics per event, India time stored as UTC) on each event. Countdown and calendar link checked on a real phone. Still to check: WhatsApp preview image (needs the deployed site or a tunnel; moved to the deployment task P1-14)
- [x] P1-05a (DS-18) "Our journey" section: dated moments (first met, proposal, engagement) with photo and caption, edited by the family, shown as a timeline on the guest page
. Built: `/editor/[id]/journey` (add, edit, delete, reorder, up to 12 moments), `moments` and `photos` API routes, public `wedding-photos` bucket (JPEG, 2 MB cap, written only by the API). Photos are shrunk in the browser, then re-drawn on the server to 1600 px with GPS and camera details removed. Checked with real sign-ins: 4032x3024 photo with GPS stored as 96 KB, three moments with photos show in order on the guest page, outsider refused. Not yet checked on a phone
- [ ] P1-06 (DS-21) RSVP per event with party size, food choice and allergies; optional RSVP deadline; add-to-calendar link on events. Built: reply form on the guest page (`/guest/rsvp.js` fills the `rsvp` slot), public `POST/GET/PUT /weddings/{slug}/rsvp` through `/api/w/[slug]/rsvp`, Coming/Maybe/Not coming per event, party size, food, allergies, deadline (India date) closes new and changed replies, a guest changes their own reply with a private code kept in their browser, 10 replies per 10 minutes per visitor, 800 guests per wedding, family-only `/editor/[id]/replies`. Redesigned: one card per event with a full-width Coming / Maybe / Can't come choice, a plus and minus stepper for how many, large pills for food, a confirmation card. Checked in a browser at phone width with a real database; NOT yet on a real phone, so left open
- [x] P1-07 (DS-22) Wishes editor and UPI IDs for both sides. Built: `/editor/[id]/wishes` (one short wish, a UPI ID and a payee name per side, explicit Save per side, masked ID shown after saving), `PUT /weddings/{id}/sides/{side}`, `GET .../test-link` with a QR drawn on our server ("Check with ₹1"), `wishes.side` (one wish per side, public text). Checked with real sign-ins: a bad ID is refused in plain words, both sides survive a reload, the guest page and a direct database read as a guest show no UPI ID or payee name, an outsider gets 404 on every route, the test QR decodes to the right link. Guests do not see the wish yet; that is P1-08
- [ ] P1-08 (DS-23) Guestbook: guests leave a message for the hosts (decided 24 Nov 2026: the invitation no longer asks for money; this replaces the blessing form with preset amounts). Built: `guestbook` table (hosts only can read), public `POST /weddings/{slug}/guestbook` through `/api/w/[slug]/guestbook`, the `guestbook` section and `/guest/guestbook.js` (name and message, 600 letters, 5 per 10 minutes per visitor, 1000 per invitation), a Messages screen at `/editor/[id]/messages`, a Messages switch in Sections, on for every invitation. The earlier blessing page UI and its public web routes are removed; the blessing API (`/blessing-options`, `/blessings`) and tables stay for the gift page. Checked in a browser at phone width; NOT yet on a real phone, so left open. Earlier blessing-form notes: Built: guest steps (side, amount, name and note) from `/guest/blessing.js` in the `blessing` slot, public `GET /weddings/{slug}/blessing-options` (only sides with a saved UPI ID, with their wish; never the ID) and `POST /weddings/{slug}/blessings` (saved as claimed; amount ₹1 to ₹1,00,000 in whole rupees; 5 per 10 minutes per visitor; 2000 per wedding) through `/api/w/[slug]/...`. Checked in a browser at phone width with a real database: a guest cannot make a blessing received, cannot read blessings, the family can; an outsider sees none. The form asks the server again when a guest returns to the tab, so a host who saves or clears a UPI ID is seen without a reload (checked in a browser). Not yet on a real phone. The family ledger page is P1-10, and the pay screen that should come before saving is P1-09
- [ ] P1-09 (DS-24) Optional gift page (decided 24 Nov 2026): a separate page `/w/[slug]/gift` with Open UPI app, QR and Copy UPI ID, no preset or minimum amounts, no required "did it go through"; host setting for gifts (not mentioned, small link, private link), link on by default only for the wedding occasion; an optional "I sent a gift" note saved as unverified. Reuses the UPI service, the sides setup and the claimed-blessing endpoint Built (24 Nov 2026; still open until a real phone has opened it): column `gift_mode` (off, link, private; default link because every invitation is a wedding today); `GET /weddings/{slug}/gift` returns the ready sides with a pay link that has no amount (404 for a draft, a missing link and gifts off); `POST /weddings/{slug}/gift-notes` saves "I sent a gift" as a claimed, unverified row (name required, amount and note optional, rate limited, capped); web page `/w/[slug]/gift` drawn in the invitation's own colours with a QR drawn on our server, Open my UPI app, Copy UPI ID and the note form (`/guest/gift.js`); small "Thinking of a gift?" link under the messages only for the link setting; editor screen renamed "Gifts and wishes" with the three-way setting and a copyable address for the private link. The old preset-amount routes (`/blessing-options`, `/blessings`) and their tests are removed.
- Note (3 Dec 2026): Replies, Messages and the gift register now live in the guests area at `/invitations/[id]/...`, not in the editor; the editor and the dashboard link to it. A guest list with personal links is DS-43, after the MVP.
- [ ] P1-10 (DS-25) Private gift register (decided 24 Nov 2026): list, manual entry for cash, UPI seen in the bank app and physical gifts, unverified guest notes, filter by side, Received and Not received buttons, totals of received only Built (27 Nov 2026; moved into Sprint 3): `blessings` gains `source` (guest or host) and `description` (what a physical gift was); host-only API `POST /weddings/{id}/gifts` (cash, UPI or physical gift, counted as received by the host who records it), `PUT /weddings/{id}/gifts/{gift_id}/status` (received, not_received, unchecked; only received records who and when) and `DELETE /weddings/{id}/gifts/{gift_id}`, all 404 for anyone outside the family; editor screen `/editor/[id]/gifts` ("Gift register") reads through row-level security and shows totals of received gifts per side and together, filters by side and by check, Record a gift, and Received, Not received, Not checked yet and Remove on every row. Guest notes no longer share their 2000 cap with gifts the hosts record. Checked end to end with real users and sign-in on the local stack and in a browser at phone width. Known: another signed-in person sees the 404 page with no data, but the HTTP status is 200 (true of every editor screen, because the page streams before the check)
- [ ] P1-11 (DS-26) RSVP summary page: headcount per event, veg/Jain/other split and allergies list (the caterer summary)
- [x] P1-11 (DS-26) Catering numbers Built (3 Dec 2026): Guests > Catering (`web/app/(app)/guests/catering/`, `cateringSummary` in `web/lib/replies.ts`): people coming, maybe and not coming per event, the meal split of people coming, every allergy with the guest's name, copy as text and print. Checked against the database.
- [x] P1-13 (DS-28) Privacy pass Done (3 Dec 2026): `scripts/privacy-probe.mjs` (84 checks as nobody, a stranger and the family across database, photo bucket, API and web pages) and `docs/privacy-checklist.md`. One real leak found and fixed (UPI IDs readable by any signed-in person); 4 new database tests (61 in all).
- [ ] P1-12 (DS-27) Share button with a ready WhatsApp message
- [ ] P1-13 (DS-28) Privacy pass: confirm no amount or guest list is reachable without family login
- [ ] P1-14 (DS-29) Deploy web (Vercel; the templates/ folder must ship with it, set `TEMPLATES_DIR` or include files outside the web root) and API (`prod` Docker image); use a paid Supabase project and an always-on API before a real wedding; test the whole flow on two phones. Prepared 7 Dec 2026 (not yet deployed): `render.yaml`, the Next build ships `templates/` with the server, steps in `docs/deployment.md`
- [ ] P1-15 (DS-30) Run it at the first real wedding and write down what went wrong

## 10a. Direction change, 24 Nov 2026: any event, new look (Phase 1b)

The product makes invitations for **any event** (wedding, birthday, baby shower, anniversary, housewarming, corporate)
for hosts anywhere. A wedding is the first occasion type, not the product. The home page and screens look like a generic
software site, and some wording sounds written by a machine; both change. Plans: `docs/brand.md` (name, voice, wording
by occasion) and `docs/design-system.md` (direction, three token layers, components). Epic DS-31.

Decisions: design, wording and occasion types first; internal names (the `weddings` table and routes) are renamed later
in one mechanical step. The audience is global, so time zone, gifts and languages are their own tasks. The name is open
(candidates checked on the web, no trademark clearance: see `docs/brand.md`).

What this changes in the rules above: rule 6 (bride's and groom's sides separate) and the gift and blessing flow apply
to the wedding occasion; for other occasions they are switches the host turns on, off by default.

- [x] P1B-01 (DS-32) Choose the product name and keep it in one place (`web/lib/brand.ts`). Working name Gatherbell, read from one file by every title, the header, calendar files, the guest page footer and the API; a test guards it. Not trademark-cleared; the local database id, repo and Jira project keep the old name
- [ ] P1B-02 (DS-33) Design tokens (three layers) and shared UI components
- [ ] P1B-03 (DS-34) Rewrite product wording in a plain voice, with a banned-word check
- [ ] P1-12 (DS-27) Share button on the guest page Built (3 Dec 2026): `web/public/guest/share.js`, button in the Marigold template; phone share sheet or WhatsApp, computer copies the link. Browser-checked with phone and desktop profiles; real Android and iPhone check still open.
- [ ] P1B-04 (DS-35) Redesign home, gallery and the try-it flow around real example invitations (three directions first) Built (28 Nov 2026): three directions as screenshots (`docs/home-concepts/`); the owner chose D (B and C mixed); the home page rebuilt to D in `web/app/page.tsx` with real screens in `web/public/home/`, app-wide tokens and Chivo. Revised 3 Dec 2026 (owner's brand notes): forest and paper tokens, Fraunces and DM Sans, home rewritten around the invitation, new `/templates` gallery and `/features` page, short header and compact footer (not yet browser-checked on a real phone; no pricing, help or about pages until there is something real to say). Workspace unified 3 Dec 2026 (`web/components/workspace.tsx`, Overview page, replies table), then split again the same day: a separate Guests area (`web/app/guests/`) and a compact invitations list. Interactive openings 4 Dec 2026 (motion engine, Sealed With Love, The Grand Reveal, The Royal Entrance, motion settings in the editor; see `template-src/README.md`). Workspace navigation reworked 5 Dec 2026 (after sign-in the dashboard is the only home; each invitation has separate Manage and Guests parts in one sidebar; no cross-invitation Guests view; Create flow reduced to a confirmation (link made from the names, edited on Publish & share; gifts off by default); sign-in minimal with draft; dashboard with artwork; guest list matching confirmed by the host (`invitees.guest_id`); Guest list (DS-43: add or paste people, replied/not replied, WhatsApp reminder, host-only `invitees` table); Settings (reply deadline, delete invitation); Overview next-steps guide; public Help, About, Contact, Privacy, Terms (Privacy and Terms are drafts written from how the product works and need review before launch); sidebar kept while pages load; see `docs/information-architecture.md`; checked in Chromium at 1280 and 390 px, not on a real phone). Gallery cut to five designs 5 Dec 2026: Marigold, Noor (built from `template-src/`) and the three interactive ones; Ivory, Mandala and Garden removed. The three interactive designs use the owner's AI-generated pack art (about 416x626 px, fixed colours so one colour each, licence to be confirmed by the owner); the envelope's flap swings up and a letter is drawn out. Gallery cards share one structure; checked in Chromium only, not on real phones or WhatsApp's browser. Home page refined 3 Dec 2026 (still previews, new icon, sample replies, footer of real pages only; regenerate pictures with `scripts/make-previews.mjs` when the template changes). Still open in the workspace: mobile/desktop preview switch and autosave indicator in the editor, a Guests list (DS-43), Photos, Settings. Still open: the gallery by occasion and the occasion step of the try-it flow wait for occasion types (DS-36).
- [ ] P1B-05 (DS-36) Occasion types: wedding, birthday, baby shower, anniversary, other
- [ ] P1B-06 (DS-37) Move create, dashboard, editor and publish onto the new components
- [ ] P1B-07 (DS-38) Templates for birthday, baby shower, anniversary and corporate
- [ ] P1B-08 (DS-39) Global: a time zone for each invitation (replace the fixed India time)
- [ ] P1B-09 (DS-40) Global: gifts beyond UPI, and the gift module as an optional switch
- [ ] P1B-10 (DS-41) Global: text in more languages

Sprint 3 (DS-21 to DS-24, RSVP and blessings) continues. DS-23 and DS-24 (blessing flow, pay screen) are UPI and wedding
wording today; P1B-09 reshapes them, so build them as they are written and expect the wording and options to change.

## 10b. Release 1: reliability, then final deployment (added 7 Dec 2026, epic DS-46)

Order: the reliability fixes, then staging and phone tests (DS-29 and the open phone checks), then final deployment, then the first real wedding (DS-30). Problems and design: `docs/system-design.md`.

- [ ] R1-1 (DS-48) Save a guest's reply in one step, without duplicates. Built 7 Dec 2026 (`save_rsvp()`); open until deployed and checked on a phone
- [ ] R1-2 (DS-49) Reply limit that does not block real guests and cannot be skipped. Built 7 Dec 2026; needs `API_PROXY_SECRET` set when deployed
- [ ] R1-3 (DS-50) Photo uploads must not stall the API; time limits on calls. Built 7 Dec 2026; open until deployed
- [ ] R1-4 (DS-51) Error alerts, uptime checks and a tested backup
- [ ] R1-5 (DS-52) Final deployment for real guests

Order of everything that follows: `docs/roadmap.md`. New designs are epic DS-67 (checklist DS-69, Gujarati DS-70, South Indian DS-71, Bengali DS-72, Sikh DS-73, Christian DS-74, modern DS-75); wedding management is epic DS-68 (DS-76 to DS-81). Also under DS-47: counter mode DS-82, QR stand DS-83, voice and video blessings DS-84, gift memory DS-85, separate staging DS-86, platform scale-up DS-87.

New features after Release 1 (epic DS-47): instant update after publish or unpublish (DS-53), photo album (DS-54), travel and common questions (DS-55), spreadsheet download (DS-56), thank-you notes (DS-57). From the competitor check (`docs/competitors.md`): events per guest (DS-58), photo gallery (DS-59), save-the-date (DS-60), picture and card download (DS-61), video (DS-62), check-in (DS-63), seating and rooms (DS-64), custom address (DS-65), paid plans (DS-66).

## 11. Backlog (do not start until the phase before passes)

**Phase 2: the ledger at the venue (weeks 5 to 6).** Test: a relative records every envelope at one wedding without help.

- [ ] P2-01 Add cash and physical gifts to the ledger by hand
- [ ] P2-02 Counter mode: large-button screen for fast name and amount entry, works with poor signal
- [ ] P2-03 Printable QR standee (PDF)
- [ ] P2-04 "Can't attend" link with voice or video blessing upload
- [ ] P2-05 Guest-specific links that fill in the family name, with household label and plus-one limit
- [ ] P2-05b Send queue: one WhatsApp button per household with a ready message, "Not replied" filter and Remind button (`wa.me` links, we send nothing ourselves)
- [ ] P2-05c Optional `travel` and `faq` sections on the guest page
- [ ] P2-06 Gujarati, Hindi and English invitation text
- [ ] P2-07 Wedding album: family uploads photos, grouped by event, shown as a gallery on the wedding link
- [ ] P2-08 Guest uploads from the link or the venue QR, visible only after family approval
- [ ] P2-09 Image resize, thumbnails and a storage cap per wedding
- [ ] P2-10 Two more invitation templates in different styles, with gallery filters by tradition, style and language

**Phase 3: reasons to pay (weeks 7 to 8).** Test: one family or one photographer pays.

- [ ] P3-01 Thank-you notes, one tap per giver, with a photo
- [ ] P3-02 Export ledger to Excel
- [ ] P3-03 Reciprocity reminder
- [ ] P3-04 Other occasions (housewarming, baby shower, birthday)
- [ ] P3-05 Partner accounts for photographers and invitation designers
- [ ] P3-06 Paid plan switch (₹499 Family, ₹1,999 a month Partner; prices are guesses to test). Free plan gets a small photo limit; paid plans get more storage
- [ ] P3-07 Download the whole album as a zip, and keep the page live after the wedding as a memory page

**Phase 4: manage the whole wedding (weeks 9 to 14).** Test: one family runs its full budget here and one partner manages two weddings.

- [ ] P4-01 Budget planner by head, planned against actual
- [ ] P4-02 Expense log: vendor, which side paid, advance, balance due, bill photo
- [ ] P4-03 Calculations: catering from per-plate rate times confirmed guests, balance per vendor, each side's share
- [ ] P4-04 Payment due reminders
- [ ] P4-05 Checklist and timeline with owners; tasks stored as days from the wedding so they move with the date (starter list in `docs/wedding-timeline.md`)
- [ ] P4-06 Vendor list per wedding
- [ ] P4-07 Guest list import and grouping
- [ ] P4-08 Partner workspace for several weddings
- [ ] P4-09 Photo delivery link on the wedding page
- [ ] P4-10 Public partner directory (last, and one city only)

## 12. Parking lot

Ideas that are not in any phase yet. Add here instead of building.

- Payment gateway with automatic confirmation (needs identity checks per family)
- WhatsApp Business API messages sent by the product
- More invitation templates
- Custom domains
- Phone OTP login as a second sign-in option (needs an SMS provider)
- Save the Date page (same template, fewer sections), from `docs/reference-digital-yes.md`
- Table seating with auto-assign (after P4-07)
- Wedding-day mode and printable day binder
- Weather forecast on the wedding-day screen
- Offline use for the family dashboard beyond counter mode

## 13. Open questions

- [ ] Whose wedding is the first test?
- [ ] In your community, does Shagun go to the couple or to the parents? Sets the default side.
- [ ] Final product name and domain
- [ ] Before charging anyone: check payment rules and gift-tax treatment with a CA

## 14. Decisions so far

| Date | Decision |
| --- | --- |
| 15 Nov 2026 | Side project, India only, weddings first |
| 15 Nov 2026 | Web app opened from WhatsApp; no native app |
| 15 Nov 2026 | Direct UPI to the family; no gateway, no money held |
| 15 Nov 2026 | No targets or progress bars |
| 15 Nov 2026 | Core (phases 1 to 3) before wedding management (phase 4) |
| 19 Nov 2026 | Family login is Google sign-in first; phone OTP moves to the parking lot | No SMS provider needed to start; the API only checks a Supabase token either way |
| 18 Nov 2026 | Docker for web and api (dev and prod targets, compose for local); Supabase stays on its CLI, not in compose |
| 18 Nov 2026 | Studied The Digital Yes for features only; notes in `docs/reference-digital-yes.md`. Small additions to existing tasks; the rest in the parking lot |
