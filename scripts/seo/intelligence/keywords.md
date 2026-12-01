# Keyword inventory

The UTF-8 CSV combines exact query observations with research hypotheses. Review a group of related queries as one editorial decision. Several spellings can describe the same learner need and do not justify separate pages.

## Evidence

- **Historical search estimates.** The first 11 topical batches under `../kwp-round2/` cover Indian competitive examinations. The 30 August 2026 mapping report documents the India targeting. Each included estimate is the value from that keyword's original export, with the export’s averaging window and filename. Rounded monthly values may include close variants and should not be added across rows. Missing estimates remain empty. The English-focused Planner setup limits coverage of Tamil-script searches.
- **MindGains performance.** Supply a site-level Search Performance ZIP containing `Queries.csv` and `Chart.csv`. An exact normalized query match supplies clicks, impressions, CTR and average position for the dates in the chart. The December snapshot used the 26 November export covering 25 August–24 November. Report filters identify Web search and no country restriction. The proposed canonical is an editorial mapping and does not identify which URL received those impressions. An empty GSC cell means there was no matched row in the supplied report, or that no report was supplied.
- **Public competitor observations.** `priorities.csv` contains direct searches for the top 20 phrases. `keywords_observations.csv` records other search-result observations at the cluster level, including Tamil-script and banking examples. These establish competitor coverage without estimating the search frequency of the exact phrase. Rows without observed competing URLs retain an empty field.
- **Canonical mapping.** The builder uses the repository’s previous route-to-keyword research, conservative topic rules, and reviewed priority overrides. It follows exact permanent redirects and reads the destination HTML canonical. An empty target means further source or route review is necessary. Exam-specific PYQ queries stay unmapped when this process cannot establish a matching resource. Wide archive routes are entry points, so a group-level keyword may still need a selector to reach its exact paper. Search demand by itself does not authorize a new page.

## Refresh

From the repository root:

```powershell
python scripts/seo/intelligence/keywords.py --as-of 2026-12-01 --gsc "$env:USERPROFILE/Downloads/mindgains.ai-Performance-on-Search-2026-11-26.zip" --output scripts/seo/intelligence/keywords.csv
```

For a fresh snapshot, supply the new observation date and an export with known date and property filters. Update curated observations and targeted priority searches first. Omit `--gsc` for a Planner-and-competitor-only run and choose a different output path to retain the last measured inventory. The ranking-opportunity column flags cases worth reviewing; the 4–20 band does not predict future rankings. Track local implementations and validated outcomes against `priorities.csv`, the research report and the page diff.
