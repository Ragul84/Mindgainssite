"""Analyze English-header Search Console Performance CSV exports entirely offline."""

import argparse
import csv
import hashlib
import io
import json
import math
import re
from contextlib import contextmanager
from datetime import date, timedelta
from pathlib import Path
from zipfile import ZipFile


def table(text, dimension):
    reader = csv.DictReader(io.StringIO(text))
    required = {dimension, "Clicks", "Impressions", "Position"}
    missing = required - set(reader.fieldnames or ())
    if missing:
        raise ValueError(f"{dimension}: missing columns {sorted(missing)}")
    rows = {}
    for line, row in enumerate(reader, 2):
        key = row[dimension].strip()
        clicks = int(row["Clicks"].replace(",", ""))
        impressions = int(row["Impressions"].replace(",", ""))
        position = float(row["Position"])
        if not key or key in rows or clicks < 0 or impressions < clicks or not math.isfinite(position) or position < 0:
            raise ValueError(f"{dimension}: duplicate key or invalid values at row {line}")
        rows[key] = dict(clicks=clicks, impressions=impressions, position=position,
                         ctr_pct=round(100*clicks/impressions, 3) if impressions else None)
    return rows


@contextmanager
def source(path):
    if path.is_dir():
        yield lambda name: (path/name).read_text(encoding="utf-8-sig")
    else:
        with ZipFile(path) as archive:
            yield lambda name: archive.read(name).decode("utf-8-sig")


def load(path):
    with source(path) as read:
        dimensions = {name: table(read(name + ".csv"), header)
                      for name, header in (("Chart", "Date"), ("Queries", "Top queries"), ("Pages", "Top pages"))}
        for name, header in (("Countries", "Country"), ("Devices", "Device")):
            try:
                dimensions[name] = table(read(name + ".csv"), header)
            except (FileNotFoundError, KeyError):
                dimensions[name] = {}
        filters = {r["Filter"]: r["Value"] for r in csv.DictReader(io.StringIO(read("Filters.csv")))}
    days = sorted(date.fromisoformat(d) for d in dimensions["Chart"])
    if not days or (days[-1]-days[0]).days + 1 != len(days):
        raise ValueError("Chart.csv must contain a complete daily interval")
    return dict(name=path.name, start=days[0], end=days[-1], filters=filters, data=dimensions)


def metric_total(days):
    clicks = sum(d["clicks"] for d in days)
    impressions = sum(d["impressions"] for d in days)
    return dict(clicks=clicks, impressions=impressions,
                ctr_pct=round(clicks*100/impressions, 3) if impressions else None)


def compatible(now, old):
    if old is None:
        return "No comparison period supplied"
    if {k:v for k,v in now["filters"].items() if k != "Date"} != {k:v for k,v in old["filters"].items() if k != "Date"}:
        return "Search filters differ"
    if old["end"] >= now["start"]:
        return "Intervals overlap or are out of order"
    if old["end"]-old["start"] != now["end"]-now["start"]:
        return "Intervals have different durations"
    return ""


def analyze(now, old=None, min_impressions=25, low_ctr=2.0):
    if min_impressions < 1 or not (0 <= low_ctr <= 100):
        raise ValueError("Set positive impressions and CTR in [0,100]")
    reason = compatible(now, old)
    candidates = []
    for level in ("Queries", "Pages"):
        current = now["data"][level]
        historical = old["data"][level] if not reason else {}
        for name, metrics in current.items():
            if metrics["impressions"] < min_impressions:
                continue
            flags = []
            if 4 <= metrics["position"] <= 20:
                flags.append("position_4_to_20")
            if metrics["ctr_pct"] < low_ctr:
                flags.append("low_ctr_review_snippet_and_intent")
            if level == "Queries" and re.search(r"[\u0b80-\u0bff]", name):
                flags.append("tamil_script")
            delta = None
            if historical and name in historical:
                delta = metrics["impressions"]-historical[name]["impressions"]
                if delta < 0:
                    flags.append("losing_impressions")
                if delta > 0:
                    flags.append("gaining_impressions")
            elif historical and level == "Queries":
                flags.append("newly_visible_in_export")
            if metrics["clicks"] >= 10:
                flags.append("existing_clicks_review_expansion")
            if flags:
                candidates.append(dict(dimension=level, value=name, **metrics, flags="|".join(flags), impression_delta=delta))
    candidates.sort(key=lambda x: (-x["impressions"], x["dimension"], x["value"]))
    return candidates, reason


