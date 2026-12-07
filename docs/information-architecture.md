# Pages, navigation and layout (updated 7 Dec 2026)

One reference for how every page works, how you get to it and how it is laid out. Code lives in `web/`; the sidebar is
`components/workspace-nav.tsx`, the shell `components/workspace.tsx`, the placeholder `components/workspace-skeleton.tsx`.

## 1. The three areas

| Area | Who | Chrome (what surrounds the page) |
|---|---|---|
| **Public site** | anyone | Marketing header (name, Templates, Features, Help, Sign in, Create invitation) and a footer (Explore, Account, About, Contact, Privacy, Terms, photo credits). |
| **Host app** | signed-in hosts | A slim top bar: the name (goes to the dashboard; only the logo mark on phones), **Templates** (the public gallery, so a signed-in host can still browse and try designs), **Create invitation** (**+ New** on phones) and **Sign out**. Nothing else. |
| **Guest invitation** | anyone with the link | No site chrome. The invitation is the page (`/w/[slug]`), built from a template. |

After sign-in the host always lands on the **dashboard** (the default when no `next` is given; the try-it flow asks for
`/create`). Outside an invitation, the dashboard is the only host page.

## 2. The invitation workspace (one invitation)

Opening an invitation from the dashboard shows the **workspace**: a sidebar on the left (on desktop) and the page on the
right. Everything about one invitation lives inside it, in two parts chosen with a switch at the top of the sidebar:

```
 ← All invitations                 (back to the dashboard)
 ┌ Meera and Dev · 13 Feb 2027 · Published ┐   (name card)
 [ Manage | Guests ]                          (the switch)
 Manage:  Overview
          INVITATION  Details & story, Our story, Events, Sections, Design & music
          SHARE       Publish & share, Gift settings, Settings
 Guests:  Guest list (count), Replies (count), Guestbook (count), Catering, Gift register (only when gifts are on or it has records)
```

- The switch is two links; the current part is marked. The current page is highlighted and has `aria-current="page"`.
- **Phones:** the switch stays on top, and the page list collapses to one line ("Meera and Dev · Guestbook") that opens the list.
- **While a page loads**, a placeholder (`workspace-skeleton`) draws the same sidebar at once from the address, so the
  navigation never disappears between pages. React keeps the hidden placeholder in the page, so tests must use `:visible`.
- Editing pages (Manage, except Overview, Publish, Settings) also show a **live phone preview** beside the form.
- There is **no guests view across invitations**. `/guests` without a valid `?invitation=` goes straight to the only
  invitation's guests, or to the dashboard to choose one.

## 3. Page by page

### Public

| Page | Address | What it does | Layout |
|---|---|---|---|
| Home | `/` | Says what the product is. The hero shows Sealed With Love as a silent looping picture of the real opening (`hero-sealed-with-love.webp`, made by `scripts/make-hero-clip.mjs`): no buttons, no Skip link, no sound; people who ask for reduced motion see the still cover. Sample replies are labelled as sample. Then three designs, personalise, features, FAQ. | Full-width sections, 40-80 px vertical rhythm, one h1, hero then design grid then features then close. |
| Templates | `/templates` | The five designs. Each card: cover (with an "Opens with ..." badge where the design has an opening), name, style and language, colour radios (the picture follows the colour where one exists), **Preview** (the real invitation with sample names, no music) and **Personalize**. No occasion filter while only weddings exist. | Uniform cards, rows start at the left. |
| Try a template | `/templates/[id]` | Type your names and see that design with them; then sign in to keep it (`/login?next=/create`). | Form beside a live preview; a strip of the other designs underneath. |
| Features | `/features` | Four things the product really does, with real screenshots. | Alternating text/picture sections. |
| Help | `/help` | Hosts' steps, a guest's steps, common questions. | One readable column (68ch) with jump links. |
| About, Contact, Privacy, Terms | `/about` `/contact` `/privacy` `/terms` | Plain pages. Contact shows an address only if `NEXT_PUBLIC_CONTACT_EMAIL` is set. Privacy and Terms are drafts needing review. | Same single column (`components/doc-page.tsx`). |
| Sign in | `/login` | Google only (the one method built). `?next=/create` shows "Sign in to save your invitation" with the draft (design, names, date); otherwise "Sign in to {brand}". `next` must be a path on this site (`lib/safe-next.ts`), else the dashboard. | Minimal: logo and one card, no site header or footer. |

