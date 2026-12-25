"""Turn a solver's output into a decisions file: keep ok/fix (fix keys, write explanations, $->₹),
retire everything else and duplicates, balance answer positions.
Usage: python apply_solver.py <set> <solver.json> "<note>" """
import json, sys, collections, random, re
s, sol, note = sys.argv[1], sys.argv[2], sys.argv[3]
d = json.load(open(sol, encoding='utf8'))
qs = json.load(open(f'assets/quiz-data/{s}.json', encoding='utf8')); qs = qs['questions'] if isinstance(qs, dict) else qs
p = f"scripts/quiz-review/decisions/{s.replace('/', '__')}.json"
try: dec = json.load(open(p, encoding='utf8'))
except FileNotFoundError: dec = {}
fix = dec.setdefault('fix', {}); retire = set(dec.get('retire', [])); seen = set(); live = []
for i, q in enumerate(qs):
    if q.get('retired') or i in retire: continue
    r = d.get(str(i), {'status': 'unparsed'}); key = ' '.join(q['question'].lower().split())
    if r['status'] not in ('ok', 'fix') or key in seen: retire.add(i); continue
    seen.add(key); live.append(i); ch = fix.setdefault(str(i), {}); ch['explanation'] = r['explanation']
    if r['status'] == 'fix': ch['answer_index'] = r['hit']
    c = {**q, **ch}
    if '$' in c['question'] or any('$' in o for o in c['options']):
        ch['question'] = c['question'].replace('$', '₹'); ch['options'] = [o.replace('$', '₹') for o in c['options']]
    if any(re.match(r'^[A-D][:.)]\s', o) for o in c['options']):
        ch['options'] = [re.sub(r'^[A-D][:.)]\s*', '', o) for o in ch.get('options', c['options'])]
cur = lambda i: {**qs[i], **fix.get(str(i), {})}
cnt = collections.Counter(cur(i)['answer_index'] for i in live); tgt = len(live) / 4
for i in random.Random(6).sample(live, len(live)):
    c = cur(i); a = c['answer_index']
    if cnt[a] <= tgt * 1.05 or len(c['options']) != 4 or any(re.search(r'no profit|neither|none|all of', o, re.I) for o in c['options']): continue
    t = min(range(4), key=lambda x: cnt[x])
    if cnt[t] >= tgt: continue
    o = c['options'][:]; x = o.pop(a); o.insert(t, x); fix[str(i)].update(options=o, answer_index=t); cnt[a] -= 1; cnt[t] += 1
dec['retire'] = sorted(retire); dec['reviewed_to'] = len(qs); dec['note'] = note
json.dump(dec, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1); print(s, len(live), dict(cnt))
