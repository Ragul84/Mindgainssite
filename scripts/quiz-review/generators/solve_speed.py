"""Re-solve simple trains / boats / meeting questions; never guesses.
Usage: python solve_speed.py <bank.json> -> JSON {index: {status, value, kind, hit, explanation}}"""
import json, re, sys

N = r'(\d+(?:\.\d+)?)'


def f(x):
    x = round(x, 3); return str(int(x)) if abs(x - round(x)) < 1e-9 else f'{x:.2f}'.rstrip('0').rstrip('.')


def unit(low):
    m = re.search(r'(?:what|find)[^?]*?(?:in|\()\s*(km/h|kmph|km/hr|m/s|seconds|minutes|hours|metres|meters|m\b|km\b)', low)
    return m.group(1) if m else None


def solve(t):
    low = ' '.join(t.lower().replace('km/hr', 'km/h').replace('kmph', 'km/h').replace('kmh', 'km/h').split())
    if re.search(r'statements?|assertion|ratio|average speed|late|early|stoppage|clock|a\.m|p\.m|\bam\b|\bpm\b|circular|race|start|head start|thief|police|man running|walking|times|if the speed|increase|decrease|faster by|width|across|cross the river|minutes', low): return None
    # train crossing a pole / man / tree / post
    m = re.search(r'train (?:of length |)' + N + r' ?m(?:etres?|eters?)? long (?:is )?(?:running|moving|travell?ing)? ?(?:at|with a speed of) ' + N + r' km/h[^.]*?(?:cross|pass)(?:es)? (?:a |an )?(?:pole|post|tree|man|signal|lamp|telegraph)', low) or \
        re.search(r'train ' + N + r' ?m(?:etres?|eters?)? long[^.]*?at ' + N + r' km/h[^.]*?(?:pole|post|tree|standing man|man standing|signal)', low)
    if m and re.search(r'how long|time|how many seconds|in what time', low):
        L, v = float(m.group(1)), float(m.group(2)); s = v * 5 / 18; tt = L / s
        return tt, 'num', f"Speed = {f(v)} × 5/18 = {f(s)} m/s. Time = {f(L)} ÷ {f(s)} = {f(tt)} seconds."
    m = re.search(r'train ' + N + r' ?m(?:etres?|eters?)? long (?:crosses|passes) (?:a |an )?(?:pole|post|tree|man|signal|lamp)[^.]*? in ' + N + r' seconds', low)
    if m and re.search(r'speed', low):
        L, tt = float(m.group(1)), float(m.group(2)); s = L / tt
        u = 'km/h' if 'km/h' in low else 'm/s'
        v = s * 18 / 5 if u == 'km/h' else s
        return v, 'num', f"Speed = {f(L)} ÷ {f(tt)} = {f(s)} m/s" + (f" = {f(s)} × 18/5 = {f(v)} km/h." if u == 'km/h' else ".")
    # train + platform/bridge
    m = re.search(r'train ' + N + r' ?m(?:etres?|eters?)? long (?:running |moving |travell?ing )?at ' + N + r' km/h[^.]*?(?:cross|pass)(?:es)? (?:a |an )?(?:platform|bridge|tunnel) (?:of length )?' + N + r' ?m', low) or \
        re.search(r'train ' + N + r' ?m(?:etres?|eters?)? long[^.]*?at ' + N + r' km/h[^.]*? (?:platform|bridge|tunnel) ' + N + r' ?m', low)
    if m and re.search(r'how long|time|how many seconds', low):
        L, v, P = map(float, m.groups()); s = v * 5 / 18; tt = (L + P) / s
        return tt, 'num', f"Distance = {f(L)} + {f(P)} = {f(L + P)} m. Speed = {f(v)} × 5/18 = {f(s)} m/s. Time = {f(L + P)} ÷ {f(s)} = {f(tt)} seconds."
    # two trains
    m = re.search(r'two trains (?:of lengths? )?' + N + r' ?m and ' + N + r' ?m[^.]*?(opposite|same) directions?[^.]*?' + N + r' km/h and ' + N + r' km/h', low) or \
        re.search(r'two trains (?:of lengths? )?' + N + r' ?m and ' + N + r' ?m[^.]*?' + r'()' + N + r' km/h and ' + N + r' km/h', low)
    if m and re.search(r'how long|time|seconds', low):
        a, b, d, v1, v2 = m.groups(); a, b, v1, v2 = map(float, (a, b, v1, v2))
        d = d or ('opposite' if 'opposite' in low else ('same' if 'same direction' in low else ''))
        if not d: return None
        rel = v1 + v2 if d == 'opposite' else abs(v1 - v2)
        if rel == 0: return None
        s = rel * 5 / 18; tt = (a + b) / s
        return tt, 'num', f"Relative speed ({d} directions) = {f(rel)} km/h = {f(s)} m/s. Distance = {f(a)} + {f(b)} = {f(a + b)} m. Time = {f(tt)} seconds."
    # boats: given down/up speeds
    m = re.search(r'downstream (?:speed )?(?:is |at |of )?' + N + r' km/h[^.]*?upstream (?:speed )?(?:is |at |of )?' + N + r' km/h', low) or \
        re.search(r'upstream (?:speed )?(?:is |at |of )?' + N + r' km/h[^.]*?downstream (?:speed )?(?:is |at |of )?' + N + r' km/h', low)
    dists = re.findall(N + r' km (?:upstream|downstream)', low)
    if m and not dists:
        a, b = float(m.group(1)), float(m.group(2))
        d, u = (a, b) if low.find('downstream') < low.find('upstream') else (b, a)
        if 'still water' in low and 'stream' not in low.split('still water')[1][:5] and re.search(r'speed of (?:the )?(?:boat|man|person|swimmer)[^?]*still water|still water speed|speed in still water', low) and not re.search(r'speed of (?:the )?(?:stream|current)\?', low):
            return (d + u) / 2, 'num', f"Speed in still water = (downstream + upstream) ÷ 2 = ({f(d)} + {f(u)}) ÷ 2 = {f((d + u) / 2)} km/h."
        if re.search(r'speed of (?:the )?(?:stream|current)', low):
            return (d - u) / 2, 'num', f"Speed of stream = (downstream − upstream) ÷ 2 = ({f(d)} − {f(u)}) ÷ 2 = {f((d - u) / 2)} km/h."
    # boats: distance/time each way
    m1 = re.search(N + r' km downstream in ' + N + r' hours?', low); m2 = re.search(N + r' km upstream in ' + N + r' hours?', low)
    if m1 and m2:
        d = float(m1.group(1)) / float(m1.group(2)); u = float(m2.group(1)) / float(m2.group(2))
        base = f"Downstream speed = {f(d)} km/h, upstream = {f(u)} km/h. "
        q = low.split('?')[0].split('.')[-1]
        if re.search(r'still water', q) and not re.search(r'stream|current', q.replace('still water', '')):
            return (d + u) / 2, 'num', base + f"Still water = ({f(d)} + {f(u)}) ÷ 2 = {f((d + u) / 2)} km/h."
        if re.search(r'(stream|current)', q):
            return (d - u) / 2, 'num', base + f"Stream = ({f(d)} − {f(u)}) ÷ 2 = {f((d - u) / 2)} km/h."
    # boat still water + stream, distance down and back
    m = re.search(r'(?:speed of (?:a )?boat in still water is|boat can (?:travel|row|go) (?:at )?)' + N + r' km/h[^.]*?(?:speed of the (?:stream|current) is|stream|current (?:is|of)) ' + N + r' km/h', low)
    md = re.search(r'(?:go|row|travel|cover) ' + N + r' km downstream and (?:come |return |back|return back)', low)
    if m and md:
        b, c = float(m.group(1)), float(m.group(2)); D = float(md.group(1))
        if c >= b: return None
        tt = D / (b + c) + D / (b - c)
        return tt, 'num', f"Downstream {f(b + c)} km/h, upstream {f(b - c)} km/h. Time = {f(D)}/{f(b + c)} + {f(D)}/{f(b - c)} = {f(tt)} hours."
    # meeting
    m = re.search(r'(?:distance (?:between them )?(?:is|of) )?' + N + r' km apart[^.]*?(?:towards each other)[^.]*?' + N + r' km/h and ' + N + r' km/h', low) or \
        re.search(r'towards each other[^.]*?' + N + r' km/h and ' + N + r' km/h[^.]*?distance between [^.]*? is ' + N + r' km', low)
    if m and re.search(r'(when|how long|after how many hours|in how many hours|how much time) (?:will )?(?:they )?meet|time (?:taken )?(?:to|will they) meet', low):
        g = list(map(float, m.groups()))
        D, v1, v2 = (g[0], g[1], g[2]) if 'apart' in m.group(0) else (g[2], g[0], g[1])
        tt = D / (v1 + v2)
        return tt, 'num', f"They close the gap at {f(v1)} + {f(v2)} = {f(v1 + v2)} km/h. Time = {f(D)} ÷ {f(v1 + v2)} = {f(tt)} hours."
    return None


def val(o):
    o = o.replace(',', '')
    m = re.search(r'(\d+)\s+(\d+)/(\d+)', o)
    if m: return int(m.group(1)) + int(m.group(2)) / int(m.group(3))
    m = re.search(r'(\d+)/(\d+)', o)
    if m: return int(m.group(1)) / int(m.group(2))
    m = re.search(r'\d+(?:\.\d+)?', o); return float(m.group(0)) if m else None


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: r = solve(q['question'])
        except Exception: r = None
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, kind, e = r
        hits = [k for k, o in enumerate(q['options']) if val(o) is not None and abs(val(o) - v) < 0.011 + (0.006 if re.search(r'\.\d{2}', o) else 0) + (0.05 if re.search(r'\.\d\b', o) else 0)]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': round(v, 3), 'kind': kind, 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
