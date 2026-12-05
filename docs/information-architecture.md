# Pages and navigation (5 Dec 2026)

Why: the Manage (editor) and Guestbook pages were hard to move between. The editor stacked three layers of navigation
(top bar, a sidebar, a row of tabs that was cut off on small screens), the Guests area had no way back into the
invitation it belonged to, and every page change replaced the whole screen with a "Loading..." line, so the sidebar
vanished and came back.

## What comparable products do (from their public pages; no logged-in walkthroughs, so the exact tab names are not verified)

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

## Page list (signed in)

After sign-in the host lands on the dashboard (the default when no `next` is given; the try-it flow asks for `/create`).
The dashboard is the only place outside an invitation. The top bar has the name (back to the dashboard), Create
invitation and Sign out, and nothing else.

| Where | Page | Address |
|---|---|---|
| Dashboard | Your invitations: each row has Manage and Guests; Create invitation | `/dashboard`, `/create` |
| Manage (one invitation) | Overview | `/invitations/[id]` |
| Manage | Couple and story, Our journey, Events, Sections, Look and music, Gifts and wishes | `/editor/[id]/{story,journey,events,sections,look,wishes}` |
| Manage | Publish and share, Settings (link and publish state, reply deadline, delete invitation) | `/editor/[id]/{publish,settings}` |
| Guests (same invitation) | Guest list, Replies, Guestbook, Catering, Gift register | `/guests/list?invitation=[id]`, `/guests?invitation=[id]`, `/guests/{guestbook,catering,gifts}?invitation=[id]` |

Public: home, Templates, Template detail (try it), Features, Help, About, Contact, Privacy, Terms (the last four are in the footer; Help is in the top bar), the guest invitation `/w/[slug]` and its gift page.

There is no view of guests across invitations: `/guests` without an invitation goes straight to the only invitation's
guests, or to the dashboard to choose one. (Replies and Guestbook across invitations were dropped on 5 Dec 2026; a
caterer, a gift register and a guest list all belong to one celebration.)

Not built yet (kept out of the navigation until they exist): photos/album, automatic reminders and messaging, check-in,
groups with per-event invitation lists.

## Layout

- One sidebar per invitation with a switch at the top: **Manage** | **Guests**. Manage lists Overview, Invitation
  (six pages) and Share. Guests lists Replies and Guestbook (with counts), Catering and Gift register. The tab row is
  gone. On phones the switch stays and the list is one line ("Meera and Dev · Guestbook") that opens the list.
- While a page loads, a placeholder draws the same sidebar at once (the invitation id and the address are enough to
  draw its links and mark the current page), so the navigation never disappears.
