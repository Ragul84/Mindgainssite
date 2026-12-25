"""Re-solve compound-interest questions (falls back to solve_simple_interest for SI); never guesses.
Usage: python solve_ci.py <bank.json> -> JSON {index: {status, value, kind, hit, explanation}}"""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
import solve_simple_interest as SI

N = r'([\d,]+(?:\.\d+)?)'
num = lambda s: float(s.replace(',', ''))
f = SI.f
FREQ = {'annually': 1, 'yearly': 1, 'half-yearly': 2, 'half yearly': 2, 'semi-annually': 2, 'semi annually': 2, 'quarterly': 4}


def solve(t):
    low = ' '.join(t.lower().replace('₹', ' ').replace('rs.', ' ').replace('$', ' ').split())
    low = re.sub(r'\brs\b', ' ', low); low = ' '.join(low.split())
    isci = 'compound' in low or re.search(r'\bci\b', low)
    if not isci:
        return SI.solve(t)
    if re.search(r'simple|\bsi\b', low) and not re.search(r'difference between', low): return None
    if re.search(r'different rates|first year|second year|instal|times itself|double|triple|becomes|amounts to|ratio|if the|population|depreciat', low): return None
    R = re.findall(N + r'\s*%', low)
    if len(R) != 1: return None
    r = num(R[0])
    m = re.search(r'difference between (?:the )?(?:compound interest|ci) and (?:the )?(?:simple interest|si)[^.]*? for (2|3|two|three) years[^.]*? is ' + N, low) or \
        re.search(r'difference between (?:the )?(?:simple interest|si) and (?:the )?(?:compound interest|ci)[^.]*? for (2|3|two|three) years[^.]*? is ' + N, low)
    if m and re.search(r'(find|what is) the (sum|principal)|sum of money\?|the sum is', low) and len(re.findall(r'\d[\d,]*(?:\.\d+)?', low)) == 3 and 'compounded' not in low.replace('compounded annually', ''):
        n = {'two': 2, 'three': 3}.get(m.group(1), None) or int(m.group(1)); d = num(m.group(2)); x = r / 100
        k = x * x if n == 2 else x * x * (3 + x); p = d / k
        return p, 'amt', (f"For 2 years, CI − SI = P × (R/100)² = P × {f(k)}. " if n == 2 else f"For 3 years, CI − SI = P × (R/100)² × (3 + R/100) = P × {f(k)}. ") + f"P = {f(d)} ÷ {f(k)} = {f(p)}."
    mp = re.search(r'(?:on|of|sum of|principal of|invests?|deposits?|borrows?) ' + N + r'(?! years)(?!\s*%)', low)
    mt = re.search(N + r' (years?|months?)', low)
    if not mp or not mt or len(re.findall(r'\d+(?:\.\d+)? (?:years?|months?)', low)) != 1: return None
    p = num(mp.group(1)); tt = num(mt.group(1)) / (12 if mt.group(2).startswith('month') else 1)
    fr = 1
    for k, v in FREQ.items():
        if k in low: fr = v
    if 'compounded' not in low and fr == 1 and not re.search(r'annum', low): return None
    periods = tt * fr
    if abs(periods - round(periods)) > 1e-9: return None
    periods = int(round(periods)); i = r / 100 / fr; a = p * (1 + i) ** periods; ci = a - p
    ex = f"Rate per period = {f(r / fr)}%, periods = {periods}. Amount = {f(p)} × (1 + {f(i)})^{periods} = {f(a)}."
    if re.search(r'(what|find|calculate)[^?]*(compound interest|\bci\b)|compound interest (?:on|will|earned|is)', low) and not re.search(r'amount|difference', low):
        return ci, 'amt', ex + f" CI = {f(a)} − {f(p)} = {f(ci)}."
    if re.search(r'difference between', low) and re.search(r'simple interest', low):
        si = p * r * tt / 100; return ci - si, 'amt', ex + f" CI = {f(ci)}; SI = {f(si)}; difference = {f(ci - si)}."
    if re.search(r'(what|find)[^?]*amount|amount (?:after|will)', low):
        return a, 'amt', ex
    return None


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: r = solve(q['question'])
        except Exception: r = None
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, kind, e = r
        hits = [k for k, o in enumerate(q['options']) if SI.val(o) is not None and abs(SI.val(o) - v) < max(0.51 if kind == 'amt' and v > 100 else 0.051, 0)]
        if kind != 'amt': hits = [k for k, o in enumerate(q['options']) if SI.val(o) is not None and abs(SI.val(o) - v) < 0.06]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': round(v, 3), 'kind': kind, 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
