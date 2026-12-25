"""Re-solve simple percentage questions, compare with the key and write a worked explanation.
Usage: python solve_percentage.py <bank.json>  ->  JSON {index: {status, value, key, hit, explanation}}
status: ok (key right), fix (one option right, not the key), wrong (no option right),
        ambiguous (several options right), unparsed (pattern not recognised; never guessed)."""
import json, re, sys

N = r'([\d,]+(?:\.\d+)?)'
num = lambda s: float(s.replace(',', ''))


def fmt(x):
    x = round(x, 4)
    if abs(x - round(x)) < 1e-9:
        return f'{int(round(x)):,}'.replace(',', ',')
    return f'{x:,.2f}'.rstrip('0').rstrip('.')


def pct(x):
    return fmt(x) + '%'


SGN = r'(increased|decreased|increases|decreases|increase|decrease|reduced|discounted|rises|grows|falls)'
sg = lambda w: -1 if w.startswith(('dec', 'red', 'dis', 'fal')) else 1


def successive(a, b):
    f = (1 + a / 100) * (1 + b / 100)
    v = (f - 1) * 100
    word = 'increase' if v > 0 else ('decrease' if v < 0 else 'no change')
    e = (f"Take the starting value as 100. After {'+' if a > 0 else '−'}{fmt(abs(a))}% it becomes {fmt(100 * (1 + a / 100))}; "
         f"after {'+' if b > 0 else '−'}{fmt(abs(b))}% it becomes {fmt(100 * (1 + a / 100))} × {fmt(1 + b / 100)} = {fmt(100 * f)}. "
         f"Overall change = {fmt(100 * f)} − 100 = {fmt(v)}, i.e. " + (f"a {pct(abs(v))} {word}." if v else "no change (0%)."))
    return v, 'signed', e


