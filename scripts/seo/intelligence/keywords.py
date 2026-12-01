"""Rebuild the keyword inventory from dated Planner, route and search evidence."""
import argparse
import csv
import io
import re
import unicodedata
import zipfile
from datetime import date
from functools import lru_cache
from pathlib import Path

HERE = Path(__file__).resolve().parent
SEO = HERE.parent
ROOT = SEO.parents[1]
SITE = "https://mindgains.ai"
EXAMS = {"tnpsc", "upsc", "rrb", "ssc"}
FIELDS = "keyword examination language search_intent demand_evidence demand_source planner_monthly_searches_estimate planner_period gsc_impressions gsc_clicks gsc_ctr gsc_average_position gsc_period observation_date competing_urls existing_canonical_mindgains_url current_content_gap recommended_improvement implementation_effort potential_educational_value ranking_opportunity implementation_status".split()

def norm(value):
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())

def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))

def planner_export():
    results = {}
    for path in sorted((SEO / "kwp-round2").glob("batch*.csv")):
        if int(path.name[5:7]) > 11:
            continue
        with path.open(encoding="utf-8-sig", newline="") as stream:
            next(stream)
            period = next(stream).strip().strip('"')
            for row in csv.DictReader(stream, delimiter="\t"):
                k = norm(row["Keyword"])
                value = row["Avg. monthly searches"].replace(",", "")
                if k and value.isdigit():
                    results.setdefault(k, (value, str(path.relative_to(SEO).as_posix()), period))
    return results

@lru_cache(maxsize=None)
def canonical(route):
    if not route:
        return ""
    seen = set()
    redirects = exact_redirects()
    while route in redirects:
        if route in seen:
            raise ValueError(f"Redirect cycle at {route}")
        seen.add(route)
        route = redirects[route]
    p = ROOT / route.strip("/") / "index.html"
    if p.exists():
        head = p.read_text(encoding="utf-8")[:16384]
        match = re.search(r'<link\b[^>]*rel=["\']canonical["\'][^>]*href=["\']([^"\']+)', head, re.I)
        if match and match[1].startswith(SITE + "/"):
            return match[1]
    return ""

@lru_cache(maxsize=1)
def exact_redirects():
    redirects = {}
    for line in (ROOT / "_redirects").read_text(encoding="utf-8").splitlines():
        parts = line.split()
        if len(parts) == 3 and parts[2] in ("301", "308") and parts[1].startswith("/") and "*" not in parts[0]:
            redirects[parts[0]] = parts[1]
    return redirects

def query_report(path):
    if not path:
        return {}, ""
    with zipfile.ZipFile(path) as archive:
        def rows(name):
            return list(csv.DictReader(io.StringIO(archive.read(name).decode("utf-8-sig"))))
        dates = [r["Date"] for r in rows("Chart.csv")]
        if not dates:
            raise ValueError("Chart.csv is missing report dates")
        return {norm(r["Top queries"]):r for r in rows("Queries.csv")}, f"{min(dates)} to {max(dates)}"

# Patterns are positive evidence for a topic, not evidence of search volume.
TOPICS = [
    ("thirukkural|thirukural|திருக்குறள்","tnpsc","/tnpsc/tamil/thirukkural/"),
    ("ezhuthu ilakkanam|எழுத்து இலக்கணம்","tnpsc","/tnpsc/tamil/ezhuthu-ilakkanam/"),
    ("sol ilakkanam|சொல் இலக்கணம்","tnpsc","/tnpsc/tamil/sol-ilakkanam/"),
    ("porul ilakkanam|பொருள் இலக்கணம்","tnpsc","/tnpsc/tamil/porul-ilakkanam/"),
    ("tnpsc.*percent|percent.*tnpsc|சதவீத","tnpsc","/tnpsc/maths/percentage/"),
    ("tnpsc.*maths|maths.*tnpsc","tnpsc","/tnpsc/maths/"),
    ("csat.*english|english.*csat","upsc","/upsc/csat-english/"),
    ("coding.{0,6}decoding","general aptitude","/ssc/reasoning/coding-decoding/"),
    ("dpsp|directive principles","upsc","/upsc/polity/dpsp/"),
    ("preamble|முகவுரை","tnpsc","/tnpsc/polity/preamble/"),
    ("ssc.*grammar|grammar.*ssc","ssc","/ssc/english/grammar/"),
    ("ssc.*(?:synonym|antonym)|(?:synonym|antonym).*ssc","ssc","/ssc/english/synonyms-antonyms/"),
    ("ssc.*one.word|one.word.*ssc","ssc","/ssc/english/one-word/"),
    ("ssc.*(?:vocab|idiom|spell)|(?:vocab|idiom|spell).*ssc","ssc","/ssc/english/vocabulary/"),
    ("upsc.*polity|polity.*upsc","upsc","/upsc/polity/"),
]
def query_topic(k):
    for pattern, exam, route in TOPICS:
        if re.search(pattern, k) and not any(e in k and e != exam for e in EXAMS):
            return exam, route
    return None

