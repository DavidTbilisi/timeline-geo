# Bible dataset tooling

These scripts belong to the first consumer of the engine, not to the package. A new dataset needs its own ingest, not these. The detail files in `public/data/details/` are edited by hand or through `scripts/translate.mjs`: the scraper that first filled them was removed when the copied text was replaced with original descriptions (issue #17).

| script | what it does |
|---|---|
| `fetchFonts.mjs` | self-hosts Noto Sans/Serif Georgian and rewrites `src/app/styles/noto-georgian.css` |
| `migrateContent.mjs` | the one-off that converted the original `titleEn`/`titleKa` schema into locale-keyed JSON (kept as documentation of the change) |

The original scrape of the event cards (pixel positions from an archived copy of the site) is not reproducible from this repository; its output is the committed `content/events/*.json`.

Generic helpers live in `scripts/lib/`; the translation round trip is `scripts/translate.mjs`.
