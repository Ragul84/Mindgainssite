"""Re-solve computable statistics questions (mean/median/mode/range of a listed set, z-score,
variance/SD, shifts and scalings, coefficient of variation); never guesses.
Usage: python solve_statistics.py <bank.json> -> JSON {index: {status, value, hit, explanation}}"""
import json, re, sys
from fractions import Fraction as F
from collections import Counter

N = r'(-?\d+(?:\.\d+)?)'


def f(x):
    x = F(x); return str(x.numerator) if x.denominator == 1 else f'{float(x):.4f}'.rstrip('0').rstrip('.')


def lst(low):
    m = re.search(r'[{\[(]\s*(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?){2,})\s*[}\])]', low) or re.search(r'(?:numbers|data|values|observations|scores|set|dataset)\s*:?\s*(-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?){2,})', low)
    return [F(x) for x in re.split(r'\s*,\s*', m.group(1))] if m else None


def solve(t):
    low = ' '.join(t.lower().split())
    if re.search(r'frequency|class|interval|weighted|grouped|cumulative|missing|unknown|\bx\b|if one|replaced|removed|added to the|new number', low): return None
    xs = None if re.search(r'increased|decreased|multiplied|doubled|added|new ', low) else lst(low)
    if xs:
        n = len(xs); s = sorted(xs)
        ask = re.search(r'\b(mean|average|median|mode|range|variance|standard deviation)\b(?![^?]*\b(?:mean|average|median|mode|range)\b[^?]*\?)', low.split('.')[-1] or low)
        ask = ask or re.search(r'\b(mean|average|median|mode|range)\b', low)
        if not ask: return None
        k = ask.group(1)
        if k in ('mean', 'average'): v = sum(xs) / n; return v, f"Mean = sum ÷ count = {f(sum(xs))} ÷ {n} = {f(v)}."
        if k == 'median':
            v = s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
            return v, f"Sorted: {', '.join(map(f, s))}. Median = {f(v)}."
        if k == 'mode':
            c = Counter(xs).most_common(); 
            if c[0][1] == 1 or (len(c) > 1 and c[1][1] == c[0][1]): return None
            return c[0][0], f"{f(c[0][0])} occurs most often ({c[0][1]} times), so mode = {f(c[0][0])}."
        if k == 'range': v = s[-1] - s[0]; return v, f"Range = largest − smallest = {f(s[-1])} − {f(s[0])} = {f(v)}."
        return None
    low = re.sub(r'mean of \d+ (?:numbers|values|observations|scores) is', 'mean is', low)
    m = re.search(r'mean (?:of|is) ' + N + r'[^.]*?standard deviation (?:of|is) ' + N + r'\b', low) or re.search(r'average [\w ]*?(?:of|is) ' + N + r'[^.]*?standard deviation (?:of|is) ' + N + r'\b', low)
    if m:
        mu, sd = F(m.group(1)), F(m.group(2)); tail = low[m.end():]
        z = re.search(r'z-score[^?]*?(?:value|score|scored|lasts|is|of) (?:of )?' + N + r'\b', tail) or re.search(r'(?:scored|lasts|is|value of) ' + N + r'\b[^?]*z-score', tail)
        if z and sd:
            x = F(z.group(1)); v = (x - mu) / sd
            return v, f"z = (x − mean) ÷ SD = ({f(x)} − {f(mu)}) ÷ {f(sd)} = {f(v)}."
        a = re.search(r'each (?:number|value|score|observation) is (increased|decreased) by ' + N + r'\b(?!%)', tail)
        if a and re.search(r'new mean', tail) and not re.search(r'standard deviation\?|new standard', tail):
            d = F(a.group(2)) * (1 if a.group(1) == 'increased' else -1)
            return mu + d, f"Adding a constant to every value shifts the mean by it: {f(mu)} {'+' if d > 0 else '−'} {f(abs(d))} = {f(mu + d)}."
        if a and re.search(r'new standard deviation', tail):
            return sd, f"Adding or subtracting a constant does not change the spread, so SD stays {f(sd)}."
        mm = re.search(r'(?:multiplied by|doubled|tripled)\s*' + r'(\d+)?', tail)
        if mm and re.search(r'new standard deviation', tail):
            c = F(mm.group(1)) if mm.group(1) else (F(2) if 'doubled' in tail else F(3))
            return sd * c, f"Multiplying every value by {f(c)} multiplies the SD by {f(c)}: {f(sd)} × {f(c)} = {f(sd * c)}."
        if re.search(r'what is the variance', tail):
            return sd * sd, f"Variance = SD² = {f(sd)}² = {f(sd * sd)}."
        if re.search(r'coefficient of variation', tail) and mu:
            return sd / mu, f"CV = SD ÷ mean = {f(sd)} ÷ {f(mu)} = {f(sd / mu)}."
    m = re.search(r'standard deviation of [\w ]+? is ' + N + r'\b,? (?:then )?(?:what is )?the variance', low)
    if m: sd = F(m.group(1)); return sd * sd, f"Variance = SD² = {f(sd)}² = {f(sd * sd)}."
    m = re.search(r'variance of [\w ]+? is ' + N + r'\b[^.]*?(?:what is the |find the )?standard deviation', low)
    if m:
        v = F(m.group(1)); r = int(round(float(v) ** .5))
        if F(r * r) == v: return F(r), f"SD = √variance = √{f(v)} = {r}."
    m = re.search(r'variance of [\w ]+? is ' + N + r'\b\. if all (?:the )?numbers are multiplied by ' + N + r'\b, what is the new variance', low)
    if m: v, c = F(m.group(1)), F(m.group(2)); return v * c * c, f"Multiplying by {f(c)} multiplies variance by {f(c)}² = {f(c * c)}: {f(v)} × {f(c * c)} = {f(v * c * c)}."
    m = re.search(r'coefficient of variation of ' + N + r'\b\. if the mean is ' + N + r'\b, what is the standard deviation', low)
    if m: cv, mu = F(m.group(1)), F(m.group(2)); return cv * mu, f"SD = CV × mean = {f(cv)} × {f(mu)} = {f(cv * mu)}."
    m = re.search(r'mean of (\d+) (?:numbers|observations|values) is ' + N + r'\b[^?]*?(?:sum|total) of (?:all )?(?:the|these)? ?(?:numbers|observations|values)\?', low)
    if m: n, mu = int(m.group(1)), F(m.group(2)); return n * mu, f"Sum = count × mean = {n} × {f(mu)} = {f(n * mu)}."
    return None


def val(o):
    s = o.strip().lower().rstrip('%').replace('hours', '').replace('cm', '').strip()
    if re.fullmatch(r'-?\d+(\.\d+)?', s): return F(s)
    m = re.fullmatch(r'(-?\d+)\s*/\s*(\d+)', s)
    return F(int(m.group(1)), int(m.group(2))) if m and int(m.group(2)) else None


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        r = solve(q['question'])
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, e = r
        pc = all(val(o) is not None and val(o) >= 1 for o in q['options']) and 'coefficient of variation' in q['question'].lower()
        vv = v * 100 if pc else v
        hits = [k for k, o in enumerate(q['options']) if val(o) is not None and abs(val(o) - vv) < F(1, 1000)]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': f(v), 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
