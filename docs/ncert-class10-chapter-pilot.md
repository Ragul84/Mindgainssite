# NCERT Class 10 chapter pilot (Dec 2026, preview only)

Branch `feat/ncert-ch-pilot`. Nothing here has been written to Redis, pushed or deployed.

## What is in the branch
- 27 chapter practice pages: `/ncert/science/class10/<slug>/` (13) and `/ncert/maths/class10/<slug>/` (14), built by
  `node scripts/build-ncert-chapters.cjs` (then `node scripts/hide-app-links.cjs && node scripts/apply-polish.cjs`).
  The look is the PYQ v3 design (CSS/JS/hero/sections/focus-mode cards are read from `scripts/build-pyq.cjs`, so they stay in sync).
  Each page has: title/description/canonical/OG, H1, breadcrumb, BreadcrumbList + LearningResource/Quiz JSON-LD, a 100-150 word chapter summary,
  key points, 10 representative questions in focus mode (tap to answer, explanation in the `mg-x` style), a shuffled 20-question round
  through the existing Worker API, previous/next chapter links and a link back to the hub. Questions are labelled "Practice question" (not PYQ).
- The two Class 10 hubs (`/ncert/science/class10/`, `/ncert/maths/class10/`) only gain a chapter list between
  `<!-- MG_NCERT_CHAPTERS_START -->` and `<!-- MG_NCERT_CHAPTERS_END -->`; everything else is byte-identical to origin/main.
- Chapter copy: `scripts/data/ncert-class10-chapters.json` (original summaries and key points). Page list: `scripts/data/ncert-class10-chapter-urls.json`.

## Question banks
Static banks are private like every other bank (`/assets/quiz-data/*` is Worker-first and returns 404); the player gets rounds from
`/api/quiz/round?set=ncertv2/<subject>/class10/<slug>`, which needs no Worker change. Rows carry `id` (ncq_ hash), `difficulty` and `qa`
(`new_solver_verified`, `new_concept_reviewed`, `new_science_2pass`, `existing_heuristic_pass`, `fixed_fix`, ...).

## Planned Redis keys (additive, NOT written)
One key per chapter for the app, same JSON as the static bank (`title, exam, subject, topic, chapter, questions[]`). No existing key is changed or deleted.

