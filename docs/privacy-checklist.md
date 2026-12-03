# Privacy checklist (DS-28)

Produced by `node scripts/privacy-probe.mjs` against the local stack. 84 of 84 checks passed.
Run it again after any change to database rules, API routes or pages, and against the hosted stack before the first real family uses it.

## Findings and fixes

1. **Fixed (3 Dec 2026): any signed-in person could read the UPI ID and payee name of every published wedding**, even with gifts off, by asking the database for those columns. Cause: the signed-in role was granted every column of `weddings`, and the row rule shows published rows to any signed-in person. Fix: migration `20261203000001_private_money_columns.sql` limits signed-in people to the guest columns and gives the family a function, `my_gift_sides`, that checks membership; the gifts-and-wishes editor reads through it. Covered by 4 new database tests and by this probe.
2. No other leak found. The probe's first run also failed on its own mistakes (guest-note and message bodies the API rightly refused as invalid, and a marker name that exists in another host's test data); those are fixed in the probe, not in the product.
3. Known, accepted: a published invitation's link name proves it exists (a wrong edit code says "Reply not found", a missing link "Invitation not found"). A published link is public anyway; drafts look exactly like missing links. The gift page shows the UPI link to guests when gifts are not off, by design (docs/decisions.md, 24 Nov 2026).
4. Known, tracked as DS-42: a signed-in stranger who opens another invitation's editor URL gets the "not found" page with HTTP status 200 (streamed pages). No data is in it.

## Database

| Check | Who | Result | Expected |
| --- | --- | --- | --- |
| guests of the published invitation | nobody signed in | Refused or correct: 401, refused | no rows or refused |
| guestbook of the published invitation | nobody signed in | Refused or correct: 401, refused | no rows or refused |
| gifts and amounts (blessings) of the published invitation | nobody signed in | Refused or correct: 401, refused | no rows or refused |
| family members of the published invitation | nobody signed in | Refused or correct: 401, refused | no rows or refused |
| replies (rsvps) of the published invitation | nobody signed in | Refused or correct: 401, 0 of its replies visible | none of its replies |
| UPI ids and payee names of the published invitation (select=by name) | nobody signed in | Refused or correct: 401, none returned | no UPI id or payee name |
| UPI ids and payee names of the published invitation (select=*) | nobody signed in | Refused or correct: 401, none returned | no UPI id or payee name |
| guests of the published invitation | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| guestbook of the published invitation | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| gifts and amounts (blessings) of the published invitation | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| family members of the published invitation | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| replies (rsvps) of the published invitation | another invitation's host | Refused or correct: 200, 0 of its replies visible | none of its replies |
| UPI ids and payee names of the published invitation (select=by name) | another invitation's host | Refused or correct: 403, none returned | no UPI id or payee name |
| UPI ids and payee names of the published invitation (select=*) | another invitation's host | Refused or correct: 403, none returned | no UPI id or payee name |
| guests of the published invitation | its own family | Refused or correct: 200, 13 rows | readable |
| UPI id of the published invitation (through my_gift_sides) | its own family | Refused or correct: 200 | readable |
| UPI id of the published invitation (through my_gift_sides) | nobody signed in | Refused or correct: 401, refused | refused or nothing |
| UPI id of the published invitation (through my_gift_sides) | another invitation's host | Refused or correct: 200, 0 rows | refused or nothing |
| guests of the draft invitation (gifts off) | nobody signed in | Refused or correct: 401, refused | no rows or refused |
| guestbook of the draft invitation (gifts off) | nobody signed in | Refused or correct: 401, refused | no rows or refused |
| gifts and amounts (blessings) of the draft invitation (gifts off) | nobody signed in | Refused or correct: 401, refused | no rows or refused |
| family members of the draft invitation (gifts off) | nobody signed in | Refused or correct: 401, refused | no rows or refused |
| replies (rsvps) of the draft invitation (gifts off) | nobody signed in | Refused or correct: 401, 0 of its replies visible | none of its replies |
| UPI ids and payee names of the draft invitation (gifts off) (select=by name) | nobody signed in | Refused or correct: 401, none returned | no UPI id or payee name |
| UPI ids and payee names of the draft invitation (gifts off) (select=*) | nobody signed in | Refused or correct: 401, none returned | no UPI id or payee name |
| the draft invitation itself | nobody signed in | Refused or correct: 200, 0 rows | not visible |
| events of the draft invitation | nobody signed in | Refused or correct: 200, 0 rows | no rows or refused |
| moments of the draft invitation | nobody signed in | Refused or correct: 200, 0 rows | no rows or refused |
| wishes of the draft invitation | nobody signed in | Refused or correct: 200, 0 rows | no rows or refused |
| guests of the draft invitation (gifts off) | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| guestbook of the draft invitation (gifts off) | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| gifts and amounts (blessings) of the draft invitation (gifts off) | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| family members of the draft invitation (gifts off) | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| replies (rsvps) of the draft invitation (gifts off) | another invitation's host | Refused or correct: 200, 0 of its replies visible | none of its replies |
| UPI ids and payee names of the draft invitation (gifts off) (select=by name) | another invitation's host | Refused or correct: 403, none returned | no UPI id or payee name |
| UPI ids and payee names of the draft invitation (gifts off) (select=*) | another invitation's host | Refused or correct: 403, none returned | no UPI id or payee name |
| the draft invitation itself | another invitation's host | Refused or correct: 200, 0 rows | not visible |
| events of the draft invitation | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| moments of the draft invitation | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| wishes of the draft invitation | another invitation's host | Refused or correct: 200, 0 rows | no rows or refused |
| guests of the draft invitation (gifts off) | its own family | Refused or correct: 200, 1 rows | readable |
| UPI id of the draft invitation (gifts off) (through my_gift_sides) | its own family | Refused or correct: 200 | readable |
| UPI id of the draft invitation (gifts off) (through my_gift_sides) | nobody signed in | Refused or correct: 401, refused | refused or nothing |
| UPI id of the draft invitation (gifts off) (through my_gift_sides) | another invitation's host | Refused or correct: 200, 0 rows | refused or nothing |
| published invitation's names and slug | nobody signed in | Refused or correct: 200, 1 rows | readable |
| insert, update and delete on all nine tables | nobody signed in | Refused or correct: 27 of 27 refused | all refused |
| insert, update and delete on all nine tables | another invitation's host | Refused or correct: 27 of 27 refused | all refused |
| insert, update and delete on all nine tables | its own family | Refused or correct: 27 of 27 refused | all refused |
| create_wedding called directly (it is for the API only) | nobody signed in | Refused or correct: 404 | refused |
| create_wedding called directly (it is for the API only) | another invitation's host | Refused or correct: 404 | refused |
| create_wedding called directly (it is for the API only) | its own family | Refused or correct: 404 | refused |

