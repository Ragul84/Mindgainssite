"""Re-solve common computable geometry/mensuration questions (coordinate triangles, tangents, similar
triangles, BPT, chords, right triangles, equilateral, hexagon, circle, sector, cone, cylinder, sphere/cube,
angle bisector); never guesses. Usage: python solve_geometry.py <bank.json> -> JSON {index: {status, value, hit, explanation}}"""
import json, math, re, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from solve_numeric_expr import oval

N = r'(\d+(?:\.\d+)?)'
PT = r'\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)'
PI = math.pi


def g(x): return f'{x:.4f}'.rstrip('0').rstrip('.')


def solve(t):
    low = ' '.join(t.lower().replace('−', '-').split())
    if re.search(r'prove|which of|can be inferred|always|not possible|in terms of', low): return None
    if '22/7' in low: pi = 22 / 7
    elif '3.14' in low: pi = 3.14
    else: pi = PI
    # coordinate triangle
    pts = re.findall(PT, low)
    if len(pts) == 3 and 'triangle' in low and 'vert' in low:
        (x1, y1), (x2, y2), (x3, y3) = [(float(a), float(b)) for a, b in pts]
        if re.search(r'what is the area|find the area|area of the triangle\?', low) and 'median' not in low:
            a = abs(x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)) / 2
            return a, f'Area = ½|x₁(y₂−y₃) + x₂(y₃−y₁) + x₃(y₁−y₂)| = {g(a)} sq units.'
        m = re.search(r'median (?:drawn )?from (?:the )?(?:vertex )?' + PT, low)
        if m:
            v = (float(m.group(1)), float(m.group(2))); o = [p for p in [(x1, y1), (x2, y2), (x3, y3)] if p != v]
            if len(o) == 2:
                mx, my = (o[0][0] + o[1][0]) / 2, (o[0][1] + o[1][1]) / 2; d = math.hypot(mx - v[0], my - v[1])
                return d, f'Midpoint of the opposite side = ({g(mx)}, {g(my)}); median = distance from ({g(v[0])}, {g(v[1])}) = {g(d)}.'
        if re.search(r'altitude (?:drawn )?from the origin to the hypotenuse', low) and (0.0, 0.0) == (x1, y1) and y2 == 0 and x3 == 0:
            a, b = abs(x2), abs(y3); h = a * b / math.hypot(a, b)
            return h, f'Legs {g(a)} and {g(b)}, hypotenuse {g(math.hypot(a, b))}; altitude = product of legs ÷ hypotenuse = {g(h)}.'
        return None
    m = re.search(r'tangent pa is drawn from an external point p to a circle with cent(?:er|re) o\. if angle apo = ' + N + r' degrees and the radius of the circle is ' + N + r' cm, find the length of pa', low)
    if m:
        th, r = float(m.group(1)), float(m.group(2)); v = r / math.tan(math.radians(th))
        return v, f'OA ⊥ PA, so tan∠APO = OA ÷ PA, giving PA = {g(r)} ÷ tan {g(th)}° = {g(v)} cm.'
    m = re.search(r'similar triangles have (?:their )?areas in the ratio ' + N + ':' + N + r'\. if the (altitude|median|perimeter|side|height|corresponding side)[\w ]*? of the (smaller|larger|first|second) triangle is ' + N, low) \
        or re.search(r'ratio of the areas of two similar triangles is ' + N + ':' + N + r'\. if the (altitude|median|perimeter|side|height)[\w ]*? of the (smaller|larger|first|second) (?:triangle )?is ' + N, low)
    if m:
        a, b, which, x = float(m.group(1)), float(m.group(2)), m.group(4), float(m.group(5))
        k = math.sqrt(b / a); v = x * k if which in ('smaller', 'first') else x / k
        if which == 'smaller' and a > b or which == 'larger' and a < b: return None
        return v, f'Lengths scale as the square root of the area ratio: √({g(a)}:{g(b)}) = {g(math.sqrt(a))}:{g(math.sqrt(b))}, so the answer is {g(v)} cm.'
    m = re.search(r'two circles (?:of|with) radii ' + N + r' cm and ' + N + r' cm touch (?:each other )?externally\.[^?]*(?:direct )?common (?:external )?tangent', low)
    if m and not re.search(r'transverse|distance between', low):
        r1, r2 = float(m.group(1)), float(m.group(2)); v = 2 * math.sqrt(r1 * r2)
        return v, f'For circles touching externally, direct common tangent = 2√(r₁r₂) = 2√({g(r1)}×{g(r2)}) = {g(v)} cm.'
    if re.search(r'de is parallel to bc|de ∥ bc|de \|\| bc', low):
        gv = lambda k: (lambda mm: float(mm.group(1)) if mm else None)(re.search(r'\b' + k + r' = ' + N, low))
        AD, DB, AE, EC, BC, AB, AC = (gv(k) for k in ('ad', 'db', 'ae', 'ec', 'bc', 'ab', 'ac'))
        q = re.search(r'(?:length of|find|what is) (?:the length of )?(ec|ae|ac|de|db|ad|ab)\b', low)
        if q and AD and DB:
            w = q.group(1)
            if w == 'ec' and AE: v = AE * DB / AD; return v, f'By the basic proportionality theorem AD/DB = AE/EC, so EC = {g(AE)} × {g(DB)} ÷ {g(AD)} = {g(v)} cm.'
            if w == 'ac' and AE: v = AE * (AD + DB) / AD; return v, f'AD/AB = AE/AC, so AC = {g(AE)} × {g(AD + DB)} ÷ {g(AD)} = {g(v)} cm.'
            if w == 'de' and BC: v = BC * AD / (AD + DB); return v, f'Triangles ADE and ABC are similar, so DE = BC × AD/AB = {g(BC)} × {g(AD)}/{g(AD + DB)} = {g(v)} cm.'
            if w == 'ae' and EC: v = EC * AD / DB; return v, f'AD/DB = AE/EC, so AE = {g(EC)} × {g(AD)} ÷ {g(DB)} = {g(v)} cm.'
        return None
    m = re.search(r'right-angled triangle, (?:the length of )?the hypotenuse is (?:of length )?' + N + r' cm and one (?:of the other sides|side|leg)[\w ]*? is ' + N + r' cm', low)
    if m:
        c, a = float(m.group(1)), float(m.group(2))
        if a >= c: return None
        b = math.sqrt(c * c - a * a)
        if re.search(r'altitude[\w ]*hypotenuse', low): v = a * b / c; return v, f'Other side = √({g(c)}² − {g(a)}²) = {g(b)}; altitude to hypotenuse = {g(a)}×{g(b)} ÷ {g(c)} = {g(v)} cm.'
        if re.search(r'radius of the (?:inscribed|in)circle|inradius|radius of the incircle', low): v = (a + b - c) / 2; return v, f'Other side = {g(b)}; inradius = (a + b − c)/2 = ({g(a)} + {g(b)} − {g(c)})/2 = {g(v)} cm.'
        if re.search(r'circumradius|radius of the circumscribed|circumcircle', low): return c / 2, f'The hypotenuse is a diameter of the circumcircle, so R = {g(c)}/2 = {g(c / 2)} cm.'
        if re.search(r'what is the area|find the area', low): v = a * b / 2; return v, f'Other side = {g(b)}; area = ½ × {g(a)} × {g(b)} = {g(v)} sq cm.'
        if re.search(r'(?:length of the )?other side|third side|remaining side', low): return b, f'Other side = √({g(c)}² − {g(a)}²) = {g(b)} cm.'
        return None
    m = re.search(r'chord (?:ab )?of length ' + N + r' cm is (?:drawn )?at a distance of ' + N + r' cm from the cent(?:er|re)', low) or re.search(r'chord (?:ab )?of length ' + N + r' cm is at a distance ' + N + r' cm from', low)
    if m and re.search(r'(?:what|find)[\w ]*radius', low) and not re.search(r'tangent|concentric|another', low):
        L, d = float(m.group(1)), float(m.group(2)); v = math.hypot(L / 2, d)
        return v, f'The perpendicular from the centre bisects the chord: r = √({g(L / 2)}² + {g(d)}²) = {g(v)} cm.'
    m = re.search(r'chord of length ' + N + r' cm is drawn in a circle of radius ' + N + r' cm\. (?:what|find) (?:is )?the (?:perpendicular )?distance of the chord from the cent(?:er|re)', low)
    if m:
        L, r = float(m.group(1)), float(m.group(2))
        if L / 2 >= r: return None
        v = math.sqrt(r * r - L * L / 4); return v, f'Distance = √(r² − (chord/2)²) = √({g(r)}² − {g(L / 2)}²) = {g(v)} cm.'
    m = re.search(r'area of an equilateral triangle is ' + N + r'\s*√\s*3 (?:sq cm|cm²|cm\^2|square cm)\. what is the (?:length of )?its (altitude|side|height|perimeter)', low)
    if m:
        k, w = float(m.group(1)), m.group(2); s = 2 * math.sqrt(k)
        v = {'side': s, 'perimeter': 3 * s}.get(w, math.sqrt(3) / 2 * s)
        return v, f'(√3/4)a² = {g(k)}√3 gives a = {g(s)} cm; ' + ('altitude = (√3/2)a' if w in ('altitude', 'height') else w) + f' = {g(v)} cm.'
    m = re.search(r'regular hexagon is inscribed in a circle of radius ' + N + r' cm\. (?:what is|find) the (area of the hexagon|distance between two opposite vertices|perimeter|side)', low)
    if m:
        r, w = float(m.group(1)), m.group(2)
        v = {'area of the hexagon': 3 * math.sqrt(3) / 2 * r * r, 'distance between two opposite vertices': 2 * r, 'perimeter': 6 * r, 'side': r}[w]
        return v, f'A regular hexagon in a circle has side = radius = {g(r)} cm (six equilateral triangles); {w} = {g(v)}.'
    m = re.search(r'radius of a circle is ' + N + r' cm, what is its (circumference|area)', low)
    if m:
        r = float(m.group(1)); v = 2 * pi * r if m.group(1 + 1) == 'circumference' else pi * r * r
        return v, (f'Circumference = 2πr = 2 × π × {g(r)} = {g(v)} cm.' if m.group(2) == 'circumference' else f'Area = πr² = {g(v)} sq cm.')
    m = re.search(r'area of (?:a |the )?sector of a circle (?:with|of) radius ' + N + r' cm and (?:a )?central angle (?:of )?' + N + r' degrees', low)
    if m:
        r, th = float(m.group(1)), float(m.group(2)); v = th / 360 * pi * r * r
        return v, f'Sector area = (θ/360) × πr² = ({g(th)}/360) × π × {g(r)}² = {g(v)} sq cm.'
    m = re.search(r'sphere is inscribed in a cube of side ' + N + r' cm\. what is the volume of the space inside the cube but outside the sphere', low)
    if m:
        a = float(m.group(1)); v = a ** 3 - PI * a ** 3 / 6
        return v, f'Sphere radius = {g(a / 2)}; cube {g(a ** 3)} − sphere (4/3)π({g(a / 2)})³ = {g(a ** 3)} − {g(PI * a ** 3 / 6)} = {g(v)} cubic cm.'
    m = re.search(r'cone has (?:a )?height (?:of )?' + N + r' cm and (?:a )?slant height (?:of )?' + N + r' cm', low)
    if m:
        h, l = float(m.group(1)), float(m.group(2))
        if l <= h: return None
        r = math.sqrt(l * l - h * h)
        if re.search(r'sphere is inscribed', low) and 'radius of the sphere' in low: v = r * h / (r + l); return v, f'Base radius = √({g(l)}² − {g(h)}²) = {g(r)}; inscribed sphere radius = rh/(r + l) = {g(r)}×{g(h)}/({g(r)}+{g(l)}) = {g(v)} cm.'
        if re.search(r'what is its volume|find (?:its|the) volume', low): v = PI * r * r * h / 3; return v, f'Base radius = {g(r)}; volume = (1/3)πr²h = (1/3)π × {g(r)}² × {g(h)} = {g(v)} cm³.'
        return None
    m = re.search(r'cone has a base radius of ' + N + r' cm and a slant height of ' + N + r' cm\. if it is melted (?:to form|into) a cylinder of the same radius, what is the height of the cylinder', low)
    if m:
        r, l = float(m.group(1)), float(m.group(2))
        if l <= r: return None
        h = math.sqrt(l * l - r * r); v = h / 3
        return v, f'Cone height = √({g(l)}² − {g(r)}²) = {g(h)}. Equal volumes with equal radius: cylinder height = cone height ÷ 3 = {g(v)} cm.'
    m = re.search(r'cylinder has a height of ' + N + r' (?:units|cm) and a base radius of ' + N + r' (?:units|cm)\.', low)
    if m:
        h, r = float(m.group(1)), float(m.group(2))
        if re.search(r'melted into a cone with the same (?:base )?radius, what is the height of the cone', low): return 3 * h, f'Equal volumes, same radius: cone height = 3 × cylinder height = {g(3 * h)}.'
        if re.search(r'what is (?:its|the) volume', low) and 'cone' not in low: v = PI * r * r * h; return v, f'Volume = πr²h = π × {g(r)}² × {g(h)} = {g(v)}.'
        if re.search(r'curved surface area', low) and 'cone' not in low: v = 2 * PI * r * h; return v, f'Curved surface area = 2πrh = {g(v)}.'
        return None
    m = re.search(r'internal bisector of angle a divides (?:the )?(?:opposite )?side bc in the ratio ' + N + ':' + N + r'\. if ab = ' + N + r' cm, what is the length of ac', low)
    if m:
        a, b, ab = map(float, m.groups()); v = ab * b / a
        return v, f'Angle bisector theorem: AB/AC = BD/DC = {g(a)}:{g(b)}, so AC = {g(ab)} × {g(b)}/{g(a)} = {g(v)} cm.'
    m = re.search(r'right triangle with legs of length ' + N + r' units and ' + N + r' units is inscribed in a circle\. what is the (diameter|radius)', low)
    if m:
        c = math.hypot(float(m.group(1)), float(m.group(2))); v = c if m.group(3) == 'diameter' else c / 2
        return v, f'The hypotenuse √({m.group(1)}² + {m.group(2)}²) = {g(c)} is the diameter; {m.group(3)} = {g(v)} units.'
    return None