def collect(gsc_path, observation_date):
    planner = planner_export()
    search, period = query_report(gsc_path)
    observations = read_csv(HERE / "keywords_observations.csv")
    observed = {norm(r["keyword"]):r for r in observations}
    priorities = {norm(r["keyword"]):r for r in read_csv(HERE / "priorities.csv")}
    candidates = {}
    # Prefer primary target over secondary, break duplicate matches by specificity.
    for r in read_csv(SEO / "round2-route-keyword-map.csv"):
        if r["exam"] not in EXAMS:
            continue
        terms = [r["primary_keyword"], *r["secondary_keywords"].split(" | ")]
        for i, term in enumerate(terms):
            k = norm(term)
            if not k or k not in planner or not re.search(r'quiz|test|mcq|question|practice|sums|aptitude', k):
                continue
            if re.search(r'\b(pdf|download|mains|neet|gpat|cbse|icse|jee|mpsc|hindi)\b|social science|previous|last year', k):
                continue
            weight = (i == 0, r["route"].count("/"))
            if k not in candidates or candidates[k][0] < weight:
                candidates[k] = (weight, r["exam"], r["route"], "Topic practice", "")
    # Source paper claims require an archive for that exam. Missing archives stay gaps.
    pyq = re.compile(r'\b(pyqs?|previous year|last year|past papers?|question papers?|old question)\b')
    for k in planner:
        if re.search(r'\b(pdf|download|model|mock|sample|expected|predicted|syllabus|result|book|std|stds|school|board|class|hsc|sslc|mpsc|apsc|bpsc|uppsc|ukpsc|gpsc|kpsc|csir|oasis|psc|nda|neet|optional|mains|capf|cds|ese|ies|ras|tgpsc|wbcs|ugc)\b',k):
            continue
        explicit = [e for e in EXAMS if re.search(rf'\b{e}\b', k)]
        bank = re.search(r'\b(?:ibps|sbi)\b',k)
        if bank:
            exam = "banking"
        elif len(explicit) == 1:
            exam = explicit[0]
        elif not explicit and re.search(r'\bcsat\b',k):
            exam = "upsc"
        else:
            continue
        if not pyq.search(k) or not re.search(r'\b(prelims?|preliminary|csat|group|ntpc|cgl|chsl|mts|po|clerk)\b', k):
            continue
        years = re.findall(r'\b(?:19|20)\d{2}\b', k)
        route = ""
        if exam in ("tnpsc", "upsc") and not re.search(r'geograph|history|econom|polity|maths|topic|subject|chapter|english|tamil|reasoning|science|vocab|environment|gs ?[234]|paper ?[34]',k):
            if not years:
                route = "/pyq/upsc/" if exam=="upsc" else "/pyq/"
            elif len(years)==1:
                y=years[0]
                if exam=="upsc":
                    route=f"/pyq/upsc/{y}/" + ("csat/" if "csat" in k else "")
                else:
                    group=re.search(r'group[ -]*([124]a?)\b',k)
                    route=f"/pyq/tnpsc/{y}/" + (f"group-{group[1]}/" if group else "")
        if route and not canonical(route):
            route = ""
        candidates[k] = ((True,0),exam,route,"Previous-year exam practice","")
    for k in search:
        topic=query_topic(k)
        if k not in candidates and topic and len(k)<=85 and re.search(r'quiz|test|question|tnpsc|ssc|upsc|rrb|practice|sum|mcq|வினா|விடை|தேர்வு', k) and not re.search(r'pdf|download|book buy|instagram|website login|\.com|lyrics',k):
            candidates[k]=((True,0),*topic,"Topic practice","")
    for k,r in observed.items():
        candidates[k]=((True,0),r["exam"],r["route"],r["intent"],r["source"])
    for k, r in priorities.items():
        route = r["proposed_canonical"].removeprefix(SITE)
        parts = route.strip("/").split("/")
        exam = parts[1] if parts[0]=="pyq" else parts[0]
        intent = "Previous-year exam practice" if parts[0]=="pyq" else "Topic practice"
        candidates[k]=((True,0),exam,route,intent,r["observed_result_urls"])
    correction_file=Path(__file__).with_name("keyword-map-corrections.csv")
    if correction_file.exists():
        with correction_file.open(encoding="utf-8-sig",newline="") as f:
            for correction in csv.DictReader(f):
                key=correction["keyword"].strip().casefold()
                if key in candidates:
                    priority, _, _, intent, source=candidates[key]
                    route=correction["corrected_canonical_url"].removeprefix(SITE)
                    parts=route.strip("/").split("/")
                    exam=parts[1] if parts[0]=="pyq" else parts[0]
                    candidates[key]=(priority,exam,route,intent,source)
    output=[]
    for k, (_,exam,route,intent,source) in candidates.items():
        vol, file, window=planner.get(k,("","",""))
        g=search.get(k,{})
        url=canonical(route)
        if route and not url:
            continue
        statuses=[]; sources=[]
        if file:
            statuses.append("Google Ads Keyword Planner historical rounded estimate")
            sources.append(file)
        if g:
            statuses.append("GSC property query observation (page unattributed)")
            sources.append(gsc_path.name)
        if source:
            statuses.append("Exact public query result observation" if k in priorities else "Public competitor result for this keyword cluster")
            sources.append(source)
        if not statuses:
            continue
        hint="Check quiz-language coverage and make topic selection clear."
        gap="Query maps to an existing topic; verify the specific exercise and language before changing metadata."
        if intent=="Previous-year exam practice":
            if url:
                gap="Readers need to distinguish available questions, answer provenance and omitted items."
                hint="Offer interactive paper selection with counts and source labels."
            else:
                gap="Exact paper or subject-tagged verified destination has not been established."
                hint="Check archive and provenance; retain as a research gap until a matching resource is verified."
        if not url and exam.lower()=="banking":
            gap="No verified banking-specific destination mapped."
            hint="Verify licensing, exam/shift and official versus memory-based provenance before proposing a paper."
        if re.search(r'pyq|previous year',k) and intent=="Topic practice":
            gap="Topic practice route does not establish a verified topic-wise PYQ set."
            hint="Link genuine paper instances only after mapping year, paper and question identifier."
        if k in priorities:
            hint = priorities[k]["opportunity"]
        output.append(dict(keyword=k,examination=exam.upper(),language="Tamil script" if re.search(r'[\u0b80-\u0bff]',k) else "English / Latin script",
            search_intent=intent,demand_evidence="; ".join(statuses),demand_source=" | ".join(sources),planner_monthly_searches_estimate=vol,
            planner_period=window,gsc_impressions=g.get("Impressions",""),gsc_clicks=g.get("Clicks",""),gsc_ctr=g.get("CTR",""),gsc_average_position=g.get("Position",""),
            gsc_period=period if g else "",observation_date=observation_date,competing_urls=source,existing_canonical_mindgains_url=url,current_content_gap=gap,
            recommended_improvement=hint,implementation_effort="Editorial review" if url else "Source verification",potential_educational_value="Practice with attributable answers" if "year" in intent else "Targeted retrieval practice",
            ranking_opportunity="Observed GSC 4–20; review intent and conversion" if g and 4<=float(g["Position"])<=20 else "Existing route; validate intent" if url else "Unmapped",
            implementation_status="Research snapshot; validate during next page review" if url else "Held for evidence"))
    return sorted(output,key=lambda r:(-int(r["gsc_impressions"] or 0),-int(r["planner_monthly_searches_estimate"] or 0),r["keyword"]))

if __name__ == "__main__":
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--gsc",type=Path,help="Selected GSC Search Performance ZIP (query dimension)")
    ap.add_argument("--as-of",type=date.fromisoformat,default=date.today(),help="Inventory review date, YYYY-MM-DD")
    ap.add_argument("--output",type=Path,required=True)
    args=ap.parse_args()
    rows=collect(args.gsc,args.as_of.isoformat())
    with args.output.open("w",encoding="utf-8-sig",newline="") as out:
        writer=csv.DictWriter(out,fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    print(f"{len(rows)} unique query opportunities")
