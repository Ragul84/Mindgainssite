"""Re-solve HCF/LCM questions that have one well-defined numeric answer; never guesses.
Usage: python solve_hcf_lcm.py <bank.json>  ->  JSON {index: {status, value, hit, explanation}}
status: ok | fix | wrong | ambiguous | unparsed (same meaning as solve_percentage.py)."""
import json, re, sys
from math import gcd
from functools import reduce

N = r'(\d+)'
lcm2 = lambda a, b: a * b // gcd(a, b)


def nums(s):
    return [int(x) for x in re.findall(r'\d+', s)]


def factor(n):
    f, d, out = n, 2, []
    while d * d <= f:
        while f % d == 0:
            out.append(d); f //= d
        d += 1
    if f > 1: out.append(f)
    return ' × '.join(map(str, out)) if out else str(n)


def solve(t):
    low = ' '.join(t.lower().replace('h.c.f', 'hcf').replace('l.c.m', 'lcm').replace('gcd', 'hcf').split())
    # HCF / LCM of listed numbers
    m = re.fullmatch(r'(?:what is |find |find out |calculate |determine )?(?:the )?(hcf|lcm|highest common factor|least common multiple|greatest common divisor)(?: \(\w+\))? of ([\d, and]+?)(?: is| using [\w ]+)?[?.:]?', low)
    if m:
        xs = nums(m.group(2))
        if 2 <= len(xs) <= 4 and all(x > 0 for x in xs):
            kind = 'hcf' if m.group(1).startswith(('hcf', 'highest', 'greatest')) else 'lcm'
            v = reduce(gcd, xs) if kind == 'hcf' else reduce(lcm2, xs)
            fs = '; '.join(f'{x} = {factor(x)}' for x in xs)
            e = (f"Prime factors: {fs}. " + (f"HCF = product of the common primes with the lowest powers = {v}." if kind == 'hcf'
                 else f"LCM = product of every prime with its highest power = {v}."))
            return v, e
    # product of two numbers from HCF and LCM
    if re.search(r'product of (the )?(two |these )?numbers|their product', low) and re.search(r'hcf', low) and re.search(r'lcm', low) and 'one of the numbers' not in low and 'one number' not in low:
        h = re.search(r'hcf (?:of two numbers )?(?:is |are |= |of )?' + N, low) or re.search(N + r' and ' + N + r' respectively', low)
        l = re.search(r'lcm (?:of two numbers )?(?:is |= |of )?' + N, low)
        mr = re.search(r'hcf and lcm of two numbers are ' + N + r' and ' + N, low)
        if mr: a, b = int(mr.group(1)), int(mr.group(2))
        elif h and l and h.lastindex == 1: a, b = int(h.group(1)), int(l.group(1))
        else: a = b = None
        if a and b and b % a == 0:
            return a * b, f"For any two numbers, HCF × LCM = product of the numbers. So the product = {a} × {b} = {a * b}."
    # LCM from HCF and product
    m = re.search(r'hcf of two numbers is ' + N + r' and their product is ' + N, low)
    if m and 'lcm' in low:
        a, p = int(m.group(1)), int(m.group(2))
        if p % a == 0 and (p // a) % a == 0:
            return p // a, f"HCF × LCM = product, so LCM = {p} ÷ {a} = {p // a}."
    # other number from HCF, LCM and one number
    m = (re.search(r'hcf and lcm of two numbers are ' + N + r' and ' + N + r' respectively\. if one (?:of the numbers|number) is ' + N, low)
         or re.search(r'hcf of two numbers is ' + N + r' and (?:their )?lcm is ' + N + r'\. if one (?:of the numbers|number) is ' + N, low))
    if m and 'other' in low:
        h, l, x = map(int, m.groups())
        if (h * l) % x == 0:
            y = h * l // x
            if gcd(x, y) == h and lcm2(x, y) == l:
                return y, f"HCF × LCM = product of the numbers, so the other number = ({h} × {l}) ÷ {x} = {y}. Check: HCF({x}, {y}) = {h} and LCM = {l}."
    m = re.search(r'lcm of two numbers whose hcf is ' + N + r' and the product of the numbers is ' + N, low)
    if m:
        a, p = int(m.group(1)), int(m.group(2))
        if p % a == 0 and (p // a) % a == 0:
            return p // a, f"HCF × LCM = product, so LCM = {p} ÷ {a} = {p // a}."
    m = re.fullmatch(r'find the hcf and lcm of ' + N + r' and ' + N + r', then (?:find|determine) their (sum|product)\.?', low)
    if m:
        x, y, w = int(m.group(1)), int(m.group(2)), m.group(3); h, l = gcd(x, y), lcm2(x, y)
        v = h + l if w == 'sum' else h * l
        return v, f"HCF({x}, {y}) = {h} and LCM = {l}. Their {w} = {h} {'+' if w == 'sum' else '×'} {l} = {v}."
    return None, None


def val(o):
    m = re.fullmatch(r'\s*(?:rs\.?\s*)?(\d+)\s*', o.lower())
    return int(m.group(1)) if m else None


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        v, e = solve(q['question'])
        if v is None: out[i] = {'status': 'unparsed'}; continue
        hits = [k for k, o in enumerate(q['options']) if val(o) == v]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': v, 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
