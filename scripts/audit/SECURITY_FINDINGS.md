# Security findings — Redis credentials

## CRITICAL: the app ships a full-access Redis token

Evidence (read-only; no write was attempted; no secret value is reproduced here):

- `C:\mindwhite\.env`: `EXPO_PUBLIC_UPSTASH_REDIS_REST_TOKEN` is byte-identical to `UPSTASH_REDIS_REST_TOKEN`
  and points at the same database (`*-beetle-64379.upstash.io`, 18,373 keys at the time of reading).
- `ACL WHOAMI` → `default`; `ACL GETUSER default` → flags `on allcommands allkeys allchannels`, commands `+@all`,
  keys `~*`. `ACL DRYRUN` is not available on Upstash, so no command was simulated.
- The token string is present in the built web export (`dist/`, 1 file) and the Android generated assets
  (`android/app/build/generated/assets`, 1 file). `EXPO_PUBLIC_*` variables are inlined into the JS bundle.

Consequence: anyone who unpacks the APK can read every key and can also write, delete or `FLUSHALL` the
database that both the app and the website's content pipeline depend on. Request volume is billed to the account.
The same database holds non-quiz keys (e.g. `daily:current_affairs:*`); other contents were not enumerated.

The app also writes with this token by design (`setDailyCurrentAffairs` → `SET daily:current_affairs:*`), so
simply swapping in a read-only token would break that feature.

## Recommended remediation (requires your approval; nothing was changed)

1. Short term (no app release): in the Upstash console create a **read-only token** and a separate ACL user
   restricted to the keys the app must write (`daily:current_affairs:*`). Do not revoke the current token yet.
2. App release: use the read-only token for reads; move the current-affairs write to the Worker or a backend job.
3. After the release has reached most users, rotate the `default` password so the leaked token stops working,
   and keep the full-access credential only in server-side secrets (Worker secrets, CI).
4. Longer term: serve questions through the Worker (as the website already does with signed rounds), so the
   app never holds Redis credentials. This is a larger change and was not started.

Rotation breaks installed versions that still use the old token, so step 3 must be planned with the release.
