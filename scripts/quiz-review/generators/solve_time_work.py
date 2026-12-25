"""Re-solve simple time-and-work / pipes questions; never guesses.
Covers: A in x, B in y (, C in z) together; pipes filling together (and one emptying);
N men in D days -> men for D2 days / days for N2 men.
Usage: python solve_time_work.py <bank.json> -> JSON {index: {status, value, kind, hit, explanation}}"""
import json, re, sys
from fractions import Fraction as F

N = r'(\d+(?:\.\d+)?)'


def f(x):
    x = float(x); return str(int(round(x))) if abs(x - round(x)) < 1e-9 else f'{x:.2f}'.rstrip('0').rstrip('.')


def solve(t):
    low = ' '.join(t.lower().split())
    if re.search(r'left|leaves|after|joined|join|alternate|efficien|times as|wage|earn|paid|share|rs|₹|fraction|part of|1/|2/|3/|remaining|then|first|more days|less|women|boys|children|hours a day|hours per day|per day|faster|slower|percent|%|¼|⅓|½|¾|⅔|⅕', low):
        return None
    if re.search(r'pipe|tap|tank|cistern', low):
        m = re.findall(r'(?:fill|fills|empty|empties|drain)s? (?:the |a )?(?:tank|cistern)? ?in ' + N + r' (?:hours?|minutes?|mins?)', low)
        vals = re.findall(N + r'(?:,| and| or)', low)
        nums = [F(x) for x in re.findall(N + r'(?=\s*(?:,|and|hours?|minutes?|mins?|respectively))', low)]
        if re.search(r'empt|drain|leak|outlet', low) or not re.search(r'together|simultaneously|all .* open|both', low): return None
        if len(nums) not in (2, 3) or len(set(re.findall(r'(hours?|minutes?)', low))) > 1: return None
        unit = 'hours' if 'hour' in low else 'minutes'
        rate = sum(1 / n for n in nums); v = 1 / rate
        return float(v), 'num', f"Each pipe fills 1/{', 1/'.join(f(n) for n in nums)} of the tank per {unit[:-1]}. Together: {' + '.join('1/' + f(n) for n in nums)} = {rate.numerator}/{rate.denominator}. Time = {rate.denominator}/{rate.numerator} = {f(v)} {unit}."
    m = re.search(r'^(\d+) (men|workers|persons|people) can (?:complete|do|finish|build) (?:a|the|this) (?:piece of )?(?:work|job|task|wall)? ?in (\d+) days\. how many (?:men|workers|persons|people) (?:are|will be) (?:needed|required) to (?:complete|do|finish) (?:it|the same (?:work|job|task)|the (?:work|job|task)) in (\d+) days\??$', low)
    if m:
        a, b, c = int(m.group(1)), int(m.group(3)), int(m.group(4)); v = F(a * b, c)
        return float(v), 'num', f"Work = {a} × {b} = {a * b} man-days. Men needed = {a * b} ÷ {c} = {f(v)}."
    m = re.search(r'^(\d+) (men|workers|persons|people) can (?:complete|do|finish|build) (?:a|the|this) (?:piece of )?(?:work|job|task|wall)? ?in (\d+) days\. (?:in )?how many days will (\d+) (?:men|workers|persons|people) take(?: to (?:complete|do|finish) (?:it|the same (?:work|job|task)))?\??$', low)
    if m:
        a, b, c = int(m.group(1)), int(m.group(3)), int(m.group(4)); v = F(a * b, c)
        return float(v), 'num', f"Work = {a} × {b} = {a * b} man-days. Days = {a * b} ÷ {c} = {f(v)}."
    if not re.search(r'together|working together|work together|both|all three', low): return None
    days = re.findall(r'\b[abc]\b[^.,;]*? in ' + N + r' days', low)
    if not days:
        m = re.search(r'\ba,? b(?:,? and c| and c)? can (?:do|complete|finish) (?:a|the) (?:piece of )?work in ' + N + r'(?:,| and) ' + N + r'(?:(?:,| and) ' + N + r')? days(?: respectively)?', low)
        if m: days = [x for x in m.groups() if x]
    if len(days) not in (2, 3) or re.search(r'\ba and b (?:together )?(?:can )?(?:do|complete|finish)[^.]* in \d+', low): return None
    nums = [F(x) for x in days]; rate = sum(1 / n for n in nums); v = 1 / rate
    return float(v), 'num', f"One day's work: {' + '.join('1/' + f(n) for n in nums)} = {rate.numerator}/{rate.denominator}. Together they take {rate.denominator}/{rate.numerator} = {f(v)} days."


