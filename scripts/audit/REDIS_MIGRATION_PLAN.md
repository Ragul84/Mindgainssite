# Redis migration plan (NOT EXECUTED — production writes need explicit approval)

Tool: `scripts/audit/redis_migrate.cjs` (plan / verify / execute / rollback). Test: `scripts/audit/test_migrate.cjs`.

## Dry-run result (snapshot 2026-11-26T20:13:51Z)

| | |
|---|---|
| Manifest sha256 | `62d48ea7c4ee6edb1bb87944478aaee0ab7f9dbdd113d08b334be909f7529689` |
| Row updates | 2,396 in 149 lists (of 539); 241,596 rows untouched |
| Answer corrections | 1,084 rows (`correct_answer` and `answer_index` both set; explanation from the ledger) |
| In-place holds | 1,312 rows get `trust_status: "quarantined"` + `mg_hold: {reasons, policy, at}` |
| Option-text fixes | 13 rows; their app id is pinned into `id` so history/seen state keep working |
| Conflicts | 0 (a row whose current answer is not the verified or a recorded prior answer is refused) |
| App id changes | 0 (asserted for every item using the app's own identity code) |
| Excluded | `quiz:subject:_quarantine:*` (existing store) |

Copies: manifest in `scripts/audit/migration/manifest.json.gz`; snapshot + manifest + SHA256SUMS in
`C:\mindgains-backups\redis\2026-11-27\` (the manifest holds every exact before/after string, so it is the backup).

## Write mechanism and its guarantees

Each item is one atomic Lua script (`EVAL`) on Upstash:
`LLEN == planned length` and `LINDEX == planned before` → `LSET index after`; otherwise it returns
`LENGTH_CHANGED` / `CHANGED_SINCE_PLAN` and writes nothing; `ALREADY_APPLIED` when the row equals `after`.
Each applied write is read back; a mismatch stops the run. No LPUSH/RPUSH/LREM/DEL/RENAME/FLUSH is ever sent.
List lengths and order never change. Rollback is the same guard in reverse (only rows still equal to `after`).

Not yet proven on Upstash itself: Lua `EVAL` support and semantics on this database. The mock test proves
the client, guards, idempotency and rollback logic on 938 real rows. Step 2 below closes that gap.

## Procedure (each step needs your go-ahead)

1. Take a fresh read-only snapshot (`redis_snapshot.cjs`) and re-plan from it; compare the manifest digest and
   totals with this document. Any upstream change shows up as different items, never as an overwrite.
2. Canary: run `execute` with a manifest restricted to ONE corrected row (e.g. `quiz:subject:maths#146`, the
   reported ₹4,620 question), then `verify`, then `rollback`, then `execute` again. This proves EVAL on Upstash.
3. Ship the app build with the servability gate (see ANDROID_COMPATIBILITY.md) before or together with the holds.
   Answer corrections can go first: they are safe for every installed version.
4. Full run: `MG_REDIS_WRITE_APPROVED=yes node redis_migrate.cjs execute --manifest M --env C:/mindwhite/.env --confirm <sha>`
   Log: JSONL next to the manifest. Then `verify` must report `applied = items`.
5. Post-checks: re-snapshot; `redis_verify.cjs` must report 0 INCORRECT_KEY among solved rows;
   `cross_platform_matrix.cjs` must pass; spot-check the reported questions in the app and on the site.

Rollback: `MG_REDIS_WRITE_APPROVED=yes node redis_migrate.cjs rollback --manifest M --env ... --confirm <sha>`
restores every row still equal to its `after` value byte-for-byte. Rows changed by someone else after the
migration are reported and left alone.

## Things this migration deliberately does not do

- No regeneration or reordering of lists, no deletion of held rows, no change to `daily:*`, `_quarantine:*`
  or non-quiz keys, no change to user history, XP, leaderboards or Supabase.
- It does not make held rows disappear from installed apps (they ignore `trust_status`); see ANDROID_COMPATIBILITY.md.