### Host app (all need sign-in; a stranger sees "not found")

| Page | Address | What it does | Layout |
|---|---|---|---|
| Dashboard | `/dashboard` | Lists your invitations (filters: All, Published, Drafts, Past). Each row: design artwork, names, occasion and date, status, real reply count; **Manage** (published) or **Continue editing** (draft) as the one primary action; **Guests**; **View** (published) or **Publish** (draft). Create invitation is in the top bar (the page offers it as a button only when there is nothing yet). | Centred column, rows as cards. No sidebar. |
| Create | `/create` | With a draft from the try-it page: shows it and one **Create invitation** button (Change to edit). Without one: pick a design, names, date. No link, side or gift questions (the link is made from the names, the creator is on the bride's side). Ends in the editor (`/editor/[id]/story`). | Single narrow column. |
| Overview | `/invitations/[id]` | Names, date and status; four counts; events with who is coming; **Next steps** (names and date, an event, publish, add guests, send the link) with each step a link; your link with Copy; a Guests summary. Buttons: View invitation, Share invitation (Publish while draft). | Stat tiles on top, then a two-thirds events card and a one-third column. |
| Details & story | `/editor/[id]/story` | Names, date, story text. | Form + live preview. |
| Our story | `/editor/[id]/journey` | The couple's moments with a photo each (up to 12), reorder, edit, delete. | Form + live preview. |
| Events | `/editor/[id]/events` | Each function: name, time, place, map link, dress code, note; reorder. | Form + live preview. |
| Sections | `/editor/[id]/sections` | Switch parts of the invitation on or off (cover is always on). | Form + live preview. |
| Design & music | `/editor/[id]/look` | Colours, fonts, opening, background effect, motion strength, music on/off. | Form + live preview. |
| Gift settings | `/editor/[id]/wishes` | Gifts are off for new invitations; turn on a small gift link or private UPI here, plus the families' wishes. | Form + live preview. |
| Publish & share | `/editor/[id]/publish` | Checklist of what is missing; **link address** (editable only while a draft); publish or take offline; the link, QR code and a ready WhatsApp message. | Single column of cards. |
| Settings | `/editor/[id]/settings` | The link and its state; **reply deadline** (set or clear); **delete invitation** (owner only, type the names). | Three stacked cards, the last with a red border. |
| Guest list | `/guests/list?invitation=` | The people you invite. **Add people** opens a panel (one by one, or paste lines `Name, phone, family`). Four counts: on the list, matched replies, awaiting, unmatched replies. A reply is matched to a person only when the host confirmed it, or exactly one person and one reply share a phone or a name; shared names are never merged. **Replies to review** lists unmatched replies: *This is {person}* or *Add to my list*. **Remind on WhatsApp** for awaiting people. | Counts, add panel, review, list. |
| Replies | `/guests?invitation=` | Every reply per event, with food and allergies; filter by event and answer; copy as a table. | Counts, search and chips, rows. |
| Guestbook | `/guests/guestbook?invitation=` | Messages guests left. | Count line, message cards. |
| Catering | `/guests/catering?invitation=` | Numbers per event to hand a caterer. | Table per event. |
| Gift register | `/guests/gifts?invitation=` | Gifts guests recorded; mark received. | Summary and rows. |

Every Guests page resolves its invitation the same way (`lib/resolve-invitation.ts`): a valid `?invitation=` the person belongs to; otherwise, if they have exactly one invitation, the same page for it; otherwise the dashboard. Nothing falls back to "the first invitation".

### Guest invitation

| Page | Address | What it does |
|---|---|---|
| Invitation | `/w/[slug]` | The published design. Guests reply per event, leave a message, add to calendar. Draft links show "not found". |
| Gift page | `/w/[slug]/gift` | UPI link or details when gifts are on. |
| Preview | `/preview/[id]` (and the editor's phone pane) | The draft as the host sees it; not public. |

## 4. Layout rules

- Marketing pages: max width 1280 px, side padding 20/32/48 px, sections 40/56/80 px, headings in the display face.
- Host app: workspace max width 1440 px; sidebar fixed at about 240 px; page content fills the rest. Cards are white on
  the cream ground with a 1 px line; one primary (dark green) button per card; the quiet button is white with a line.
- Touch targets are at least 44 px high. Phones show one column and never scroll sideways (checked at 390 px).
- Status uses a pill (Published green, Draft or Not replied grey/amber), never colour alone.
- Every page has one h1. In the workspace the h1 is the page name; the invitation name is in the sidebar card.

## 5. How a page is built (for the next page you add)

1. Add the route under `app/(app)/...` and wrap its async content in `Suspense` with `<WorkspaceSkeleton />` as the fallback.
2. Add a key and a link in `workspaceGroups` and `activeKeyFromPath` (`components/workspace-nav.tsx`); guests pages use `?invitation=<id>`.
3. Wrap the content in `WorkspaceShell` (Manage pages, `EditorShell` for pages with the preview) or `GuestsShell` (Guests pages).
4. Read data with the signed-in client (row-level security limits it to this invitation's hosts); write through a
   `/api/weddings/[id]/...` route that forwards to FastAPI, which checks membership.
5. Add the page to `scripts` navigation checks (`navtest`) and to this file.

## 6. What comparable products do (from their public pages; no logged-in walkthroughs, so the exact tab names are not verified)

- Joy (withjoy.com): one dashboard per event; hosts can remove a section from the dashboard and it disappears from the
  website too. The guest list manager is connected to the website, invitations, RSVPs and registry, and RSVP status
  updates on the list as guests reply. The guestbook (messages and photos) is a feature of the same event.
- Zola: the guest list tool is split into chronological parts (your guest list, a link guests use to add their own
  address, your events) with a separate "Track RSVPs" area. Budget, checklist and seating sit beside the website in one
  planner.
- Paperless Post (Paperless Pro): a Tracking page per event holds guest status, and "Messages & Reminders" sits on its
  left side; you return to it from the home page.
- Greenvelope: messaging is composed from the event dashboard and can go to all guests or be filtered by reply status.
- RSVPify: one dashboard that tabulates replies, custom-question breakdowns and meal preferences.

Common shape: pick an event, then one navigation scoped to that event, grouped into what you build, who is coming and
how you send it. Guest data belongs to the event, not to a separate place.


## 7. Not built yet / known gaps

Photos/album, automatic reminders and messaging (reminders today open the host's own WhatsApp), check-in, groups with
per-event invitation lists, team members (helpers) management, billing and pricing pages.

- Personal guest tokens (a private link per guest) do not exist, so matching relies on phone, name and the host's confirmation. Guest edit codes are separate and unchanged.
- Only Google sign-in is built. Occasion selection is not shown because only weddings exist.

## Accessibility checks (7 Dec 2026)

Run with axe-core (WCAG 2 A and AA, plus best practice) in Chromium at 1280 and 390 px over the public pages, every host-app page for one invitation, and each of the five designs in every colour, closed and opened. Found and fixed: guest invitations had no `main` landmark (`render.ts` now wraps the body in one), one caption in Sealed With Love was below 4.5:1 contrast (`--color-muted` darkened), and the gallery skipped a heading level (`DesignCard` takes a `headingLevel`). Keyboard focus was checked on the home page, gallery, sign-in, dashboard, overview, guest list and settings; with "reduce motion" on, the three animated openings finish at once and nothing loops. Not covered: screen-reader listening, WhatsApp in-app browsers, real phones.
