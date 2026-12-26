"""Numeric checker for algebra and trigonometry MCQs: turns the question's expression into Python,
evaluates it (quadratic roots, x + 1/x = k, linear equations, trig at given angles) and matches the
option whose value agrees to 1e-6. Skips anything it cannot translate exactly; never guesses.
Usage: python solve_numeric_expr.py <bank.json> -> JSON {index: {status, value, hit, explanation}}"""
import json, re, sys, cmath, math

SUP = str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹', '0123456789')
D = math.pi / 180


def norm(s):
    s = s.replace('\\(', '').replace('\\)', '').replace('\\left', '').replace('\\right', '').replace('\\,', '')
    for _ in range(3):
        s = re.sub(r'\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}', r'((\1)/(\2))', s)
        s = re.sub(r'\\sqrt\{([^{}]*)\}', r'sqrt(\1)', s)
    s = s.replace('\\theta', 'θ').replace('\\pi', 'π').replace('\\circ', '°').replace('^\\°', '°').replace('^{°}', '°').replace('^°', '°')
    s = re.sub(r'\\(sin|cos|tan|cot|sec|csc|cosec)', r'\1', s).replace('{', '(').replace('}', ')')
    s = re.sub(r'([²³⁴⁵⁶⁷⁸⁹⁰¹]+)', lambda m: '^' + m.group(1).translate(SUP), s)
    s = s.replace('−', '-').replace('–', '-').replace('×', '*').replace('÷', '/').replace('·', '*').replace(' degrees', '°').replace(' degree', '°')
    s = re.sub(r'(\d+(?:\.\d+)?)\s*√\s*(\d+(?:\.\d+)?)', lambda m: '(' + m.group(1) + '*sqrt(' + m.group(2) + '))', s)
    s = re.sub(r'√\s*\(', 'sqrt(', s); s = re.sub(r'√\s*(\d+(?:\.\d+)?|[a-zθ])', r'sqrt(\1)', s)
    return s


FN = {'sin': 'S', 'cos': 'C', 'tan': 'T', 'cot': 'CT', 'sec': 'SC', 'cosec': 'CS', 'csc': 'CS'}


def py(e, vars_):
    """Translate an expression to Python, or None."""
    e = norm(e).strip().rstrip('?.:,').strip()
    e = re.sub(r'\b(sin|cos|tan|cot|sec|cosec|csc)\s*\^\s*(\d)\s*\(?\s*([^\s()+\-*/]+?)\s*\)?(?=$|[\s+\-*/)])', r'(\1(\3))**\2', e)
    e = re.sub(r'\b(sin|cos|tan|cot|sec|cosec|csc)\s*\(?\s*(\d+(?:\.\d+)?)\s*°\s*\)?', lambda m: f"{FN[m.group(1)]}({m.group(2)}*D)", e)
    e = re.sub(r'\b(sin|cos|tan|cot|sec|cosec|csc)\s*\(\s*([^()]*?)\s*\)', lambda m: f"{FN[m.group(1)]}({m.group(2)})", e)
    e = re.sub(r'\b(sin|cos|tan|cot|sec|cosec|csc)\s*(θ|x|a|b|\d+(?:\.\d+)?)', lambda m: f"{FN[m.group(1)]}({m.group(2)})", e)
    e = re.sub(r'(\d+(?:\.\d+)?)\s*°', r'(\1*D)', e)
    e = e.replace('π', '(PI)').replace('θ', 't').replace('^', '**')
    e = re.sub(r'(\d)\s*([a-zA-Z(])', r'\1*\2', e)
    e = re.sub(r'\)\s*([a-zA-Z0-9(])', r')*\1', e)
    e = re.sub(r'\b([abxt])\s*([abxt(])', r'\1*\2', e)
    e = re.sub(r'\b([abxt])\s*([abxt(])', r'\1*\2', e)
    toks = set(re.findall(r'[A-Za-z_]+', e))
    if not toks <= ({'S', 'C', 'T', 'CT', 'SC', 'CS', 'D', 'PI', 'sqrt'} | set(vars_)): return None
    if not re.fullmatch(r'[\w\s+\-*/().]+', e) or '***' in e: return None
    return e


ENV = dict(S=cmath.sin, C=cmath.cos, T=cmath.tan, CT=lambda z: 1 / cmath.tan(z), SC=lambda z: 1 / cmath.cos(z), CS=lambda z: 1 / cmath.sin(z), D=D, PI=math.pi, sqrt=cmath.sqrt)


def ev(e, **v):
    try:
        r = complex(eval(e, {'__builtins__': {}}, {**ENV, **v}))
    except Exception: return None
    return r if abs(r) < 1e9 else None


