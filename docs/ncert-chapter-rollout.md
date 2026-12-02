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
