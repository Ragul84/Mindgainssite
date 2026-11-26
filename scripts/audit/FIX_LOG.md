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

## Running the checks

Run these from the repository root. Python and Node use their standard libraries except the optional browser smoke and the existing rank-mock test.

```text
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
