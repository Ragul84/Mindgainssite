# Search Console opportunity import

Run with Python 3.11+ from the repository root. Supply a local Performance ZIP from Search Console's Web search report or a directory with English-header CSV exports. Both periods must come from the same Search Console property. The date range comes from the daily chart, which must contain every date, including days with zero traffic. Keep raw exports outside the publishable site.

```powershell
python -B scripts/seo/intelligence/gsc.py current.zip --previous previous.zip --out scripts/seo/intelligence
python -B scripts/seo/intelligence/gsc_test.py
```

**Evidence.** The November 26 export covers August 25 through November 24, 2026. Its search-type filter is Web and there is no country filter. The India row supports India-wide site totals. Query and URL metrics include all countries. Chart totals are independent of the query table, which returned 1,000 rows. An absent term may have been suppressed or omitted from the export. A daily or three-month average position cannot establish today's Google position.

**Review flags.** The default screening rule is at least 25 impressions, average position 4–20 inclusive, CTR below 2%, Tamil script, or at least ten clicks. All signals require the impression threshold. Change thresholds with `--min-impressions` and `--low-ctr`. Low CTR is a reason to check snippet, intent, device and SERP features. High clicks can justify a classroom-use or practice-entry review. CTR thresholds are analyst choices. Tamil written in Latin script needs a separate semantic review. Compare conversion metrics with quiz starts, completed attempts, return visits and app referrals in a consent-appropriate analytics source; these metrics are unavailable in a Search Console performance export.

**Historical comparison.** Nonoverlapping equal-length windows with matching search filters enable impression deltas and newly visible query flags. A newly visible query is one present in the current export and absent in the previous export. It may have appeared below the previous export limit. The two available three-month exports overlap, so URL-by-URL and query-by-query trends are withheld. The summary compares two consecutive seven-day site totals from the same daily chart. Dates follow Google’s reporting calendar.

**Query to page.** The query list and page list from the UI describe separate aggregates. Do not join by row, text similarity, or proposed canonical to claim observed pair metrics. For cannibalisation and landing-page review, supply a separate aggregate CSV with `Query,Page,Impressions` obtained from an authorized joint-dimension export or individual filtered reports. Every row must reflect the period, property and filters used for the selected report. Supply one aggregate per pair. Keep expected URLs in a separate editorial CSV with `Query,Page`.

```powershell
python -B scripts/seo/intelligence/gsc.py current.zip --paired actual-pairs.csv --targets expected-pages.csv --out local-report
```

Multiple landing pages, a URL different from the editorial target, and title performance require manual intent review. An unexpected landing page is distinct from a Google-selected canonical. The latter requires URL Inspection evidence. No query/page pairs or URL Inspection exports were available in the two performance archives. A header-only pair diagnostics file means no findings could be issued on those inputs.