def poly(s):
    """'ax^2 + bx + c' (one side) -> [a, b, c] or None."""
    s = norm(s).replace(' ', '').replace('**', '^')
    if not re.fullmatch(r'[\dx^+\-.]+', s): return None
    c = {}
    for sg, co, xx, pw in re.findall(r'([+-]?)(\d*\.?\d*)(x?)(?:\^(\d))?', s):
        if not co and not xx: continue
        k = (int(pw) if pw else 1) if xx else 0
        c[k] = c.get(k, 0) + float((sg or '+') + (co or '1'))
    if not c or max(c) > 3: return None
    return [c.get(i, 0) for i in range(max(c), -1, -1)]


def roots2(p):
    if len(p) != 3 or p[0] == 0: return None
    a, b, c = p; d = cmath.sqrt(b * b - 4 * a * c); return (-b + d) / (2 * a), (-b - d) / (2 * a)


def solve(t):
    low = ' '.join(t.split())
    L = low.lower()
    if re.search(r'number of solutions|how many|interval|\[0|general solution|domain|range of|maximum|minimum|graph|period|second quadrant|third quadrant|fourth quadrant|obtuse|inverse|sin\^-1|arc|identity|which of|always|true|false|not', L): return None
    # quadratic with roots a, b (alpha/beta) -> expression
    m = re.search(r'roots? (?:of (?:the equation )?)?(.+?)\s*=\s*0[, ]*(?:are|be)? ?(?:a|α) and (?:b|β)|(?:a|α) and (?:b|β) are (?:the )?roots of (?:the equation )?(.+?)\s*=\s*0|equation (.+?)\s*=\s*0 has roots (?:a|α) and (?:b|β)', low)
    if m and 'equation whose' not in L and 'form' not in L:
        p = poly(next(g for g in m.groups() if g))
        q = re.search(r'(?:value of|then|find)\s+(.+?)\s*(?:is|=|equals?)?\s*(?:equal to)?\s*[?.:]?\s*$', low[m.end():])
        if p and q:
            e = py(q.group(1).replace('α', 'a').replace('β', 'b'), ['a', 'b'])
            r = roots2(p)
            if e and r and re.search(r'[ab]', e):
                v1, v2 = ev(e, a=r[0], b=r[1]), ev(e, a=r[1], b=r[0])
                if v1 is not None and v2 is not None and abs(v1 - v2) < 1e-6 and abs(v1.imag) < 1e-9:
                    return v1.real, f"For {norm(next(g for g in m.groups() if g))} = 0: sum of roots a + b = {fmt(-p[1] / p[0])}, product ab = {fmt(p[2] / p[0])}. Writing the expression in a + b and ab gives {fmt(v1.real)}."
        return None
    # x + 1/x = k  (or x - 1/x = k) then expression
    m = re.search(r'if\s+(x\s*[+-]\s*(?:\(?1\s*/\s*x\)?))\s*=\s*([\d√.()+\-]+?)\s*,?\s*(?:then|find|what is)', low, re.I)
    if m:
        k = ev(py(m.group(2), []) or 'None')
        q = re.search(r'(?:value of|then|find)\s+(.+?)\s*(?:is|=)?\s*(?:equal to)?\s*[?.:]?\s*$', low[m.end() - 6:])
        if k is not None and q:
            e = py(q.group(1), ['x']); sgn = 1 if '+' in m.group(1) else -1
            if e and 'x' in e:
                xs = [(k + cmath.sqrt(k * k - 4 * sgn)) / 2, (k - cmath.sqrt(k * k - 4 * sgn)) / 2]
                vs = [ev(e, x=x) for x in xs]
                if all(v is not None for v in vs) and abs(vs[0] - vs[1]) < 1e-6 and abs(vs[0].imag) < 1e-9:
                    return vs[0].real, f"From {norm(m.group(1))} = {norm(m.group(2))}, square/cube repeatedly (e.g. x² + 1/x² = (x + 1/x)² − 2) to get {fmt(vs[0].real)}."
        return None
    # linear equation in x
    m = re.search(r'(?:value of x in the equation|solve(?: for x)?:?|if)\s+(.+?)\s*=\s*(.+?)\s*,?\s*(?:is|then x =|then x is|find x)?\s*[?.:]?\s*$', low, re.I)
    if m and 'x' in m.group(1) + m.group(2) and not re.search(r'\^|²|³|sqrt|√|sin|cos|tan|1/x|/x', m.group(0)):
        l, r = py(m.group(1), ['x']), py(m.group(2), ['x'])
        if l and r:
            f = lambda x: ev(f'({l})-({r})', x=x)
            f0, f1, f2 = f(0), f(1), f(2)
            if None not in (f0, f1, f2) and abs((f2 - f1) - (f1 - f0)) < 1e-9 and abs(f1 - f0) > 1e-12:
                x = -f0 / (f1 - f0)
                return x.real, f"Collect the x terms: {norm(m.group(1))} = {norm(m.group(2))} gives x = {fmt(x.real)}."
        return None
    # sin/cos/tan θ = value, θ acute -> expression in θ
    m = re.search(r'if\s+(\d*)\s*(sin|cos|tan|cot|sec|cosec)\s*\(?(θ|x|a)\)?\s*=\s*([\d√/.()\s]+?)(?:\s*(?:and|,)\s*(?:θ|x|a) is (?:acute|an acute angle))?\s*,?\s*(?:then|find|what is)', norm(low), re.I)
    if m and not re.search(r'second|third|fourth|obtuse', L):
        k = ev(py(m.group(4), []) or 'None')
        if k is not None and abs(k.imag) < 1e-12:
            k = k.real / (float(m.group(1)) if m.group(1) else 1)
            inv = {'sin': lambda z: math.asin(z), 'cos': lambda z: math.acos(z), 'tan': math.atan, 'cot': lambda z: math.atan(1 / z), 'sec': lambda z: math.acos(1 / z), 'cosec': lambda z: math.asin(1 / z)}
            try: th = inv[m.group(2)](k)
            except Exception: return None
            q = re.search(r'(?:value of|then|find)\s+(.+?)\s*(?:is|=)?\s*(?:equal to)?\s*[?.:]?\s*$', norm(low)[m.end() - 6:])
            if q:
                e = py(q.group(1).replace('x', 'θ').replace(' a', ' θ'), ['t'])
                if e and 't' in e:
                    v = ev(e, t=th)
                    if v is not None and abs(v.imag) < 1e-9:
                        return v.real, f"Take the acute angle with {m.group(2)} θ = {fmt(k)}; substituting gives {fmt(v.real)}."
        return None
    # plain value of a trig/number expression
    m = re.fullmatch(r'(?:what is |find |evaluate |calculate )?(?:the )?(?:exact )?value of\s+(.+?)\s*(?:is)?\s*[?.:]?', low, re.I) or re.fullmatch(r'(?:evaluate|simplify|find)\s*:?\s+(.+?)\s*[?.:]?', low, re.I)
    if m:
        e = py(m.group(1), [])
        if e and re.search(r'S\(|C\(|T\(|CT\(|SC\(|CS\(', e):
            v = ev(e)
            if v is not None and abs(v.imag) < 1e-9: return v.real, f"Use the standard values: {norm(m.group(1))} = {fmt(v.real)}."
    return None


