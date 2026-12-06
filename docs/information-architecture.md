# Pages, navigation and layout (updated 6 Dec 2026)

One reference for how every page works, how you get to it and how it is laid out. Code lives in `web/`; the sidebar is
`components/workspace-nav.tsx`, the shell `components/workspace.tsx`, the placeholder `components/workspace-skeleton.tsx`.

## 1. The three areas

| Area | Who | Chrome (what surrounds the page) |
|---|---|---|
| **Public site** | anyone | Marketing header (name, Templates, Features, Help, Sign in, Create invitation) and a footer (Explore, Account, About, Contact, Privacy, Terms, photo credits). |
| **Host app** | signed-in hosts | A slim top bar: the name (goes to the dashboard), **Create invitation** (**+ New** on phones) and **Sign out**. Nothing else. |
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
          INVITATION  Couple and story, Our journey, Events, Sections, Look and music, Gifts and wishes
          SHARE       Publish and share, Settings
 Guests:  Guest list, Replies (count), Guestbook (count), Catering, Gift register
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
| Home | `/` | Says what the product is, shows the five designs and the main action. | Full-width sections, 40-80 px vertical rhythm, one h1, hero then design grid then features then close. |
| Templates | `/templates` | The five designs (Marigold, Noor, Sealed With Love, The Grand Reveal, The Royal Entrance). Each card: cover, name, style, chips, colours, **Try it**. | Uniform cards in a wrapping row, the last row centred. |
| Try a template | `/templates/[id]` | Type your names and see that design with them; then sign in to keep it (`/login?next=/create`). | Form beside a live preview; a strip of the other designs underneath. |
| Features | `/features` | Four things the product really does, with real screenshots. | Alternating text/picture sections. |
| Help | `/help` | Hosts' steps, a guest's steps, common questions. | One readable column (68ch) with jump links. |
| About, Contact, Privacy, Terms | `/about` `/contact` `/privacy` `/terms` | Plain pages. Contact shows an address only if `NEXT_PUBLIC_CONTACT_EMAIL` is set. Privacy and Terms are drafts needing review. | Same single column (`components/doc-page.tsx`). |
| Sign in | `/login` | Google or email sign-in. Goes to `next`, else the dashboard. | Centred card. |

### Host app (all need sign-in; a stranger sees "not found")

| Page | Address | What it does | Layout |
|---|---|---|---|
| Dashboard | `/dashboard` | Lists your invitations (filters: All, Published, Drafts, Past). Each row: colour tile, names, date, status, reply count, **Manage** and **Guests**. **Create invitation** at the top. | Centred column, rows as cards. No sidebar. |
| Create | `/create` | Starts an invitation: names, date, link name, design. Ends in the workspace. | Centred form. |
| Overview | `/invitations/[id]` | Names, date and status; four counts; events with who is coming; **Next steps** (names and date, an event, publish, add guests, send the link) with each step a link; your link with Copy; a Guests summary. Buttons: View invitation, Share invitation (Publish while draft). | Stat tiles on top, then a two-thirds events card and a one-third column. |
| Couple and story | `/editor/[id]/story` | Names, date, story text. | Form + live preview. |
| Our journey | `/editor/[id]/journey` | The couple's moments with a photo each (up to 12), reorder, edit, delete. | Form + live preview. |
| Events | `/editor/[id]/events` | Each function: name, time, place, map link, dress code, note; reorder. | Form + live preview. |
| Sections | `/editor/[id]/sections` | Switch parts of the invitation on or off (cover is always on). | Form + live preview. |
| Look and music | `/editor/[id]/look` | Colours, fonts, opening, background effect, motion strength, music on/off. | Form + live preview. |
| Gifts and wishes | `/editor/[id]/wishes` | Gift mode (off, small link, private UPI), the families' wishes. | Form + live preview. |
| Publish and share | `/editor/[id]/publish` | Checklist of what is missing; publish or take offline; the link, QR code and a ready WhatsApp message. | Single column of cards. |
| Settings | `/editor/[id]/settings` | The link and its state; **reply deadline** (set or clear); **delete invitation** (owner only, type the names). | Three stacked cards, the last with a red border. |
| Guest list | `/guests/list?invitation=` | The people you invite. Add one by one or paste lines (`Name, phone, family`). Replied / Not replied (matched by phone, else name). **Remind on WhatsApp**. Search and filter. | Three counts, add form, list of rows. |
| Replies | `/guests?invitation=` | Every reply per event, with food and allergies; filter by event and answer; copy as a table. | Counts, search and chips, rows. |
| Guestbook | `/guests/guestbook?invitation=` | Messages guests left. | Count line, message cards. |
| Catering | `/guests/catering?invitation=` | Numbers per event to hand a caterer. | Table per event. |
| Gift register | `/guests/gifts?invitation=` | Gifts guests recorded; mark received. | Summary and rows. |

Catering and Gift register still fall back to the first invitation when no `?invitation=` is given (they do not redirect).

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


## 7. Not built yet

Photos/album, automatic reminders and messaging (reminders today open the host's own WhatsApp), check-in, groups with
per-event invitation lists, team members (helpers) management, billing and pricing pages.
