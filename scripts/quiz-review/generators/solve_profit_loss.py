"""Re-solve simple profit & loss questions (one well-defined answer); never guesses.
Usage: python solve_profit_loss.py <bank.json>  ->  JSON {index: {status, value, kind, hit, explanation}}
Statuses as in solve_percentage.py. kind 'pct' answers are percentages, 'amt' are money amounts."""
import json, re, sys

N = r'([\d,]+(?:\.\d+)?)'
num = lambda s: float(s.replace(',', ''))


def f(x):
    x = round(x, 2)
    return str(int(x)) if abs(x - round(x)) < 1e-9 else f'{x:.2f}'.rstrip('0').rstrip('.')


BUY = r'(?:buys|bought|purchases|purchased|procures)'
SELL = r'(?:sells|sold|sell)'
GAIN = r'(profit|gain|loss)'


def solve(t):
    low = ' '.join(t.lower().replace('₹', ' ').replace('$', ' ').replace('rs.', ' ').replace('rupees', ' ').replace(' rs ', ' ').split())
    low = re.sub(r'\b(rs|inr)\b', ' ', low); low = ' '.join(low.split())
    pcts = re.findall(r'\d+(?:\.\d+)?\s*%', low)
    asks_pct = re.search(r'(profit|gain|loss) (percentage|percent|%)|percentage (of )?(profit|gain|loss)|(profit|gain|loss) or loss percentage|profit or loss percent', low)
    # 1) CP and SP given -> % (also per unit with same unit)
    if asks_pct and not pcts and not re.search(r'\b(two|both|remaining|half|\d+/\d+|rest|each of|weight|gram|instead)\b', low):
        m = re.search(BUY + r' (?:an? |the )?(?:[\w-]+ ){0,4}?(?:for|at) ' + N + r'(?: (?:per|a|each) (\w+))? and ' + SELL + r' (?:it |them |the [\w ]+? )?(?:for|at) ' + N + r'(?: (?:per|a|each) (\w+))?\.?', low)
        if m and m.group(2) == m.group(4):
            c, s = num(m.group(1)), num(m.group(3))
            if c > 0 and c != s:
                v = abs(s - c) / c * 100; w = 'profit' if s > c else 'loss'
                return v, 'pct', w, f"{w.capitalize()} = {f(abs(s - c))} on a cost of {f(c)}. {w.capitalize()} % = {f(abs(s - c))} ÷ {f(c)} × 100 = {f(v)}%."
        m = re.search(r'cost price (?:of (?:an? )?\w+ )?is ' + N + r' and (?:the )?selling price is ' + N, low)
        if m:
            c, s = num(m.group(1)), num(m.group(2))
            if c > 0 and c != s:
                v = abs(s - c) / c * 100; w = 'profit' if s > c else 'loss'
                return v, 'pct', w, f"{w.capitalize()} = {f(abs(s - c))} on a cost of {f(c)}. {w.capitalize()} % = {f(abs(s - c))} ÷ {f(c)} × 100 = {f(v)}%."
    # 2) CP and % -> SP
    if len(pcts) == 1 and re.search(r'(what is|find) (?:the |his |her )?selling price', low) and not re.search(r'marked|discount|per meter|per kg|each|two|both', low):
        m = (re.search(BUY + r' (?:an? |the )?(?:[\w-]+ ){0,4}?(?:for|at) ' + N + r' and ' + SELL + r' it at an? ' + N + r'% ' + GAIN, low)
             or re.search(r'cost price (?:of (?:an? |the )?\w+ )?is ' + N + r'[^.]*?\.?\s*(?:it is sold|he sells it|sells it|sold) at an? ' + N + r'% ' + GAIN, low))
        if not m:
            m2 = re.search(SELL + r' (?:an? |the )?(?:[\w-]+ ){0,3}?at an? ' + N + r'% ' + GAIN + r'[^.]*?(?:\.|,)? (?:if|and) (?:the |its )?cost price is ' + N, low)
            if m2: m = (m2.group(3), m2.group(1), m2.group(2)); m = type('M', (), {'group': lambda self, k, g=m: g[k - 1]})()
        if m:
            c, r, w = num(m.group(1)), num(m.group(2)), m.group(3)
            sg = -1 if w == 'loss' else 1; v = c * (1 + sg * r / 100)
            return v, 'amt', None, f"{w.capitalize()} = {f(r)}% of {f(c)} = {f(c * r / 100)}. Selling price = {f(c)} {'−' if sg < 0 else '+'} {f(c * r / 100)} = {f(v)}."
    # 3) SP and % -> CP
    if len(pcts) == 1 and re.search(r'(what is|find|what was) (?:the |its |his )?cost price', low) and not re.search(r'marked|discount|had|would|if he|more|less|two|both', low):
        m = (re.search(SELL + r' (?:an? |the )?(?:[\w-]+ ){0,3}?(?:for )?(?:at )?an? ' + N + r'% ' + GAIN + r'[^.]*?(?:\.|,)? (?:if |and )?(?:the |its )?selling price is ' + N, low)
             or re.search(SELL + r' (?:an? |the )?(?:[\w-]+ ){0,3}?for ' + N + r' at an? ' + N + r'% ' + GAIN, low))
        if m:
            if m.re.pattern.find('for ') > 0 and m.group(1) and '%' not in low[m.start():m.start() + 0]:
                pass
            g = m.groups()
            if len(g) == 3 and re.match(r'.*selling price is', m.group(0)):
                r, w, s = num(g[0]), g[1], num(g[2])
            else:
                s, r, w = num(g[0]), num(g[1]), g[2]
            sg = -1 if w == 'loss' else 1; v = s / (1 + sg * r / 100)
            return v, 'amt', None, f"Selling price = {f(100 + sg * r)}% of cost price. Cost price = {f(s)} ÷ {f(1 + sg * r / 100)} = {f(v)}."
    # 4) markup + discount -> % (cost not needed)
    m = re.search(r'marks? (?:up )?(?:his |the |an? )?(?:goods|articles?|items?|products?|price)?(?: [\w ]+?)? (?:by |at )?' + N + r'% (?:above|over|more than) (?:the |its )?cost(?: price)?,? and (?:then )?(?:allows|gives|offers) an? (?:discount of )?' + N + r'%', low) \
        or re.search(r'marks? (?:it |the price )?up by ' + N + r'%[^.]*?(?:gives|allows|offers) an? ' + N + r'% discount', low)
    if m and asks_pct and len(pcts) == 2 and not re.search(r'weight|gram|false|instead', low):
        a, b = num(m.group(1)), num(m.group(2)); sp = (100 + a) * (1 - b / 100); v = sp - 100
        w = 'profit' if v > 0 else ('loss' if v < 0 else 'none')
        return abs(v), 'pct', w, f"Let cost = 100. Marked price = {f(100 + a)}. After a {f(b)}% discount, selling price = {f(100 + a)} × {f(1 - b / 100)} = {f(sp)}. " + (f"{w.capitalize()} = {f(abs(v))}%." if v else "No profit, no loss.")
    return None, None, None, None


def val(o):
    m = re.search(r'-?\d[\d,]*\.?\d*', o)
    return None if not m else float(m.group(0).replace(',', ''))


def match(o, v, kind, w):
    lo = o.lower()
    if re.fullmatch(r'\s*[a-d][:.)]\s.*', lo): lo = lo[3:]
    if 'no profit' in lo or 'neither' in lo: return w == 'none'
    x = val(lo)
    if x is None: return False
    if kind == 'pct' and (('loss' in lo and w != 'loss') or (('profit' in lo or 'gain' in lo) and w != 'profit')): return False
    return abs(x - v) < 0.051 if kind == 'amt' else abs(x - v) < 0.06


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: v, kind, w, e = solve(q['question'])
        except Exception: v = None
        if v is None: out[i] = {'status': 'unparsed'}; continue
        hits = [k for k, o in enumerate(q['options']) if match(o, v, kind, w)]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': round(v, 3), 'kind': kind, 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
