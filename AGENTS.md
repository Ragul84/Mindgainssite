# Notes for coding agents (Claude, Grok, etc.)

## App-only products (23 Nov 2026)
NationLap, Live Theatre, Cut-Off Run and Pro live in the MindGains app now; /pro/ is an app-Pro info page (no web checkout, set PLAY_URL on launch) (Google Play billing). Website pages must
not link to them (a website Razorpay Pro would conflict with the app's). Their pages stay online for the app's WebView.
After running any page generator (build-pyq, build-exam-hubs, build-sitemap, unify-footer, inject-*-cta, ...), run
`node scripts/hide-app-links.cjs`, and keep those URLs out of sitemap.xml and llms.txt.

## Previous year questions (PYQ) — /pyq/

**Source of truth:** the mindwhite app's Supabase view `pyq_verified_clean`
(project credentials in `C:\mindwhite\.env`; the anon key is denied, so read it with
`SUPABASE_SERVICE_ROLE_KEY`, **GET requests only — never write to Supabase from here**).
It holds full papers with official answer keys, and marks questions the final key
changed (`nullified` + `accepted_answers`).

**Do not** OCR question papers, write answers from memory, or use the Upstash Redis
questions (those are AI-generated). Only fall back to manual work if a paper is
missing from `pyq_verified_clean`, and label such answers clearly.

### Pipeline
1. Export rows for `exam=UPSC` and `exam=TNPSC` from `pyq_verified_clean`
   (all columns, per exam + year, `limit=2000`) into one JSON array.
2. `node scripts/import-pyq.cjs <export.json>` → writes `scripts/data/pyq.json`.
   New paper types need a line in `paperOf()` there (source_id → page slug + title).
3. `node scripts/build-pyq.cjs` → regenerates `pyq/**` pages and the sitemap block.
4. `git pull` first (several agents work in this repo), then `npx wrangler deploy`,
   commit `scripts/ pyq/ sitemap.xml`, push.

### Hand-fixed papers
`scripts/data/pyq-extra.json` holds papers re-read from the official scan and marked with the
official final key, because Supabase's copy was broken or missing: TNPSC Group 4 2025
(General English + GS) and Group 1 2025. `import-pyq.cjs` layers it over the export
(`replace` lists the papers it overrides), so keep it; drop an entry once Supabase has it.

### Figure questions
Rows may carry `img` (a file in `pyq/img/`), rendered inside the question card.
Crop the figure from the official scan (PyMuPDF clip at 200 dpi, whiten the candidate's
blue ticks), never redraw it. Options stay as text buttons.

### Missing questions
`build-pyq.cjs` shows a small ⚠ n/N on incomplete papers; tapping it lists the missing
numbers and the reason (`WHY` map, default = deleted in the final key).

### Pages
- `/pyq/` hub · `/pyq/tnpsc/<year>/` lists papers · `/pyq/tnpsc/<year>/<paper>/` questions
- `/pyq/upsc/` · `/pyq/upsc/<year>/` (GS Paper I) · `/pyq/upsc/<year>/csat/`
- Each paper page states its answer source; nullified questions show every accepted option.

### When a new exam's paper/key comes out
Get it into mindwhite's `pyq_verified_clean` first (that is where verification
happens), then run the pipeline above. The website is a snapshot; it never reads
Supabase live.

### Unofficial papers (answers by MindGains)
Rows in pyq-extra.json with src:'mg' were answered by MindGains (no official key for that
booklet). Pages show an "⚠ Unofficial" tag. Never delete or overwrite them on a refresh;
replace only if an official key for that exact booklet is found. Working scans/notes live in
C:/Users/ragul/pyqwork. Before trusting an mg paper, look for TNPSC's own answer-ticked booklet
(tnpsc.gov.in/Tentative/Document/<date>_<paper>.pdf) or a coaching key, and fix mismatches.
Checked: G2 2013/2015 Tamil, G2A 2016/2017 Tamil, G4 2016/2018 Tamil, G4 2024 GS+Tamil, G2 2024 English.

### Counts (22 Nov 2026)
UPSC 1,892 · TNPSC 5,174 · total 7,066.

## Explanation presentation (2 Dec 2026)
Explanations on the static class pages (`/ncert`, `/samacheer`, `/tnpsc`, `/ssc`, `/rrb`, `/upsc`, incl. `mcq-questions/`) and in the
player feedback are rendered by `assets/mg-explain.js` (one UMD file used by `build-static-seo-content.cjs` and `quiz-search.js`) and styled by
`assets/mg-explain.css`. It is presentation only: key step, numbered working, styled fractions/powers, with the **full text kept in the HTML**.
The only text it drops is generation junk it can detect reliably (see `clean()`: bookkeeping like "Correct index is 3", pure "Wait, let me recheck"
sentences, a "Corrected explanation:" draft, markdown `**`, solver labels, exact repeats). The question bank is never edited.
- `node scripts/redesign-explanations.cjs` rewrites only the explanation blocks of already-built pages (safe when pages are older than the bank).
- `node scripts/audit/verify-explanation-redesign.cjs <baseRef>` proves nothing but explanations and the style link changed.
- `node scripts/audit/test-explain.cjs` is the corpus test (runs in CI).

