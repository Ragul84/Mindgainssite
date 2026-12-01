"""Check guided canonical pages for essential rendered SEO invariants."""
import csv
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
files = sys.argv[1:] or [str(HERE / "priorities.csv"), *[str(path) for path in sorted(HERE.glob("page-guidance-batch-*.csv"))]]
errors = []
seen = {}
checked = 0
for filename in files:
    source = Path(filename)
    rows = csv.DictReader(source.open(encoding="utf-8-sig", newline=""))
    is_priority = source.name == "priorities.csv"
    marker = None if is_priority else "seo-guidance-" + source.stem.removeprefix("page-guidance-")
    for row in rows:
        if None in row and not is_priority:
            errors.append(f"{source.name}: malformed CSV row for {row.get('canonical_path', '(unknown route)')}")
            continue
        if not is_priority and (row.get("status") != "PREPARED" or not row.get("introductory_study_guidance", "").strip()):
            errors.append(f"{source.name}: missing guidance or PREPARED status for {row.get('canonical_path', '(unknown route)')}")
            continue
        canonical = row.get("proposed_canonical") or row.get("canonical_path", "")
        route = canonical.replace("https://mindgains.ai", "").strip().replace("/ ", "/").strip("/")
        page = ROOT / route / "index.html"
        if route in seen and not (is_priority or seen[route]):
            errors.append(f"{route}: duplicate route across guidance manifests")
        seen[route] = seen.get(route, False) or is_priority
        if not page.is_file():
            errors.append(f"{route}: page does not exist")
            continue
        html = page.read_text(encoding="utf-8")
        checked += 1
        for label, pattern in (
            ("canonical", r'<link rel="canonical" href="https://mindgains\.ai/[^\"]*"'),
            ("title", r"<title>[^<]+</title>"),
            ("description", r'<meta name="description" content="[^\"]+"'),
            ("H1", r"<h1\b[^>]*>.*?</h1>"),
        ):
            if not re.search(pattern, html, re.S | re.I):
                errors.append(f"{route}: missing {label}")
        canonical = re.search(r'<link rel="canonical" href="([^"]+)"', html, re.I)
        expected = f"https://mindgains.ai/{route}/"
        if canonical and canonical.group(1) != expected:
            errors.append(f"{route}: canonical points to {canonical.group(1)}, expected {expected}")
        if marker and marker not in html:
            errors.append(f"{route}: missing {marker}")
        if marker and html.count(marker) != 1:
            errors.append(f"{route}: expected one {marker}, found {html.count(marker)}")
        if "noindex" in html.lower():
            errors.append(f"{route}: noindex directive present")

print(f"Checked {checked} guided pages from {len(files)} manifests; {len(errors)} errors.")
for error in errors:
    print(error)
raise SystemExit(bool(errors))
