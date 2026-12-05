# Template sources

The wedding templates other than Marigold are built from a shared base plus a small design folder each.

- `base.css`, `base.sections.html`, `base.effects.js`: what every template shares: buttons, events and timeline, the reply form, the guestbook, the gift page, the share button, the countdown, scroll reveal, the music button. Shapes come from `--r-*` variables a design sets.
- `designs/<id>/cover.html`: the cover (it keeps the hooks `data-cover`, `data-open`, `.cover__inside`, `.cover__front` and the music button).
- `designs/<id>/design.css`: the look, loaded after the base so it can override it.
- `designs/<id>/manifest.json`: name, tradition, colours (each with the eight `--color-*` variables; three for a drawn design, one for a design built on fixed photographic artwork) and fonts.

After any change run `node scripts/build-templates.mjs`; it writes `templates/<id>/`, which is what the app loads and what is committed. A test (`web/lib/templates/designs.test.ts`) fails if a built folder is behind its sources.

To add a design: copy a folder in `designs/`, change the id everywhere, build, then make its pictures with `ONLY=<id> node scripts/make-previews.mjs` (the app must be running) and check it in a browser at 390 px.

Designs use no photographs or music of their own (art is drawn in SVG and CSS), so they need no licence credit; a host's own cover photograph and music still work.

## The motion engine (`base.effects.js`)

Trusted code of ours, served from our own origin; templates never ship scripts. A template marks elements and styles the states; the engine moves between them.

| Primitive | Mark it with | Notes |
| --- | --- | --- |
| Opening (envelope, curtains, doors) | `.cover[data-cover][data-opening-ms]`, `[data-open]` on the button | Adds `is-opening` (the CSS runs its timeline), then `is-open` after `data-opening-ms`. `no-motion` makes it instant. Opening stays under about 2 s |
| Skip | `<a href="#details" data-skip>` | Also Escape. Works without JavaScript as a plain jump |
| Returning guests | automatic | The opening is remembered per invitation in `localStorage`; a returning guest starts open and gets a "Watch the opening again" button (`[data-replay]`). Our own preview frames never remember, so the editor always shows the opening |
| Section reveal | `[data-reveal]` | Only hidden once the script has switched it on |
| SVG border drawing | `[data-draw]` on a `<path>`/`<rect>` | Dash length measured at load, drawn when scrolled into view |
| Photo reveal | `[data-photo-reveal]` | `clip-path` wipe |
| Gentle parallax | `[data-parallax="0.07"]` | Only while visible, only on "full" intensity; negative values drift the other way |
| Floating petals | `body[data-effect="petals"]` | A few, only inside `.cover__inside`, paused while the cover is off screen |
| Confetti | `body[data-effect="confetti"]` | One burst after the opening and one after a guest's own reply; never a loop |

The page sets `data-opening`, `data-effect` and `data-intensity` on `<body>` from the host's choices. A template declares what it supports in its manifest (`motion.openings`, `motion.effects`, `motion.defaults`); the editor offers only those, the web route refuses anything else, and the renderer falls back to the template's default for anything unsupported (`web/lib/templates/motion.ts`). `prefers-reduced-motion` starts the cover open and removes petals, drift and wipes.

Function cards get a style from the event's kind (`base.kinds.css`: haldi, mehendi, sangeet, pheras, reception; anything else keeps the design's own card). The number, names, dates and venues come from the host's events.