def fmt(v):
    for d in range(1, 13):
        if abs(v * d - round(v * d)) < 1e-9: n = round(v * d); return str(n) if d == 1 else f'{n}/{d}'
    for r in (2, 3, 5, 6, 7):
        for d in range(1, 13):
            w = v * d / math.sqrt(r)
            if abs(w - round(w)) < 1e-9 and round(w): n = round(w); return f"{'' if abs(n) == 1 else n}{'-' if n == -1 else ''}√{r}" + (f'/{d}' if d > 1 else '')
    return f'{v:.4f}'


def oval(o):
    s = norm(o).strip().replace('$', '')
    s = re.sub(r'^\(?[a-d]\)\s*', '', s)
    if re.search(r'[a-zA-Z]', re.sub(r'sqrt|pi|π', '', s)) or ',' in s or ' or ' in s or not s: return None
    e = py(s, [])
    if not e: return None
    v = ev(e)
    return v.real if v is not None and abs(v.imag) < 1e-12 else None


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: r = solve(q['question'])
        except Exception: r = None
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, e = r
        vals = [oval(o) for o in q['options']]
        if sum(x is not None for x in vals) < 3: out[i] = {'status': 'unparsed'}; continue
        hits = [k for k, x in enumerate(vals) if x is not None and abs(x - v) < 1e-6]
        tq = q['question'].lower()
        if abs(v) > 1e-9 and any(x is not None and abs(x + v) < 1e-6 for x in vals) and re.search(r'(sin|cos|tan|sec|cosec|cot)\s*\(?(x|θ|\theta)\)?\s*=', tq) and not re.search(r'acute|first quadrant|0\s*<|0°\s*<', tq): hits = []; out[i] = {'status': 'ambiguous'}; continue
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': fmt(v), 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