UNIT = r'\b(?:sq\.?|square|cubic|cu\.?)?\s*(?:cm|units?|m|mm)\b(?:²|³|\^2|\^3)?|cm²|cm³|sq\.?\s*units|square units|degrees|°'


def val(o):
    s = re.sub(UNIT, '', o, flags=re.I).strip()
    try: return oval(s)
    except Exception: return None


if __name__ == '__main__':
    qs = json.load(open(sys.argv[1], encoding='utf-8')); qs = qs['questions'] if isinstance(qs, dict) else qs
    out = {}
    for i, q in enumerate(qs):
        if q.get('retired'): continue
        try: r = solve(q['question'])
        except Exception: r = None
        if not r: out[i] = {'status': 'unparsed'}; continue
        v, e = r
        vs = [val(o) for o in q['options']]
        hits = [k for k, x in enumerate(vs) if x is not None and abs(x - v) <= max(0.003 * abs(v), 0.006)]
        st = 'ok' if hits == [q['answer_index']] else ('fix' if len(hits) == 1 else ('ambiguous' if hits else 'wrong'))
        out[i] = {'status': st, 'value': g(v), 'hit': hits[0] if len(hits) == 1 else None, 'explanation': e}
    json.dump(out, sys.stdout, ensure_ascii=False)
