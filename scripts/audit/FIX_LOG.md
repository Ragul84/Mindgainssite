# Engineering change log

| Files | Cause and change | Verification and side effects |
|---|---|---|
| 14 assets/quiz-data banks, corrections.json, correct.cjs | Wrong keys or absent correct options. The ledger preserves each original snapshot, row position, replacement and explanation. Upstream drift on a corrected stem requires re-review. | verify_history.py compares every touched bank with the baseline commit. test.cjs exercises stored answers and replay. Existing Worker round IDs remain stable. |
| worker/practice-holds.json, key_conflicts.py, CONFLICTING_KEYS.csv | Identical stems and choices had incompatible keys. Compare accepted answer text independently of option order and preserve source context. | Withhold 840 records across 334 groups from scoring and previews until reviewed. CI detects new conflicts. |
| worker/practice-eligibility.cjs, worker/index.js | Short numeric choices were excluded by an option-length filter. Worker and generators now share eligibility. | Unit checks cover numeric options and retired records. More numerical questions can enter randomized rounds. |
| scripts/build-public-quiz.cjs | Dropping blank options could shift zero-based keys. Reviewed bank counts could differ from upstream counts. An old generated player fetched private bank JSON. The builder also overwrote the maintained CSS, robots policy and section-owned sitemap. | Preserve option positions, stop on blank choices with upstream location, keep reviewed data and leave the maintained client and crawl policy under their existing owners. Redis ingestion still needs a staging run. |
| scripts/build-static-seo-content.cjs, scripts/audit/sync-counts.cjs, assets/quiz-index.json, quiz/index.html and existing topic HTML | Companion pages marked up questions from a different preview. Hub cards used stale estimates. School class titles lacked the subject. | Align structured questions with visible worked examples, escape script-context text, update eligible counts, remove search entries superseded by indexed redirect destinations, and support regeneration of a selected bank. Existing public paths are preserved. Changes to existing generated HTML are expected. |
| assets/quiz-hub.css and worked-example style generator | Long equations expanded a grid column on narrow screens. | Browser test on a 390 px viewport measured zero overflow after the change. |
| daily-dose/index.html | No incoming static anchor to the listed current-affairs page. | Added an ordinary navigation link alongside the other learning resources. |
| scripts/build-sitemap.cjs, scripts/hide-app-links.cjs, index.html, .assetsignore | Sitemap discovery included development art and app-only destinations. Link cleanup omitted Pro and could descend into other worktrees. | Dry run verified exclusions. Removed one remaining public Pro link. Excluded worktrees, Git pointer, workflows and audit/build artifacts from the asset package. The committed sitemap did not contain these prohibited URLs. |
| scripts/test-cutoff-run.cjs, worker/tests/rank-mock-sunday.test.mjs | Baseline test required promotion of an app-only game. Sunday test used a nonportable temporary path. | Cut-Off Run regression passed. With the cached esbuild dependency, all 40 Sunday checks passed. |
| scripts/audit and .github/workflows/content-integrity.yml | Source data lacked offline regression comparison. | CI runs answer checks, count validation and corpus audit. Full and single-bank audits write CSV diagnostics. Current high-priority fingerprints establish a reviewed engineering baseline only for detecting regressions. |
| scripts/audit/verify_corrections.cjs, CORRECTION_VALIDATION.csv | Stage-2 key changes were made by the same parser that found them. | Independent exact-rational solvers re-checked all 310 earlier corrections (all verified, none rejected). Ambiguous notations are excluded. |
| scripts/data/question-corrections.json, scripts/lib/question-corrections.cjs, build_ledger.cjs, apply_ledger.cjs | correct.cjs matched by bank + exact row and only knew the 60 stage-1 edits, so a fresh pull would undo stage 2 and every copy elsewhere. | One ledger (1,113 entries) keyed by content signature with the answer stored as option text. Applied to banks (934 rows), replayed by the generator and planned for Redis. Conflicts fail before anything is written. Rebuild is byte-identical. |
| worker/question-policy.json, build_policy.cjs, practice-eligibility.cjs, worker/index.js, build-static-seo-content.cjs | stage2-holds.json was never enforced; stage-1 and stage-2 holds had different semantics. | Single policy (held / explanation_withheld, explicit reasons, cross-bank). Worker scoring, check explanations, worked examples and counts all use it. Holds released only when independently verified. |
| scripts/build-public-quiz.cjs | Generator aborted on any row without answer_index (56,621 Redis rows use correct_answer, 6,660 are non-MCQ) so it could not regenerate at all; it read a different answer field from the app. | Reads correct_answer like the app, skips non-MCQ rows, records unkeyed rows in INGEST_REJECTS.csv, replays the ledger, --snapshot mode for offline regeneration. Two offline regenerations were identical with 0 wrong keys. |
| redis_snapshot.cjs, redis_map.cjs, redis_verify.cjs, REDIS_DRIFT.json, REDIS_VERIFY.csv, REDIS_MAPPING.csv | Corrections existed only in the website snapshot. | Read-only snapshot (SCAN/LLEN/LRANGE/TYPE only). Drift and solver run over all 244,059 Redis rows; mapping by content signature. |
| redis_migrate.cjs, app_identity.cjs, test_migrate.cjs, migration/ | No safe way to carry fixes to the app. | Plan/verify/execute/rollback with an atomic guarded LSET; app ids preserved using the app's own code; mock test on 938 real rows. Not executed against production. |
| verify_history.cjs, key_conflicts.py, test.cjs, test-round.cjs, CI workflow | Checks were tied to stage-1 inventories. | History is checked against the ledger; conflicts must be held by the policy; Worker test covers held questions and preview noindex. CI fetches full history. |
| worker/index.js (preview hosts) | Staging previews could be indexed. | Non-production hosts send X-Robots-Tag: noindex, nofollow. |

