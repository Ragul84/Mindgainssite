"""Re-solve simple-interest questions with one well-defined answer; never guesses.
Usage: python solve_simple_interest.py <bank.json> -> JSON {index: {status, value, kind, hit, explanation}}"""
import json, re, sys

N = r'([\d,]+(?:\.\d+)?)'
num = lambda s: float(s.replace(',', ''))


def f(x):
    x = round(x, 2)
    return str(int(x)) if abs(x - round(x)) < 1e-9 else f'{x:.2f}'.rstrip('0').rstrip('.')


def solve(t):
    low = ' '.join(t.lower().replace('₹', ' ').replace('$', ' ').replace('rs.', ' ').replace('rupees', ' ').split())
    low = re.sub(r'\brs\b', ' ', low); low = ' '.join(low.split())
    if re.search(r'compound|two parts|ratio|another|differ|half-year|quarter|instal|more than|less than|increase|decrease|if the rate|had been', low):
        return None
    R = re.findall(N + r'\s*%', low)
    T = re.findall(N + r' years?', low)
    # two amounts at two times -> principal / rate
    m = re.search(r'amounts? to ' + N + r' in ' + N + r' years? and (?:to )?' + N + r' in ' + N + r' years?', low) or \
        re.search(r'becomes? ' + N + r' in ' + N + r' years? and (?:becomes? )?' + N + r' in ' + N + r' years?', low)
    if m:
        a1, t1, a2, t2 = map(num, m.groups())
        if t2 == t1: return None
        si = (a2 - a1) / (t2 - t1); p = a1 - si * t1
        ex = f"Interest for {f(t2 - t1)} years = {f(a2)} − {f(a1)} = {f(a2 - a1)}, so one year's interest = {f(si)}. Principal = {f(a1)} − {f(t1)} × {f(si)} = {f(p)}."
        if re.search(r'(find|what is) the (principal|sum)', low): return p, 'amt', ex
        if re.search(r'rate', low): return si / p * 100, 'pct', ex + f" Rate = {f(si)} ÷ {f(p)} × 100 = {f(si / p * 100)}%."
        return None
    # n times itself
    m = re.search(r'(double|triple|becomes? (?:three|four|five|2|3|4|5|2\.5|1\.5) times|quadruple)', low)
    if m:
        w = m.group(1); k = {'double': 2, 'triple': 3, 'quadruple': 4}.get(w.split()[0] if w.startswith(('double', 'triple', 'quadruple')) else '', None)
        if k is None:
            mm = re.search(r'(three|four|five|[\d.]+) times', w); k = {'three': 3, 'four': 4, 'five': 5}.get(mm.group(1)) or float(mm.group(1))
        if re.search(r'at the same rate|then|how many years will it become', low) and len(re.findall(r'times|double|triple', low)) > 1: return None
        if len(T) == 1 and not R and 'rate' in low:
            t = num(T[0]); r = (k - 1) * 100 / t
            return r, 'pct', f"Interest = {f(k - 1)} × principal in {f(t)} years. Rate = {f(k - 1)} × 100 ÷ {f(t)} = {f(r)}% per year."
        if len(R) == 1 and not T and re.search(r'how many years|time', low):
            r = num(R[0]); t = (k - 1) * 100 / r
            return t, 'yrs', f"Interest needed = {f(k - 1)} × principal. Time = {f(k - 1)} × 100 ÷ {f(r)} = {f(t)} years."
        return None
    if len(R) > 1 or len(T) > 1: return None
    mp = re.search(r'(?:sum of|principal (?:amount )?(?:of)?|on|borrows|invests|lent|deposits|of|will) ' + N + r'(?! years)(?!\s*%)', low)
    p = num(mp.group(1)) if mp else None
    if p is not None and p < 50: p = None
    r = num(R[0]) if R else None; t = num(T[0]) if T else None
    ma = re.search(r'(?:amounts? to|becomes?|repay|get back|total of) ' + N + r'(?! years)(?!\s*%)', low)
    a = num(ma.group(1)) if ma else None
    mi = re.search(r'(?:interest of|yield|earns?|interest is|as interest|gets) ' + N + r'(?! years)(?!\s*%)', low) or re.search(N + r' as (?:simple )?interest', low)
    i = num(mi.group(1)) if mi else None
    asks_rate = re.search(r'rate', low) and r is None
    asks_time = re.search(r'how many years|in how much time|time period|find the time|what is the time', low) and t is None
    asks_p = re.search(r'(what|which|find the|find) (sum|principal)|principal amount\?|what is the principal|sum will', low) and p is None or re.search(r'what is the principal|find the principal', low)
    asks_amt = re.search(r'total amount|amount (?:after|at the end|will)|how much will he (?:repay|get|receive)|repay|what will be the amount|find the amount', low)
    asks_si = re.search(r'(simple interest|total interest|interest earned|interest (?:will|be))', low) and re.search(r'what|find|calculate|how much', low)
    if r is not None and t is not None and not asks_p and p is not None and a is None and i is None:
        si = p * r * t / 100
        ex = f"SI = P × R × T ÷ 100 = {f(p)} × {f(r)} × {f(t)} ÷ 100 = {f(si)}."
        if asks_amt: return p + si, 'amt', ex + f" Amount = {f(p)} + {f(si)} = {f(p + si)}."
        if asks_si: return si, 'amt', ex
        return None
    if asks_rate and t is not None and p is not None and (a or i):
        si = i if i is not None else a - p
        if si <= 0: return None
        v = si * 100 / (p * t); return v, 'pct', f"Interest = {f(si)}. Rate = SI × 100 ÷ (P × T) = {f(si)} × 100 ÷ ({f(p)} × {f(t)}) = {f(v)}%."
    if asks_time and r is not None and p is not None and (a or i):
        si = i if i is not None else a - p
        if si <= 0: return None
        v = si * 100 / (p * r); return v, 'yrs', f"Interest = {f(si)}. Time = SI × 100 ÷ (P × R) = {f(si)} × 100 ÷ ({f(p)} × {f(r)}) = {f(v)} years."
    if r is not None and t is not None and (re.search(r'principal|what sum|which sum|find the sum|the sum\?', low)):
        if i is not None and a is None:
            v = i * 100 / (r * t); return v, 'amt', f"P = SI × 100 ÷ (R × T) = {f(i)} × 100 ÷ ({f(r)} × {f(t)}) = {f(v)}."
        if a is not None and i is None:
            v = a / (1 + r * t / 100); return v, 'amt', f"Amount = P × (1 + R × T ÷ 100) = P × {f(1 + r * t / 100)}. P = {f(a)} ÷ {f(1 + r * t / 100)} = {f(v)}."
    return None


def val(o):
    m = re.search(r'-?\d[\d,]*\.?\d*', o); return None if not m else float(m.group(0).replace(',', ''))


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: r = solve(q['question'])
        except Exception: r = None
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, kind, e = r
        hits = [k for k, o in enumerate(q['options']) if val(o) is not None and abs(val(o) - v) < (0.06 if kind != 'amt' else max(0.051, v * 1e-4))]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': round(v, 3), 'kind': kind, 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
