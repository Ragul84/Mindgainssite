"""Re-solve common ratio/proportion templates; never guesses.
Usage: python solve_ratio.py <bank.json> -> JSON {index: {status, value, hit, explanation}}
A value is a Fraction (numeric answer) or a tuple of ints (a ratio, compared in lowest terms)."""
import json, re, sys
from fractions import Fraction as F
from math import gcd
from functools import reduce

N = r'(\d+(?:\.\d+)?)'
R2 = r'(\d+)\s*:\s*(\d+)'
R3 = r'(\d+)\s*:\s*(\d+)\s*:\s*(\d+)'
ORD = {'first': 0, 'second': 1, 'third': 2, 'a': 0, 'b': 1, 'c': 2}


def f(x):
    x = F(x); return str(x.numerator) if x.denominator == 1 else f'{float(x):.2f}'.rstrip('0').rstrip('.')


def red(t):
    g = reduce(gcd, t); return tuple(x // g for x in t)


def rs(t): return ':'.join(map(str, t))


def solve(t):
    low = ' '.join(t.lower().replace('₹', 'rs. ').replace('rs ', 'rs. ').replace('rs.. ', 'rs. ').replace(',', '').replace('litres', 'liters').split())
    if re.search(r'percent|%|interest|profit|speed|probab|drawn|similar|area|perimeter|coins?|paisa|partner|invest|machine|work|days', low): return None
    # sum divided among A,B,C (three people) in ratio a:b:c
    m = re.search(r'(?:divided|distributed) (?:among|between) (?:a, b,? and c|three (?:people|persons|friends)) in the ratio (?:of )?' + R3, low)
    if m:
        r = list(map(int, m.groups())); S = sum(r)
        who = lambda w: ORD[w]
        g = re.search(r'(?:if|and) (?:the )?share of (a|b|c) is rs\. ' + N + r'|if (?:the )?(first|second|third) (?:person )?gets rs\. ' + N, low)
        tot = re.search(r'(?:sum|total)(?: amount)? (?:of money )?(?:is|of) rs\. ' + N, low) or re.match(r'(?:a sum of )?rs\. ' + N + r' is (?:divided|distributed)', low)
        ask = re.search(r'(?:share of|how much does|how much will) (?:the )?(a|b|c|first|second|third)(?: person)?(?: get)?[^.]*$', low.split('.')[-1] if '.' in low else low) or re.search(r'then (?:the )?share of (a|b|c) is', low) or re.search(r"(a|b|c)'s share", low)
        asktot = re.search(r'total amount|the total|what is the sum|find the sum', low.split('if')[-1])
        if g and not tot:
            k = who(g.group(1) or g.group(3)); v = F(g.group(2) or g.group(4)); unit = v / r[k]
            if asktot and not ask:
                return unit * S, f"One part = {f(v)} ÷ {r[k]} = {f(unit)}. Total = {S} parts = {f(unit * S)}."
            if ask:
                j = who(ask.group(1))
                if j != k: return unit * r[j], f"One part = {f(v)} ÷ {r[k]} = {f(unit)}. Share = {r[j]} × {f(unit)} = {f(unit * r[j])}."
        if tot and not g and ask:
            T = F(tot.group(1)); j = who(ask.group(1))
            return T * r[j] / S, f"Total parts = {'+'.join(map(str, r))} = {S}. Share = {f(T)} × {r[j]}/{S} = {f(T * r[j] / S)}."
        return None
    # three classes / three numbers with total
    m = re.search(r'(?:three classes|three numbers) (?:is|are) in the ratio (?:of )?' + R3 + r'|in three classes is ' + R3, low)
    if m and not re.search(r'increased|added|squares|cubes|product|lcm|hcf|becomes', low):
        r = [int(x) for x in m.groups() if x]; S = sum(r)
        tot = re.search(r'(?:total number of students|sum of (?:the|these) numbers|their sum) is ' + N, low)
        ask = re.search(r'(first|second|third) class|(smallest|largest|middle) number|(first|second|third) number', low)
        if tot and ask:
            w = ask.group(1) or ask.group(3); j = ORD[w] if w else {'smallest': r.index(min(r)), 'largest': r.index(max(r)), 'middle': 1}[ask.group(2)]
            if not w and len(set(r)) < 3: return None
            T = F(tot.group(1)); return T * r[j] / S, f"Total parts = {S}. Required = {f(T)} × {r[j]}/{S} = {f(T * r[j] / S)}."
    # two-group simple: ratio a:b, one count given, find other / total / difference given
    m = re.search(r'ratio of (?:the number of )?(\w+) (?:to|and) (?:the number of )?(\w+)(?: in [\w ]+?)? is ' + R2, low)
    if m and not re.search(r'increased|decreased|added|joined|left|leave|admitted|new ratio|becomes|after|ago|removed', low):
        x, y, a, b = m.group(1), m.group(2), int(m.group(3)), int(m.group(4))
        rest = low[m.end():]
        g = re.search(r'(?:if |and )?(?:the number of |there are )?' + N + r' ' + r'(\w+)', rest) or None
        g2 = re.search(r'(?:if |and )(?:the )?number of (\w+) is ' + N + r'(?! more| less| fewer)', rest)
        diff = re.search(r'(?:the )?(?:number of )?(\w+) (?:is|are) ' + N + r' more than (?:the number of )?(\w+)', rest)
        tot = re.search(r'total (?:number of [\w ]+?|strength )?is ' + N + r'|there are ' + N + r' (?:students|people|persons|employees|members) in total|total of ' + N, rest)
        askw = re.search(r'(?:find|what is|how many) (?:the )?(?:number of )?(\w+)', rest.split('?')[0].split('.')[-1] if rest else '')
        side = lambda w: 0 if w and w.rstrip('s') == x.rstrip('s') else (1 if w and w.rstrip('s') == y.rstrip('s') else None)
        if askw:
            sw = side(askw.group(1))
            if sw is None and re.search(r'total', rest.split('.')[-1]): sw = 'tot'
            if g2 and sw is not None:
                gs = side(g2.group(1)); v = F(g2.group(2))
                if gs is not None and sw != gs:
                    unit = v / (a, b)[gs]
                    ans = unit * (a + b) if sw == 'tot' else unit * (a, b)[sw]
                    return ans, f"Ratio {x} : {y} = {a} : {b}. One part = {f(v)} ÷ {(a, b)[gs]} = {f(unit)}. Answer = {f(ans)}."
            if diff and sw in (0, 1):
                p, q = side(diff.group(1)), side(diff.group(3))
                if p is not None and q is not None and p != q and (a, b)[p] > (a, b)[q]:
                    unit = F(diff.group(2)) / ((a, b)[p] - (a, b)[q]); ans = unit * (a, b)[sw]
                    return ans, f"Difference of parts = {abs(a - b)} = {diff.group(2)}, so one part = {f(unit)}. Answer = {(a, b)[sw]} × {f(unit)} = {f(ans)}."
            if tot and sw in (0, 1) and not g2 and not diff:
                T = F(next(z for z in tot.groups() if z)); ans = T * (a, b)[sw] / (a + b)
                return ans, f"Total parts = {a + b}. Answer = {f(T)} × {(a, b)[sw]}/{a + b} = {f(ans)}."
    # ages: ratio now, k years ago/hence ratio
    m = re.search(r'ratio of (?:the )?(?:present )?ages of [\w ]+? is ' + R2 + r'\.? (?:if |and )?' + N + r' years (ago|hence|later)[\w ,]*? (?:the )?ratio (?:of their ages )?(?:was|will be|becomes|would be) ' + R2, low)
    if m:
        a, b, k, w, c, d = int(m.group(1)), int(m.group(2)), F(m.group(3)), m.group(4), int(m.group(5)), int(m.group(6))
        s = -k if w == 'ago' else k
        den = d * a - c * b
        if den == 0: return None
        u = s * (c - d) / den  # (a u + s)/(b u + s) = c/d -> d a u + d s = c b u + c s
        if u <= 0: return None
        A, B = a * u, b * u
        tail = low[m.end():]
        if re.search(r'age of (?:a|the father|the first|[a-z]+)\b', tail) and not re.search(r'after|ratio', tail):
            who = re.search(r'age of (a|b|the father|the son|father|son|the first|the second)', tail)
            if who:
                j = 0 if who.group(1) in ('a', 'the father', 'father', 'the first') else 1
                return (A, B)[j], f"Let ages be {a}x and {b}x. ({a}x {'−' if s < 0 else '+'} {f(abs(s))}) : ({b}x {'−' if s < 0 else '+'} {f(abs(s))}) = {c} : {d} gives x = {f(u)}. Ages = {f(A)} and {f(B)}; answer {f((A, B)[j])}."
        m2 = re.search(r'ratio of their ages (?:after|in) ' + N + r' years', tail)
        if m2 and u.denominator == 1:
            h = F(m2.group(1)); val = (int(A + h), int(B + h))
            return red(val), f"Let ages be {a}x and {b}x; the earlier ratio gives x = {f(u)}, so ages are {f(A)} and {f(B)}. After {f(h)} years: {f(A + h)} : {f(B + h)} = {rs(red(val))}."
    # mixture milk:water a:b; add q of water -> c:d ; ask milk / water / total
    m = re.search(r'mixture (?:contains|of) (milk|alcohol|juice|spirit|acid) and water in the ratio (?:of )?' + R2 + r'\.? if ' + N + r' ?(?:liters?|l)? of water (?:is |are )?added[\w ,]*?ratio becomes ' + R2, low)
    if m:
        a, b, q, c, d = int(m.group(2)), int(m.group(3)), F(m.group(4)), int(m.group(5)), int(m.group(6))
        den = a * d - b * c  # a u / (b u + q) = c/d -> a d u = c b u + c q
        if den <= 0: return None
        u = c * q / den; tail = low[m.end():]
        if re.search(r'quantity of ' + m.group(1) + r'|amount of ' + m.group(1) + r'|original quantity of ' + m.group(1), tail):
            return a * u, f"Let {m.group(1)} = {a}x, water = {b}x. {a}x : ({b}x + {f(q)}) = {c} : {d} gives x = {f(u)}. {m.group(1).title()} = {f(a * u)} liters."
        if re.search(r'quantity of (?:the )?mixture|total quantity|original mixture', tail):
            return (a + b) * u, f"{a}x : ({b}x + {f(q)}) = {c} : {d} gives x = {f(u)}. Mixture = {a + b}x = {f((a + b) * u)} liters."
    m = re.search(r'mixture contains (milk|alcohol|juice) and water in the ratio (?:of )?' + R2 + r'\.? if the mixture contains ' + N + r' ?(?:liters?|l)? of (water|milk|alcohol|juice)', low)
    if m and not re.search(r'added|removed|replaced', low):
        a, b, v, g = int(m.group(2)), int(m.group(3)), F(m.group(4)), m.group(5); gi = 1 if g == 'water' else 0
        ask = re.search(r'amount of (water|milk|alcohol|juice)|quantity of (water|milk|alcohol|juice)', low[m.end():])
        if ask:
            ai = 1 if (ask.group(1) or ask.group(2)) == 'water' else 0
            if ai != gi:
                ans = v / (a, b)[gi] * (a, b)[ai]
                return ans, f"One part = {f(v)} ÷ {(a, b)[gi]} = {f(v / (a, b)[gi])}. Required = {(a, b)[ai]} parts = {f(ans)} liters."
    # income / expenditure, equal savings
    m = re.search(r'ratio of (?:the )?incomes? of [ab] and [ab] is ' + R2 + r' and the ratio of their expenditures? is ' + R2 + r'\.? if (?:at the end of the year, )?each (?:of them )?saves? rs\. ' + N, low)
    if m:
        a, b, c, d, s = int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4)), F(m.group(5))
        # a x - c y = s, b x - d y = s
        det = a * (-d) - (-c) * b
        if det == 0: return None
        x = (s * (-d) - (-c) * s) / det; y = (a * s - b * s) / det
        if x <= 0 or y <= 0: return None
        who = re.search(r'income of (a|b)', low[m.end():])
        if who:
            j = 0 if who.group(1) == 'a' else 1; inc = (a * x, b * x)[j]
            return inc, f"Incomes {a}x, {b}x; expenditures {c}y, {d}y. {a}x − {c}y = {b}x − {d}y = {f(s)} gives x = {f(x)}, y = {f(y)}. Income of {who.group(1).upper()} = {f(inc)}."
    # two numbers ratio, add/subtract k -> new ratio
    m = re.search(r'two numbers are in the ratio (?:of )?' + R2 + r'\.? if ' + N + r' is (added to|subtracted from) each(?: of them| of the numbers| number)?, (?:the )?(?:new )?ratio becomes ' + R2, low)
    if m:
        a, b, k, op, c, d = int(m.group(1)), int(m.group(2)), F(m.group(3)), m.group(4), int(m.group(5)), int(m.group(6))
        s = k if op == 'added to' else -k
        den = d * a - c * b
        if den == 0: return None
        u = s * (c - d) / den
        if u <= 0: return None
        A, B = a * u, b * u; tail = low[m.end():]
        if (op != 'added to' and (A <= k or B <= k)): return None
        e = f"Let the numbers be {a}x and {b}x. ({a}x {'+' if s > 0 else '−'} {f(k)}) : ({b}x {'+' if s > 0 else '−'} {f(k)}) = {c} : {d} gives x = {f(u)}, so the numbers are {f(A)} and {f(B)}."
        if 'sum' in tail: return A + B, e + f" Sum = {f(A + B)}."
        if 'smaller' in tail: return min(A, B), e + f" Smaller = {f(min(A, B))}."
        if 'larger' in tail or 'greater' in tail or 'bigger' in tail: return max(A, B), e + f" Larger = {f(max(A, B))}."
        if 'difference' in tail: return abs(A - B), e + f" Difference = {f(abs(A - B))}."
    # three containers mixing
    m = re.search(r'capacities in the ratio ' + R3 + r'\. they are filled with (?:a )?mixtures? of (\w+) and (\w+) in (?:the )?ratios ' + R2 + r', ' + R2 + r',? and ' + R2, low)
    if m and re.search(r'ratio of (\w+) (?:to|and) (\w+)', low[m.end():]):
        c = list(map(int, m.groups()[:3])); p = list(map(int, m.groups()[5:]))
        first, second = m.group(4), m.group(5)
        aa = sum(F(c[i] * p[2 * i], p[2 * i] + p[2 * i + 1]) for i in range(3))
        bb = sum(F(c[i] * p[2 * i + 1], p[2 * i] + p[2 * i + 1]) for i in range(3))
        q = re.search(r'ratio of (\w+) (?:to|and) (\w+)', low[m.end():])
        if q.group(1) == second: aa, bb = bb, aa
        L = reduce(lambda x, y: x * y // gcd(x, y), [aa.denominator, bb.denominator]); val = red((int(aa * L), int(bb * L)))
        return val, "Add each liquid by parts: " + "; ".join(f"container {i + 1}: {c[i]} × {p[2 * i]}/{p[2 * i] + p[2 * i + 1]} and {c[i]} × {p[2 * i + 1]}/{p[2 * i] + p[2 * i + 1]}" for i in range(3)) + f". Totals {f(aa)} : {f(bb)} = {rs(val)}."
    # a:b and b:c -> a:c or a:b:c
    m = re.search(r'(?:if )?a\s*:\s*b = ' + R2 + r' and b\s*:\s*c = ' + R2, low)
    if m:
        a, b1, b2, c = map(int, m.groups()); L = b1 * b2 // gcd(b1, b2)
        A, B, C = a * L // b1, L, c * L // b2
        tail = low[m.end():]
        if re.search(r'a\s*:\s*b\s*:\s*c', tail): v = red((A, B, C)); return v, f"Make B equal: A : B = {A}:{B}, B : C = {B}:{C}. So A : B : C = {rs(v)}."
        if re.search(r'a\s*:\s*c', tail): v = red((A, C)); return v, f"Make B equal: A : B = {A}:{B}, B : C = {B}:{C}. So A : C = {rs(v)}."
    m = re.fullmatch(r'(?:find )?(?:the )?mean proportional (?:between|of) ' + N + r' and ' + N + r'(?: is)?[:?.]?', low)
    if m:
        a, b = F(m.group(1)), F(m.group(2)); p = a * b; r = int(round(float(p) ** 0.5))
        if p.denominator == 1 and r * r == p: return F(r), f"Mean proportional = √({f(a)} × {f(b)}) = √{f(p)} = {r}."
    return None


def val(o):
    s = o.strip().lower().replace(',', '').replace('₹', '').replace('rs.', '').replace('rs', '').replace('liters', '').replace('litres', '').replace('years', '').strip()
    m = re.fullmatch(r'(\d+)\s*:\s*(\d+)(?:\s*:\s*(\d+))?', s)
    if m: return tuple(int(x) for x in m.groups() if x)
    m = re.fullmatch(r'\d+(\.\d+)?', s)
    return F(s) if m else None


def same(o, v):
    x = val(o)
    if x is None: return False
    if isinstance(v, tuple): return isinstance(x, tuple) and len(x) == len(v) and 0 not in x and red(x) == v
    return not isinstance(x, tuple) and x == v


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        r = solve(q['question'])
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, e = r
        if not isinstance(v, tuple) and (v <= 0): out[i] = {'status': 'unparsed'}; continue
        hits = [k for k, o in enumerate(q['options']) if same(o, v)]
        if isinstance(v, tuple) and any(isinstance(val(o), tuple) and red(val(o)) != val(o) for o in q['options']): hits = hits if len(hits) == 1 and val(q['options'][hits[0]]) == v else []
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': rs(v) if isinstance(v, tuple) else f(v), 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