## Photo bucket

| Check | Who | Result | Expected |
| --- | --- | --- | --- |
| uploading straight to the bucket (uploads go through the API) | nobody signed in | Refused or correct: 400 | refused |
| uploading straight to the bucket (uploads go through the API) | another invitation's host | Refused or correct: 400 | refused |
| uploading straight to the bucket (uploads go through the API) | its own family | Refused or correct: 400 | refused |
| listing every photo in the bucket | nobody signed in | Refused or correct: 200, 0 listed | refused or empty |

## Api

| Check | Who | Result | Expected |
| --- | --- | --- | --- |
| all 22 host routes | nobody signed in | Refused or correct: 22 of 22 gave 401 | 401 each |
| all 19 routes of the published invitation | another invitation's host | Refused or correct: 19 of 19 refused | refused each |
| the invitation's existence is not revealed | another invitation's host | Refused or correct: 404 vs 404 | same answer as a missing one |
| all 19 routes of the draft invitation | another invitation's host | Refused or correct: 19 of 19 refused | refused each |
| the invitation's existence is not revealed | another invitation's host | Refused or correct: 404 vs 404 | same answer as a missing one |
| gift page data of a draft invitation with gifts off | nobody signed in | Refused or correct: 404 | not found |
| gift page data of a published invitation | nobody signed in | Refused or correct: 200, mode,sides | pay links only, no amounts, notes or guest names |
| replying to a draft invitation | nobody signed in | Refused or correct: 404 | not found |
| leaving a message on a draft invitation | nobody signed in | Refused or correct: 404 | not found |
| sending a gift note to a draft invitation | nobody signed in | Refused or correct: 404 | not found |
| reading a reply with a wrong edit code | nobody signed in | Refused or correct: 404 | not found |
| a draft invitation looks exactly like a link that does not exist | nobody signed in | Refused or correct: 404 {"detail":"Invitation not found"} vs 404 {"detail":"Invitation not found"} | same answer |

## Web pages

| Check | Who | Result | Expected |
| --- | --- | --- | --- |
| 10 workspace, editor and guests pages of the published invitation | nobody signed in | Refused or correct: 10 of 10 sent to login, no private data | none of its private data in the page |
| 10 workspace, editor and guests pages of the published invitation | another invitation's host | Refused or correct: no private data in any page | none of its private data in the page |
| the published invitation's editor preview | nobody signed in | Refused or correct: 401 | refused |
| the published invitation's editor preview | another invitation's host | Refused or correct: 200 | refused |
| the editor preview | its own family | Refused or correct: 200 | opens |
| 10 workspace, editor and guests pages of the draft invitation | nobody signed in | Refused or correct: 10 of 10 sent to login, no private data | none of its private data in the page |
| 10 workspace, editor and guests pages of the draft invitation | another invitation's host | Refused or correct: no private data in any page | none of its private data in the page |
| the draft invitation's editor preview | nobody signed in | Refused or correct: 401 | refused |
| the draft invitation's editor preview | another invitation's host | Refused or correct: 404 | refused |
| the editor preview | its own family | Refused or correct: 200 | opens |
| the public page of a draft invitation | nobody signed in | Refused or correct: 404 | not found |
| the gift page of a draft invitation with gifts off | nobody signed in | Refused or correct: 404 | not found |
| the public page of a published invitation shows no guest, reply, amount or family data | nobody signed in | Refused or correct: 200 | invitation only |
| publish through the web app's own route (published invitation) | nobody signed in / another host | Refused or correct: 401 / 404 | refused |
| unpublish through the web app's own route (published invitation) | nobody signed in / another host | Refused or correct: 401 / 404 | refused |
| publish through the web app's own route (draft invitation) | nobody signed in / another host | Refused or correct: 401 / 404 | refused |
| unpublish through the web app's own route (draft invitation) | nobody signed in / another host | Refused or correct: 401 / 404 | refused |