def solve(t):
    t = t.replace('₹', '').replace('$', '').replace('Rs.', '').replace('Rs ', '').replace('rupees', '')
    low = re.sub(r'\s+', ' ', t.lower()).strip()
    n_pct = len(re.findall(r'\d+(?:\.\d+)?%', low))

    # two successive changes
    m = re.search(SGN + r' by ' + N + r'%(?: in (?:the first|one) (?:year|month))?(?:,)? (?:and )?(?:then )?(?:the result is |further )?(?:' + SGN + r' )?(?:by )?' + N + r'%(?: in the second year| the next(?: year| month)?)?', low)
    if m and n_pct == 2 and re.search(r'(overall|net|total|final) percentage (change|increase|decrease)|percentage change', low) \
            and not re.search(r'third|average|number of|profit and|expenditure', low) \
            and (m.group(3) or re.search(r'first year|then by|and then', low)):
        a = num(m.group(2)) * sg(m.group(1)); b = num(m.group(4)) * sg(m.group(3) or m.group(1))
        return successive(a, b)
    m = re.search(r'marks? up .*? by ' + N + r'% and then offers? an? ' + N + r'% discount', low)
    if m and 'percentage change' in low:
        return successive(num(m.group(1)), -num(m.group(2)))
    m = re.search(r'marks (?:the price of )?an? \w+ ' + N + r'% above (?:its )?cost price and (?:then )?(?:gives|offers|allows) an? ' + N + r'% discount', low)
    if m and re.search(r'(profit|gain) (percentage|percent)|percentage (profit|gain)', low):
        a, b = num(m.group(1)), num(m.group(2)); sp = (100 + a) * (1 - b / 100)
        return sp - 100, 'abs', f"Let the cost price be 100. Marked price = {fmt(100 + a)}. After a {fmt(b)}% discount, selling price = {fmt(100 + a)} × {fmt(1 - b / 100)} = {fmt(sp)}. Profit = {fmt(sp - 100)} on 100, so the profit is {pct(sp - 100)}."

    # percentage change between two values
    m = re.search(r'percentage (increase|decrease) from ' + N + r' to ' + N, low) and re.search(r'from ' + N + r' to ' + N, low)
    if not m:
        m2 = re.search(r'(?:increases|decreases|falls|rises|goes up|goes down|changes) from ' + N + r' to ' + N, low)
        if m2 and re.search(r'percentage (increase|decrease|change)', low): m = m2
    if m:
        a, b = num(m.group(1)), num(m.group(2)); v = abs(b - a) / a * 100
        return v, 'abs', f"Change = {fmt(abs(b - a))}. Percentage {'increase' if b > a else 'decrease'} = {fmt(abs(b - a))} ÷ {fmt(a)} × 100 = {pct(v)}."
    m = re.search(r'what percent(?:age)? of ' + N + r' is ' + N, low)
    if m:
        a, b = num(m.group(1)), num(m.group(2)); v = b / a * 100
        return v, 'abs', f"{fmt(b)} ÷ {fmt(a)} × 100 = {pct(v)}."
    m = re.search(r'what is ' + N + r'% of ' + N + r'\??$', low)
    if m:
        a, b = num(m.group(1)), num(m.group(2)); v = a * b / 100
        return v, 'abs', f"{fmt(a)}% of {fmt(b)} = {fmt(b)} × {fmt(a)} ÷ 100 = {fmt(v)}."

    # one change applied to a stated value
    if n_pct == 1 and re.search(r'new|sale price|final price|reduced price|selling price|how much will you pay|pay for it|will you pay', low) \
            and not re.search(r'then|second|years|interest|what was the original|original price\?', low):
        m = re.search(N + r'% (?:off|discount)', low) or re.search(r'(?:discount|reduced|decreased?|decreases|off|loss|falls) (?:of |by )?' + N + '%', low)
        sign = -1
        if not m:
            m = re.search(r'(?:increases?|increased|raises?|rises?|grows?) by ' + N + '%', low); sign = 1
        base = re.search(r'(?:original price (?:of the \w+ )?(?:is|was)|marked price is|(?:initial|original|old|current) \w+(?: \w+)? (?:is|was)|costs|price of|priced at|price is|of its original price of|population is|index is) ' + N, low)
        if m and base:
            p, r = num(base.group(1)), num(m.group(1)); v = p * (1 + sign * r / 100)
            return v, 'abs', f"{'Increase' if sign > 0 else 'Reduction'} = {fmt(r)}% of {fmt(p)} = {fmt(p * r / 100)}. New value = {fmt(p)} {'+' if sign > 0 else '−'} {fmt(p * r / 100)} = {fmt(v)}."

    m = (re.search(r"score (?:in an exam |in a test )?is " + N + r"%\.? .*?(?:maximum|total) marks (?:are|is) " + N, low)
         or re.search(r'scores? ' + N + r'% .*?maximum marks are ' + N, low)
         or re.search(r'score is ' + N + r'% of the total marks\. if the total marks are ' + N, low))
    if m and 'how many marks' in low and n_pct == 1:
        a, b = num(m.group(1)), num(m.group(2)); v = a * b / 100
        return v, 'abs', f"{fmt(a)}% of {fmt(b)} = {fmt(b)} × {fmt(a)} ÷ 100 = {fmt(v)} marks."
    m = re.search(r'scored? ' + N + r' marks? out of ' + N, low)
    if m and 'percentage' in low and n_pct == 0:
        a, b = num(m.group(1)), num(m.group(2)); v = a / b * 100
        return v, 'abs', f"{fmt(a)} ÷ {fmt(b)} × 100 = {pct(v)}."
    m = re.search(r'(?:sells?|sold) (?:an? \w+ |it )?(?:for|at) ' + N + r' after (?:giving )?an? ' + N + r'% discount', low)
    if m and 'original' in low:
        s, r = num(m.group(1)), num(m.group(2)); v = s / (1 - r / 100)
        return v, 'abs', f"After a {fmt(r)}% discount the price is {fmt(100 - r)}% of the original. Original = {fmt(s)} ÷ {fmt(1 - r / 100)} = {fmt(v)}."
    m = re.search(r'(?:buys|bought|purchases|purchased) (?:a |an )?\w* ?(?:for|at) ' + N + r' and sells? (?:it )?at a (loss|profit|gain) of ' + N + r'%', low)
    if m and 'selling price' in low:
        c, w, r = num(m.group(1)), m.group(2), num(m.group(3)); v = c * (1 + (-1 if w == 'loss' else 1) * r / 100)
        return v, 'abs', f"{w.capitalize()} = {fmt(r)}% of {fmt(c)} = {fmt(c * r / 100)}. Selling price = {fmt(c)} {'−' if w == 'loss' else '+'} {fmt(c * r / 100)} = {fmt(v)}."
    m = re.search(r'buys? ' + N + r' \w+ (?:at|for) ' + N + r' and sells? them at an? ' + N + r'% (profit|gain|loss)', low)
    if m and 'selling price' in low:
        c, r, w = num(m.group(2)), num(m.group(3)), m.group(4); v = c * (1 + (-1 if w == 'loss' else 1) * r / 100)
        return v, 'abs', f"Cost = {fmt(c)}. Selling price = {fmt(c)} × {fmt(1 + (-1 if w == 'loss' else 1) * r / 100)} = {fmt(v)}."
    m = (re.search(r'(?:bought|buys|purchased|cost price (?:is|of \w+ is)) (?:for )?' + N + r'.*?(?:sold|sells) (?:it )?(?:for|at) ' + N, low))
    if m and re.search(r'(profit|loss|gain) (percentage|percent|%)|percentage (profit|loss|gain)', low) and n_pct == 0:
        a, b = num(m.group(1)), num(m.group(2)); v = abs(b - a) / a * 100
        return v, 'abs', f"{'Profit' if b > a else 'Loss'} = {fmt(abs(b - a))}. {'Profit' if b > a else 'Loss'} % = {fmt(abs(b - a))} ÷ {fmt(a)} × 100 = {pct(v)}."
    m = re.search(r'sells? an? \w+ for ' + N + r' and (?:buys|bought) it for ' + N, low)
    if m and re.search(r'(profit|gain|loss)', low) and n_pct == 0:
        b, a = num(m.group(1)), num(m.group(2)); v = abs(b - a) / a * 100
        return v, 'abs', f"{'Profit' if b > a else 'Loss'} = {fmt(abs(b - a))}. {'Profit' if b > a else 'Loss'} % = {fmt(abs(b - a))} ÷ {fmt(a)} × 100 = {pct(v)}."
    m = re.search(r'buys? \w+ at ' + N + r' (?:\w+ )?per (\w+) and sells? (?:them )?at ' + N + r' (?:\w+ )?per (\w+)', low)
    if m and m.group(2) == m.group(4) and re.search(r'(profit|gain|loss) percent', low):
        a, b = num(m.group(1)), num(m.group(3)); v = abs(b - a) / a * 100
        return v, 'abs', f"{'Profit' if b > a else 'Loss'} per {m.group(2)} = {fmt(abs(b - a))}. {'Profit' if b > a else 'Loss'} % = {fmt(abs(b - a))} ÷ {fmt(a)} × 100 = {pct(v)}."
    m = re.search(r'invests? ' + N + r' at an? ' + N + r'% (?:annual |simple )?(?:interest|rate)', low)
    if m and re.search(r'(one|1) year', low) and not re.search(r'compound', low) and not re.search(r'\b(\d+|two|three) years', low):
        p, r = num(m.group(1)), num(m.group(2)); v = p * (1 + r / 100)
        return v, 'abs', f"Interest for one year = {fmt(r)}% of {fmt(p)} = {fmt(p * r / 100)}. Amount = {fmt(p)} + {fmt(p * r / 100)} = {fmt(v)}."
    m = re.search(r'price is ' + N + r'\.? it is discounted by ' + N + r'% and then further discounted by ' + N + r'%', low)
    if m and 'final price' in low:
        p, a, b = num(m.group(1)), num(m.group(2)), num(m.group(3)); v = p * (1 - a / 100) * (1 - b / 100)
        return v, 'abs', f"After {fmt(a)}% off: {fmt(p)} × {fmt(1 - a / 100)} = {fmt(p * (1 - a / 100))}. After a further {fmt(b)}% off: × {fmt(1 - b / 100)} = {fmt(v)}."
    m = re.search(r'cost of a \w+ is ' + N + r'% of the selling price\. if the selling price is ' + N, low)
    if m:
        a, b = num(m.group(1)), num(m.group(2)); v = a * b / 100
        return v, 'abs', f"Cost = {fmt(a)}% of {fmt(b)} = {fmt(v)}."
    m = re.search(r'population of a town is ' + N + r'\. it increases by ' + N + r'% in the first year and ' + N + r'% in the second year', low)
    if m:
        p, a, b = num(m.group(1)), num(m.group(2)), num(m.group(3)); v = p * (1 + a / 100) * (1 + b / 100)
        return v, 'abs', f"After year 1: {fmt(p)} × {fmt(1 + a / 100)} = {fmt(p * (1 + a / 100))}. After year 2: × {fmt(1 + b / 100)} = {fmt(v)}."
    return None, None, None


def val(opt):
    m = re.search(r'-?[\d,]*\.?\d+', opt.replace('$', '').replace('₹', '').replace('Rs.', '').replace('Rs', ''))
    return None if not m else float(m.group(0).replace(',', ''))


def match(o, v, kind):
    lo = o.lower(); x = val(o)
    if 'no change' in lo: return abs(v) < 0.051
    if x is None: return False
    if 'increase' in lo or 'decrease' in lo:
        return kind == 'signed' and abs(abs(x) - abs(v)) < 0.051 and (('decrease' in lo) == (v < 0))
    return abs(x - v) < 0.051


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        v, kind, ex = solve(q['question'])
        if v is None: out[i] = {'status': 'unparsed'}; continue
        hits = [k for k, o in enumerate(q['options']) if match(o, v, kind)]
        key = q['answer_index']
        st = 'ok' if hits == [key] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': round(v, 3), 'key': q['options'][key], 'hit': hits[0] if len(hits) == 1 else None, 'explanation': ex}
    json.dump(out, sys.stdout, ensure_ascii=False)
