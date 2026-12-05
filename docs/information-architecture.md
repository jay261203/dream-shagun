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

| Group | Page | Address |
|---|---|---|
| Home | Invitations (list, create) | `/dashboard`, `/create` |
| Home | Guests across all invitations | `/guests`, `/guests/guestbook` |
| Overview | Overview of one invitation | `/invitations/[id]` |
| Invitation | Couple and story, Our journey, Events, Sections, Look and music, Gifts and wishes | `/editor/[id]/{story,journey,events,sections,look,wishes}` |
| Guests | Replies, Guestbook, Catering, Gift register (for this invitation) | `/guests?invitation=[id]`, `/guests/{guestbook,catering,gifts}?invitation=[id]` |
| Share | Publish and share | `/editor/[id]/publish` |

Public: home, Templates, Template detail (try it), Features, the guest invitation `/w/[slug]` and its gift page.

Not built yet (kept out of the navigation until they exist): guest list with groups and import (DS-43), photos/album,
settings, reminders and messaging, check-in.

## Layout

- One sidebar per invitation, in four groups: Overview, Invitation, Guests (with counts for Replies and Guestbook),
  Share. The tab row is gone; its pages are plain sidebar items. On phones the sidebar is one line ("Meera and Dev ·
  Guestbook") that opens the same list.
- Guests pages opened for one invitation render inside that invitation's workspace. The top bar's Guests item is the
  view across all invitations, and is only highlighted there; inside an invitation, Invitations is highlighted.
- The all-invitations chips carry the date so two invitations for the same couple can be told apart.
- While a page loads, a placeholder draws the same sidebar at once (the invitation id and the address are enough to
  draw its links and mark the current page), so the navigation never disappears.
