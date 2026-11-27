# MindGains content and website audit

## Stage 3 update (27 Nov 2026) — cross-platform remediation

This supersedes the counts below where they differ. Full detail: RELEASE_READINESS.md.

- All 310 earlier corrections (Codex 60 + 250) re-verified with independent solvers: 310 verified, 0 rejected.
- One verified-correction ledger (1,113 entries, content-signature keyed) now drives the website banks, the
  generator and a planned Redis migration. 1,149 website keys changed since baseline, 0 solvable wrong keys remain.
- One publication policy (worker/question-policy.json): 1,403 signatures held, 1,828 website occurrences;
  229 previously held conflict records restored after independent verification; reasoning-marker rows stay held.
- The app reads Redis directly, so website fixes never reached it. A read-only snapshot showed the three
  originally reported errors still live in the app, plus 256 solvable wrong keys overall. The dry-run migration
  fixes 1,084 Redis rows and marks 1,312 held rows in place, without changing list order, length or app ids.
- Held questions cannot be hidden from installed apps; a local app gate is written and tested, and needs a release.
- CRITICAL: the app bundle carries the full-access Redis token (SECURITY_FINDINGS.md).
- Nothing was pushed, deployed or written to Redis/Supabase.

## Stage 1 report (26 Nov 2026)

**Release decision — hold broad SEO expansion.** On 26 November 2026, the public legacy Simple Interest URL followed one redirect to the canonical page with HTTP 200. Its published examples included three incorrect answers. All three, five copies of the reported errors in other exam banks, and 52 additional arithmetic defects are corrected in this branch. Production still requires a separately approved release.

## Scope and sources

The baseline is main at `295ffb8378e1623f778a5443741c47bbd0c728be`, 13 commits ahead of the local origin/main reference. A separate Git worktree preserved the active theatre changes, artwork and untracked work. The baseline game regression failed on an obsolete sitemap requirement.

The deployment bundles a Cloudflare Worker with static HTML and assets rooted at the repository. The Worker handles quiz rounds, signed answer checks, redirects, rate limits, D1 and Durable Objects. There is no root package manifest, unified framework build, dependency lockfile, lint script or type-check script. Standalone Node scripts generate the site. The public practice builder reads Upstash subject lists, normalizes questions, and keeps reviewed local banks. The SEO builder embeds worked examples and JSON-LD. The client obtains a round and requests the result after answering. The two worked-example pages expose up to 25 examples each without JavaScript. Deeper questions rely on the interactive round API.

The audit processed 169,706 practice records in 323 banks, 7,066 final PYQ snapshot records and 455 rank-mock pack records, **177,227 record occurrences**. These include deliberate reuse and translations. The PYQ snapshot contains 5,785 records marked key, 278 marked ticked and 1,003 marked MindGains. Question numbers, accepted-option arrays and source labels were preserved. The import overlays, earlier exports, review backups and Redis decisions represent upstream or historical copies. They are not additional published PYQs. Textbook labels alone do not establish edition or page provenance. Thirukkural has its own verse and translation pipeline. Its HTML was scanned but the translations did not receive editorial verification. Runtime canaries, game overlays, dynamically fetched feeds and app-only content need separate source reconciliation.

## Confirmed educational errors

Practice banks omit upstream record IDs. The locators below use the repository bank and **one-based row number**. The Worker's ID is the zero-based position, so these examples have IDs 2, 5 and 9 in `tnpsc/maths/simple-interest`.

| Row | Original key | Verified calculation | Local change |
|---|---|---|---|
| 3 | ₹4,410 | (8,000 × 1.05 − 4,000) × 1.05 = ₹4,620 | Replaced the incorrect option and explanation. The primary concept is compound interest with repayment. |
| 6 | ₹1,800 | 5,000 × .08 × 2 + 3,000 × .10 × 3 = ₹1,700 | Switched from C to existing option B and explained the two investments. |
| 10 | ₹5,000 | P − .40P = 2,000 gives P = 10,000/3 rupees | Supplied the missing approximate answer, ₹3,333.33. |

The wrong options, keys and unfinished reasoning were already present in the stored JSON. Static HTML indexed the same options as the Worker. No global one-based conversion explains these examples. A separate normalizer defect dropped blank options after validating the key, allowing later answers to move. The repair rejects that input before publication. Upstream model identity, prompt and raw database values were unavailable for attribution.

Comparing answer text across copies exposed 335 conflicting groups with 843 occurrences before reconciliation. The two other copies of the dual-investment problem were keyed to ₹1,800. Applying the reviewed calculation resolved that group. Checking the other reported stems found three more wrong copies. The remaining **334 groups, 840 practice records**, have incompatible accepted answers for identical normalized stems and choices. They now have publication holds in the local Worker and static worked examples. Source records and array positions remain intact. An editor can use CONFLICTING_KEYS.csv to review every version together. This comparison respects official multi-answer sets. No official paper was put on hold.

