"""Apply reviewed, topic-specific educational guidance to existing canonical pages."""
import csv
import sys
from html import escape
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
GUIDANCE=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name("page-guidance-batch-2.csv")
rows=list(csv.DictReader(GUIDANCE.open(encoding="utf-8-sig")))
for row in rows:
    route=row["canonical_path"].strip().replace("/ ","/").strip("/")
    page=ROOT/route/"index.html"
    html=page.read_text(encoding="utf-8")
    marker="seo-guidance-"+GUIDANCE.stem.removeprefix("page-guidance-")
    if marker in html:
        continue
    main=html.find("<main")
    if main<0: raise SystemExit(f"Missing main element: {route}")
    hero_end=html.find("</section>", main)
    if hero_end<0: raise SystemExit(f"Missing hero section: {route}")
    text=escape(row["introductory_study_guidance"], quote=False)
    block=("<section class=\"search-intent-guide\" data-seo-guidance=\""+marker+"\" "
           "aria-label=\"Study guidance\"><p>"+text+"</p></section>")
    insert=hero_end+len("</section>")
    html=html[:insert]+block+html[insert:]
    page.write_text(html,encoding="utf-8")
print(f"Applied topic guidance to {len(rows)} existing routes.")
