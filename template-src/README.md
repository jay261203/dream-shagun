# Template sources

The wedding templates other than Marigold are built from a shared base plus a small design folder each.

- `base.css`, `base.sections.html`, `base.effects.js`: what every template shares: buttons, events and timeline, the reply form, the guestbook, the gift page, the share button, the countdown, scroll reveal, the music button. Shapes come from `--r-*` variables a design sets.
- `designs/<id>/cover.html`: the cover (it keeps the hooks `data-cover`, `data-open`, `.cover__inside`, `.cover__front` and the music button).
- `designs/<id>/design.css`: the look, loaded after the base so it can override it.
- `designs/<id>/manifest.json`: name, tradition, colours (at least 3, each with the eight `--color-*` variables) and fonts.

After any change run `node scripts/build-templates.mjs`; it writes `templates/<id>/`, which is what the app loads and what is committed. A test (`web/lib/templates/designs.test.ts`) fails if a built folder is behind its sources.

To add a design: copy a folder in `designs/`, change the id everywhere, build, then make its pictures with `ONLY=<id> node scripts/make-previews.mjs` (the app must be running) and check it in a browser at 390 px.

Designs use no photographs or music of their own (art is drawn in SVG and CSS), so they need no licence credit; a host's own cover photograph and music still work.
