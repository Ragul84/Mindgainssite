"""Re-solve RRB algebra items with sympy: linear/quadratic equations, systems, inequalities,
factorisation, equation-from-roots, substitution, f(k), x+1/x identities, root sum/product.
Usage: python solve_algebra.py <set> <out.json>  ->  {idx: {status, value, hit, explanation}}
status: ok (key right) | fix (another option right, hit = its index) | wrong (no option right) | unparsed"""
import json, re, sys
import sympy as sp
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, convert_xor

T = standard_transformations + (implicit_multiplication_application, convert_xor)
LET = {c: sp.Symbol(c) for c in 'abcdefghjkmnpqrstuvwxyz'}


def norm(s):
    s = s.replace('−', '-').replace('–', '-').replace('×', '*').replace('÷', '/')
    SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
    s = re.sub('[' + SUP + ']+', lambda m: '^' + ''.join(str(SUP.index(c)) for c in m.group()), s)
    s = s.replace('\\(', '').replace('\\)', '').replace('\\left', '').replace('\\right', '').replace('\\cdot', '*').replace('\\times', '*')
    for _ in range(3):
        s = re.sub(r'\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}', r'((\1)/(\2))', s)
    s = re.sub(r'\\sqrt\{([^{}]*)\}', r'sqrt(\1)', s)
    s = re.sub(r'√\s*\(?(\w+)\)?', r'sqrt(\1)', s)
    s = s.replace('{', '(').replace('}', ')')
    return s.strip().rstrip('?.:').strip()


def P(s):
    s = norm(s)
    if not re.fullmatch(r"[\w\s+\-*/^().,]+", s) or any(len(w) > 3 or w in ('is', 'of', 'to', 'if', 'in', 'or', 'an', 'as', 'be', 'by', 'on', 'at', 'the', 'and', 'for', 'are', 'has') for w in re.findall(r'[A-Za-z]+', re.sub(r'sqrt', '', s))):
        raise ValueError(s)
    return parse_expr(s, local_dict=LET, transformations=T)


def eqn(s):
    l, r = norm(s).split('=', 1)
    return sp.expand(P(l) - P(r))


EQ = r"([0-9a-z^()+\-*/. ²³√]+=\s*[0-9a-z^()+\-*/. ²³√]+)"


def find_eqs(q):
    qq = norm(q.lower())
    qq = re.sub(r'\b(solve|for|find|the|value|values|of|in|equation|equations|system|if|what|is|are|then|has|roots|solution|solutions|quadratic|can|be|factored|factors|factorised|into|as)\b', ' | ', qq)
    out = []
    for part in re.split(r'\||,| and |:|;', qq):
        part = part.strip()
        if part.count('=') == 1:
            l, r = part.split('=')
            if l.strip() and r.strip():
                try: out.append(eqn(part))
                except Exception: pass
    return out


def vals(o):
    """option -> set of numbers (for 'x = 2, x = 4', '-1, 3', '2 and 3', '3')"""
    o = norm(o.lower())
    o = re.sub(r'\b[a-z]\s*=\s*', '', o).replace(' and ', ',').replace(' or ', ',')
    o = re.sub(r'\bonly\b', '', o)
    parts = [p for p in re.split(r',', o) if p.strip()]
    r = set()
    for p in parts:
        v = P(p)
        if v.free_symbols: raise ValueError(o)
        r.add(sp.nsimplify(v))
    return r


def hit_by(pred, opts):
    h = []
    for k, o in enumerate(opts):
        try:
            if pred(o): h.append(k)
        except Exception:
            pass
    return h


