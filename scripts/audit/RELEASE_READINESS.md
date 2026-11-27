# Release readiness — content integrity (27 Nov 2026)

Branch `fix/content-integrity` (local only, not pushed). Commits: `75623bab` (Codex stage-2 WIP, preserved),
`6227f8aa`, `06b9e875`, and the reporting commit after it. Baseline before the audit: `295ffb83`.

## Answers

| | Count | Evidence |
|---|---:|---|
| Prior corrections independently re-verified (Codex 60 + 250) | 310 / 310 VERIFIED_CORRECTION | CORRECTION_VALIDATION.csv (own solvers, no shared code with stage2_math.py) |
| Prior automated corrections rejected | 0 | same |
| Verified-correction ledger entries (all sources) | 1,113 | scripts/data/question-corrections.json |
| Website rows whose key changed since baseline | 1,149 | verify_history.cjs: every change explained by the ledger |
| Website rows with an option text fix | 12 | stage-1 cases where no option was correct |
| Redis rows to correct (dry run) | 1,084 | REDIS_MIGRATION_PLAN.md |
| Solvable website rows with a wrong key, after | 0 (of 3,961 solved) | STATIC_VERIFY.csv |

Precision checks of the new solvers: all 310 prior corrections, 30 random Redis findings and ~70 hand-read
samples agreed with hand calculation; one notation class (`16^1/2`, chained division) was found ambiguous and is
now never auto-corrected.

## Withheld

1,403 content signatures held (1,828 website occurrences; 1,312 Redis rows in the migration). Reasons
(overlapping): no correct option 743, unfinished AI reasoning 341, conflicting keys 271, unresolved maths
options 105, contradictory explanation 43, several matching options 7, manual verification 2, missing option
legend 1 (polity #318). Conflict holds fell from 334 groups to 251 because 229 previously held records are now
independently verified. Website: 153,562 of 169,706 rows eligible.

## Explanations

- Reasoning-marker hits: 425 → 15 rewritten and verified (kept), 410 still held (their answers could not be
  independently verified, so the whole question is withheld; none is served with a bad explanation).
- 861 website explanations replaced: verified rewrites, the stage-2 calculation text, or text generated from the
  verified calculation (388 ledger entries, marked `generated-from-verified-calculation`). 30 of them removed
  unfinished-reasoning text from rows that stay published. 430 entries kept the row's own explanation because it
  already supported the verified answer.
- No explanation-only holds were needed (`explanation_withheld` = 0).

## Coverage (website maths/quant banks, COVERAGE.json)

69,152 records in maths-type banks; 3,961 (5.7%) parsed by an independent solver; 2,544 were correct before,
851 had a wrong key (all corrected), 566 had no single correct option (held). 65,191 remain mathematically
unverified. 257 Tamil-script numeric stems are not parsed. Rank Mock: 88 of 455 solvable, all correct. PYQ: not
changed (official keys); 1 solvable row agrees. Nothing here is corpus-wide factual verification.

## Readiness

| Area | State |
|---|---|
| Website build, Worker, worked examples, counts, canonicals, sitemap | Ready for staging (see CROSS_PLATFORM_TEST_RESULTS.md) |
| Regeneration from Redis | Safe: ledger replayed, conflicts fail before writing, deterministic. But it rewrites ~1,000 files because of upstream drift, so it is NOT part of this release. |
| Redis migration | Dry run clean (0 conflicts); guarded LSET tested on a mock only |
| Android | Local gate written and unit-tested; needs a build, device test and store release |
| Security | CRITICAL: full-access Redis token in the app bundle (SECURITY_FINDINGS.md) |
| Cut-Off Run (out of scope) | Its Redis path (`worker/redisbank.js`) ignores holds; corrected keys will reach it after the migration |

## Release order (each step needs explicit approval)

1. Review and merge `fix/content-integrity` into main (main has unrelated uncommitted theatre work; merge
   from a clean checkout, then `git pull` as AGENTS.md requires).
2. Staging: `npx wrangler versions upload` (preview URL). Preview hosts now send `X-Robots-Tag: noindex, nofollow`
   (worker/index.js); canonicals stay `https://mindgains.ai/...`. Check the reported questions, a round + check,
   Tamil pages, mobile width, sitemap, redirects.
3. Production website deploy (`npx wrangler deploy`), recording the previous version id for rollback.
4. Redis: fresh snapshot → re-plan → canary on one row → full corrections+holds run → verify.
5. Android release with the servability gate; then rotate the Redis credential per SECURITY_FINDINGS.md.

## Approvals needed next

Merge to main · push · staging upload · production deploy · Redis canary write · full Redis migration ·
Android build/release · Upstash read-only token creation · credential rotation (after the app release).

## Open blockers

Holds are not enforceable on installed apps; full-access token in the APK; Lua/EVAL behaviour on Upstash
unproven until the canary; 94% of maths records and all non-maths subjects are not independently verified;
English/Tamil equivalence unverified; Supabase `questions` flow and Gyan Clash server scoring not audited.
