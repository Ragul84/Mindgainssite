"""Rebuild the incremental canonical-page queue from the keyword inventory."""
import csv
from collections import defaultdict
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
def read(path):
 with path.open(encoding="utf-8-sig",newline="") as f:return list(csv.DictReader(f))
def write(path,rows):
 if not rows:return
 with path.open("w",encoding="utf-8-sig",newline="") as f:
  w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
completed={}
manifests=[HERE/"priorities.csv", *sorted(HERE.glob("page-guidance-batch-*.csv"))]
for manifest in manifests:
 name=manifest.name
 for r in read(manifest):
  url=r.get("proposed_canonical") or "https://mindgains.ai"+r.get("canonical_path","").strip().replace("/ ","/")
  route=url.replace("https://mindgains.ai","").rstrip("/") or "/"
  completed[route]=name
pages=defaultdict(list)
corrections={r["keyword"].strip().casefold():r for r in read(HERE/"keyword-map-corrections.csv")} if (HERE/"keyword-map-corrections.csv").exists() else {}
for r in read(HERE/"keywords.csv"):
 correction=corrections.get(r["keyword"].strip().casefold())
 route=(correction["corrected_canonical_url"] if correction else r["existing_canonical_mindgains_url"]).replace("https://mindgains.ai","").rstrip("/")
 if correction:r["mapping_correction"]=correction["reason"]
 if route:pages[route].append(r)
queue=[]
for route,terms in pages.items():
 terms.sort(key=lambda r:(-int(r["gsc_impressions"] or 0),-int(r["planner_monthly_searches_estimate"] or 0)))
 best=terms[0]
 if not (ROOT/route.strip("/")/"index.html").exists():status="Review canonical output"
 elif route in completed:status="Enhanced; retain and revisit after new GSC data"
 else:status="Pending page-specific review"
 corrected=[x["keyword"] for x in terms if x.get("mapping_correction")]
 if corrected:status="Enhanced; retain and revisit after new GSC data" if route in completed else "Pending page-specific review"
 queue.append({"canonical_route":route,"top_keyword":best["keyword"],"examination":best["examination"],"grouped_keyword_count":len(terms),"gsc_impressions":best["gsc_impressions"],"gsc_clicks":best["gsc_clicks"],"gsc_ctr":best["gsc_ctr"],"gsc_position":best["gsc_average_position"],"planner_monthly_estimate":best["planner_monthly_searches_estimate"],"priority_basis":"GSC impressions, then historical Keyword Planner estimate","mapping_corrections":"; ".join(corrected),"status":status,"batch":completed.get(route,"")})
queue.sort(key=lambda r:(r["status"]!="Pending page-specific review",-int(r["gsc_impressions"] or 0),-int(r["planner_monthly_estimate"] or 0)))
write(HERE/"page-work-queue.csv",queue)
print(len(queue),"canonical routes",sum(r["status"]=="Pending page-specific review" for r in queue),"pending")