def val(o):
    o = o.replace(',', '')
    m = re.search(r'(\d+)\s+(\d+)/(\d+)', o)
    if m: return int(m.group(1)) + int(m.group(2)) / int(m.group(3))
    m = re.search(r'(\d+)/(\d+)', o)
    if m: return int(m.group(1)) / int(m.group(2))
    m = re.search(r'\d+(?:\.\d+)?', o); return float(m.group(0)) if m else None



WORD = {'twice': 2, 'thrice': 3, 'three times': 3, 'four times': 4, 'two times': 2}


def solve2(t):
    """Extra patterns: efficiency multiples, together-minus-alone, fill-and-empty taps, men-days."""
    low = ' '.join(t.lower().split())
    if re.search(r'left|leaves|then|after|wage|₹|rs\.|%|women|boys|hours a day|per day|remaining', low): return None
    m = re.search(r'^(?:if )?(\d+) (?:men|workers|persons|people) can (?:complete|do|finish|build) (?:a|the) (?:piece of )?work in (\d+) days, how many (days will (\d+)|(?:men|workers|persons|people) (?:are|will be) (?:needed|required) to (?:complete|do|finish) it in (\d+) days)', low)
    if m:
        a, b = int(m.group(1)), int(m.group(2)); c = int(m.group(4) or m.group(5)); v = F(a * b, c)
        return float(v), 'num', f"Work = {a} × {b} = {a * b} man-days; {a * b} ÷ {c} = {f(v)}."
    m = re.search(r'(\w) and (\w) together can do (?:a|the) (?:piece of )?work in (\d+) days\. \1 alone can do it in (\d+) days\. in how many days can \2 alone do it', low)
    if m:
        t2, a = F(m.group(3)), F(m.group(4)); r = 1 / t2 - 1 / a
        if r <= 0: return None
        return float(1 / r), 'num', f"{m.group(2).upper()}'s one day's work = 1/{f(t2)} − 1/{f(a)} = {r.numerator}/{r.denominator}, so {m.group(2).upper()} alone takes {f(1 / r)} days."
    m = re.search(r'(\w) is (twice|thrice|three times|four times|two times) as (?:efficient|good a workman) as (\w)\. if \3 alone can (?:do|finish) (?:a|the) work in (\d+) days, how many days will \1 and \3 together take', low)
    if m:
        k = WORD[m.group(2)]; b = F(m.group(4)); v = b / (k + 1)
        return float(v), 'num', f"{m.group(1).upper()} works {k}× as fast, so {m.group(1).upper()} alone takes {f(b / k)} days. Together: 1/{f(b)} + {k}/{f(b)} = {k + 1}/{f(b)}, so {f(v)} days."
    m = re.search(r'tap can fill (?:a|the) tank in (\d+) hours\. another tap can empty it in (\d+) hours\. if both are opened together, how long will it take to fill the tank', low)
    if m:
        a, b = F(m.group(1)), F(m.group(2)); r = 1 / a - 1 / b
        if r <= 0: return None
        return float(1 / r), 'num', f"Net filling per hour = 1/{f(a)} − 1/{f(b)} = {r.numerator}/{r.denominator}. Time = {f(1 / r)} hours."
    return None


_solve1 = solve


def solve(t):
    return _solve1(t) or solve2(t)



def nums_in(t):
    return [F(x) for x in re.findall(r'(\d+(?:\.\d+)?)(?=\s*(?:,|and\b|hours?|minutes?|mins?|days?|respectively))', t)]


