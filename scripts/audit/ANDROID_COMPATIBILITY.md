# MindWhite (Android) compatibility

Inspected: `C:\mindwhite` source (no git; Expo / React Native). No device or emulator was used. Nothing was
built, published or uploaded.

## Which features read the affected data

All quiz flows load Redis questions through one function, `RedisService.getQuestions` (`utils/redisService.ts`):
Quiz Hub (`app/quiz-hub/*`), Quick Sprint and topic quizzes (`app/quiz/reader.tsx`), Daily Mission
(`app/daily-mission/reader.tsx`), MIGA/Mascot quizzes (`app/(tabs)/mascot.tsx`), Circle (`app/(tabs)/circle.tsx`),
mock tests (`utils/mockService.ts`), Quiz Rooms (`utils/quizRoomsService.ts`) and Gyan Clash
(`components/ui/gyan-clash/questionBank.ts`). Scoring happens on the device from the row's
`correct_answer ?? answer_index` after a seeded option shuffle.

Separate sources: part of `app/quiz/reader.tsx` reads the Supabase `questions` table (not covered by this
remediation); `daily:current_affairs:*` (app writes it); bundled JSON is only constituency data and animations.
No bundled question banks. AsyncStorage holds Quick Sprint recent ids and Study Lab sessions, not questions or keys.
Question pools are in memory per session.

## What existing installs receive after the Redis migration (no app update)

| Change | Reaches installed apps? | Why |
|---|---|---|
| Corrected answer key | Yes | app reads `correct_answer` (numeric) first; the migration sets it and `answer_index` |
| Corrected explanation | Yes | read from the row |
| Corrected option text (13 rows) | Yes, identity kept | old app id pinned into `id` |
| Withheld (held) questions | **No** | `normaliseQuestion` drops `trust_status`; Quiz Hub filters never look at it |
| Rows with no answer key (e.g. 91 true/false items with `answer_index: null`) | **No** | readers fall back to `answer_index ?? 0` and score option A |

There is no safe way to hide held questions from installed versions without breaking identity or scoring:
the only levers would be deleting/moving rows (shifts list positions used by the website and by sampling),
blanking options or assigning arbitrary answers (corrupts content). Neither is acceptable, so held questions
stay visible on old installs until users update. Until then they at least carry corrected data where a verified
correction exists; held rows are those with no trustworthy answer.

OTA (EAS Update) cannot be used today: `app.json` has `updates.enabled` but `expo-updates` is not a dependency
and `eas.json` has no channels. No forced-update / minimum-version gate was found. An app release is required.

## Local changes (backed up; manifest in `C:\mindgains-backups\mindwhite\2026-11-27\MODIFICATIONS.md`)

1. `utils/questionServability.ts` (new): `isServableQuestion` = not `quarantined`/`rejected`, and plain MCQ /
   true-false items must have an integer key within range. Match/sequence items untouched.
2. `utils/redisService.ts`: `normaliseQuestion` carries `trust_status`; `applyFilters` applies the gate (+5 lines).
   Because every quiz feature goes through `getQuestions`, this covers all of them. Missing `trust_status` still
   defaults to `legacy_unverified`, so un-migrated rows behave exactly as before.
3. `__tests__/questionServability.test.js` (new).

Not changed: scoring code, history, XP, leaderboards, UI, active sessions (pools already loaded keep working;
the gate applies to new pools).

## Test results (local, this session)

- `node --test __tests__/questionServability.test.js`: 5/5 pass.
- Existing `questionSampling`, `questionIdentity`, `contentQaGate` tests: 14/14 pass.
- `tsc --noEmit`: project already has 1,445 errors; the only one in `redisService.ts` (line 1245,
  `filterRelevant` typing) predates this change (same code at line 1240 in the backup). None in the new file.
- Cross-platform matrix (2,396 migration items through the app's own shuffle/identity code and the new gate): all pass.

Not verified: a device/emulator build and run, Hermes/Babel compile of the changed files, Gyan Clash's
server-side battle scoring, the Supabase `questions` flow.

## Release requirements

Build and release a new Android version containing the three files above (store review needed). Recommended:
add a minimum-version gate in the same release so future content holds can be enforced.
