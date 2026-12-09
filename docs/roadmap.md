# Roadmap (9 Dec 2026)

What gets built, in what order, and why. Jira is the tracker (project DS); this file is the reasoning. The order is a recommendation, not a promise: what goes wrong at the first real wedding (DS-30) should change it. No dates or estimates are given because none have been measured yet.

Related: [system-design.md](system-design.md) (weak spots and fixes), [competitors.md](competitors.md) (what others offer), [deployment.md](deployment.md) (hosting steps), PROJECT.md (rules and decisions).

## Stage 0: Release 1, then the first real wedding (epic DS-46)

Goal: a family can send the link, guests reply, and nothing is lost.

| Step | Ticket | State (9 Dec) |
| --- | --- | --- |
| Replies saved whole, no duplicates | DS-48 | Built, not deployed |
| Fair limits, address cannot be faked | DS-49 | Built, not deployed |
| Uploads do not stall the API, time limits | DS-50 | Built, not deployed |
| Staging deploy and two-phone test | DS-29 | Waiting for the owner's accounts |
| Finish the real-phone checks | DS-21, DS-23, DS-24, DS-27, DS-44 | Open |
| Error alerts, uptime checks, tested backup | DS-51 | After DS-29 |
| Final deployment | DS-52 | After all of the above |
| First real wedding, write down what went wrong | DS-30 | After DS-52 |

Owner decisions that block DS-52: final name and domain, privacy and terms review, artwork licence, a real contact email, always-on hosting and paid database.

## Stage 1: what the first wedding teaches

Fix what went wrong first. Likely small items already known: changes reaching guests at once (DS-53) and the editor status code (DS-42).

## Stage 2: replies that fit each guest (epic DS-47)

The biggest gap against competitors, and one chain of work:

1. DS-43 personal links: the host adds guests, each gets a link, replies arrive pre-filled
2. DS-58 choose which events each guest sees (needs 1)
3. DS-56 spreadsheet download for replies and gifts
4. DS-41 text in more languages (unlocks the regional designs)

## Stage 3: look and content

1. DS-69 template checklist and licence record, before any new design
2. DS-70 Gujarati design first: the first wedding is a Gujarati family
3. DS-59 photo gallery, DS-75 modern minimal design (they suit each other)
4. DS-55 travel and common questions, DS-60 save-the-date, DS-61 picture and card download
5. DS-73 Sikh, DS-71 South Indian, DS-72 Bengali, DS-74 Christian designs, in the order hosts ask for them

Each design needs a language check by someone who reads the script, and font and artwork licences (DS-69).

## Stage 4: other occasions and charging

1. DS-36 occasion types, then DS-38 designs for birthdays, baby showers, anniversaries and corporate events
2. DS-39 time zone for each invitation, DS-40 gifts beyond UPI
3. DS-66 paid plans, after an accountant has checked payment and tax rules; DS-65 custom address follows it
4. DS-54 shared photo album, then DS-84 voice and video blessings (they share one safe upload path)
5. DS-86 separate staging and production

## Stage 5: the day itself

DS-82 counter mode, DS-83 printable QR stand, DS-63 check-in, DS-57 thank-you notes, DS-85 gift memory.

## Stage 6: only if families ask

Wedding management (epic DS-68): budget, expenses, checklist, vendors, partner workspace, directory. Also DS-62 video invitation, DS-64 seating and rooms, DS-87 platform scale-up (only when measurements show a need).

## Rules that keep this honest

- One stage at a time. A later stage starts when the earlier stage's test passes (PROJECT.md, rule 7).
- Anything that holds personal data (guest lists, uploads, voice) gets a privacy check and a database test before release.
- Money rules stay: the product never holds money, no targets or totals shown to guests, amounts are private.
- New ideas go to the Jira backlog or the parking lot in PROJECT.md, not into the stage that is running.

## Ideas not in Jira yet

Phone-number sign-in (needs an SMS provider), messages sent by the product through the WhatsApp Business service, a weather forecast on the day, a printable day binder, offline use beyond counter mode. Add a ticket when one becomes real.