| Planned Redis key | Page | Static bank | Questions |
|---|---|---|---|
| `quiz:ncertv2:science:class10:ch01-chemical-reactions-and-equations` | `/ncert/science/class10/chemical-reactions-and-equations/` | `assets/quiz-data/ncertv2/science/class10/chemical-reactions-and-equations.json` | 37 |
| `quiz:ncertv2:science:class10:ch02-acids-bases-and-salts` | `/ncert/science/class10/acids-bases-and-salts/` | `assets/quiz-data/ncertv2/science/class10/acids-bases-and-salts.json` | 36 |
| `quiz:ncertv2:science:class10:ch03-metals-and-non-metals` | `/ncert/science/class10/metals-and-non-metals/` | `assets/quiz-data/ncertv2/science/class10/metals-and-non-metals.json` | 38 |
| `quiz:ncertv2:science:class10:ch04-carbon-and-its-compounds` | `/ncert/science/class10/carbon-and-its-compounds/` | `assets/quiz-data/ncertv2/science/class10/carbon-and-its-compounds.json` | 40 |
| `quiz:ncertv2:science:class10:ch05-life-processes` | `/ncert/science/class10/life-processes/` | `assets/quiz-data/ncertv2/science/class10/life-processes.json` | 62 |
| `quiz:ncertv2:science:class10:ch06-control-and-coordination` | `/ncert/science/class10/control-and-coordination/` | `assets/quiz-data/ncertv2/science/class10/control-and-coordination.json` | 36 |
| `quiz:ncertv2:science:class10:ch07-how-do-organisms-reproduce` | `/ncert/science/class10/how-do-organisms-reproduce/` | `assets/quiz-data/ncertv2/science/class10/how-do-organisms-reproduce.json` | 33 |
| `quiz:ncertv2:science:class10:ch08-heredity` | `/ncert/science/class10/heredity/` | `assets/quiz-data/ncertv2/science/class10/heredity.json` | 28 |
| `quiz:ncertv2:science:class10:ch09-light-reflection-and-refraction` | `/ncert/science/class10/light-reflection-and-refraction/` | `assets/quiz-data/ncertv2/science/class10/light-reflection-and-refraction.json` | 30 |
| `quiz:ncertv2:science:class10:ch10-the-human-eye-and-the-colourful-world` | `/ncert/science/class10/the-human-eye-and-the-colourful-world/` | `assets/quiz-data/ncertv2/science/class10/the-human-eye-and-the-colourful-world.json` | 28 |
| `quiz:ncertv2:science:class10:ch11-electricity` | `/ncert/science/class10/electricity/` | `assets/quiz-data/ncertv2/science/class10/electricity.json` | 26 |
| `quiz:ncertv2:science:class10:ch12-magnetic-effects-of-electric-current` | `/ncert/science/class10/magnetic-effects-of-electric-current/` | `assets/quiz-data/ncertv2/science/class10/magnetic-effects-of-electric-current.json` | 28 |
| `quiz:ncertv2:science:class10:ch13-our-environment` | `/ncert/science/class10/our-environment/` | `assets/quiz-data/ncertv2/science/class10/our-environment.json` | 28 |
| `quiz:ncertv2:maths:class10:ch01-real-numbers` | `/ncert/maths/class10/real-numbers/` | `assets/quiz-data/ncertv2/maths/class10/real-numbers.json` | 30 |
| `quiz:ncertv2:maths:class10:ch02-polynomials` | `/ncert/maths/class10/polynomials/` | `assets/quiz-data/ncertv2/maths/class10/polynomials.json` | 30 |
| `quiz:ncertv2:maths:class10:ch03-pair-of-linear-equations-in-two-variables` | `/ncert/maths/class10/pair-of-linear-equations-in-two-variables/` | `assets/quiz-data/ncertv2/maths/class10/pair-of-linear-equations-in-two-variables.json` | 32 |
| `quiz:ncertv2:maths:class10:ch04-quadratic-equations` | `/ncert/maths/class10/quadratic-equations/` | `assets/quiz-data/ncertv2/maths/class10/quadratic-equations.json` | 25 |
| `quiz:ncertv2:maths:class10:ch05-arithmetic-progressions` | `/ncert/maths/class10/arithmetic-progressions/` | `assets/quiz-data/ncertv2/maths/class10/arithmetic-progressions.json` | 32 |
| `quiz:ncertv2:maths:class10:ch06-triangles` | `/ncert/maths/class10/triangles/` | `assets/quiz-data/ncertv2/maths/class10/triangles.json` | 28 |
| `quiz:ncertv2:maths:class10:ch07-coordinate-geometry` | `/ncert/maths/class10/coordinate-geometry/` | `assets/quiz-data/ncertv2/maths/class10/coordinate-geometry.json` | 26 |
| `quiz:ncertv2:maths:class10:ch08-introduction-to-trigonometry` | `/ncert/maths/class10/introduction-to-trigonometry/` | `assets/quiz-data/ncertv2/maths/class10/introduction-to-trigonometry.json` | 31 |
| `quiz:ncertv2:maths:class10:ch09-some-applications-of-trigonometry` | `/ncert/maths/class10/some-applications-of-trigonometry/` | `assets/quiz-data/ncertv2/maths/class10/some-applications-of-trigonometry.json` | 28 |
| `quiz:ncertv2:maths:class10:ch10-circles` | `/ncert/maths/class10/circles/` | `assets/quiz-data/ncertv2/maths/class10/circles.json` | 27 |
| `quiz:ncertv2:maths:class10:ch11-areas-related-to-circles` | `/ncert/maths/class10/areas-related-to-circles/` | `assets/quiz-data/ncertv2/maths/class10/areas-related-to-circles.json` | 26 |
| `quiz:ncertv2:maths:class10:ch12-surface-areas-and-volumes` | `/ncert/maths/class10/surface-areas-and-volumes/` | `assets/quiz-data/ncertv2/maths/class10/surface-areas-and-volumes.json` | 29 |
| `quiz:ncertv2:maths:class10:ch13-statistics` | `/ncert/maths/class10/statistics/` | `assets/quiz-data/ncertv2/maths/class10/statistics.json` | 27 |
| `quiz:ncertv2:maths:class10:ch14-probability` | `/ncert/maths/class10/probability/` | `assets/quiz-data/ncertv2/maths/class10/probability.json` | 28 |

## Before going live
1. Owner sign-off on the content (licence position: all new questions are original wording; summaries are original).
2. Add the 27 URLs to `sitemap.xml` (and optionally `assets/quiz-index.json` + `node scripts/build-search-index.cjs`), then rerun apply-polish and CI.
3. Either deploy the static banks with the site (`npx wrangler deploy`) or write the `quiz:ncertv2:*` keys for the app (additive only).
4. `git pull` first: other agents deploy from main.
