# EMERGENCY HANDOFF: NCERT chapter-page rollout (mindgains.ai)
Maintained from the repository; current status checked 5 Dec 2026.
Last update: Batch 54 local commit `3130968cbf9280010a342d7c5b521a99d5818192` adds Class 12 Chemistry Chapters 1-3; not pushed or deployed. Chapters 4-10 remain. The existing 1,084-question class-level Chemistry bank is preserved. Batch 53 source commit `47ae2c35073e22aac01f58cbfe9843c94896e8e1` adds Class 12 Physics Chapters 13-14; it is not pushed or deployed. Chapter 14 uses NCERT’s 2025-26 PDF, while Chapter 13 uses the 2026-27 reprint. Batch 52 local commit `be1c323fea56cf2ab37cbf4e123be69a7331e92b` adds Physics Chapters 10-12; it is not pushed or deployed. Batch 51 source commit `ec1dd5580686944f635514ab506ef9b1e4bdf91a` adds Chapters 7-9 but was not deployed; those routes returned 404 in the live check. Production Worker source is not attributable from Cloudflare metadata, and the live site contains a responsive `.mg-seo-study` change absent from tracked source; do not deploy over this drift until it is reconciled. Use `docs/ncert-chapter-rollout.md` and `scripts/data/ncert-chapters/` as the source of truth. Current chapter coverage: Class 11 Maths (14), Biology (19), Physics (14), Chemistry (9); Class 12 Maths (13), Biology (13), Physics (1-14 in source, only Chapters 1-6 confirmed live), Chemistry (1-3 in source; legacy class bank preserved). Class 11/12 History, Geography, Political Science and Economics still have class-level banks but no chapter manifests. Class-specific English hubs/banks for Classes 11-12 do not exist. This is partial rollout coverage, not complete NCERT coverage.
Read fully before touching anything.

