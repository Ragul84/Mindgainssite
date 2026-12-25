"""Independent check of the coding-decoding set: try every known rule on each question's example,
keep the rules that reproduce it, and require that those rules give the keyed answer and no other option."""
import json, re, sys
A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; pos = lambda c: A.index(c) + 1; sh = lambda c, k: A[(A.index(c) + k) % 26]
rules = {}
for k in range(-5, 6):
    if k: rules[f'shift{k}'] = lambda w, k=k: ''.join(sh(c, k) for c in w)
    rules[f'rev_shift{k}'] = lambda w, k=k: ''.join(sh(c, k) for c in w[::-1])
rules['alt+-'] = lambda w: ''.join(sh(c, 1 if i % 2 == 0 else -1) for i, c in enumerate(w))
rules['alt-+'] = lambda w: ''.join(sh(c, -1 if i % 2 == 0 else 1) for i, c in enumerate(w))
for b in range(0, 3): rules[f'incr{b}'] = lambda w, b=b: ''.join(sh(c, i + b) for i, c in enumerate(w))
rules['opp'] = lambda w: ''.join(A[25 - A.index(c)] for c in w)
rules['opp_rev'] = lambda w: ''.join(A[25 - A.index(c)] for c in w[::-1])
rules['pos'] = lambda w: '-'.join(str(pos(c)) for c in w)
rules['pos_rev'] = lambda w: '-'.join(str(pos(c)) for c in w[::-1])
rules['rpos'] = lambda w: '-'.join(str(27 - pos(c)) for c in w)
rules['sum'] = lambda w: str(sum(pos(c) for c in w))
qs = json.load(open(sys.argv[1], encoding='utf-8')); bad = 0
for q in qs:
    t = q['question']; key = q['options'][q['answer_index']]
    m = re.search(r"'([A-Z]+)' is (?:written|coded) as '?([A-Z0-9-]+)'?\W.*?'([A-Z]+)'", t)
    if m:
        a, ca, b = m.groups(); fits = [n for n, f in rules.items() if f(a) == ca]
        outs = {rules[n](b) for n in fits}
        ok = fits and outs == {key} and sum(o in outs for o in q['options']) == 1
    else:
        m = re.search(r"letter (\d) places? after.*'([A-Z]+)'", t)
        if not m: print('UNPARSED', t); bad += 1; continue
        k, code = int(m.group(1)), m.group(2)
        ok = ''.join(sh(c, -k) for c in code) == key and len(set(q['options'])) == 4
    if not ok: bad += 1; print('FAIL', t, q['options'], key)
print(len(qs), 'checked,', bad, 'failed')
