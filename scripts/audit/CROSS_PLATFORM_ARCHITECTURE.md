# Cross-platform question data architecture

Status: established from code in this repository, the MindWhite checkout at `C:\mindwhite` (no git) and a
read-only Redis snapshot taken 2026-11-26T20:13:51Z (539 `quiz:subject:*` lists, 244,059 rows).

## Flow (as found)

```
             AI generation / ingestion jobs (mindwhite scripts; not audited here)
                                   |
                                   v
      Upstash Redis  quiz:subject:{subject}[:{exam}:{topic}]   (LIST of JSON strings)
      - 244,059 rows; 77% have no `id`; 25,393 ids are repeated (51,273 rows)
      - answer in `correct_answer` and/or `answer_index` (never disagree when both numeric)
           |                                                   |
           | read-only pull (build-public-quiz.cjs)            | read directly from the phone
           | + verified-correction ledger replay  (NEW)        | (EXPO_PUBLIC_UPSTASH_* token in the bundle)
           v                                                   v
  assets/quiz-data/**.json  (website snapshot,         utils/redisService.ts  getQuestions()
  169,706 rows; position = Worker question id)          normaliseQuestion: correct_answer ?? answer_index,
           |                                            seeded option shuffle, canonicalQuestionId
           |  worker/practice-eligibility.cjs usable()  applyFilters: playable, relevance,
           |  + worker/question-policy.json (NEW)       + isServableQuestion (NEW, local, unreleased)
           v                                                   v
  Cloudflare Worker /api/quiz/round + /api/quiz/check   Quiz Hub, Quick Sprint (quiz/reader), Daily Mission,
  (HMAC-signed rounds, scored server-side)              Mascot/MIGA quizzes, Circle, Mock tests (mockService),
  static worked examples + JSON-LD + counts             Quiz Rooms, Gyan Clash  -> scored ON DEVICE
  (build-static-seo-content.cjs, sync-counts.cjs)
```

Separate sources (not the shared Redis lists): PYQ pages (`scripts/data/pyq.json`, official keys from
Supabase `pyq_verified_clean`), Rank Mock pack (`worker/rank-mock-pack.json`), the app's Supabase `questions`
table used by part of `app/quiz/reader.tsx`, and `daily:current_affairs:*` (written by the app itself).

## Authority

| Concern | Authoritative system |
|---|---|
| Raw educational records | Upstash `quiz:subject:*` lists (upstream of both platforms) |
| Verified corrections | `scripts/data/question-corrections.json` (git history = correction history; evidence per entry) |
| Publication eligibility | `worker/question-policy.json` (held / explanation_withheld + reasons) |
| Runtime delivery, website | Worker + `assets/quiz-data` snapshot |
| Runtime delivery, app | Redis directly (after migration: corrected values + in-place `trust_status: quarantined`) |
| Generated website snapshot | `assets/quiz-data/**` — derived; a fresh pull replays the ledger and fails on conflicts |

## Identity

- Website: question id = array position in the bank (`set#index`), stable until the bank is regenerated.
- App: stored `id` when stable, else `mq_` + sha256(normalised stem + shuffled options). Key and explanation
  fixes never change it; option-text fixes would, so the migration pins the old app id into `id` (13 rows).
- Cross-platform join used here: content signature = normalised stem + sorted options (independent of position,
  option order and bank). Positions alone are unsafe: only 55,786 of 169,706 website rows sit at the same
  index as in Redis; 69,532 moved and 42,736 no longer exist in Redis (REDIS_DRIFT.json).

## Consumers of the shared lists outside quiz screens

- Cut-Off Run (`worker/game.js`) reads Redis via `worker/redisbank.js` and the static banks via `usable()`.
  The static path inherits the policy automatically; the Redis path does not filter `trust_status` (game left
  unchanged by scope; see RELEASE_READINESS.md).
- Gyan Clash converts `getQuestions` results, so it inherits the app gate once released.