def solve(q, opts):
    q = re.sub(r'\s*(=|is equal to|equals|is)\s*\??\s*$', '', q.strip().rstrip('?').strip())
    ql = q.lower()
    # factorisation
    if 'factor' in ql:
        e = find_eqs(q)
        if not e:
            m = re.search(r'(?:factori[sz]e|factors of)\s*:?\s*(.+)$', norm(ql))
            if not m: return None
            e = [sp.expand(P(m.group(1)))]
        tgt = e[0]
        def pf(o):
            ex = sp.expand(P(re.sub(r'=\s*0\s*$', '', o.lower())))
            return ex != 0 and sp.simplify(ex - tgt) == 0
        return hit_by(pf, opts), 'factorises %s' % sp.factor(tgt)
    # equation with given roots
    m = re.search(r'roots? (?:are |is )?(-?[\d/]+) and (-?[\d/]+)', norm(ql))
    if m and re.search(r'(whose|with) roots', ql):
        rs = {sp.Rational(m.group(1)), sp.Rational(m.group(2))}
        def pr(o):
            ex = eqn(o) if '=' in o else sp.expand(P(o))
            sy = list(ex.free_symbols)
            return len(sy) == 1 and sp.degree(ex, sy[0]) == 2 and set(sp.solve(ex, sy[0])) == rs
        return hit_by(pr, opts), 'roots %s' % sorted(rs)
    # sum / product of roots
    m = re.search(r'(sum|product) of (?:the )?roots of (?:the )?(?:equation )?(.+?)(?: is|$)', norm(ql)) or \
        re.search(r'^(?:if )?(.+?=\s*0),? (?:then )?(?:what is |find )?the (sum|product) of (?:the |its )?roots', norm(ql))
    if m:
        kind, e = (m.group(1), m.group(2)) if m.group(1) in ('sum', 'product') else (m.group(2), m.group(1))
        e = eqn(e); sy = list(e.free_symbols)
        if len(sy) != 1: return None
        c = sp.Poly(e, sy[0]).all_coeffs()
        if len(c) < 3: return None
        v = -c[1] / c[0] if kind == 'sum' else (-1) ** (len(c) - 1) * c[-1] / c[0]
        return hit_by(lambda o: vals(o) == {v}, opts), '%s of roots = %s' % (kind, v)
    # equal roots -> k
    m = re.search(r'if (.+?=\s*0) has (?:real and )?equal roots,? (?:then )?(?:what is |find )?(?:the value of )?([a-z])', norm(ql))
    if m:
        e = eqn(m.group(1)); k = LET[m.group(2)]; xs = [y for y in e.free_symbols if y != k]
        if len(xs) != 1: return None
        pl = sp.Poly(e, xs[0]); a, b, c = pl.all_coeffs() if pl.degree() == 2 else (None,) * 3
        if a is None: return None
        ks = set(sp.solve(b * b - 4 * a * c, k)); ks = {v for v in ks if v != 0} or ks
        if len(ks) != 1: return None
        v = ks.pop()
        return hit_by(lambda o: vals(o) == {v}, opts), 'equal roots need b^2 - 4ac = 0, so %s = %s' % (k, v)
    # x + 1/x = k identities
    m = re.search(r'if ([a-z]) ([+-]) 1/\1 = (-?\d+)', norm(ql))
    if m:
        x = LET[m.group(1)]; k = int(m.group(3)); rest = norm(ql)[m.end():]
        mm = re.search(r'then (?:find )?(?:the value of |find )?(.+?)(?: is| equals| =|$)', rest)
        if not mm: return None
        expr = P(mm.group(1).replace('x2', 'x^2'))
        sol = [s for s in sp.solve(x + (1 if m.group(2) == '+' else -1) / x - k, x)]
        v = {sp.nsimplify(sp.simplify(expr.subs(x, s))) for s in sol}
        if len(v) != 1: return None
        v = v.pop()
        return hit_by(lambda o: vals(o) == {v}, opts), 'value %s' % v
    # roots alpha, beta of quadratic then expression
    m = re.search(r'if (\w+) and (\w+) are (?:the )?roots of (?:the equation )?(.+?), (?:then )?(?:find )?(?:the value of )?(.+?)(?: is| equals|$)', norm(ql))
    if m:
        a, b = sp.Symbol('A'), sp.Symbol('B')
        e = eqn(m.group(3)); sy = list(e.free_symbols)
        if len(sy) != 1: return None
        r = sp.solve(e, sy[0])
        if len(r) != 2: return None
        ex = m.group(4).replace(m.group(1), 'A').replace(m.group(2), 'B')
        expr = parse_expr(norm(ex), local_dict={'A': a, 'B': b}, transformations=T)
        v = sp.nsimplify(sp.simplify(expr.subs({a: r[0], b: r[1]})))
        return hit_by(lambda o: vals(o) == {v}, opts), 'value %s' % v
    m = re.search(r'equation (.+?) has roots (\w+) and (\w+),? then (?:what is )?(?:the value of )?(.+?)$', norm(ql))
    if not m:
        m = re.search(r'roots of (?:the )?(?:quadratic )?(?:equation )?(.+?=\s*0) are (\w+) and (\w+),? then (?:what is )?(?:the value of )?(.+?)$', norm(ql))
    if m:
        a, b = sp.Symbol('A'), sp.Symbol('B')
        e = eqn(m.group(1)); sy = list(e.free_symbols)
        r = sp.solve(e, sy[0]) if len(sy) == 1 else []
        if len(r) != 2: return None
        ex = m.group(4).replace(m.group(2) + m.group(3), 'A*B')
        ex = re.sub(r'\b%s\b' % m.group(3), 'B', re.sub(r'\b%s\b' % m.group(2), 'A', ex))
        expr = parse_expr(norm(ex), local_dict={'A': a, 'B': b}, transformations=T)
        v = sp.nsimplify(sp.simplify(expr.subs({a: r[0], b: r[1]})))
        return hit_by(lambda o: vals(o) == {v}, opts), 'value %s' % v
    if re.search(r'two (distinct|equal)|no real roots|imaginary', ' '.join(opts).lower()):
        e = find_eqs(q)
        if len(e) != 1 or len(e[0].free_symbols) != 1: return None
        x = list(e[0].free_symbols)[0]; pl = sp.Poly(e[0], x)
        if pl.degree() != 2: return None
        a, b, c = pl.all_coeffs(); D = b * b - 4 * a * c
        kind = 'distinct' if D > 0 else 'equal' if D == 0 else 'none'
        def pk(o):
            o = o.lower()
            if kind == 'distinct': return ('distinct' in o and 'real' in o) or o.strip() == 'real and unequal' or ('irrational' in o and not sp.sqrt(D).is_rational)
            if kind == 'equal': return 'equal' in o and 'unequal' not in o
            return 'no real' in o or 'imaginary' in o
        h = hit_by(pk, opts)
        if kind == 'none' and len(h) > 1: h = []
        return h, 'discriminant b^2 - 4ac = %s, so the roots are %s' % (D, {'distinct': 'real and distinct', 'equal': 'real and equal', 'none': 'not real'}[kind])
    # f(x) = ..., f(k)
    m = re.search(r'f\((\w)\)\s*=\s*(.+?),\s*(?:then |find |what is )(?:the value of )?f\((-?[\d/]+)\)\s*(?:is|equals|=|is equal to)?\s*$', norm(ql))
    if m:
        x = LET[m.group(1)]; v = sp.nsimplify(P(m.group(2)).subs(x, sp.Rational(m.group(3))))
        return hit_by(lambda o: vals(o) == {v}, opts), 'f(%s) = %s' % (m.group(3), v)
    m = re.search(r'value of (.+?) when ((?:[a-z]\s*=\s*-?[\d/]+(?:,| and |, and )\s*)*[a-z]\s*=\s*-?[\d/]+)(?: is)?$', norm(ql))
    if m:
        sub = {LET[k]: sp.Rational(v) for k, v in re.findall(r'([a-z])\s*=\s*(-?[\d/]+)', m.group(2))}
        v = sp.nsimplify(P(m.group(1)).subs(sub))
        if v.free_symbols: return None
        return hit_by(lambda o: vals(o) == {v}, opts), 'value %s' % v
    # substitution: if a = 2 and b = 3, then <expr>
    m = re.search(r'^if ((?:[a-z] = -?[\d/]+(?:,| and |, and )\s*)+[a-z] = -?[\d/]+|[a-z] = -?[\d/]+),? (?:then |find |what is )(?:the value of )?(.+?)(?: is| equals|$)', norm(ql))
    if m:
        sub = {LET[k]: sp.Rational(v) for k, v in re.findall(r'([a-z]) = (-?[\d/]+)', m.group(1))}
        v = sp.nsimplify(P(m.group(2)).subs(sub))
        if v.free_symbols: return None
        return hit_by(lambda o: vals(o) == {v}, opts), 'value %s' % v
    # inequality
    m = re.search(r'(-?[\d]*\s*[a-z](?:\s*[+-]\s*\d+)?)\s*(<=|>=|≤|≥|<|>)\s*(-?[\d/]+)', norm(ql))
    if m and 'inequal' in ql or (m and re.search(r'solve.*[<>≤≥]', ql)):
        x = [s for s in P(m.group(1)).free_symbols]
        if len(x) != 1: return None
        x = x[0]; op = {'≤': '<=', '≥': '>='}.get(m.group(2), m.group(2))
        rel = sp.sympify(f'({P(m.group(1))}) {op} ({m.group(3)})', locals={str(x): x})
        sol = sp.solve_univariate_inequality(rel, x, relational=False)
        def pi(o):
            mm = re.fullmatch(r'\s*([a-z])\s*(<=|>=|≤|≥|<|>)\s*(-?[\d/.]+)\s*', norm(o.lower()))
            o2 = {'≤': '<=', '≥': '>='}.get(mm.group(2), mm.group(2))
            r2 = sp.sympify(f'{mm.group(1)} {o2} ({mm.group(3)})', locals={mm.group(1): x})
            return sp.solve_univariate_inequality(r2, x, relational=False) == sol
        return hit_by(pi, opts), 'solution %s' % sol
    # line through points / slope
    if 'line' in ql:
        return None
    eqs = find_eqs(q)
    if not eqs: return None
    syms = sorted(set().union(*[e.free_symbols for e in eqs]), key=str)
    tm = re.search(r'.*(?:the value of|find|what is|then)\s+(?:the value of\s+)?([^,=]+?)\s*$', norm(ql))
    if tm and not re.fullmatch(r'\s*[a-z]\s*', tm.group(1)) and not re.search(r'roots|solution|equation|factor|values', tm.group(1)):
        texpr = P(tm.group(1))
        if not texpr.free_symbols <= set(syms) or len(texpr.free_symbols) == 0: return None
        sols = sp.solve(eqs, syms, dict=True)
        tv = {sp.nsimplify(sp.simplify(texpr.subs(so))) for so in sols}
        tv = {v for v in tv if not v.free_symbols}
        if len(tv) != 1 or len(tv) != len({sp.nsimplify(sp.simplify(texpr.subs(so))) for so in sols}): return None
        v = tv.pop()
        return hit_by(lambda o: vals(o) == {v}, opts), '%s = %s' % (tm.group(1).strip(), v)
    if len(eqs) >= 2 and len(syms) == 2:
        s = sp.solve(eqs, syms, dict=True)
        if len(s) != 1: return None
        s = s[0]
        def ps(o):
            pairs = dict(re.findall(r'([a-z])\s*=\s*(-?[\d/]+)', norm(o.lower())))
            if pairs: return {LET[k]: sp.Rational(v) for k, v in pairs.items()} == s
            nums = [sp.Rational(n) for n in re.findall(r'-?[\d/]+', o)]
            return nums == [s[y] for y in syms]
        tg = re.search(r'(?:value of|find|what is|then) ([a-z])(?:\s*\?|\s+is|\s*$)', norm(ql))
        if tg and LET.get(tg.group(1)) in s:
            v = s[LET[tg.group(1)]]
            return hit_by(lambda o: vals(o) == {v}, opts), '%s = %s' % (tg.group(1), v)
        return hit_by(ps, opts), str(s)
    if len(eqs) != 1 or len(syms) != 1: return None
    x = syms[0]; e = eqs[0]
    if sp.degree(e, x) > 2: return None
    r = {sp.nsimplify(v) for v in sp.solve(e, x)}
    if not r or any(not v.is_real for v in r): return None
    # 'nature of roots' / 'has' with text options: skip
    why = '%s = %s' % (x, ', '.join(map(str, sorted(r, key=float))))
    h = hit_by(lambda o: vals(o) == r, opts)
    if not h and len(r) == 2:
        h = hit_by(lambda o: len(vals(o)) == 1 and vals(o) <= r, opts)
        if len(h) > 1: h = []
    return h, why


def main():
    s, out = sys.argv[1], sys.argv[2]
    d = json.load(open(f'assets/quiz-data/{s}.json', encoding='utf8')); qs = d['questions'] if isinstance(d, dict) else d
    res = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: r = solve(q['question'], q['options'])
        except Exception: r = None
        if not r: res[i] = {'status': 'unparsed'}; continue
        h, why = r
        if len(h) > 1: res[i] = {'status': 'ambiguous', 'hit': h}; continue
        if not h: res[i] = {'status': 'wrong', 'value': why}; continue
        k = h[0]
        res[i] = {'status': 'ok' if k == q['answer_index'] else 'fix', 'hit': k, 'value': why,
                  'explanation': f"{why[0].upper()}{why[1:]}, so the answer is {q['options'][k]}."}
    json.dump(res, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    from collections import Counter
    print(Counter(v['status'] for v in res.values()))


main()
