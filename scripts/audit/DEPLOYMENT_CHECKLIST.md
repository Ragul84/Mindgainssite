# Release checklist

Each step needs explicit approval. Details: RELEASE_READINESS.md, REDIS_MIGRATION_PLAN.md, ANDROID_COMPATIBILITY.md.

- [ ] Editorial sign-off: review CORRECTION_VALIDATION.csv (310), the 12 option-text fixes, a sample of ledger entries marked `generated-from-verified-calculation`, and the hold reasons in worker/question-policy.json. Polity #318 stays held until its option legend is recovered.
- [ ] Merge `fix/content-integrity` from a clean checkout (main has unrelated uncommitted theatre work). `git pull` first. After any page generator run `node scripts/hide-app-links.cjs`. Do NOT run a full Redis regeneration in this release (it rewrites ~1,000 files because of upstream drift).
- [ ] Run the checks in FIX_LOG.md; all must pass. Record the currently deployed Worker version id.
- [ ] Staging: `npx wrangler versions upload`; preview hosts return `X-Robots-Tag: noindex, nofollow`. Verify the three reported Simple Interest questions, a signed round + check, a held question never appearing, Tamil pages, 390 px layout, canonicals still `https://mindgains.ai/...`, sitemap unchanged.
- [ ] Production website: `npx wrangler deploy`. Then check canonical + legacy URLs, the worked examples, the hub count, and Search Console URL inspection.
- [ ] Redis: fresh read-only snapshot → `redis_migrate.cjs plan` → compare with REDIS_MIGRATION_PLAN.md → one-row canary (execute, verify, rollback, execute) → full run → verify → `redis_verify.cjs` shows 0 INCORRECT_KEY → `cross_platform_matrix.cjs` passes.
- [ ] Android: build with utils/questionServability.ts + redisService.ts change, test on a device (Quiz Hub, Quick Sprint, Daily Mission, mock, Gyan Clash), release. Consider a minimum-version gate in the same release.
- [ ] Security: create a read-only Upstash token + a scoped writer for `daily:current_affairs:*`; after the app release has rolled out, rotate the full-access credential (SECURITY_FINDINGS.md).
- [ ] Rollback: website → previous Worker version + assets; Redis → `redis_migrate.cjs rollback` with the same manifest; app → previous store build. Keep the manifest, logs and backups in C:\mindgains-backups.
