"""Check categorical-syllogism questions by brute force over Venn-region models.
Exam convention: every named class is non-empty (so 'All A are B' gives 'Some B are A').
Usage: python solve_syllogism.py <bank.json>  ->  JSON {index: {status, valid: [option indexes], hit}}
status: ok (only the key follows), fix (exactly one other option follows), ambiguous (several follow),
        wrong (none follows), unparsed. Only 'definitely / must / follows / valid' questions are judged."""
import json, re, sys
from itertools import product

def SING(w):
    if len(w) <= 3: return w
    if w.endswith('ies'): return w[:-3] + 'y'
    if w.endswith('oes') or w.endswith('ches') or w.endswith('shes') or w.endswith('xes'): return w[:-2]
    return w[:-1] if w.endswith('s') and not w.endswith('ss') else w


def term(s):
    s = re.sub(r'\b(a|an|the|person|people|item|items|thing|things)\b', ' ', s.lower())
    s = re.sub(r'[^a-z ]', ' ', s).split()
    return ' '.join(SING(w) for w in s) if s else None


PAT = [
    (r'^all (.+?) (?:are|is) (.+)$', 'A'),
    (r'^every (.+?) is (.+)$', 'A'),
    (r'^no (.+?) (?:is|are) (.+)$', 'E'),
    (r'^some (.+?) (?:are|is) not (.+)$', 'O'),
    (r'^some (.+?) (?:are|is) (.+)$', 'I'),
]


def prop(s):
    s = s.strip().strip('.').strip().lower()
    for p, k in PAT:
        m = re.match(p, s)
        if m:
            a, b = term(m.group(1)), term(m.group(2))
            if a and b and a != b: return (k, a, b)
    return None


def holds(p, model, terms):
    k, a, b = p
    ia, ib = terms.index(a), terms.index(b)
    occ = [r for r, on in model.items() if on]
    if k == 'A': return all(r[ib] for r in occ if r[ia])
    if k == 'E': return not any(r[ia] and r[ib] for r in occ)
    if k == 'I': return any(r[ia] and r[ib] for r in occ)
    if k == 'O': return any(r[ia] and not r[ib] for r in occ)


def judge(q):
    t = ' '.join(q['question'].split())
    if not re.search(r'definitely true|must be true|follows|valid (conclusion|deduction|inference)|correct inference|logically correct|definite conclusion|can be inferred|is correct\?|what can be concluded|which (?:conclusion|of the following) (?:is|can be) (?:true|concluded|drawn)|concluded', t, re.I): return None
    if re.search(r'possible|not necessar|cannot|does not follow|only a few|only those|either|if ', t, re.I): return None
    m = re.search(r'(?:statements?|given)\s*:\s*(.*?)(?:which|what)\b', t, re.I) or re.search(r'^(.*?\.)\s*(?:which|what|therefore)\b', t, re.I)
    if not m: return None
    if any(re.search(r'no (valid )?conclusion|none|cannot be determined|both|all of', o, re.I) for o in q['options']): return None
    prem = [prop(s) for s in re.split(r'\.\s*', m.group(1)) if s.strip()]
    opts = [prop(o) for o in q['options']]
    if not prem or None in prem or None in opts: return None
    pt = {x for p in prem for x in p[1:]}
    def canon(x):
        if x in pt: return x
        c = [t for t in pt if t.split()[0] == x.split()[0] or t in x or x in t]
        return c[0] if len(c) == 1 else x
    opts = [(k, canon(a), canon(b)) for k, a, b in opts]
    if any(a == b for _, a, b in opts): return None
    terms = sorted({x for p in prem + opts for x in p[1:]})
    if len(terms) > 4: return None
    regions = list(product([0, 1], repeat=len(terms)))
    regions = [r for r in regions if any(r)]
    valid = set(range(len(opts)))
    seen = False
    for bits in product([0, 1], repeat=len(regions)):
        model = dict(zip(regions, bits))
        if not all(any(model[r] for r in regions if r[i]) for i in range(len(terms))): continue
        if not all(holds(p, model, terms) for p in prem): continue
        seen = True
        valid = {i for i in valid if holds(opts[i], model, terms)}
        if not valid: break
    return sorted(valid) if seen else None


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        v = judge(q)
        if v is None: out[i] = {'status': 'unparsed'}; continue
        k = q['answer_index']
        st = 'ok' if v == [k] else ('fix' if len(v) == 1 else ('ambiguous' if v else 'wrong'))
        out[i] = {'status': st, 'valid': v, 'hit': v[0] if len(v) == 1 else None}
    json.dump(out, sys.stdout)
