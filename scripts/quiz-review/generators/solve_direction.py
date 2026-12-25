"""Re-solve direction-sense questions (facing/turning and walk paths); never guesses.
Usage: python solve_direction.py <bank.json> -> JSON {index: {status, value, kind, hit, explanation}}"""
import json, re, sys, math

DIRS = ['north', 'east', 'south', 'west']
VEC = {'north': (0, 1), 'east': (1, 0), 'south': (0, -1), 'west': (-1, 0)}
W = r'(\d+(?:\.\d+)?)\s*(?:km|m|metres|meters|kilometres|kilometers|steps|ft|feet)\b'


def name(x, y):
    if abs(x) < 1e-9 and abs(y) < 1e-9: return None
    ns = 'north' if y > 1e-9 else ('south' if y < -1e-9 else '')
    ew = 'east' if x > 1e-9 else ('west' if x < -1e-9 else '')
    return f'{ns}-{ew}' if ns and ew else (ns or ew)


def solve(t):
    low = ' '.join(t.lower().replace('–', '-').split())
    if re.search(r'(north|south)[- ]?(east|west)', low): return None
    if re.search(r'shadow|sun|clock|minute hand|degrees? clockwise and then|anti-?clockwise|anticlockwise|clockwise|map|mirror|replaced|swapped|if north|becomes? (north|south|east|west)|135|45 degree|225|315|nearest|shortest|how far|distance|sitting|seated|row|house|between', low):
        if not re.search(r'how far|distance|shortest', low): return None
    asks_dist = re.search(r'how far|distance|shortest', low)
    if re.search(r'\b(he|she|they|it) (?:is|was) (?:now )?(?:standing|at)\b.*\bfrom\b.*\bwho|\b(a|b|c|p|q|r)\b is (?:to the )?(north|south|east|west) of', low): return None
    # facing + turns only (no walking)
    if not re.search(r'walk|move|goes|went|travel|drive|run|cycl|cover|proceed|km|metres|meters|\bm\b', low):
        m = re.search(r'fac(?:es|ing) (north|south|east|west)', low)
        if not m or 'facing now' not in low and 'facing' not in low[m.end():] and not re.search(r'which direction (?:is|will|does) (?:he|she|it|they)\b.*(?:face|facing)', low):
            if not m: return None
        d = DIRS.index(m.group(1)); steps = []
        for tm in re.finditer(r'turns? (?:(90|180|270)(?: degrees?|°)? )?(?:to (?:the |his |her |their )?)?(left|right|around|back)|(about turn|u-turn)|turns? (90|180|270)(?: degrees?|°)? (?:to (?:the |his |her |their )?)?(left|right)', low[m.end():]):
            deg = int(tm.group(1) or tm.group(4) or 90); side = tm.group(2) or tm.group(5) or 'around'
            if side in ('around', 'back') or tm.group(3): deg, side = 180, 'right'
            k = deg // 90 * (1 if side == 'right' else -1); d = (d + k) % 4; steps.append(f"{deg}° {side} → {DIRS[d].capitalize()}")
        if not steps or re.search(r'twice|again|thrice|three times', low): return None
        return DIRS[d], 'dir', f"Starts facing {m.group(1).capitalize()}. " + '; '.join(steps) + f". Final facing: {DIRS[d].capitalize()}."
    # walking path
    m = re.search(r'(?:fac(?:es|ing)|starts?|walks?|goes|moves?|travels?|drives?|runs?|cycles?)[^.]*?\b(north|south|east|west)\b', low)
    if not m: return None
    toks = re.finditer(r'(?:turns? (?:(90|180)(?: degrees?|°)? )?(?:to (?:the |his |her |its |their )?)?(left|right|back|around)|turns? (north|south|east|west)\b|(?:towards?|to the|to|in the) (north|south|east|west)\b|(north|south|east|west)(?:ward|wards)?\b|' + W + ')', low)
    head = None; x = y = 0.0; path = []; pending_dir = None
    for tk in toks:
        g = tk.groups()
        if g[1]:
            if head is None: return None
            deg = int(g[0] or 90); side = g[1]
            if side in ('back', 'around'): deg, side = 180, 'right'
            head = DIRS[(DIRS.index(head) + deg // 90 * (1 if side == 'right' else -1)) % 4]
        elif g[2] or g[3] or g[4]:
            head = g[2] or g[3] or g[4]
        elif g[5]:
            if head is None: return None
            dist = float(g[5]); dx, dy = VEC[head]; x += dx * dist; y += dy * dist; path.append(f"{g[5]} {head}")
    if not path: return None
    if 'starting point' not in low and 'original' not in low and 'start' not in low and 'initial' not in low and not asks_dist: return None
    ex = "Path: " + ', then '.join(path) + f". Net: {abs(x):g} {'east' if x > 0 else 'west'} and {abs(y):g} {'north' if y > 0 else 'south'}" if x and y else "Path: " + ', then '.join(path) + "."
    if asks_dist:
        d = math.hypot(x, y)
        return d, 'num', ex + f". Straight-line distance = √({x:g}² + {y:g}²) = {d:.4g}."
    n = name(x, y)
    if n is None: return None
    return n, 'dir', ex + f". Direction from start: {n.title()}."


def norm(o):
    o = o.lower().replace('–', '-').replace(' ', '').replace('north-', 'north').replace('south-', 'south')
    o = re.sub(r'^(north|south)(east|west)$', r'\1-\2', o); return o.replace('northeast', 'north-east')


def match(o, v, kind):
    if kind == 'num':
        m = re.search(r'\d+(?:\.\d+)?', o); return bool(m) and abs(float(m.group(0)) - v) < 0.06
    lo = o.lower().strip().replace('–', '-').replace(' ', '-')
    lo = re.sub(r'^(north|south)-?(east|west)$', r'\1-\2', lo)
    return lo == v


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: r = solve(q['question'])
        except Exception: r = None
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, kind, e = r
        hits = [k for k, o in enumerate(q['options']) if match(o, v, kind)]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': v, 'kind': kind, 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