The Simple Interest hub advertised 160, while the destination counted all 1,677 stored rows. The original Worker accepted 1,233 of those rows. Its length rule excluded valid short numerical choices. The revised rule accepts one- and two-digit numeric choices and yields **1,356 eligible stored questions**. The bank retains all 1,677 rows. Search labels, worked-example copy and recognized count-bearing metadata now use eligibility. Runtime anti-copy examples, where applicable, are additional. Some short textual or symbolic options still require editorial review before broadening eligibility further.

## Measured results

| Check | Earlier observation | Audit branch |
|---|---:|---:|
| Reported published answers wrong | 3 of 3 | 0 of 3 in local bank and worked examples |
| Other exact arithmetic defects corrected | 52 | 0 remaining mismatches among 377 matched rows |
| Row deletions in the 14 corrected banks | — | 0 |
| Repeated-title flags in the static inventory | 120 | 2 |
| Listed URLs without any incoming static anchor | 1 | 0 |
| Horizontal overflow on the tested 390 px topic page | 181 px | 0 px |
| Sitemap generator dry-run candidates | 2,289 | 2,276 after removing private art and app-only destinations |

The arithmetic classifier uses narrow whole-question patterns and rational numbers. The baseline had 325 matches and 52 mismatches on the 377 questions those rules could solve. Templates cover interest, percentages, LCM/HCF, averages, work, speed, basic physics, age, ratio, mensuration, probability and linear algebra. Ambiguous rounding and unsupported units skip automatic correction. The 60 original records and edits are in corrections.json. The 52 additional changes pass independent recalculation and exact preimage checks. pre-arithmetic-summary.json is an intermediate measurement taken after the three reported corrections, before expanding the math rules and auditing the rank-mock pack.

## Open findings and limits

The full queue has 171,447 rows, including source-unverified records. Overlapping findings include 425 reasoning-marker hits, 444 duplicate-option findings, 8 replacement-character findings, 46 primary-topic candidates in Simple Interest, and 17,999 exact or near-duplicate findings. Two invalid findings describe one already-retired SSC record with no choices and an out-of-range key. Duplicates include deliberate rank-mock reuse and repeated examinations. No duplicate was automatically deleted. The near-duplicate rule compares similar wording within a bounded same-choice bucket. It does not reliably identify broader paraphrases or bilingual equivalents. The explicit final-option check found one additional P0 review case, upsc/polity/constitution-features#318. Its bare A/B/C/D choices lack a legend, and its stored B contradicts its concluding A. The Worker already excludes those choices. An editor must recover the missing option meanings before choosing a key. Article 368(2) specifies both a total-membership majority and a two-thirds majority of members present and voting for a bill proceeding under that article. This supports asking which amendment procedure the stem intends. It cannot recover the absent answer legend. [Constitution of India, Article 368](https://www.legislative.gov.in/static/uploads/2025/07/359f70a69695affb9d72f8393102bd2e.pdf)

There are also 133 possible unrendered math and 22 embedded HTML findings. A zero count from exact local official-key matching cannot establish factual correctness. Past acceptance of an issue in the regression baseline is not editorial approval.

SEO_AUDIT.csv covers 2,660 tracked static HTML routes and the Worker-only /teach/ sitemap entry. The sitemap contains 1,946 entries. The scanner parses HTML, anchors, language, metadata, JSON-LD syntax, basic language reciprocity, click depth and sitemap membership. It does not emulate every Cloudflare redirect or response header. The /waitlist.html static metadata finding concerns an explicit 301. The mock page linked from Live Theatre is a Worker route. No JSON-LD syntax error was observed. Eligibility for Google features was not certified. School class landing titles now distinguish subjects. The preferred practice path is /tnpsc/maths/simple-interest/. A live read confirmed the final status and destination, independently of the static reports. [Published topic](https://mindgains.ai/tnpsc/maths/simple-interest/) · [Google structured data guidance](https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data)

A local Chromium run checked answer reveal via keyboard, Tamil rendering and desktop/mobile layout with fixture round responses. The largest tracked public HTML file measured 379,601 bytes. Production latency, redirects across every host variant, cache hit rate, responsive behavior across every route, real-user LCP/INP/CLS, full Tamil translation quality, comprehensive historical secret scanning, dependency advisories, and production database permissions remain unverified. A limited filename-only scan of current files found no private-key headers or matching GitHub/AWS key patterns. No matching secret filenames appeared in the all-ref filename-history check. A separate pattern scan of Worker, client JS and generator history on HEAD returned zero matching commits. Neither search covers every kind of credential. No credentials or database policies were changed. A Worker packaging dry run succeeded. A local bundled Worker also issued and scored 20 signed round IDs against the stored bank. Full regeneration from Redis and full official-paper reimport were not executed. Source attribution and remaining answer contradictions require editorial review before a corpus-wide accuracy claim.