## Running the checks

Run these from the repository root. Python and Node use their standard libraries except the optional browser smoke and the existing rank-mock test.

```text
node scripts/audit/verify_corrections.cjs
node scripts/audit/verify_history.cjs
node scripts/audit/apply_ledger.cjs --check
node scripts/audit/build_policy.cjs --check
node scripts/audit/coverage.cjs
node scripts/audit/redis_snapshot.cjs --env C:/mindwhite/.env --out <dir>            (read-only)
node scripts/audit/redis_verify.cjs --snapshot <dir>/redis-snapshot.json.gz
node scripts/audit/redis_migrate.cjs plan --snapshot <snap> --out <dir>              (offline)
node scripts/audit/test_migrate.cjs --snapshot <snap> --manifest <dir>/manifest.json (esbuild on NODE_PATH)
node scripts/audit/cross_platform_matrix.cjs --manifest <dir>/manifest.json
node scripts/audit/test.cjs
node scripts/audit/test-round.cjs
python scripts/audit/test_math.py
python scripts/audit/run.py
python scripts/audit/run.py --bank=assets/quiz-data/tnpsc/maths/simple-interest.json
python scripts/audit/verify_history.py
python scripts/audit/compare.py
python scripts/audit/key_conflicts.py
node scripts/audit/sync-counts.cjs --check
node scripts/test-cutoff-run.cjs
node --test worker/tests/rank-mock-sunday.test.mjs
python scripts/audit/browser_smoke.py
node scripts/build-sitemap.cjs --dry
```

Full mode writes CONTENT_ERRORS.csv, MANUAL_REVIEW_QUEUE.csv, SEO_AUDIT.csv and summary.json. Incremental mode writes separate files under incremental/ and detects duplicates within the selected bank. Full mode covers cross-bank duplicates. The compressed queue contains the same CSV delivered in the worktree. Use a full scan after cross-bank, routing or generator changes. Review before accepting a new baseline with --record-baseline. The fingerprint gate rejects newly detected high-priority findings even when other findings were resolved. CI does not verify every factual claim or block on every historical review item. Independent content generation jobs must run the gate before publication.

Use the branch diff against 295ffb8378e1623f778a5443741c47bbd0c728be for the exact per-file change list. The branch and correction ledger support reversal. For a release rollback use the previous known-good Worker plus matching assets. Revert the audit commit on a separate branch if needed. Avoid resetting a shared checkout.

## 2026-12-02 — numeric answer keys contradicted by their own explanation; reviewed-set export guard

Reported: "all answers are showing wrong" (e.g. NCERT class 10 "a number subtracted from its double is 3" marked
1.5; triangle 50°/70° marked 50). Cause: AI-generated numeric MCQs whose stored key is off by one option while the
explanation computes the right value, plus an exporter guard that froze "reviewed" sets so verified Redis
re-keys (fact_check math-recompute-20261109) never reached the website.

* `scripts/audit/explanation_keys.cjs` (new): finds rows whose explanation ends in a number equal to exactly one
  other option. Gates: no reasoning/hedge marker; every plain-arithmetic step in the explanation evaluates
  correctly; "... = N" must follow checkable arithmetic or a single named quantity; worded conclusions need other
  working; the final clause must not be an input ("evaluate it at x = 2", "where the side is 6"); ill-posed
  "LCM is N and one number is M" stems are skipped; the independent solver must not disagree; stored key not
  numerically equal; numeric subjects only. 2,048 findings at 6fd10a38.
* `scripts/audit/redis_factcheck.cjs` (new): the single gate for publishing a Redis math-recompute key
  (verified_at present, explanation supports the key, no ambiguous power notation, solver does not disagree,
  not held). Writes `REDIS_FACTCHECK.csv`.
* `build_ledger.cjs`: source 5 (explanation-conclusion, `before` = old option text, own explanation kept) and
  source 6 (REDIS_FACTCHECK.csv, Redis explanation). Earlier sources always win; held questions are skipped;
  copies that disagree are left for review. The 1,113 earlier entries are byte-identical. Ledger: 3,581 entries.
* `build-public-quiz.cjs`: `writeQuizData` no longer returns early for reviewed sets; it writes back the curated
  rows of the same file (same length/order, other fields kept) with the ledger and gated upstream keys replayed.
  Tested with `--snapshot` of the 54 touched lists: output is identical to `apply_ledger.cjs` for all 46 reviewed
  sets; with the old ledger the guard alone publishes 472 verified Redis keys, all equal to the ledger result.
* Banks: 2,175 rows re-keyed in 50 banks (apply_ledger). All CI checks pass.
* Redis: answer_index/correct_answer (both — the app and exporter read correct_answer first) set for the same
  ledger entries in the 54 source lists, guarded per row (LINDEX == planned before → LSET after). Backup of every
  touched list: /workspace/mg-quiz-audit/redis-backup-20261202/ on the agent box (SHA256SUMS inside).
* Not covered: non-numeric questions (reasoning, GK, polity, science) still need review.