def solve3(t):
    """RRB-style: leak from fill times, fill+empty, k together, fraction done/left after n days, A leaves after n days."""
    low = ' '.join(t.lower().split())
    if re.search(r'liter|litre|alternate|efficien|wage|₹|rs\.|%|women|men\b|boys|statements?', low): return None
    m = re.search(r'fill(?:ed)? (?:a |the )?(?:tank|cistern)?\s*(?:by a pipe )?in (\d+) (hours?|minutes?)[^.]*?due to a leak,? it takes (\d+) (?:hours?|minutes?)', low)
    if m and re.search(r'leak (?:alone )?(?:to )?empty|leak empty|for the leak to empty|leak take', low):
        a, b = F(m.group(1)), F(m.group(3))
        if b <= a: return None
        r = 1 / a - 1 / b; v = 1 / r
        return float(v), 'num', f"Leak empties 1/{f(a)} − 1/{f(b)} = {r.numerator}/{r.denominator} per {m.group(2).rstrip('s')}. Leak alone empties the tank in {f(v)} {m.group(2) if m.group(2).endswith('s') else m.group(2) + 's'}."
    m = re.search(r'(?:fill|fills) (?:a |the )?(?:tank|cistern) in (\d+) (hours?|minutes?),? and (?:a leak|another pipe|a second pipe)[^.]*?(?:empty|empties) (?:it|the tank|the cistern) in (\d+) (?:hours?|minutes?)', low)
    if m and re.search(r'(both|together|simultaneously)', low) and 'after' not in low:
        a, b = F(m.group(1)), F(m.group(3)); r = 1 / a - 1 / b
        if r <= 0: return None
        return float(1 / r), 'num', f"Net filling = 1/{f(a)} − 1/{f(b)} = {r.numerator}/{r.denominator} per {m.group(2).rstrip('s')}. Time = {f(1 / r)} {m.group(2) if m.group(2).endswith('s') else m.group(2) + 's'}."
    first = low.split('?')[0]
    m = re.search(r'can (?:do|complete|finish|fill) (?:a |the )?(?:piece of )?(?:work|job|task|tank|cistern) in ([\d, and]+?) (days|hours|minutes)(?: respectively)?[.,]', first + '.')
    if not m: return None
    ns = [F(x) for x in re.findall(r'\d+', m.group(1))]; unit = m.group(2)
    if len(ns) not in (2, 3) or len(ns) != len(re.findall(r'\b(?:[a-z]),|\b[a-z] and [a-z]\b|two|three', low[:m.start()])) and not re.search(r'\b(two|three)\b', low[:m.start()]) and len(ns) == 3 and not re.search(r'\w, \w,? and \w', low[:m.start()]):
        pass
    if len(ns) not in (2, 3): return None
    rate = sum(1 / n for n in ns); rs = ' + '.join('1/' + f(n) for n in ns)
    rest = low[m.end():]
    mm = re.search(r'(?:work together|they work together|together) for (\d+) (?:days|hours|minutes), what fraction of the (?:work|tank) (?:will be |is |would be )?(completed|done|left|remaining|filled)', rest)
    if mm:
        n = int(mm.group(1)); done = n * rate
        if done >= 1: return None
        v = done if mm.group(2) in ('completed', 'done', 'filled') else 1 - done
        return v, 'frac', f"Together per {unit[:-1]}: {rs} = {rate.numerator}/{rate.denominator}. In {n} {unit}: {done.numerator}/{done.denominator} done" + ('' if v == done else f", so {v.numerator}/{v.denominator} left") + "."
    mm = re.search(r'(?:they )?(?:work together|start together|together) for (\d+) (?:days|hours|minutes),? (?:then|after which|and then) ([a-z]) leaves', rest) or re.search(r'after (\d+) (?:days|hours|minutes),? ([a-z]) leaves', rest)
    if mm and len(ns) == 2 and re.search(r'how many more|remaining', rest):
        n = int(mm.group(1)); who = mm.group(2); names = re.findall(r'\b([a-z])\b(?= and | can|,)', low[:m.start()])[:2]
        if len(names) != 2 or who not in names: return None
        stay = ns[1] if who == names[0] else ns[0]; done = n * rate
        if done >= 1: return None
        v = (1 - done) * stay
        return float(v), 'num', f"Together: {rs} = {rate.numerator}/{rate.denominator} per {unit[:-1]}. After {n} {unit}: {done.numerator}/{done.denominator} done, {(1 - done).numerator}/{(1 - done).denominator} left. The other finishes it in {(1 - done).numerator}/{(1 - done).denominator} × {f(stay)} = {f(v)} {unit}."
    if re.search(r'(together|simultaneously|all (?:three |the )?(?:taps|pipes) (?:are )?open|both)', rest) and not re.search(r'after|then|leave|close|fraction|more', rest):
        v = 1 / rate
        return float(v), 'num', f"Together per {unit[:-1]}: {rs} = {rate.numerator}/{rate.denominator}. Time = {rate.denominator}/{rate.numerator} = {f(v)} {unit}."
    return None


_solve12 = solve


def solve(t):
    return _solve12(t) or solve3(t)

if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: r = solve(q['question'])
        except Exception: r = None
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, kind, e = r
        if kind == 'frac':
            hits = [k for k, o in enumerate(q['options']) if re.fullmatch(r'\s*\d+/\d+\s*', o) and F(o.strip()) == v]; v = float(v)
        else:
            hits = [k for k, o in enumerate(q['options']) if val(o) is not None and abs(val(o) - v) < 0.011 + (0.006 if re.search(r'\.\d{2}', o) else 0)]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': round(v, 3), 'kind': kind, 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)

