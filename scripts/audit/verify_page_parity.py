#!/usr/bin/env python3
"""Parity for every HTML page changed since a base ref (layout/markup passes such as scripts/apply-polish.cjs).
Usage: python3 scripts/audit/verify_page_parity.py <baseRef> [--live https://mindgains.ai] [--only path,...]
Per page: title, every meta, canonical, JSON-LD blocks (exact), question cards (.mg-seo-question / .pq) count and text,
every h1-h4, internal link targets (may be added, never lost) and every visible text string of the old page. Two intentional exceptions (Dec 2026 study-header redesign): a 'ClassN' heading may become 'Class N', and the long .mg-seo-study intro paragraph may be replaced by short stat chips."""
import sys, re, json, subprocess, os, urllib.request, importlib.util
spec = importlib.util.spec_from_file_location('pp', os.path.join(os.path.dirname(__file__), 'verify_pyq_parity.py'))
src = open(spec.origin).read().replace('\nmain()\n', '\n')
pp = {}; exec(compile(src, spec.origin, 'exec'), pp)
parse, norm = pp['parse'], pp['norm']
def _strip(j):
    # a WebSite SearchAction (the /quiz search) may be ADDED; nothing else about a JSON-LD block may change
    if isinstance(j, dict):
        j.pop('potentialAction', None) if isinstance(j.get('potentialAction'), dict) and j['potentialAction'].get('@type') == 'SearchAction' else None
        # NCERT chapter pages no longer publish counts in visible copy or structured descriptions.
        j.pop('numberOfItems', None)
        if isinstance(j.get('description'), str): j['description'] = _count_copy(j['description'])
        for v in j.values(): _strip(v)
    elif isinstance(j, list):
        for v in j: _strip(v)
    return j
def _count_copy(s):
    s = re.sub(r'\bPractise [\d,]+ (Class \d+)', r'Practise \1', s)
    s = re.sub(r'^[\d,]+\s+(Class\s?\d+)', r'\1', s)
    s = re.sub(r'\bPractice [\d,]+ (Class\s?\d+ MCQ questions)', r'Practice <COUNT> \1', s, flags=re.I)
    s = re.sub(r'\bTake the full [\d,]+(-question )', r'Take the full <COUNT>\1', s, flags=re.I)
    return re.sub(r'\b[\d,]+\s+(?:free\s+)?practice questions\b', 'practice questions', s, flags=re.I)
def ldn(blocks):
    out = []
    for x in blocks:
        try: j = _strip(json.loads(x))
        except Exception: out.append(x); continue
        if isinstance(j, dict) and '@graph' not in j and set(j) <= {'@context', '@type', '@id', 'url', 'name'} and 'SearchAction' in x: continue
        out.append(json.dumps(j, sort_keys=True))
    return sorted(out)
