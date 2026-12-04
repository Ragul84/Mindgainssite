# NCERT chapter pages: rollout beyond the Class 10 pilot (Dec 2026)

Same template and rules as `docs/ncert-class10-chapter-pilot.md`; the builder is now generic.

- Banks: `assets/quiz-data/ncertv2/<subject>/class<N>/<slug>.json` (served only through `/api/quiz/round`, like every bank).
- Chapter copy: `scripts/data/ncert-chapters/<subject>-class<N>.json` (one per class + subject; `alsoHubs` adds a filtered
  chapter list to related hubs, e.g. `/ncert/history/class6/` lists the history chapters of the Class 6 Social Science book).
- Build: `node scripts/build-ncert-chapters.cjs && node scripts/hide-app-links.cjs && node scripts/apply-polish.cjs`,
  then `node scripts/build-search-index.cjs && node scripts/apply-polish.cjs` (search index walks every `ncertv2/<subject>/class<N>`).
- Hubs only gain the `MG_NCERT_CHAPTERS` block; nothing else on them changes.
- Redis: planned additive keys `quiz:ncertv2:{subject}:class{N}:chNN-<slug>` (in each bank's `redis_key`) are NOT written.

## Batches
| Batch | Scope | Chapters | Questions |
|---|---|---|---|
| 1 | Class 6 Social Science (Exploring Society: India and Beyond, fees1) | 14 | 387 |
| 2 | Class 7 Social Science (Exploring Society: India and Beyond Part 1 gees1 ch 1–12, Part 2 gees2 ch 1–8) | 20 | 607 |
| 3 | Class 8 Social Science (Exploring Society: India and Beyond Part 1 hees1 ch 1–7, Part 2 hees2 ch 1–8) | 15 | 452 |
| 4 | Class 6 Science (Curiosity fecu1 ch 1–12; 8 reviewed existing items kept) | 12 | 330 |
| 5 | Class 7 Science (Curiosity gecu1 ch 1–12; 4 reviewed existing items kept; search budget now 40 KB + 64 B per chapter row) | 12 | 336 |
| 6 | Class 8 Science (Curiosity hecu1 ch 1–13; 5 reviewed existing items kept) | 13 | 371 |
| 7 | Class 9 Science (Exploration iesc1 ch 1–13; 12 reviewed existing items kept) | 13 | 415 |
| 8 | Class 6 Maths (Ganita Prakash fegp1 ch 1–10; all numeric answers solver-verified; 0 existing items kept — legacy bank had wrong keys) | 10 | 302 |
| 9 | Class 7 Maths (Ganita Prakash gegp1 ch 1–8 + Part II gegp2 ch 1–7, shown as Part 2; all numeric answers solver-verified; 0 legacy items kept) | 15 | 450 |
| 10 | Class 8 Maths (Ganita Prakash hegp1 ch 1–7 + Part II hegp2 ch 1–7, shown as Part 2; all numeric answers solver-verified; 0 legacy items kept) | 14 | 420 |
| 11 | Class 9 Maths (Ganita Manjari iemh1 ch 1–8 + Part II iemh2 ch 9–14, continuous numbering; all numeric answers solver-verified; 0 legacy items kept) | 14 | 420 |
| 12 | Class 6 English (Poorvi fepr1; 5 unit PDFs split into 16 lessons, numbered 1–16 in unit order; second pass against lesson text; 0 legacy items kept) | 16 | 407 |
| 13 | Class 7 English (Poorvi gepr1; 5 unit PDFs split into 15 lessons, numbered 1–15 in unit order; second pass against lesson text; 0 legacy items kept) | 15 | 385 |
| 14 | Class 8 English (Poorvi hepr1; 5 unit PDFs split into 15 lessons, numbered 1–15 in unit order; second pass against lesson text; 0 legacy items kept) | 15 | 388 |
| 15 | Class 9 English (Kaveri iebe1 ch 1–8; each chapter page also covers its unit's companion story/poem; second pass against chapter text; 0 legacy items kept) | 8 | 213 |
| 16a | Class 9 Social Science, Part I, Chapter 1 — Understanding Social Science (NCERT 2026 textbook; original questions grounded in chapter text) | 1 | 30 |
| 16b | Class 9 Social Science, Part I, Chapter 2 — Shaping of the Earth's Surface (NCERT 2026 textbook; original questions checked against the official chapter PDF) | 1 | 30 |
| 16c | Class 9 Social Science, Part I, Chapter 3 — Atmosphere and Climate (NCERT 2026 textbook; original questions checked against the official chapter PDF) | 1 | 30 |
| 16d | Class 9 Social Science, Part I, Chapter 4 — Early Humans and Beginning of Civilisation (NCERT 2026 textbook; original questions checked against the official chapter PDF) | 1 | 30 |
| 16e | Class 9 Social Science, Part I, Chapter 5 — State and Society up to 1000 CE (NCERT 2026 textbook; original questions checked against the official chapter PDF) | 1 | 30 |
| 16f | Class 9 Social Science, Part I, Chapter 6 — Democracy (NCERT 2026 textbook; original questions checked against the official chapter PDF) | 1 | 30 |
| 16g | Class 9 Social Science, Part I, Chapter 7 ? Elections (NCERT 2026 textbook; original questions checked against the official chapter PDF; live 3 Dec 2026, Worker 9e67f2e4-d83f-4fb5-9f64-a1923ae48083) | 1 | 30 |
| 16h | Class 9 Social Science, Part I, Chapter 8 ? Building Blocks in Economics: The Problem of Choice (NCERT 2026 textbook; original questions checked against the official chapter PDF; live 3 Dec 2026, Worker 653083cf-5954-4ac8-9ab5-bf18f5ff9830) | 1 | 30 |
| 16i | Class 9 Social Science, Part I, Chapter 9 ? The Price Puzzle: What Drives the Market (NCERT 2026 textbook; original questions checked against the official chapter PDF; live 3 Dec 2026, Worker 69b3b199-5036-473f-8e97-77fa4d34a843) | 1 | 30 |
| 16j | Class 9 Social Science, Part II, Chapter 1 ? Oceans and Life (NCERT 2026 textbook; original questions checked against the official chapter PDF; live 3 Dec 2026; mixed-topic canaries excluded by Worker hotfix) | 1 | 30 |
| 16k | Class 9 Social Science, Part II, Chapter 2 ? Life on Earth (NCERT 2026 textbook; original questions checked against the official chapter PDF; live 3 Dec 2026, Worker 047c5c8f-835b-41f8-b6a7-08169573e731) | 1 | 30 |
| 16l | Class 9 Social Science, Part II, Chapter 3 ? Resistance and Resilience (1000?1700 CE) (NCERT 2026 textbook; original questions checked against the official chapter PDF; live 3 Dec 2026, Worker feaebbcf-e166-4567-9dac-224ca3cb2ef4) | 1 | 30 |
| 16m | Class 9 Social Science Part II Chapter 4 - Governance and Public Policy (NCERT 2026; 30 original questions checked against official PDF; live 2026-12-03; Worker d1e04e35-6910-4bc5-8568-e5c7f9eb7618) | 1 | 30 |
| 16n | Class 9 Social Science Part II Chapter 5 - Managing Your Personal Finances (NCERT 2026; 30 original questions checked against official PDF; live 2026-12-03; Worker 02eee6aa-689d-43e8-975c-b802dc1b3843) | 1 | 30 |
| 16o | Class 9 Social Science Part II Chapter 6 - From Ideas to Startups (NCERT 2026; 30 original questions checked against official PDF; live 2026-12-03; Worker ec4cfbfa-dfb2-4ede-b6a1-722751422172) | 1 | 30 |
| 17a | Class 10 English First Flight Units 1-9 (official 2026-27 reprint; original questions checked against unit PDFs; live 2026-12-03; Worker 0926978f-bc20-4dbf-ae3f-1222405a920e) | 9 | 270 |
| 17b | Class 10 English Footprints without Feet Chapter 1 - A Triumph of Surgery (NCERT 2026-27, 30 original MCQs checked against official chapter PDF jefp101; live 2026-12-03; Worker 25224c53-d1d3-4eb6-98ef-3d701ba12540) | 1 | 30 |
| 17c | Class 10 English Footprints without Feet Chapter 2 - The Thief's Story (NCERT 2026-27, 30 original MCQs checked against the chapter text; live 2026-12-03; Worker 0e600a69-f643-43fa-ad0e-65089b0625b3) | 1 | 30 |
| 17d | Class 10 English Footprints without Feet Chapter 3 - The Midnight Visitor (NCERT 2026-27, 30 original MCQs checked against official chapter PDF jefp103; live 2026-12-03; Worker b5970590-768f-4003-af32-b695bf1fd00e) | 1 | 30 |
| 17e | Class 10 English Footprints without Feet Chapter 4 - A Question of Trust (NCERT 2026-27, 30 original MCQs checked against official chapter PDF jefp104; live 2026-12-03; Worker 058a4ad0-9abc-4a44-83e7-7233e042e0fc) | 1 | 30 |
| 17f | Class 10 English Footprints without Feet Chapter 5 - Footprints without Feet (NCERT 2026-27, 30 original MCQs checked against official chapter PDF jefp105; live 2026-12-03; Worker d385554d-b0b7-4175-b65b-71dc0af282bd) | 1 | 30 |
| 17g | Class 10 English Footprints without Feet Chapter 6 - The Making of a Scientist (NCERT 2026-27, 30 original MCQs checked against official chapter PDF jefp106; live 2026-12-03; Worker e8a9f1f2-efe0-4b94-b39f-1237edf024ad) | 1 | 30 |
| 17h | Class 10 English Footprints without Feet Chapter 7 - The Necklace (NCERT 2026-27, 30 original MCQs checked against official chapter PDF jefp107; live 2026-12-03; Worker 3d5f2351-fee5-42a5-89f4-eda6261dee14) | 1 | 30 |
| 17i | Class 10 English Footprints without Feet Chapter 8 - Bholi (30 original MCQs; live 2026-12-03; Worker fb09bc14-542d-48b7-a4df-62a2560818d7; official PDF jefp108 had embedded-font extraction errors, so the narrative was checked against an accessible chapter rendering) | 1 | 30 |
| 17j | Class 10 English Footprints without Feet Chapter 9 - The Book That Saved the Earth (NCERT 2026-27, 30 original MCQs checked against official chapter PDF jefp109; live 2026-12-03; Worker ee36350f-a1e4-4369-a796-900dab721844) | 1 | 30 |
| 18 | Class 10 Geography, Contemporary India-II Chapters 1-7 (NCERT Reprint 2026-27; 30 original questions per chapter checked against official PDFs jess101-jess107; live 2026-12-03; Worker 535e4af1-fd90-4f94-bff7-469a490d35b8) | 7 | 210 |
| 19 | Class 10 Economics, Chapters 1-5 (NCERT 2026-27; 30 original questions each based on official PDFs jess201-jess205; live 2026-12-03; Worker 6ba61da7-9e40-418a-9ab3-63b5c00ce77f) | 5 | 150 |
| 20 | Class 10 History, Chapters 1-5 (NCERT 2026-27; 30 original questions each based on official PDFs jess301-jess305; live 2026-12-03; Worker 16f0d076-1e87-4546-88e3-74f79801129a) | 5 | 150 |
| 21 | Class 10 Political Science, Chapters 1-5 (NCERT 2026-27; 30 original questions each based on official PDFs jess401-jess405; live 2026-12-03; Worker 935dbd72-9036-4df4-b9c2-ee70ce90d704) | 5 | 150 |
| 22 | Class 11 Biology, Chapters 1-3 (NCERT 2026-27 reprint; 30 original MCQs per chapter checked against official PDFs kebo101-kebo103; live 2026-12-03; Worker 0a9df1e9-0544-4d38-a833-286b39a75002; rollback 599cb52d-f4b7-4361-806a-1168cbdc4fb8) | 3 | 90 |
| 23 | Class 11 Biology, Chapters 4-6 (NCERT 2026-27 reprint; 30 original MCQs per chapter checked against official PDFs kebo104-kebo106; live 2026-12-03; Worker 86424af1-c34e-4932-89ab-42215d82cf5c; rollback 8a7e7b95-7732-4ad1-bfcd-06900d8cf1b9) | 3 | 90 |
| 24 | Class 11 Biology, Chapters 7-9 (NCERT 2026-27 reprint; 30 original MCQs per chapter checked against official PDFs kebo107-kebo109; deployed 2026-12-03; manual Worker 69e40b1e-6678-48a6-ba9a-d7aa3c4bb6bd; active Worker after source sync 446e8672-bff2-43b8-993f-b64931641eb6; rollback d029ed25-65ea-42f8-bf4f-1e04e649092f) | 3 | 90 |

Batches 16-24 are complete. Class 9 Social Science has all 15 chapters live (450 questions). Class 10 English First Flight and Footprints without Feet have 18 units/chapters live (540 questions); Class 10 Social Science has 22 chapters live (660 questions). Class 11 Biology has Chapters 1-9 live (270 questions); the current Reprint 2026-27 contents lists 19 chapters in this book.


### Continuation checkpoint (3 Dec 2026, after Class 11 Biology Chapters 1-3)

- Completed and live: Classes 6-8 Social Science, Science, Maths and English; Class 9 Science, Maths, English and all 15 Social Science chapters; Class 10 Science, Maths, English and all 22 Social Science chapters; Class 11 Biology Chapters 1-3.
- Batch 22 adds 90 original questions (30 each) for The Living World, Biological Classification and Plant Kingdom, based on the official NCERT Class XI Biology Reprint 2026-27 chapter PDFs `kebo101.pdf` to `kebo103.pdf`. Existing general Biology Class 11 hub and its old question bank were preserved; only the chapter list was added.
- The official Class XI Biology Reprint 2026-27 contents page lists 19 chapters. Do not use the older preface's 22-chapter statement as the current inventory. Next, verify and add Chapters 4-19 from official chapter PDFs `kebo104.pdf` to `kebo119.pdf`, then inventory other current Classes 11-12 books.
- Source commit: `50b2a877d` (Class 11 Biology Chapters 1-3). Batch Worker: `0a9df1e9-0544-4d38-a833-286b39a75002`. Pre-batch rollback Worker: `599cb52d-f4b7-4361-806a-1168cbdc4fb8`. Builder reports 291 generated chapter pages; local sitemap has 1,796 URLs and the live sitemap has 1,788 after the Worker filters eight redirected legacy URLs. Search index: 883 entries, 46.2 KB gzip.
- Checks: all 13 CI commands passed; page parity passed on a UTF-8 rerun (the first Windows run used the wrong default encoding); Wrangler dry-run passed. Live production pages, canonicals, hub links, sitemap and robots returned expected results; the three quiz rounds each served 20 and answer checks matched the source bank for sampled bank questions. The Worker also appends its existing valid science canary questions to some Biology rounds. Raw bank URLs return 404. `workers.dev` includes `X-Robots-Tag: noindex, nofollow`; production pages have no noindex header.
- Playwright checks for all three new pages passed at 390px and 1366px: ten sample questions visible, answer reveal works, and no horizontal overflow. The repository's separate `browser_smoke.py` still failed on its pre-existing Simple Interest fixture before reaching NCERT; the new-page smoke was run separately and passed.
- For each next batch: verify official chapter text and edition; write roughly 30 original paraphrased questions per chapter; validate all answer keys/options and dedupe against the existing bank; build, run CI/parity, dry-run, commit, fast-forward `main`, deploy through Wrangler, and test live routes/API before recording exact Worker IDs.

### Continuation checkpoint (3 Dec 2026, after Class 11 Biology Chapters 4-6)

- Batch 23 is live: Animal Kingdom, Morphology of Flowering Plants and Anatomy of Flowering Plants, with 30 original paraphrased questions each (90 total), based on the official NCERT Class XI Biology Reprint 2026-27 PDFs `kebo104.pdf` to `kebo106.pdf`. Existing Class 11 Biology hub and prior pages/content are preserved; only the chapter-list block grew.
- New routes: `/ncert/biology/class11/animal-kingdom/`, `/morphology-of-flowering-plants/`, and `/anatomy-of-flowering-plants/`. Search index, canonical pages, sitemap and interactive Worker quiz bank were updated. No Redis/Supabase writes.
- Content commit: `3605b27c0`. Worker: `86424af1-c34e-4932-89ab-42215d82cf5c`. Previous active Worker for rollback: `8a7e7b95-7732-4ad1-bfcd-06900d8cf1b9`.
- All 13 CI/parity checks passed (including page parity: 114 changed pages, 55 question cards, no lost content); `build-search-index.cjs --check`, structural bank validation and Wrangler dry-run passed. Live: all three routes 200 with correct canonical and indexable directives; each API round served 20 and answer-check succeeded; hub links and sitemap entries present; direct bank URL 404; workers.dev returns `X-Robots-Tag: noindex, nofollow`.
- Local sitemap has 1,799 URLs; the search index is 46.3 KB gzip. Continue with official Biology Chapters 7-19 (`kebo107.pdf` to `kebo119.pdf`), verifying current titles against the Class XI Biology contents page before drafting; then inventory current Class 11-12 subject books.

### Continuation checkpoint (3 Dec 2026, after Class 11 Biology Chapters 7-9)

- Batch 24 is live: Structural Organisation in Animals, Cell: The Unit of Life, and Biomolecules, 30 original paraphrased MCQs each (90 total), based on official NCERT Class XI Biology Reprint 2026-27 PDFs `kebo107.pdf` to `kebo109.pdf`. Current contents-page titles and chapter numbers were checked; no legacy numbering was assumed.
- Routes are under `/ncert/biology/class11/`. The existing hub and previous chapters were preserved except for the chapter list and search-index pointer. All 90 items pass structure and Worker eligibility; all three pages have the existing interactive 20-question flow.
- Source commit: `e001cb37e`. Manual Worker: `69e40b1e-6678-48a6-ba9a-d7aa3c4bb6bd`; current active version after automatic source sync: `446e8672-bff2-43b8-993f-b64931641eb6`; pre-batch rollback: `d029ed25-65ea-42f8-bf4f-1e04e649092f`.
- All 13 CI/parity commands passed; search-index freshness, Worker eligibility and Wrangler dry-run passed. Page parity checked 117 changed pages and 85 question cards with no content loss. Browser smoke passed at 390px and 1366px: 10 sample cards, answer reveal, no horizontal overflow. Live checks on both versions returned 200 for all three pages; all API rounds returned 20 and answer checks matched the banks; hub links and sitemap entries are present; direct bank URL is 404; `workers.dev` remains noindex. Live sitemap: 1,794 URLs; local sitemap: 1,802.
- Next verify current official Class XI Biology Chapters 10-19 (`kebo110.pdf` to `kebo119.pdf`) against the current contents page, then continue the supported Classes 11-12 subject inventory. Do not use an older textbook?s sequence in place of this reprint.

### Historical checkpoint (3 Dec 2026)

- Completed and live: Classes 6–8 in Social Science, Science, Maths and English; Class 9 in Science, Maths and English; Class 10 in Science and Maths, plus English First Flight Units 1-9 and all nine Footprints without Feet chapters.
- Completed: Class 9 Social Science, all 15 chapters live (450 questions); Class 10 First Flight, all 9 units live (270 questions); and Footprints without Feet all nine chapters (270 questions). Pages use the existing hubs and interactive `/api/quiz/round` flow.
- Next: add the 22 Class 10 Social Science chapters to the existing Geography, Economics, History and Political Science hubs, then inventory eligible Classes 11-12 books from current official NCERT editions.
- Then: the eligible Classes 11–12 subjects listed in `docs/NCERT-HANDOFF-FOR-CLAUDE.md`, after verifying current official books and chapter inventories.
- Do not treat the original 535-chapter inventory as final until reconciled against current editions and completed rollout. The builder reports 259 generated chapter pages.
- Latest deployed source commit: `b8091035b` (Class 10 Geography Chapters 1-7). Worker version: `535e4af1-fd90-4f94-bff7-469a490d35b8`. Previous production Worker version for rollback: `4052fd1f-78e0-4edf-b591-fbc10b8008bd`. Builder reports 273 generated chapter pages; the committed sitemap has 1,778 URLs and the live Worker filters eight redirected legacy URLs.

## Continuation checkpoint (3 Dec 2026, after Footprints Chapter 9)

- Classes 6-9 work and Class 10 Science, Maths and English are live. Class 10 English now includes all First Flight Units 1-9 and all Footprints without Feet Chapters 1-9.
- Next scope: Class 10 Social Science: Geography 7, Economics 5, History 5, Political Science 5 (22 chapters). Existing subject hubs are the intended destinations; preserve their canonical URLs and existing content. Do not create chapter pages until each current NCERT chapter PDF has been checked and the question bank is prepared.
- Official NCERT current-book PDFs checked by HTTP HEAD (all returned 200): Geography prelims/Chapter 1 `jess1ps.pdf`/`jess101.pdf`; Economics `jess2ps.pdf`/`jess201.pdf`; History `jess3ps.pdf`/`jess301.pdf`; Political Science `jess4ps.pdf`/`jess401.pdf`. Verify the remainder through `jess1NN.pdf` to `jess4NN.pdf` and confirm each title against its book before drafting.
- Then inventory the eligible Classes 11-12 official books and verify current chapter lists and subject hubs before writing. Handoff TODO already lists Physics, Chemistry, Biology, Maths, English, History, Geography, Polity and Economics.
- Latest deployment contains 266 generated chapter pages and 1,771 sitemap URLs. Source commit `4128eb3c3`; Worker `ee36350f-a1e4-4369-a796-900dab721844`; previous Worker `fb09bc14-542d-48b7-a4df-62a2560818d7`.
- Caveat: Footprints Chapter 8 (`jefp108.pdf`) downloaded, but embedded-font errors prevented text extraction/rendering for story pages. Its factual set was checked against an accessible chapter rendering; keep this limitation visible and seek a direct manual spot-check if available.

## Part II books (verified 2 Dec 2026)

Part II textbooks restart chapter numbering at 1. Verified from the chapter headers of the source text:
gees2 (Class 7 SS Part 2) prints "CHAPTER … 1" to "8"; hees2 (Class 8 SS Part 2) prints 1 to 8.
The chapter table keeps a running number (13–20, 8–15) for ordering; pages, titles and bank metadata use
`part` + `pn` (the number printed in the book), e.g. "Part 2, Chapter 1". URLs are slug-based and unaffected.

## Search index budget

Chapter pages are stored compactly in `index.c` (one short row per chapter) and expanded in the browser by
`MGSearch.expand`. Budget: 40 KB gzip for everything except chapter pages, plus at most 64 B gzip per chapter page
(about 40 B each today). At ~535 chapters the file will be roughly 55–60 KB gzip; it is fetched lazily (idle or first
search) and cached by content hash.


## Historical checkpoint (3 Dec 2026, after Class 10 Geography)

- Completed and live: Class 10 Geography Chapters 1-7, 210 original MCQs total, 30 per chapter, based on official NCERT Contemporary India-II Reprint 2026-27 PDFs `jess101.pdf` through `jess107.pdf`.
- Live routes use existing `/ncert/geography/class10/` hub and preserve its canonical URL and prior content. Chapter routes are in the sitemap; the quiz uses the existing Worker round/check API. Direct bank URLs remain blocked.
- Latest commit: `b8091035bdfa292d6077ea8e74b882b4330df2d2`; deployed Worker `535e4af1-fd90-4f94-bff7-469a490d35b8`; rollback Worker `4052fd1f-78e0-4edf-b591-fbc10b8008bd`.
- At this checkpoint, Class 10 Economics, History and Political Science were still outstanding. See the latest checkpoint below for current status.


## Historical checkpoint (3 Dec 2026, after Class 10 Economics)

- Batch 19 is live: Economics Chapters 1-5 (Development; Sectors of the Indian Economy; Money and Credit; Globalisation and the Indian Economy; Consumer Rights), 30 original paraphrased questions each (150 total), grounded in NCERT Class 10 Understanding Economic Development Reprint 2026-27 PDFs `jess201.pdf` to `jess205.pdf`. The Consumer Rights set describes the 1986 Act as historical chapter context, not current legal advice.
- New routes are under `/ncert/economics/class10/<chapter>/`; the existing hub `/ncert/economics/class10/` keeps its canonical and gains only the chapter list. Questions are served/scored through the existing Worker API; direct bank access remains blocked.
- Commit: `a390c99ef`; deployed Worker: `6ba61da7-9e40-418a-9ab3-63b5c00ce77f`; previous production Worker for rollback: `eb39caf7-a7fe-4144-98ee-35c0d197a5e6`.
- Validation: all 14 CI/parity checks passed; full site asset dry-run passed. Five live routes returned 200; five quiz rounds returned 20 questions and answer checks matched the local banks; private bank URL returned 404. The current sitemap has 1,783 committed entries and 1,775 live entries (8 legacy redirect URLs filtered).
- At this checkpoint, Class 10 History and Political Science were still outstanding. See the latest checkpoint below for current status.


## Continuation checkpoint (3 Dec 2026, after Class 10 History)

- Batch 20 is live: Class 10 History Chapters 1-5 (The Rise of Nationalism in Europe; Nationalism in India; The Making of a Global World; The Age of Industrialisation; Print Culture and the Modern World), 30 original questions per chapter (150 total), based on official NCERT India and the Contemporary World - II Reprint 2026-27 PDFs `jess301.pdf` to `jess305.pdf`.
- The five chapter routes use the existing `/ncert/history/class10/` hub, which retains its canonical URL and existing content. Practice loads through the existing Worker round/check API; raw bank files remain blocked.
- Commit: `887e5da64a2d899a723bbdc5a84e42e1275c8703`; Worker version: `16f0d076-1e87-4546-88e3-74f79801129a`; previous active Worker for rollback: `ec3cf13f-4861-41e9-a478-a5cc82d9b04a`.
- All 14 CI/parity checks passed; question structure and duplicate checks passed; Wrangler dry-run passed. Live: all five pages 200 and canonical; rounds returned 20 questions, answer checks matched all five local banks; hub links and sitemap entries present; direct bank URL 404; search index 200. Local sitemap has 1,788 URLs; live filtered sitemap has 1,780.
- Next: Class 10 Political Science Chapters 1-5 (`jess401.pdf` to `jess405.pdf`). After that, inventory current Classes 11-12 NCERT books and chapter lists before writing.


## Batch 25 — Class 11 Biology Chapters 10-12 (3 Dec 2026)

- Added Cell Cycle and Cell Division, Photosynthesis in Higher Plants, and Respiration in Plants using the current NCERT Class XI Biology Reprint 2026-27 chapters and official PDFs `kebo110.pdf` to `kebo112.pdf`. Each bank contains 30 original paraphrased questions with four options and an explanation (90 total); chapter summaries, key points, canonical chapter routes, hub list, sitemap, and search-index regression cases were added. No legacy hub SEO content was removed.
- Validation: all three banks had 30/30 questions accepted by `worker/practice-eligibility.cjs`, distinct question stems, unique IDs and valid option indexes; 10 example questions rendered per route. Search tests: 164 passed. All 13 integrity/parity commands exited 0 after rerunning the parity check under Python UTF-8 mode; parity covered 111 pages with no lost text, links, metadata, headings, or question cards. `wrangler deploy --dry-run` passed (1,213.04 KiB, 262.51 KiB gzip). Desktop/mobile browser checks passed at 1366px and 390px for all 3 pages, with answer reveal and no horizontal overflow.
- Deployment: source commit `31c07e2876665caaeb5b022ecb87e94afd84c8e8`; manual Worker `2b903784-7397-404a-9e3a-ca7c267e1a06`; Cloudflare source-sync active Worker `800f81fc-b0ff-4da0-a962-4664792ddfa6`; pre-batch rollback Worker `35b6b094-3f59-46fc-9e93-a31b00a83be3`.
- Live checks on the active Worker: all 3 pages returned 200 with their canonical URL and no noindex; each round returned 20 questions; answer checks matched the local bank and returned explanations; direct bank URLs returned 404. Hub links, all 3 sitemap entries, robots sitemap directive, search index URL and live sitemap (1,797 URLs) verified. Local sitemap has 1,805 URLs.
- Remaining scope: Class 11 Biology Chapters 13-19; then reconcile current Class 11-12 editions and chapter inventories for the supported subjects.


## Batch 26 — Class 11 Biology Chapters 13-15 (3 Dec 2026)

- Added Plant Growth and Development, Breathing and Exchange of Gases, and Body Fluids and Circulation from official Class XI Biology Reprint 2026-27 PDFs `kebo113.pdf` to `kebo115.pdf`. Each chapter has 30 original paraphrased MCQs with explanations (90 total), a six-point chapter summary, its canonical page, hub entry, sitemap route and search regression case. Existing hub SEO content and URLs remain unchanged.
- Validation: 30/30 usable questions per bank; question IDs/options/indexes/explanations structurally checked. Search tests: 167 passed. All 13 repository integrity/parity commands exited 0; parity covered 111 pages with no content/link/metadata losses. Wrangler production-equivalent dry-run passed (1,213.04 KiB; 262.51 KiB gzip). Browser checks passed on all 3 pages at 390px and 1366px, including interactive answer reveal and no horizontal overflow.
- Deployment: source commit `fe2e4ed2b4f93173b1befdc5c92185f8c26b7536`; manual Worker `32950f2c-fd71-4d9d-9f7f-f0638a9ef820`; active Cloudflare source-sync Worker `cbd1b755-6c2e-4c17-8056-a98a2bc16a00`; pre-batch rollback Worker `ec4d33dd-8529-4171-8e9f-250e657096c5`.
- Live smoke on the active Worker: each page is 200, canonical and indexable; hub/sitemap links and robots sitemap directive are present; each quiz round returns 20 questions; answer checks match the local bank and return explanations; raw bank URLs return 404; search index is available. Live sitemap has 1,800 URLs; local sitemap has 1,808.
- Next: Class 11 Biology Chapters 16-19 (`kebo116.pdf` through `kebo119.pdf`), then reconcile the next supported current Class 11-12 textbook/subject inventory.


## Batch 27 — Class 11 Biology Chapters 16-19 (3 Dec 2026)

- Completed the current Class XI Biology Reprint 2026-27 chapter sequence with Excretory Products and Their Elimination, Locomotion and Movement, Neural Control and Coordination, and Chemical Coordination and Integration, based on official PDFs `kebo116.pdf` to `kebo119.pdf`. Each has 30 original paraphrased MCQs with explanations; the four pages, metadata, hub entries, sitemap routes and search regression cases bring Class 11 Biology to 19 chapters and 570 questions total.
- Validation: all four banks passed structural and `usable(q)` checks (30 questions each); search suite 171 passed. All 13 integrity/parity commands exited 0; parity covered 111 pages without content/link/metadata loss. Wrangler dry-run passed (1,213.04 KiB, 262.51 KiB gzip). Eight browser checks (four pages at 390px/1366px) passed with answer reveal and no horizontal overflow.
- Deployment: content commit `03f9892c48f5bee914b4673d64cea37f848b67fb`; manual Worker `12879bb3-5c22-4419-b7a9-279dd55c3cf6`; active Cloudflare source-sync Worker `238735ea-e93f-447f-a487-69732a9ea371`; pre-batch rollback Worker `cbd1b755-6c2e-4c17-8056-a98a2bc16a00`.
- Live smoke on the active Worker: four pages 200 with correct canonical/indexability; hub and sitemap links, robots sitemap declaration and search index passed. Each interactive round returned 20 items, answer checks matched local keys and returned explanations, and raw question-bank URLs returned 404. After brief edge propagation, all four routes returned 200 on three consecutive passes. Live sitemap contains 1,804 URLs; local sitemap contains 1,812.
- Class 11 Biology Chapters 1-19 are complete. Next reconcile current Class 11-12 editions and chapter inventories for the supported subjects before writing more content.


## Batch 28 ? Class 11 Physics Chapters 1?3 (4 Dec 2026)

- Added Units and Measurements, Motion in a Straight Line, and Motion in a Plane using the official NCERT Class XI Physics Reprint 2026?27 PDFs `keph101.pdf` to `keph103.pdf`. Each chapter has 30 original paraphrased questions with explanations (90 total), a chapter summary/key points, a canonical route, hub entry, sitemap URL, and search regression coverage. Existing hub content and canonical URL were preserved.
- Validation: all 30 questions in each bank passed the practice eligibility and structure checks; deterministic calculation assertions passed for representative mechanics questions. Search tests: 177 passed. All 13 CI/parity commands passed; parity covered 111 existing pages without lost content, links, metadata, headings, or question cards. Browser smoke passed for all 3 pages at 390px and 1366px (10 checks, answer reveal, no horizontal overflow). Wrangler dry-run passed (1,213.04 KiB; 262.51 KiB gzip).
- Source commit: `dce2307c69d22fa5b7ab7915f33c926441e0c9e7` (also pushed to GitHub `main`). Production Worker: `b1b0e200-1598-42e7-9c09-4756ed0a125f`; pre-batch rollback Worker: `aa935f9e-8345-4d18-982f-424bbfb84c04`.
- Live checks: all 3 routes returned 200 with their correct canonical and no `noindex`; quiz rounds returned 20 questions; answer checks matched local bank keys and returned explanations; raw bank URLs returned 404. Physics Class 11 hub links, sitemap entries, robots sitemap directive, and search index passed. Live sitemap: 1,807 URLs.
- Next: continue reconciling supported current Class 11?12 NCERT books against official reprint text. Physics chapters 4 onward are the next confirmed sequence; verify the remaining chapter titles and book edition before writing.


## Batch 29 ? Class 11 Physics Chapters 4?6 (4 Dec 2026)

- Added Laws of Motion, Work, Energy and Power, and Systems of Particles and Rotational Motion using official NCERT Class XI Physics Reprint 2026?27 PDFs `keph104.pdf` to `keph106.pdf`. Each chapter has 30 original paraphrased questions with explanations (90 total), a chapter summary/key points, canonical route, hub entry, sitemap URL, and search regression coverage. Existing hub copy and canonical URL were preserved.
- Validation: all three banks passed structure, unique-ID/options/index and publication-eligibility checks (30/30 each). Representative force, impulse, energy, centre-of-mass and rotational calculations were independently checked. Search suite: 177 passed. All 13 repository CI/parity checks passed; parity covered 111 pages with no content, link, metadata, heading or question-card loss. Browser checks passed on all three routes at 390px and 1366px, including correct-answer selection, answer explanation and no horizontal overflow. Wrangler dry-run passed (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `48d8db2bd`; pushed to GitHub `main`. Manual Cloudflare Worker `6b6856b1-3a52-4b7a-85da-2de1858df4df`; pre-batch rollback Worker `9301984f-fc40-480a-a216-2576bc31a1ff`.
- Live checks: all three routes returned 200, canonical and indexable. Quiz rounds returned 20 questions; answer checks matched local keys and returned explanations; raw bank URLs returned 404. Physics Class 11 hub links, all three sitemap routes, robots sitemap declaration and search index passed. Live sitemap has 1,810 URLs; local sitemap has 1,818 (eight legacy redirects are filtered from the live sitemap).
- Next: Class 11 Physics Chapter 7 (Gravitation; official PDF `keph107.pdf`) followed by Part II Chapters 8?14. Confirm chapter titles and reprint metadata from the official PDFs before preparing each batch. Other supported Class 11?12 subjects still need edition reconciliation and inventory.


## Batch 30 ? Class 11 Physics Chapters 7?9 (4 Dec 2026)

- Added Gravitation, Mechanical Properties of Solids, and Mechanical Properties of Fluids using current official NCERT Class XI Reprint 2026?27 PDFs `keph107.pdf`, `keph201.pdf`, and `keph202.pdf`. Each chapter has 30 original paraphrased questions and explanations (90 total), chapter summary/key points, canonical route, hub entry, sitemap URL, and search regression coverage. Four Gravitation options were expanded to meet the existing minimum readability rule; no answer keys changed. Existing hub content/canonical were preserved.
- Validation: 30/30 questions in each bank passed structure and publication eligibility, with distinct IDs/stems/options. Deterministic checks passed for gravitational field/period ratios, stress/strain/Young modulus, hydrostatic pressure, hydraulic force, buoyancy and continuity calculations. Search suite: 180 passed. All 13 CI/parity checks passed; parity covered 111 pages with no lost text, links, metadata, headings, or question cards. Browser checks passed at 390px and 1366px across the three routes, including answer selection/reveal and no overflow. Wrangler dry-run passed (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `a89e2fc9e`; pushed to GitHub `main`. Manual Worker `e5f2e38c-ba5a-4ee3-ac0c-349bbd49841c`; pre-batch active rollback Worker `89395556-14b8-451f-94fb-fd9ed8184dba`.
- Live checks: all three routes returned 200 with correct canonical and no noindex. Each round returned 20 questions; answer checks matched local answer keys and returned explanations; raw question-bank URLs returned 404. Hub links, three sitemap entries, robots sitemap declaration and search index passed. Live sitemap has 1,813 URLs; local sitemap has 1,821 (eight legacy redirects are filtered from the live sitemap).
- Class 11 Physics Chapters 1?9 are live (270 questions). Next: verify and add Physics Chapters 10?14 from the official Part II reprint; then continue edition reconciliation for remaining supported Class 11?12 subjects.


## Batch 31 - Class 11 Physics Chapters 10-12 (4 Dec 2026)

- Added Thermal Properties of Matter, Thermodynamics and Kinetic Theory using official NCERT Class XI Physics Reprint 2026-27 PDFs `keph203.pdf` through `keph205.pdf`. Each chapter has 30 original paraphrased practice questions with explanations (90 total), chapter summary/key points, canonical route, Class 11 hub entry, sitemap URL and search regression coverage. These are MindGains practice questions, not PYQs.
- Validation: all 30 questions per bank passed structure and publication eligibility; representative numerical calculations and kinetic-theory relations were independently checked. Search suite: 183 passed. All 13 repository CI checks and parity passed (111 pages); Cut-Off Run launch checks passed. Browser smoke passed for each page at 390px and 1366px, including quiz launch, answer check and no horizontal overflow. Wrangler dry-run passed (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `cca48563d8c446a0c1cc781a66bdd54b1be9d3e7`; pushed to GitHub `main`. Manual Worker `3b39fa47-ede3-4051-b51c-b447349e5d7c`; pre-batch rollback Worker `0a2b0e37-3d74-43bd-82f3-ad9a88416212`.
- Live checks: all three routes returned 200, with correct canonical and indexability. Each round returned 20 questions; answer checks matched local answer keys and returned explanations; raw bank URLs returned 404. Hub links, three sitemap entries, robots sitemap directive and search index passed. Live sitemap has 1,816 URLs; local sitemap has 1,824 (eight legacy redirects are filtered from the live sitemap).
- Class 11 Physics Chapters 1-12 are live (360 questions). Next: verify official reprint titles/text for Chapters 13-14, then continue the current Class 11-12 subject inventory.


## Batch 32 - Class 11 Physics Chapters 13-14 (4 Dec 2026)

- Added Oscillations and Waves using official NCERT Class XI Physics Reprint 2026-27 PDFs `keph206.pdf` and `keph207.pdf`; extracted title pages confirm Chapter Thirteen and Chapter Fourteen respectively. Each chapter has 30 original paraphrased practice questions with explanations (60 total), chapter summary/key points, canonical route, Class 11 hub entry, sitemap URL and search regression coverage. These are MindGains practice questions, not PYQs.
- Validation: both banks passed structure and publication eligibility (30/30 each); period/frequency, SHM, pendulum, travelling-wave, standing-wave, string-speed and beat calculations were checked. Search suite: 185 passed. All 13 repository CI checks and parity passed (111 pages); Cut-Off Run launch checks passed. Browser smoke passed for each page at 390px and 1366px, including quiz launch, answer check and no horizontal overflow. Wrangler dry-run passed (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `13bcd36979f40b0544c2ff1391a6bf380f74ae2f`; pushed to GitHub `main`. Manual Worker `8c0e2777-b96f-49bb-8e10-37f653ddaba4`; pre-batch rollback Worker `e01c4cb0-482f-46f2-9517-119609d4d955`.
- Live checks: both routes returned 200, with correct canonical and indexability. Each round returned 20 questions; answer checks matched local answer keys and returned explanations; raw bank URLs returned 404. Hub links, two sitemap entries, robots sitemap directive and search index passed. Live sitemap has 1,818 URLs; local sitemap has 1,826 (eight legacy redirects are filtered from the live sitemap).
- Class 11 Physics Chapters 1-14 are live (420 questions). Next reconcile the official current Class 11-12 textbook inventory before writing more chapters.


## Batch 33 - Class 11 Chemistry Chapters 1-3 (4 Dec 2026)

- Added Some Basic Concepts of Chemistry, Structure of Atom, and Classification of Elements and Periodicity in Properties from official NCERT Chemistry Class XI Reprint 2026-27 PDFs `kech101.pdf` to `kech103.pdf`. Each has 30 original paraphrased practice questions with explanations (90 total), unit summary/key points, canonical route, class-hub entry, sitemap URL and search regression coverage. These are MindGains practice questions, not PYQs.
- Validation: all three banks passed structure and publication eligibility (30/30 each); seven mole, molarity and stoichiometry calculations were asserted independently. Search suite: 188 passed. All 13 repository CI checks and parity passed (111 pages); Cut-Off Run launch checks passed. Browser smoke passed at 390px and 1366px for all three pages, including quiz launch, answer check and no horizontal overflow. Wrangler dry-run passed (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `6650c8d75c06895958db3c4a405d3055ef3c3318`; pushed to GitHub `main`. Manual Worker `0c822c7d-7885-4aba-a45f-a26be96da59b`; pre-batch rollback Worker `d9b8128f-a81e-4aea-b9cf-81ca719dce53`.
- Live checks: all three routes returned 200 with correct canonical and indexability. Each round returned 20 questions; answer checks matched local keys and returned explanations; raw question-bank URLs returned 404. Chemistry hub links, sitemap entries, robots sitemap declaration and search index passed. Live sitemap has 1,821 URLs; local sitemap has 1,829 (eight legacy redirects are filtered from the live sitemap).
- Class 11 Chemistry Chapters 1-3 are live (90 questions). Next continue reconciling current Class 11-12 books, prioritising Chemistry chapters 4 onward.


## Batch 34 - Class 11 Chemistry Chapters 4-6 (4 Dec 2026)

- Added Chemical Bonding and Molecular Structure, Thermodynamics and Equilibrium using official NCERT Chemistry Class XI Reprint 2026-27 PDFs `kech104.pdf` through `kech106.pdf`; extracted unit headings verified the titles. Each has 30 original paraphrased questions with explanations (90 total), unit notes, canonical route, hub entry, sitemap URL and search regressions. These are MindGains practice questions, not PYQs.
- Validation: all three banks passed structural/publication checks (30/30 each); five enthalpy, equilibrium, pH and solubility calculation assertions passed. Search suite: 191 passed. All 13 repository CI checks and parity passed (111 pages); Cut-Off Run checks passed. Browser smoke passed at 390px and 1366px for all pages, including interactive answer flow and no overflow. Wrangler dry-run passed (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `3e10ce562fb7fa46fe5a761f7e29598d13366621`; pushed to GitHub `main`. Manual Worker `2b37f7b9-2e6a-4d9d-b13d-1c29b0596813`; pre-batch rollback Worker `498a3079-8445-4d12-b650-aa0166e19c52`.
- Live checks: all three routes returned 200 with canonical and indexable metadata. Each round returned 20 questions; live answer checks matched local keys and returned explanations; raw banks returned 404. Hub links, three sitemap entries, robots sitemap declaration and search index passed. Live sitemap has 1,824 URLs; local sitemap has 1,832 (eight legacy redirects are filtered from the live sitemap).
- Class 11 Chemistry Units 1-6 are live (180 questions). Next verify and add the remaining current Chemistry units.


## Batch 35 - Class 11 Chemistry Units 7-9 (4 Dec 2026)

- Added Redox Reactions, Organic Chemistry: Some Basic Principles and Techniques, and Hydrocarbons from official NCERT Chemistry Class XI Reprint 2026-27 PDFs `kech201.pdf` through `kech203.pdf`. Unit headings and scope were checked against the PDFs (Unit 8 text extraction is font-encoded; pages were visually reviewed). Each unit has 30 original paraphrased practice questions with explanations, chapter notes, a canonical route, hub entry, sitemap URL and search regression. Not PYQs.
- Validation: all 90 questions passed structure, uniqueness and publication-eligibility checks (30/30 per bank). Chemistry rules and representative oxidation-number/formula questions were independently checked. Search test: 194 passed. Full 13-check run had 12 pass and one stale-index failure; rebuilding the search index fixed it, and the search suite then passed 194/194. The other 12 checks passed, including 111-page parity and Cut-Off Run checks. Responsive browser smoke passed on all three pages at 390px and 1366px (quiz round, answer check, explanation reveal, no horizontal overflow). Wrangler dry-run passed (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `be1cf3874eba530bc4980c82c6f81ccfb4929c3e`; pushed fast-forward to GitHub `main`. Manual deploy Worker `f1d8cd70-17c8-4576-a778-3d3d1d6b6150`; subsequent active Worker `941e7dbb-3e3d-451d-bdf4-8d25aa626b51`; recorded rollback baseline `f1b45171-1729-46d0-b173-753d6a8cf910`.
- Live checks: all three routes returned 200 with canonical/indexable metadata. Each Worker round returned 20 questions and live answer checks matched local keys with explanations; raw bank URLs returned 404. Hub links, sitemap, robots sitemap declaration and search index passed. Live sitemap has 1,827 URLs; local sitemap has 1,835 (eight legacy redirects are filtered from the live sitemap).
- Class 11 Chemistry Units 1-9 are live (270 questions). Next reconcile the remaining current Class 11-12 books before selecting the next batch.


## Batch 36 - Class 11 Maths Chapters 1-3 (4 Dec 2026)

- Added Sets, Relations and Functions, and Trigonometric Functions from official NCERT Class XI Mathematics Reprint 2026-27 PDFs `kemh101.pdf` to `kemh103.pdf`. Each chapter has 30 original paraphrased MCQs with explanations, chapter notes, a canonical chapter URL, Class 11 hub entry, sitemap URL and search regression coverage. These are MindGains practice questions, not board PYQs.
- Added the missing `/ncert/maths/class11/` hub and linked it from the existing Maths subject page. The hub has chapter-wise and mixed-round entry points. Chapter links show compact titles without question totals or extra labels; the all-practice CTA uses an inline icon and has an immediately visible label. Applied the same generated chapter-link cleanup to existing NCERT chapter pages.
- Validation: 90/90 questions passed structural/publication eligibility, unique-ID/stem, source provenance and deterministic key assertions. Search suite 194/194; all 14 repository integrity checks passed; parity passed across 477 changed pages and 4,175 existing question cards with no lost page content. Class navigation passed across 36 chapter hubs; Cut-Off Run checks passed. Wrangler dry-run read 7,952 assets (1,213.04 KiB; 262.51 KiB gzip). Local Worker browser smoke passed at 390px and 1366px: quiz delivery, answer feedback, title-only chapter links and no horizontal overflow.
- Source commit: `fb0a1570731d1b037df7c4ad4d7632a346c39b2f`. Previous active production Worker: `43fc4090-bca5-419d-b386-d10c555945e6`. Deployed Worker: `69735c26-c426-49bd-905d-4eab965967ff`.
- Live checks: hub and all three chapter routes returned 200 with production canonicals and no noindex; routes appear in the sitemap and robots sitemap directive is present. Quiz API delivered 20 questions and checked an answer with an explanation; raw bank URL returned 404. `workers.dev` output carries `X-Robots-Tag: noindex, nofollow`. No Redis, Supabase or other production database writes were made.
- Next: Class 11 Maths Chapters 4-6 from official PDFs `kemh104.pdf` to `kemh106.pdf`; verify the reprint titles/text before drafting their questions. The app's Redis-bank rollout remains separate and untouched.


## Batch 37 - Class 11 Maths Chapters 4-6 (4 Dec 2026)

- Added Complex Numbers and Quadratic Equations, Linear Inequalities, and Permutations and Combinations from the official NCERT Class XI Mathematics Reprint 2026-27 PDFs `kemh104.pdf` to `kemh106.pdf`. Each bank has 30 original MindGains questions (90 total), explanations, chapter notes, canonical route, hub entry, sitemap entry, and search-index coverage. The reproducible builder is `scripts/audit/build-class11-maths-4-6.cjs`; it replaces these chapter entries idempotently.
- Validation: 180/180 Class 11 Maths questions (Chapters 1-6) pass structure, option/index, unique ID/stem, source and publication eligibility checks. Deterministic key assertions cover complex arithmetic, modulus, powers, quadratic roots, negative-coefficient inequality reversal, point-in-half-plane boundary handling, permutations, and combinations. Search suite: 194 passed. All 13 repository integrity checks passed; `verify_history.cjs` printed its known missing-at-old-baseline bank paths but exited 0. Full parity passed (114 existing HTML pages, 30 question cards; no lost content, links, metadata, canonicals or JSON-LD). Responsive browser checks passed at 390px and 1366px on all three routes (10 examples, answer reveal, canonical, zero horizontal overflow). Local Worker delivered 20-question rounds and API answer/explanation matched each bank; raw banks returned 404. Wrangler dry-run passed (7,972 files; 1,213.04 KiB, 262.51 KiB gzip).
- Sitemap and robots checks: all three canonical URLs are linked from the Class 11 Maths hub and included in sitemap.xml; the production sitemap declaration remains present in robots.txt. No route or redirect configuration changed.
- Source commit `e74eae7e5d4324d6c60909ae64defc14271f062b`, pushed fast-forward to GitHub `main`. Previous active Worker: `441cd8c9-0097-42e7-8a80-6369aea6530d`. Deployed Worker: `5f6eeebe-c96e-4344-9ca6-0e841b3e3f29`.
- Live checks: all three routes returned 200 with production canonical and indexable metadata, and appear in the live sitemap. Each Worker round served 20 questions; answer checks returned valid keys and explanations; raw bank URLs returned 404. robots.txt sitemap declaration is present and `workers.dev` returns `X-Robots-Tag: noindex, nofollow`. No Redis, Supabase, or production database writes were made.
- Next: continue Class 11 Mathematics Chapters 7-9, then reconcile remaining Class 11 and Class 12 books. Redis/Supabase and app-bank rollout remain separate and untouched.

## Batch 38 - Class 11 Maths Chapters 7-9 (4 Dec 2026)

- Added Binomial Theorem, Sequences and Series, and Straight Lines from official NCERT Class XI Mathematics Reprint 2026-27 PDFs `kemh107.pdf` to `kemh109.pdf`. Each bank has 30 original MindGains questions (90 total), explanations, chapter notes, canonical route, Class 11 hub entry, sitemap entry, and search-index coverage. Builder: `scripts/audit/build-class11-maths-7-9.cjs` (idempotent).
- Validation: Class 11 Maths now has 270 questions across Chapters 1-9; the dedicated gate passed 270/270, deterministic formula/key assertions passed, search suite passed 194/194, and all 13 repository integrity checks plus full parity passed. Wrangler production-equivalent dry-run passed. Local Worker/API and responsive browser checks passed at 390px and 1366px, including 20-question delivery, answer/explanation consistency, and no horizontal overflow.
- Sitemap and live checks: all three chapter URLs returned HTTP 200 with matching production canonicals, indexable metadata, and sitemap inclusion. Live Worker rounds served 20 questions; answer checks matched bank keys and returned explanations; raw bank paths returned 404. robots.txt retains its sitemap declaration; `workers.dev` is noindex. No production database writes were made.
- Source commit `c47f6b588048312622c5a41eb60b7b7a5e87e45f`. Wrangler reported deployment `2cdf47db-12cd-4715-8a14-0c6a96bd4c42`; a subsequent active-version read showed `279024d4-57cb-4469-87b8-3b0ce419534c` at 100%. Live checks confirmed the batch content on `mindgains.ai` while the latter version was active.
- Next: verify official NCERT Class XI Mathematics reprint titles and text for Chapters 10-12, then continue the same chapter-level process. Class XI Maths Chapters 10-14 and Class XII reconciliation remain; earlier Classes 6-10 rollout is preserved. The app's Redis/Supabase bank rollout remains separate and untouched.

## Batch 39 - Class 11 Maths Chapters 10-12 (4 Dec 2026)

- Added Conic Sections, Introduction to Three Dimensional Geometry, and Limits and Derivatives using NCERT Class XI Mathematics Reprint 2026-27 chapter PDFs `kemh110.pdf` to `kemh112.pdf`. Chapter 10's scanned/vector PDF did not yield reliable text extraction, so its chapter title/scope were cross-checked against the NCERT PDF index and study headings; Chapters 11-12 were also checked against extracted page text. Each has 30 original MindGains practice questions, answer explanations, chapter notes, canonical page, Class 11 Maths hub entry, sitemap/search entry, and source metadata. These are not PYQs.
- Validation: all 360 Class 11 Maths questions (Chapters 1-12) passed publication eligibility, uniqueness, provenance and deterministic key checks. Search suite passed 194/194. All 13 repository checks passed (the first run exposed the stale search-index references; rebuilding the index references via `apply-polish` fixed it). Full page parity passed across 120 existing HTML pages and 90 question cards. `git diff --check` and Wrangler production-equivalent dry-run passed (8,014 assets; 1,213.04 KiB, 262.51 KiB gzip). Local Worker smoke passed on all three pages at 20 questions per round with correct answer/explanation matching and raw bank paths returning 404.
- Source commit `6599498ef8b614abf01a76e25824ab85170195ac`, pushed fast-forward to GitHub `main`. Previous active Worker baseline `02576f5e-2487-4b7c-84d3-5491d5a0d986`; deployed Worker version `0fd4bd07-c2a9-46cf-bff6-ba0eb975f4c3`.
- Live validation: all three routes returned HTTP 200 with production canonical, no noindex, and sitemap inclusion. Each live Worker round delivered 20 questions; answer checks matched local bank keys and returned explanations; raw bank JSON returned 404. `robots.txt` sitemap directive was present and `workers.dev` returned `X-Robots-Tag: noindex, nofollow`. No Redis, Supabase or other production database writes were made.
- Next: verify the official Class XI Mathematics reprint for Chapters 13-14 (Statistics and Probability), then reconcile Class XII coverage. Earlier Classes 6-10 and Class XI Biology, Chemistry and Physics remain intact.

## Batch 40 - Class 11 Maths Chapters 13-14 (4 Dec 2026)

- Added Statistics and Probability using official NCERT Class XI Mathematics Reprint 2026-27 PDFs `kemh113.pdf` and `kemh114.pdf`. The chapter sections were checked in extracted page text. Each bank has 30 original MindGains questions (60 total), answers and explanations, chapter notes, canonical page, Class 11 hub entry, sitemap/search entry and official source metadata. Not PYQs.
- Validation: all 420 Class 11 Maths questions (Chapters 1-14) passed structural/publication eligibility, uniqueness, provenance and deterministic key checks. Search suite 194/194; all 13 repository checks passed. Full parity passed across 123 existing pages and 120 question cards. `git diff --check` passed; Wrangler production-equivalent dry-run read 8,027 assets (1,213.04 KiB; 262.51 KiB gzip). Local Worker smoke passed for both new routes, 20-question rounds, answer/explanation matching and raw-bank 404 behavior.
- Source commit `ca1b660a3dc4bd950123fa6f63b95015b8fbbf7d`, pushed fast-forward to GitHub `main`. Previous active Worker baseline `307c7062-bb85-4061-8591-f12ea629699b`; deployed Worker version `bd420416-3f93-4ad3-a5ad-c22f07144f83`.
- Live validation: both routes returned HTTP 200 with canonical, indexable metadata and sitemap inclusion. Live round size was 20; checked answers matched local bank keys and returned explanations; raw bank JSON returned 404. `robots.txt` sitemap declaration was present and `workers.dev` returned `X-Robots-Tag: noindex, nofollow`. No production database writes were made.
- Class 11 Maths Chapters 1-14 are now represented on the Class 11 hub. Next: reconcile the official Class 12 books/manifests against existing pages and banks; do not assume all Class 12 subjects or chapters are complete until checked.

## Batch 41 - Class 12 Maths Chapters 1-3 (4 Dec 2026)

- Added Relations and Functions, Inverse Trigonometric Functions, and Matrices from NCERT Class XII Mathematics Part I, Reprint 2026-27 (`lemh101.pdf` to `lemh103.pdf`). Each chapter has 30 original MindGains questions with explanations, a canonical chapter page, and a link from the new Class 12 hub. The hub preserves the existing Class 12 quiz bank in its mixed-practice round; the chapter pages contain the new chapter-specific set. These are not board PYQs.
- Added the reusable `scripts/audit/build-class12-maths-1-3.cjs` builder and `scripts/audit/test-ncert-class12-maths.cjs` gate; the gate is now part of the content-integrity workflow. Deterministic checks cover relation/function counts, principal inverse-trigonometric values and identities, matrix sums, scalar products, transposes, and matrix products.
- Validation: 90/90 questions passed publication eligibility, structure, uniqueness, provenance and deterministic answer checks. All 13 existing repository checks passed, plus the new Class 12 validator. `verify_history.cjs` printed its known old-baseline bank-path messages but exited 0. Page parity passed for 111 existing pages with no lost content, links, metadata, canonicals or JSON-LD. Mobile browser checks at 390px found no horizontal overflow on the hub or three chapter pages; answer reveal worked. Local Worker rounds returned 20 questions, keys/explanations matched the local banks, and raw bank URLs returned 404. Wrangler dry-run read 8,040 assets (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `d7bd37a8048f1d73f779c933cf3b1c9d68ab99db`, pushed fast-forward to GitHub `main`. Previous active Worker `a98fc433-a093-469e-8786-41bfe85a47c5`; deployed Worker `4929ad95-074d-4d3a-ac62-066ad1efb67a`.
- Live validation: the Class 12 Maths hub and all three chapter URLs returned 200 with production canonicals, indexable metadata and sitemap entries. Live Worker rounds returned 20 questions and answer checks matched local keys and explanations. Raw banks returned 404; robots.txt retained its production sitemap declaration; the `workers.dev` hostname returned `X-Robots-Tag: noindex, nofollow`. No Redis, Supabase or other production database writes were made.
- Next: verify the current official Class XII Mathematics Part II chapters 10-13 before writing the next batch, then continue reconciling the remaining Class XII books and any other unfinished current editions. Chapters 10-13 are not yet represented by this chapter rollout.

## Batch 43 - Class 12 Maths Chapters 7-9 (4 Dec 2026)

- Added Integrals, Application of Integrals, and Differential Equations from the official NCERT Class XII Mathematics Part II Reprint 2026-27 PDFs `lemh201.pdf` to `lemh203.pdf`. Each chapter has 30 original MindGains practice questions with explanations and source metadata, plus a canonical page, Class 12 hub entry, sitemap and search index coverage. These are practice questions, not board PYQs.
- The reusable builder is `scripts/audit/build-class12-maths-7-9.cjs`; the dedicated validator checks structure, option/key integrity, provenance, uniqueness, selected integral/area/differential-equation calculations, and publication eligibility. The Worker no longer inserts cross-topic Maths canaries into chapter-specific NCERT rounds; broad Maths and mixed all-practice sets retain canary behavior.
- Fixed the count synchronization guard to take the published `ncertv2/<subject>/class<N>/all-practice.json` bank as the source for NCERT class-hub counts. Regenerated affected hub/schema/search counts so they match the actual available practice bank. The full audit's generated CSV/JSON reports were not included in this rollout.
- Validation: all 90 new questions passed the chapter gate; Class 11 Maths 420/420 and Class 12 Maths chapters 1-9 270/270 passed their gates. Repository content-integrity commands passed, including search 196/196, count sync, Cut-Off Run and content audits. `git diff --check` passed after removing generator-emitted trailing whitespace. Wrangler production-equivalent dry-run read 8,086 files (1,213.12 KiB; 262.55 KiB gzip). Local Worker rounds returned 20 questions per chapter with answers/explanations matching the banks; chapter rounds contained no unrelated canaries. Local page checks passed at 390px and 1366px with answer reveal and no horizontal overflow.
- Pages are linked from `/ncert/maths/class12/`, have self-canonical/indexable metadata and sitemap entries. No production Redis, Supabase or other database writes were made.
- Source commit `c9430545a` was pushed fast-forward to GitHub `main`. Previous active Worker version: `97ff436e-7fa1-4de5-b8b9-047d9c3972a3`; deployed version: `eb3c43a2-bfc8-4ab2-b14e-29c1cc92efc5`.
- Live checks: all three chapter routes returned 200 with canonical URLs, crawlable quiz entry points, no page-level noindex, and sitemap inclusion. Each Worker round served 20 questions; checked answer keys and explanations matched the local bank; raw bank JSON returned 404. `robots.txt` retains the production sitemap declaration, and the `workers.dev` chapter routes return `X-Robots-Tag: noindex, nofollow`. No Redis, Supabase, or other production database writes were made.

## Batch 44 - Class 12 Maths Chapters 10-12 (4 Dec 2026)

- Added Vector Algebra, Three Dimensional Geometry, and Linear Programming from NCERT Mathematics Part II, Class XII, Reprint 2026-27 chapter PDFs `lemh204.pdf` to `lemh206.pdf`. Each has 30 original MindGains practice questions, explanations, metadata, a canonical page, hub link, sitemap entry, and searchable title. These are practice questions, not board PYQs.
- Source limitation: the downloaded official `lemh204.pdf` has blank/unrenderable pages 1-25; the remaining pages contain the cross-product, area, exercises and summary sections. Vector items were checked against independently calculated vector identities and the available chapter text; this is not a claim of complete page-by-page extraction. The official Chapter 11 and 12 PDFs yielded readable text for the chapter scopes used.
- Added idempotent builder `scripts/audit/build-class12-maths-10-12.cjs` and CI gate `scripts/audit/test-ncert-class12-maths-10-12.cjs`. It checks all 90 records for four distinct options, answer indexes, IDs, explanations, eligibility, source metadata and duplicates, with independent magnitude, dot-product, cross-product and LP corner-point regression calculations. Search index and published NCERT hub/question counts were regenerated from eligible practice banks.
- Validation: all 18 repository content checks passed, including the full corpus audit, math audit, conflict audit, existing chapter gates and search 196/196. Page parity passed for 462 HTML pages and 3,510 existing question cards; no questions, text (apart from regenerated counts), headings, links, metadata, canonicals or JSON-LD were lost. `git diff --check` passed. Wrangler production-equivalent dry-run read 8,097 files (1,213.12 KiB; 262.55 KiB gzip). Local Worker rounds served 20 per chapter and answer keys/explanations matched each local bank. Browser checks passed at 390px and 1366px: ten worked examples visible, no horizontal overflow, and interactive answer reveal worked.
- All three pages have self-canonicals, are indexable, and appear in the sitemap. No production Redis, Supabase, or other database writes were made.
- Source commit `3cd0bd917` was pushed fast-forward to GitHub `main`. Previous active Worker version: `77fc1007-5823-4db6-87ae-716f49fd6881`; deployed version: `94a7f0cc-1860-4622-9e45-0ab2007e9e89`.
- Live checks: all three routes return 200 with production self-canonicals, quiz entry points, and indexable metadata; all appear in the live sitemap. Live rounds returned 20 questions, and checked answer keys/explanations matched local banks. Raw bank JSON returns 404; `robots.txt` includes the sitemap declaration; all three `workers.dev` routes return `X-Robots-Tag: noindex, nofollow`. No production database writes were made.
- Next: verify Class XII Mathematics Chapter 13 Probability, then reconcile any remaining Class XII subjects/books against official chapter metadata before declaring Class XII complete.

## Batch 42 - Class 12 Maths Chapters 4-6 (4 Dec 2026)

- Added Determinants, Continuity and Differentiability, and Application of Derivatives from official NCERT Class XII Mathematics Part I Reprint 2026-27 PDFs `lemh104.pdf` to `lemh106.pdf`. Each bank has 30 original MindGains questions with explanations and official-source metadata; the existing Class 12 Maths hub and mixed practice remain intact. These are practice questions, not board PYQs.
- Validation: all 90 questions passed structural eligibility, uniqueness, provenance, and answer checks; deterministic checks covered 2x2/3x3 determinants, triangle areas, derivative rules, continuity, and extrema. All 15 repository CI commands passed; search suite passed 194/194; page parity passed for 114 changed pages with no lost questions, text, headings, links, metadata, canonical URLs, or JSON-LD. Cut-Off Run tests passed. Responsive browser checks passed at 390px and 1366px; all seven Class 12 Maths hub/chapter routes had no horizontal overflow, sample questions rendered, and answer reveal worked. Wrangler dry-run read 8,066 assets (1,213.04 KiB; 262.51 KiB gzip).
- Source commit `7f0ae99cadf625d7f1e6190f6b7ef240063b5d02`, pushed fast-forward to GitHub `main`. Previous active production Worker `2a7a75c9-95b0-481e-a5c9-499e912721f7`; manual release version `99ce6f5a-6a77-44a7-a399-22498b6a7165`; subsequent active production version `b97f824c-cdf3-48cd-ba61-db4f7dc5307b`.
- Live validation: the hub and all three new routes returned HTTP 200 with self-canonicals and indexable metadata; six chapter links are present on the hub. Each live Worker round served 20 questions and the answer key/explanation matched the local bank; raw bank JSON returned 404. Sitemap entries, robots.txt sitemap declaration, search index (200), and `workers.dev` noindex header passed. No production database writes were made.
- Class 12 Maths Chapters 1-6 are now live. Next verify the official Class XII Mathematics Part II titles and text for Chapters 7-9, then continue the same batch process; Chapters 7-13 remain.
