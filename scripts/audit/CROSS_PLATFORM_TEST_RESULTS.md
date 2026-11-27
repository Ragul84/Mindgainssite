# Cross-platform test results (27 Nov 2026, run locally in this session)

| Check | Result |
|---|---|
| test.cjs (ledger replay, policy, ingest rules, worked examples, hub count) | pass |
| verify_corrections.cjs (310 prior corrections) | 310/310 verified |
| verify_history.cjs (1,534 changed rows vs baseline) | pass: 1,276 via ledger, 258 metadata only |
| apply_ledger --check / build_policy --check | pass (idempotent, current) |
| sync-counts --check | failed once from CRLF rewrite after a stash recovery (no content difference); rewritten, rerun passes |
| test-cutoff-run, test_math.py, run.py, key_conflicts.py | pass |
| test-round.cjs (local bundled Worker: signed round + check, 25 rounds with no held question, preview noindex) | pass |
| rank-mock-sunday (40 checks) | pass |
| test_migrate.cjs (mock Upstash, 938 real rows: apply, verify, idempotent, rollback byte-identical, concurrency, length change, prod guard) | pass |
| cross_platform_matrix.cjs (2,396 migration items; 2,152 shared with website) | 2,396 pass, 0 fail |
| build-sitemap --dry; sitemap.xml and canonicals | unchanged |
| browser_smoke.py (keyboard reveal, overflow 0px, Tamil at 390/1366px) | pass |
| Offline regeneration from Redis snapshot, twice | identical output, 0 wrong keys, 0 conflicts |
| MindWhite node tests (servability 5 + existing 14) | pass |

## Not verified

Real Android device/emulator build; Lua EVAL on Upstash (canary step); production Worker/headers/redirects on
every host; real-user Core Web Vitals; Supabase `questions` flow; Gyan Clash server scoring; Tamil/English
equivalence; factual correctness of non-maths subjects.