def paired_diagnostics(path, targets):
    """One aggregate row per actual query/page pair from a separately scoped export."""
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        if not {"Query", "Page", "Impressions"}.issubset(reader.fieldnames or ()):
            raise ValueError("Paired CSV requires Query, Page and Impressions")
        by_query = {}
        for row in reader:
            query, page = row["Query"].strip(), row["Page"].strip()
            imp = int(row["Impressions"].replace(",", ""))
            pages = by_query.setdefault(query, {})
            if not query or not page or imp < 0 or page in pages:
                raise ValueError("Invalid or duplicate query/page pair")
            pages[page] = imp
    findings = []
    for query, pages in sorted(by_query.items()):
        active = sorted((p for p in pages if pages[p] > 0), key=lambda p: (-pages[p],p))
        for page in active:
            flags = []
            if len(active) > 1:
                flags.append("multi_url_review_intent")
            if query in targets and targets[query] != page:
                flags.append("unexpected_landing_page_review")
            if flags:
                findings.append(dict(query=query, page=page, impressions=pages[page],
                                     intended_page=targets.get(query,""), flags="|".join(flags)))
    return findings


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("current", type=Path, help="Performance ZIP or extracted directory")
    parser.add_argument("--previous", type=Path)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--paired", type=Path, help="Optional CSV of actual query-page aggregates over the same period and filters")
    parser.add_argument("--targets", type=Path, help="Optional editorial mapping CSV with Query and Page columns")
    parser.add_argument("--min-impressions", type=int, default=25)
    parser.add_argument("--low-ctr", type=float, default=2.0)
    args = parser.parse_args()
    current = load(args.current)
    old = load(args.previous) if args.previous else None
    rows, reason = analyze(current, old, args.min_impressions, args.low_ctr)
    targets = {}
    if args.targets:
        if not args.paired:
            parser.error("--targets requires --paired")
        with args.targets.open(encoding="utf-8-sig", newline="") as stream:
            for row in csv.DictReader(stream):
                q = row["Query"].strip()
                if not q or q in targets:
                    raise ValueError("Duplicate or empty query in editorial target map")
                targets[q] = row["Page"].strip()
    pairs = paired_diagnostics(args.paired, targets) if args.paired else []
    days = current["data"]["Chart"]
    weeks = []
    if len(days) >= 14:
        for offset in (13,6):
            start = current["end"]-timedelta(days=offset)
            dates = [start+timedelta(days=n) for n in range(7)]
            weeks.append(dict(start=str(start), end=str(dates[-1]), **metric_total([days[str(d)] for d in dates])))
    summary = dict(source=current["name"], start=str(current["start"]), end=str(current["end"]),
                   filters=current["filters"], totals=metric_total(days.values()),
                   dimension_rows={k:len(v) for k,v in current["data"].items()},
                   india=current["data"]["Countries"].get("India"), mobile=current["data"]["Devices"].get("Mobile"),
                   consecutive_full_weeks=weeks, thresholds=dict(min_impressions=args.min_impressions, low_ctr_pct=args.low_ctr),
                   previous_source=old["name"] if old else None, period_comparison=reason or "Comparable",
                   paired_diagnostics="Supplied by caller" if args.paired else "Unavailable without joint query-page data",
                   opportunities=len(rows), flagged_query_page_pairs=len(pairs))
    if args.current.is_file():
        with args.current.open("rb") as stream:
            summary["sha256"] = hashlib.file_digest(stream, "sha256").hexdigest()
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out/"gsc-summary.json").write_text(json.dumps(summary, indent=2)+"\n", encoding="utf-8")
    for name, header, data in (
            ("gsc-opportunities.csv", ["dimension","value","clicks","impressions","position","ctr_pct","flags","impression_delta"], rows),
            ("gsc-pair-diagnostics.csv", ["query","page","impressions","intended_page","flags"], pairs)):
        with (args.out/name).open("w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream,fieldnames=header)
            writer.writeheader()
            writer.writerows(data)


if __name__ == "__main__":
    main()
