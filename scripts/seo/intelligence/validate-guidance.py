"""Check guided canonical pages for essential rendered SEO invariants."""
import csv
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
HERE = Path(__file__).resolve().parent
files = sys.argv[1:] or [str(path) for path in sorted(HERE.glob("page-guidance-batch-*.csv"))]
errors = []
seen = set()
checked = 0
for filename in files:
    source = Path(filename)
    rows = csv.DictReader(source.open(encoding="utf-8-sig", newline=""))
    marker = "seo-guidance-" + source.stem.removeprefix("page-guidance-")
    for row in rows:
        route = row["canonical_path"].strip().replace("/ ", "/").strip("/")
        page = ROOT / route / "index.html"
        if route in seen:
            errors.append(f"{route}: duplicate route across guidance manifests")
        seen.add(route)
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
        if marker not in html:
            errors.append(f"{route}: missing {marker}")
        if html.count(marker) != 1:
            errors.append(f"{route}: expected one {marker}, found {html.count(marker)}")
        if "noindex" in html.lower():
            errors.append(f"{route}: noindex directive present")

print(f"Checked {checked} guided pages from {len(files)} manifests; {len(errors)} errors.")
for error in errors:
    print(error)
raise SystemExit(bool(errors))
