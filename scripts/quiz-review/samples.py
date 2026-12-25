"""List the sample questions a built page shows, with their bank index.
Usage: python scripts/quiz-review/samples.py <set>"""
import json, sys, os, re, html, glob
os.chdir(os.path.join(os.path.dirname(__file__), '..', '..'))
s = sys.argv[1]
qs = json.load(open(f'assets/quiz-data/{s}.json', encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
idx = {q['question'].strip(): i for i, q in enumerate(qs)}
seen = set()
cands = [l.split('<loc>https://mindgains.ai/')[1].split('<')[0] + 'index.html' for l in open('sitemap.xml', encoding='utf-8') if '<loc>' in l]
for f in cands:
    if not os.path.exists(f): continue
    t = open(f, encoding='utf-8').read()
    if f'data-quiz-src="/assets/quiz-data/{s}.json"' not in t or 'noindex' in t[:3000]: continue
    for h in re.findall(r'<article class="mg-seo-question"><h3>(.*?)</h3>', t, re.S):
        q = re.sub(r'^\d+\.\s*', '', html.unescape(re.sub(r'<[^>]+>', '', h))).strip()
        i = idx.get(q)
        if i is None or i in seen: continue
        seen.add(i); x = qs[i]
        print(f"#{i} {x['question']}\n   " + ' | '.join(f"{'*' if k == x['answer_index'] else ' '}{k}:{o}" for k, o in enumerate(x['options'])) + f"\n   E: {x.get('explanation','')}\n")
print(len(seen), 'samples', file=sys.stderr)