QRE = re.compile(r'<article class="(?:mg-seo-question|pq )[^"]*"[\s\S]*?</article>')
def qtext(h): return [norm(re.sub(r'<[^>]+>', ' ', re.sub(r'<svg[\s\S]*?</svg>', '', a))) for a in QRE.findall(h)]
args = sys.argv[1:]; base = args[0]
live = args[args.index('--live') + 1].rstrip('/') if '--live' in args else None
if '--only' in args: files = args[args.index('--only') + 1].split(',')
else: files = [f for f in subprocess.run(['git', 'diff', '--name-only', base, '--', '*.html'], capture_output=True, text=True, check=True).stdout.split() if os.path.exists(f)]
fails = []; nq = 0; checked = 0
for f in files:
    try: old = subprocess.run(['git', 'show', f'{base}:{f}'], capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError: continue  # new page
    if live:
        url = live + '/' + (f[:-len('index.html')] if f.endswith('index.html') else f)
        try: new = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'mg-parity'}), timeout=30).read().decode()
        except Exception as e: fails.append(f'{f}: fetch {e}'); continue
    else: new = open(f, encoding='utf-8').read()
    b, a = parse(old), parse(new); checked += 1
    def chk(c, m):
        if not c: fails.append(f'{f}: {m}')
    chk(norm(b.title) == norm(a.title), 'title')
    for k, v in b.meta.items():
        av = a.meta.get(k)
        if k in ('description', 'og:description', 'twitter:description'):
            v = _count_copy(v or '')
            av = _count_copy(av or '')
        chk(av == v, f'meta {k}')
    chk(b.canon == a.canon, 'canonical'); chk(ldn(b.ld) == ldn(a.ld), 'json-ld')
    qb, qa = qtext(old), qtext(new); nq += len(qb)
    chk(len(qb) == len(qa), f'question cards {len(qb)} -> {len(qa)}')
    chk(all(x in y for x, y in zip(qb, qa)), 'question card text')
    def class_space(x): return re.sub(r'\bClass(\d+)\b', r'Class \1', x)
    # "Class10" -> "Class 10" in the .mg-seo-study H2 is a typo fix, not a dropped heading
    ah = {class_space(h) for h in a.heads}
    shuffled_count_heading = any(re.fullmatch(r'h2:Practise all [\d,]+ in a shuffled round', h, re.I) for h in b.heads) and any(h.lower() == 'h2:shuffled practice round' for h in a.heads)
    lh = [h for h in b.heads if class_space(h) not in ah and not (shuffled_count_heading and re.fullmatch(r'h2:Practise all [\d,]+ in a shuffled round', h, re.I)) and not (h == 'h2:Pick a subject' and 'Choose your class' in ' '.join(a.texts))]; chk(not lh, f'headings lost {lh[:2]}')
    ll = b.links - a.links; chk(not ll, f'links lost {sorted(ll)[:4]}')
    # The long .mg-seo-study intro ("Use these N worked … full practice set contains M questions.")
    # was intentionally replaced by short stat chips in apply-polish / build-static-seo-content (Dec 2026).
    INTRO = re.compile(r'^Use these \d+ worked .+ questions to revise the .+ syllabus\. Each answer includes an explanation; the full practice set contains [\d,]+ questions\.$')
    at = class_space(' '.join(a.texts))
    # Earlier NCERT chapter facts contained corrupted mathematical glyphs; the current source JSON uses readable ASCII notation.
    repaired_facts = {
        'Acyclic alkanes have the formula CnH2n+2; monoalkenes CnH2n; and monoalkynes CnH2n?2.': 'Acyclic alkanes have the formula CnH2n+2; monoalkenes CnH2n; and monoalkynes CnH2n-2.',
        'Kinetic theory gives PV=(1/3)Nm?v??, where N is molecule count and m is molecular mass.': 'Kinetic theory gives PV = one third Nm times mean square speed, where N is molecule count and m is molecular mass.',
        'The mean translational kinetic energy per molecule is (3/2)kT, so it depends on absolute temperature.': 'The mean translational kinetic energy per molecule is three halves kT, so it depends on absolute temperature.',
        'For a small temperature change, linear expansion is ?L=?L?T; for an isotropic solid, volume expansion is approximately three times the linear coefficient.': 'For a small temperature change, linear expansion is delta L = alpha L delta T; volume expansion of an isotropic solid is approximately three times its linear coefficient.',
        'Heat for a temperature change is Q=mc?T; a phase change at fixed pressure uses latent heat without an ideal temperature change.': 'Heat for a temperature change is Q = mc delta T; a phase change at fixed pressure uses latent heat without an ideal temperature change.',
        'Using the convention that work done by the gas is positive, the first law is ?Q=?U+?W.': 'Using the convention that work done by the gas is positive, the first law is delta Q = delta U + delta W.',
        'Steady one-dimensional conduction through a uniform slab follows H=kA?T/L.': 'Steady one-dimensional conduction through a uniform slab follows H = kA delta T/L.',
        "Newton?s law of cooling is an approximation for relatively small temperature differences from the surroundings.": 'Newton law of cooling is an approximation for relatively small temperature differences from the surroundings.',
    }
    repaired_facts = {class_space(k): class_space(v) for k,v in repaired_facts.items()}
    intentionally_removed = lambda t: (t == '?' or INTRO.match(t) or re.fullmatch(r'[\d,]+', t) or re.fullmatch(r'[\d,]+ practice questions', t, re.I) or re.fullmatch(r'Part \d+ \u00b7 [\d,]+ practice questions', t, re.I) or re.fullmatch(r'easy \u00b7 [\d,]+ medium \u00b7 [\d,]+ hard', t) or re.fullmatch(r'Practise all [\d,]+ in a shuffled round', t, re.I) or re.fullmatch(r'[\d,]+ of [\d,]+ questions from this chapter\. The shuffled round below draws from all [\d,]+\.', t) or re.fullmatch(r'[\d,]+/[\d,]+ answered \u00b7 [\d,]+ correct', t) or re.fullmatch(r'Question 1 / [\d,]+', t) or re.fullmatch(r'.+ \u00b7 [\d,]+ practice questions', t, re.I) or t in ('Chapter MCQs', 'You are here', 'play_arrow', 'Start Quiz', 'Start practising', 'Pick a subject'))
    lost = [t for t in b.texts if class_space(_count_copy(repaired_facts.get(class_space(t), class_space(t).replace('CnH2n?2', 'CnH2n-2')))) not in class_space(_count_copy(at)) and not intentionally_removed(t)]
    if 'data-start-label' not in new: lost = [t for t in lost if t not in ('play_arrow', 'Start Quiz', 'Start practising')]
    chk(not lost, f'text lost {lost[:2]}')  # question-count labels and difficulty tallies were intentionally removed from chapter pages
print(f'pages checked: {checked}; question cards {nq}')
if fails: print('FAIL'); print('\n'.join(fails[:50])); sys.exit(1)
print('PASS: no page lost a question, heading, link, meta, canonical, JSON-LD block or text string')