## Goal
Every NCERT class (6-12) x subject gets one page per real NCERT chapter at
`/ncert/<subject>/class<N>/<chapter-slug>/`, each with >=25 (target ~26-30) ORIGINAL paraphrased MCQs
(4 options, exactly one correct, short explanation), summary + key points, 10 sample "Practice question"
cards (`SHOW = 10` in the builder), and a shuffled 20-question round via the existing `/api/quiz/round` API.
Existing hub URLs (`/ncert/<subject>/class<N>/`) must stay; hubs ONLY gain a chapter-list block
(`<!-- MG_NCERT_CHAPTERS_START -->` ... `END`). NEVER remove existing SEO content, questions, URLs, titles, meta, JSON-LD.
Kadamparth dataset is NOT used (it's open Q&A, not MCQs; licence risk). Do not import it.

## Repo / branches / deploy
- Repo: github.com/Ragul84/Mindgainssite, branch `main`. All batches below are pushed to main.
- `git pull` first; Claude + Grok both push/deploy, so always fetch + fast-forward before building and before pushing.
- Deploy = wrangler from PC clone `C:\Users\ragul\mg-deploy-20261202` (PowerShell). Its refspec only tracks an old
  branch, so fetch main explicitly:
  `git fetch origin main:refs/remotes/origin/main; git merge --ff-only origin/main; npx wrangler deploy --message "Batch N: ..."`
  Worker name `mindgainssite`. No cloud agent for deploys.
- Do NOT edit `C:\mindgains-waitlist` unless the user says so.
- Redis: NOT written (user instruction). Planned keys `quiz:ncertv2:{subject}:class{N}:chNN-<slug>` are stored in each
  bank's `redis_key` but unused. Pages serve banks from `assets/quiz-data/ncertv2/...` through `/api/quiz/round`.

## Key files (in repo)
- `docs/ncert-chapter-rollout.md`  <- living doc: batch table, Part II rules, search budget. Add a row per batch.
- `docs/ncert-class10-chapter-pilot.md` (pilot notes)
- `scripts/build-ncert-chapters.cjs` - generic page + hub-list builder for every `scripts/data/ncert-chapters/*.json`;
  also writes `scripts/data/ncert-chapter-urls.json` (all chapter URLs, used for the sitemap).
- `scripts/data/ncert-chapters/<subject>-class<N>.json` - chapter copy. Shape:
  `{subject, name, cls, hub:"/ncert/<s>/class<N>/", up:"/ncert/<s>/", icon, alsoHubs:[{hub,name,ns:[chapter n...]}],
    chapters:[{n, slug, title, summary, facts:[6 strings], part?:2, pn?:<number printed in book>}]}`
  `alsoHubs` lists chapters on related hubs too (e.g. Social Science -> history/geography/polity/economics hubs).
- `assets/quiz-data/ncertv2/<subject>/class<N>/<slug>.json` - banks. Shape:
  `{title, exam:"NCERT", subject, topic, chapter, cls, redis_key, source, questions:[{id:"ncq_<12 hex>", question,
    options:[4], answer_index, explanation, difficulty:"easy|medium|hard", qa}]}`
- `worker/practice-eligibility.cjs` `usable(q)` - a question is only served if every option is >2 chars (or a 1-2 digit
  number) and options are distinct case-insensitively. "Me", "In", "pi", "-1", "0°" all FAIL. Check every bank with it.
- `scripts/apply-polish.cjs`, `scripts/lib/study-header.cjs` (styling/header; re-run after any generator)
- `scripts/build-search-index.cjs` + `assets/mg-search.js` (chapter rows stored compactly in `index.c`,
  expanded by `MGSearch.expand`). Budget: 40 KB gzip + 64 B per chapter row. Tests: `scripts/audit/test-search.cjs`
  (add 2 cases per batch). The build's "N entries" print undercounts; test-search prints the real count.
- `worker/index.js` `pickRound`: top-up fix (commit 84228683d) so rounds always serve 20.
- `sitemap.xml`: add every new chapter URL (insert `<url>` blocks right after the hub's `<url>` block;
  lastmod, changefreq monthly, priority 0.6).

## Build commands (per batch, in the repo root)
```
git fetch -q origin main && git merge --ff-only origin/main
node scripts/build-ncert-chapters.cjs && node scripts/hide-app-links.cjs && node scripts/apply-polish.cjs
# add the new chapter URLs to sitemap.xml (see above)
git rm -q assets/mg-search-index.*.json && node scripts/build-search-index.cjs && node scripts/apply-polish.cjs
```
CI = these 13 commands, all must exit 0:
`node scripts/audit/test.cjs`, `node scripts/audit/verify_corrections.cjs`, `node scripts/audit/verify_history.cjs`,
`node scripts/audit/apply_ledger.cjs --check`, `node scripts/audit/build_policy.cjs --check`, `node scripts/test-cutoff-run.cjs`,
`node scripts/audit/test-explain.cjs`, `node scripts/audit/test-search.cjs`, `node scripts/audit/sync-counts.cjs --check`,
`python3 scripts/audit/test_math.py`, `python3 scripts/audit/run.py`, `python3 scripts/audit/key_conflicts.py`,
`python3 scripts/audit/verify_page_parity.py origin/main`.
Then `git checkout scripts/audit/SEO_AUDIT.csv scripts/audit/summary.json scripts/audit/CORRECTION_CONFLICTS.csv`
(CI rewrites them). Extra parity check: every modified hub .html must equal origin/main once the
MG_NCERT_CHAPTERS block and the search-index/mg-search.js hashes are ignored.
Commit: `git add` banks dir, chapter json, `ncert/<s>/class<N>`, `assets/mg-search-index.*.json`, then `git add -u`.

## Question-writing method (quality bar)
1. Source = official NCERT chapter PDF text (current books: NCF-2023 for 6-9, rationalised for 10-12).
   Chapter table: 535 chapters / 63 books (box: /workspace/mg-quiz-audit/phase1/chapters/chapters.json; each row has
   cls, subject, book_code, chapter_no, title, slug, url, source PDF URL).
2. Write ~26-30 original MCQs per chapter from the text (paraphrase, never copy). Mostly easy + medium, a few hard.
3. Options must pass `usable()` (above): write "Inside" not "In", "Minus one" not "-1", "0 degrees" not "0°".
4. Maths: every computable key verified by a script (plain arithmetic/fraction checks). Other subjects: a script flags
   Q/answer not supported by chapter text (word overlap); every flag re-read by hand.
5. Dedupe vs existing bank and within chapter. Old legacy questions only kept if reviewed correct
   (legacy Maths banks had many wrong keys: 0 kept for Maths 6-9; legacy English items are generic grammar: 0 kept).
6. Part II books: Class 7 & 8 SS and Maths Part II restart at Ch 1 -> shown "Part 2, Chapter N" (`part`/`pn` fields).
   Class 9 Maths Part II (iemh2) continues 9-14. Class 9 SS Part II (iest2) continues 10-15.
   English 6-8 (Poorvi) unit PDFs split into lessons numbered continuously in unit order.

## DONE (all live on mindgains.ai)
| Batch | Scope | Ch | Qs |
|---|---|---|---|
| Pilot | Class 10 Science (13) + Maths (14) | 27 | 849 |
| 1-3 | Social Science Class 6, 7, 8 | 49 | 1,446 |
| 4-7 | Science Class 6, 7, 8, 9 | 50 | 1,452 |
| 8-11 | Maths Class 6, 7, 8, 9 | 53 | 1,592 |
| 12-14 | English Class 6, 7, 8 | 46 | 1,180 |
| 15 | English Class 9 (Kaveri iebe1; chapter page also covers the unit's companion story/poem) | 8 | 213 |
| 16 | Social Science Class 9 (Part I chapters 1-9 + Part II chapters 1-6; all live) | 15 | 450 |
| 17a | Class 10 English First Flight (Units 1-9; companion poems included; all live) | 9 | 270 |
| 17b | Class 10 English Footprints without Feet Chapter 1 - A Triumph of Surgery (30 original MCQs; live 2026-12-03; Worker 25224c53-d1d3-4eb6-98ef-3d701ba12540) | 1 | 30 |
| 17c | Class 10 English Footprints without Feet Chapter 2 - The Thief's Story (30 original MCQs; live 2026-12-03; Worker 0e600a69-f643-43fa-ad0e-65089b0625b3) | 1 | 30 |
| 17d | Class 10 English Footprints without Feet Chapter 3 - The Midnight Visitor (30 original MCQs; live 2026-12-03; Worker b5970590-768f-4003-af32-b695bf1fd00e) | 1 | 30 |
| 17e | Class 10 English Footprints without Feet Chapter 4 - A Question of Trust (30 original MCQs; live 2026-12-03; Worker 058a4ad0-9abc-4a44-83e7-7233e042e0fc) | 1 | 30 |
| 17f | Class 10 English Footprints without Feet Chapter 5 - Footprints without Feet (30 original MCQs; live 2026-12-03; Worker d385554d-b0b7-4175-b65b-71dc0af282bd) | 1 | 30 |
| 17g | Class 10 English Footprints without Feet Chapter 6 - The Making of a Scientist (30 original MCQs; live 2026-12-03; Worker e8a9f1f2-efe0-4b94-b39f-1237edf024ad) | 1 | 30 |
| 17h | Class 10 English Footprints without Feet Chapter 7 - The Necklace (30 original MCQs; live 2026-12-03; Worker 3d5f2351-fee5-42a5-89f4-eda6261dee14) | 1 | 30 |
| 17i | Class 10 English Footprints without Feet Chapter 8 - Bholi (30 original MCQs; live 2026-12-03; Worker fb09bc14-542d-48b7-a4df-62a2560818d7; official PDF jefp108 text extraction failed because of embedded font errors; see rollout doc) | 1 | 30 |
| 17j | Class 10 English Footprints without Feet Chapter 9 - The Book That Saved the Earth (30 original MCQs; live 2026-12-03; Worker ee36350f-a1e4-4369-a796-900dab721844) | 1 | 30 |
| 18 | Class 10 Geography, Contemporary India-II Chapters 1-7 (NCERT 2026-27; 30 original questions each checked against official PDFs jess101-jess107; live 2026-12-03; Worker 535e4af1-fd90-4f94-bff7-469a490d35b8) | 7 | 210 |
| 19 | Class 10 Economics, Chapters 1-5 (NCERT 2026-27; 30 original questions each checked against official PDFs jess201-jess205; live 2026-12-03; Worker 6ba61da7-9e40-418a-9ab3-63b5c00ce77f) | 5 | 150 |
| 20 | Class 10 History, Chapters 1-5 (NCERT 2026-27; 30 original questions each based on official PDFs jess301-jess305; live 2026-12-03; Worker 16f0d076-1e87-4546-88e3-74f79801129a) | 5 | 150 |
| 21 | Class 10 Political Science, Chapters 1-5 (30 original MCQs each based on official PDFs jess401-jess405; live 2026-12-03; Worker 935dbd72-9036-4df4-b9c2-ee70ce90d704) | 5 | 150 |
| 22 | Class 11 Biology, Chapters 1-3 (30 original MCQs per chapter from official PDFs kebo101-kebo103; live 2026-12-03; Worker 0a9df1e9-0544-4d38-a833-286b39a75002; rollback 599cb52d-f4b7-4361-806a-1168cbdc4fb8) | 3 | 90 |
| 23 | Class 11 Biology (Chapters 4-6: Animal Kingdom, Morphology of Flowering Plants, Anatomy of Flowering Plants; 30 original MCQs each; official reprint PDFs kebo104-kebo106; live 2026-12-03; Worker 86424af1-c34e-4932-89ab-42215d82cf5c; rollback 8a7e7b95-7732-4ad1-bfcd-06900d8cf1b9) | 3 | 90 |
| 24 | Class 11 Biology (Chapters 7-9: Structural Organisation in Animals, Cell: The Unit of Life, Biomolecules; 30 original MCQs each; official reprint PDFs kebo107-kebo109; live 2026-12-03; active Worker 446e8672-bff2-43b8-993f-b64931641eb6; rollback d029ed25-65ea-42f8-bf4f-1e04e649092f) | 3 | 90 |
| 25 | Class 11 Biology (Chapters 10-12: Cell Cycle and Cell Division, Photosynthesis in Higher Plants, Respiration in Plants; 30 original paraphrased MCQs each; official Reprint 2026-27 PDFs kebo110-kebo112; live 2026-12-03; source commit 31c07e2876665caaeb5b022ecb87e94afd84c8e8; active Worker 800f81fc-b0ff-4da0-a962-4664792ddfa6; rollback 35b6b094-3f59-46fc-9e93-a31b00a83be3) | 3 | 90 |
| 26 | Class 11 Biology (Chapters 13-15: Plant Growth and Development, Breathing and Exchange of Gases, Body Fluids and Circulation; 30 original paraphrased MCQs each; official Reprint 2026-27 PDFs kebo113-kebo115; live 2026-12-03; source commit fe2e4ed2b4f93173b1befdc5c92185f8c26b7536; active Worker cbd1b755-6c2e-4c17-8056-a98a2bc16a00; rollback ec4d33dd-8529-4171-8e9f-250e657096c5) | 3 | 90 |
| 27 | Class 11 Biology (Chapters 16-19: Excretory Products and Their Elimination, Locomotion and Movement, Neural Control and Coordination, Chemical Coordination and Integration; 30 original paraphrased MCQs each; official Reprint 2026-27 PDFs kebo116-kebo119; live 2026-12-03; source commit 03f9892c48f5bee914b4673d64cea37f848b67fb; active Worker 238735ea-e93f-447f-a487-69732a9ea371; rollback cbd1b755-6c2e-4c17-8056-a98a2bc16a00) | 4 | 120 |
| 28 | Class 11 Physics (Chapters 1-3: Units and Measurements; Motion in a Straight Line; Motion in a Plane; 30 original paraphrased MCQs each from official 2026-27 reprint PDFs keph101-keph103; live 2026-12-04; commit dce2307c69d22fa5b7ab7915f33c926441e0c9e7; Worker b1b0e200-1598-42e7-9c09-4756ed0a125f; rollback aa935f9e-8345-4d18-982f-424bbfb84c04) | 3 | 90 |
| 29 | Class 11 Physics (Chapters 4-6: Laws of Motion; Work, Energy and Power; Systems of Particles and Rotational Motion; 30 original paraphrased MCQs each from official 2026-27 reprint PDFs keph104-keph106; live 2026-12-04; commit 48d8db2bd; Worker 6b6856b1-3a52-4b7a-85da-2de1858df4df; rollback 9301984f-fc40-480a-a216-2576bc31a1ff) | 3 | 90 |
| 30 | Class 11 Physics (Chapters 7-9: Gravitation; Mechanical Properties of Solids; Mechanical Properties of Fluids; 30 original paraphrased MCQs each from official 2026-27 PDFs keph107, keph201-keph202; live 2026-12-04; commit a89e2fc9e; Worker e5f2e38c-ba5a-4ee3-ac0c-349bbd49841c; rollback 89395556-14b8-451f-94fb-fd9ed8184dba) | 3 | 90 |
| 31 | Class 11 Physics (Chapters 10-12: Thermal Properties of Matter; Thermodynamics; Kinetic Theory; 30 original paraphrased questions each from official 2026-27 PDFs keph203-keph205; live 2026-12-04; commit cca48563d8c446a0c1cc781a66bdd54b1be9d3e7; Worker 3b39fa47-ede3-4051-b51c-b447349e5d7c; rollback 0a2b0e37-3d74-43bd-82f3-ad9a88416212) | 3 | 90 |
| 32 | Class 11 Physics (Chapters 13-14: Oscillations; Waves; 30 original paraphrased questions each from official 2026-27 PDFs keph206-keph207; live 2026-12-04; commit 13bcd36979f40b0544c2ff1391a6bf380f74ae2f; Worker 8c0e2777-b96f-49bb-8e10-37f653ddaba4; rollback e01c4cb0-482f-46f2-9517-119609d4d955) | 2 | 60 |
| 33 | Class 11 Chemistry (Units 1-3: Some Basic Concepts of Chemistry; Structure of Atom; Classification of Elements and Periodicity in Properties; 30 original paraphrased questions each from official 2026-27 PDFs kech101-kech103; live 2026-12-04; commit 6650c8d75c06895958db3c4a405d3055ef3c3318; Worker 0c822c7d-7885-4aba-a45f-a26be96da59b; rollback d9b8128f-a81e-4aea-b9cf-81ca719dce53) | 3 | 90 |
| 34 | Class 11 Chemistry (Units 4-6: Chemical Bonding and Molecular Structure; Thermodynamics; Equilibrium; 30 original paraphrased questions each from official 2026-27 PDFs kech104-kech106; live 2026-12-04; commit 3e10ce562fb7fa46fe5a761f7e29598d13366621; Worker 2b37f7b9-2e6a-4d9d-b13d-1c29b0596813; rollback 498a3079-8445-4d12-b650-aa0166e19c52) | 3 | 90 |
| 35 | Class 11 Chemistry (Units 7-9: Redox Reactions; Organic Chemistry: Some Basic Principles and Techniques; Hydrocarbons; 30 original paraphrased questions each from official 2026-27 PDFs kech201-kech203; live 2026-12-04; commit be1cf3874eba530bc4980c82c6f81ccfb4929c3e; manual Worker f1d8cd70-17c8-4576-a778-3d3d1d6b6150; active Worker 941e7dbb-3e3d-451d-bdf4-8d25aa626b51; rollback f1b45171-1729-46d0-b173-753d6a8cf910) | 3 | 90 |
| 36 | Class 12 Maths (Chapters 1-3: Relations and Functions; Inverse Trigonometric Functions; Matrices; 30 original questions each based on NCERT Mathematics Part I Reprint 2026-27 PDFs lemh101-lemh103; live 2026-12-04; source commit d7bd37a8048f1d73f779c933cf3b1c9d68ab99db; active Worker 4929ad95-074d-4d3a-ac62-066ad1efb67a; rollback a98fc433-a093-469e-8786-41bfe85a47c5) | 3 | 90 |
| 37 | Class 12 Maths (Chapters 4-6: Determinants; Continuity and Differentiability; Application of Derivatives; 30 original questions each based on NCERT Mathematics Part I Reprint 2026-27 PDFs lemh104-lemh106; live 2026-12-04; source commit 7f0ae99cadf625d7f1e6190f6b7ef240063b5d02; manual Worker 99ce6f5a-6a77-44a7-a399-22498b6a7165; active Worker b97f824c-cdf3-48cd-ba61-db4f7dc5307b; rollback 2a7a75c9-95b0-481e-a5c9-499e912721f7) | 3 | 90 |
<!-- HANDOFF_DONE_END -->
Also live: hub section header redesign ("Class N MCQs with answers" + stat line); round top-up fix.

## TODO (current state, verify after every batch)

1. Continue Class 12 Physics with Chapters 7-9 after checking the current official reprint PDFs and printed chapter titles. Chapters 1-6 are live; do not regenerate or replace its legacy class-level bank.
2. Chapterize Class 12 Chemistry and Classes 11-12 History, Geography, Political Science and Economics only after confirming the official book, current chapter list, and compatible existing hub/bank. These subjects may have playable class-level banks; that does not mean they already have chapter pages or textbook-verified questions.
3. Class-specific English hubs/banks for Classes 11-12 are absent. Confirm current official books and product fit before creating them.
4. Never hide or replace existing class-level NCERT quiz banks during rollout. Chapter practice remains additive; combined practice deduplicates compatible repeats and preserves the legacy bank.
5. Per batch: fetch/fast-forward `main` -> verify official chapter source -> write original paraphrased questions -> build -> full CI + parity -> Wrangler dry-run -> commit -> fast-forward push -> deploy -> live route/API checks -> record exact commit and Worker IDs in `docs/ncert-chapter-rollout.md`.
6. Do not write to production Redis, Supabase, or other production databases. Website quiz rounds read committed static banks through the Worker.

## Box-only working files (Grok's computer; NOT in the repo, NOT on the PC)
/workspace/mg-quiz-audit/: phase1/ (chapter table, extracted chapter text), phase3/newq/*.py (per-chapter question
sources), phase3/assemble3.py (newq -> bank JSON + chapter JSON), ground.py, tools/mverify.py, tools/sitemap_add.py,
tools/ci.sh, shoot.cjs (screenshots). The repo has every published bank, chapter file and builder, so the site can be
rebuilt and extended from the repo alone; new questions just need to be written straight into the bank/chapter JSON
shapes above.