## PYQ page design (2 Dec 2026)
`scripts/build-pyq.cjs` owns the PYQ look (inline CSS/JS, SVG icons, no framework): hero with stats + CTA, sticky in-page nav,
year/paper cards, paper pages with a progress rail ("Show answers" toggle, jump-to blocks of 25) and question cards whose answer
uses the `mg-x` explanation style. `/pyq/tnpsc/` is a hub generated by the same script. Layout only: after any change run
`python3 scripts/audit/verify_pyq_parity.py <baseRef>` — it fails if a PYQ page loses a question, option, answer, heading,
link, meta, canonical, JSON-LD block or text string.

## Polish pass (2 Dec 2026)
`node scripts/apply-polish.cjs` (idempotent; run after any page generator, after hide-app-links) adds the header "PYQs" link,
links `assets/mg-polish.css?v=<hash>` (flowing brand stripe `.mg-flow` modelled on the app's Daily Dose card, mobile spacing
rhythm, Tamil font fallback), the Noto Sans Tamil font on Tamil question pages, and the homepage PYQ card (`pyq-entry` markers).
Check with `python3 scripts/audit/verify_page_parity.py <baseRef>` (no page may lose text, links, questions, meta or JSON-LD).

## PYQ design v3 and the liquid glow (Dec 2026)
- The top-of-card animation is the Daily Dose card from the MindGains app, ported verbatim: `assets/mg-liquid.js` holds the
  `LIQUID_CANVAS_HTML` wave maths, colours, speed and CSS (`.mg-liquid` in `assets/mg-polish.css`: 75px band, blur(10px) saturate(190%),
  opacity .9, white fade). Markup: `<div class="mg-liquid" aria-hidden="true"><canvas></canvas></div>` inside a `position:relative;overflow:hidden` card.
  Do not re-tune its colours or motion; if the app changes, copy the app's new `LIQUID_CANVAS_HTML` instead.
- PYQ pages are deliberately calm: small hero card, hairline lists, 56px (mobile) / 96px (desktop) section spacing, no stat tiles.
  Long lists get a "Show all N" fold added by JS; every link stays in the HTML. Rebuild: `node scripts/build-pyq.cjs && node scripts/hide-app-links.cjs && node scripts/apply-polish.cjs`.

## Quiz search (Dec 2026)
One engine for `/quiz/` and every page with `#quiz-search`: `assets/mg-search.js` (+ `mg-search.css`) over a build-time index. It never searches question text
(banks stay private behind the Worker); each topic carries ~18 TF-IDF keywords from its bank so "photosynthesis" finds the right topics.
- Index: `node scripts/build-search-index.cjs` writes `assets/mg-search-index.<hash>.json` (exams, subjects, topics, PYQ papers, 133 Thirukkural adhikarams, a few pages).
  **Rebuild it whenever a quiz bank, `assets/quiz-index.json`, a PYQ page or `scripts/data/thirukkural.json` changes**, then run `node scripts/apply-polish.cjs` so pages link the new hash.
  `scripts/audit/test-search.cjs` (CI) fails with the exact command when the index is stale.
- Glossary: `scripts/data/search-aliases.json` (abbreviation / synonym groups, Tamil words, exam words, per-slug aliases, phrase rewrites such as "general knowledge" -> gk, popular chips).
  A query word expands to its whole group, so `கணிதம்`, `maths`, `quant`, `mathematics` find the same subjects; exam words (upsc/ias, tnpsc, ssc, rrb, ncert, samacheer) and
  `class N` / `std N` / `10th` / `group 4` / `gr4` / a year / a Thirukkural number are facets, not text, so "class 10 maths" never matches "198 questions".
- Add a ranking case to `scripts/audit/test-search.cjs` for every query that ever misbehaves. Old inline search in `assets/quiz-search.js` was removed (that file is the player only).

## NCERT Class 10 chapter pages (pilot, Dec 2026)
`node scripts/build-ncert-chapters.cjs` builds `/ncert/{science,maths}/class10/<slug>/` from `assets/quiz-data/ncertv2/**` and
`scripts/data/ncert-class10-chapters.json`, and refreshes only the `MG_NCERT_CHAPTERS` block on the two Class 10 hubs. It reuses the PYQ v3
design from `scripts/build-pyq.cjs`. Run hide-app-links and apply-polish after it. Details and planned `quiz:ncertv2:*` keys: `docs/ncert-class10-chapter-pilot.md`.
