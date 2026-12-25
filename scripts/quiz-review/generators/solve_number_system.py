"""Re-solve plain number-system questions (powers mod n, LCM/HCF, pure arithmetic, sums); never guesses.
Usage: python solve_number_system.py <bank.json> -> JSON {index: {status, value, hit, explanation}}"""
import json, re, sys
from math import gcd
from functools import reduce
from fractions import Fraction
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solve_hcf_lcm import solve as hcf_solve

N = r'(\d+)'


def fmt(v):
    v = Fraction(v)
    return str(v.numerator) if v.denominator == 1 else f'{v.numerator}/{v.denominator}'


def arith(expr):
    e = expr.replace('×', '*').replace('÷', '/').replace('−', '-').replace('^', '**').replace(' x ', ' * ')
    if not re.fullmatch(r'[\d\s+\-*/().]+', e) or '***' in e: return None
    if '**(' in e.replace(' ', ''): return None
    if re.search(r'\*\*\s*\(?\s*\d{3,}', e) or re.search(r'\d{7,}\s*\*\*', e): return None
    e = re.sub(r'(\d+(?:\.\d+)?)', r'Fraction("\1")', e)
    try: v = eval(e, {'Fraction': Fraction, '__builtins__': {}})
    except Exception: return None
    return v


def solve(t):
    low = ' '.join(t.lower().split()).rstrip()
    m = re.fullmatch(r'(?:what is|find) the remainder when ' + N + r' ?\^ ?' + N + r' is divided by ' + N + r'[?.]?', low)
    if m:
        a, b, n = map(int, m.groups())
        if n == 0: return None, None
        v = pow(a, b, n)
        return v, f"Work modulo {n}: {a} ≡ {a % n} (mod {n}). Using the repeating pattern of powers, {a}^{b} ≡ {v} (mod {n}). Remainder = {v}."
    m = re.fullmatch(r'(?:what is )?the value of (?:the expression )?(.+?)\?', low) or re.fullmatch(r'(?:what is|find|evaluate|simplify|calculate) (?:the value of )?(?:the expression )?(.+?)[?.]?', low)
    if m:
        v = arith(m.group(1))
        if v is not None:
            return v, f"Follow BODMAS: powers first, then × and ÷ left to right, then + and −. {m.group(1).strip()} = {fmt(v)}."
    m = re.fullmatch(r'what is the sum of the first ' + N + r' natural numbers\?', low)
    if m:
        n = int(m.group(1)); v = n * (n + 1) // 2
        return v, f"Sum of the first n natural numbers = n(n + 1)/2 = {n} × {n + 1} ÷ 2 = {v}."
    m = re.fullmatch(r'what is the value of x in ' + N + r' ?\^ ?x = ' + N + r'\?', low)
    if m:
        a, b = map(int, m.groups())
        if a > 1:
            x, p = 0, 1
            while p < b: p *= a; x += 1
            if p == b: return x, f"{b} = {a}^{x}, so x = {x}."
    v, e = hcf_solve(t)
    return v, e


def val(o):
    s = o.strip().lower().replace(',', '')
    if re.fullmatch(r'-?\d+(\.\d+)?', s): return Fraction(s)
    m = re.fullmatch(r'(-?\d+)\s*/\s*(\d+)', s)
    return Fraction(int(m.group(1)), int(m.group(2))) if m and int(m.group(2)) else None


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        v, e = solve(q['question'])
        if v is None: out[i] = {'status': 'unparsed'}; continue
        hits = [k for k, o in enumerate(q['options']) if val(o) == Fraction(v)]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': fmt(v), 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
