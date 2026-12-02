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
        for v in j.values(): _strip(v)
    elif isinstance(j, list):
        for v in j: _strip(v)
    return j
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
    for k, v in b.meta.items(): chk(a.meta.get(k) == v, f'meta {k}')
    chk(b.canon == a.canon, 'canonical'); chk(ldn(b.ld) == ldn(a.ld), 'json-ld')
    qb, qa = qtext(old), qtext(new); nq += len(qb)
    chk(len(qb) == len(qa), f'question cards {len(qb)} -> {len(qa)}')
    chk(all(x in y for x, y in zip(qb, qa)), 'question card text')
    def class_space(x): return re.sub(r'\bClass(\d+)\b', r'Class \1', x)
    # "Class10" -> "Class 10" in the .mg-seo-study H2 is a typo fix, not a dropped heading
    ah = {class_space(h) for h in a.heads}
    lh = [h for h in b.heads if class_space(h) not in ah]; chk(not lh, f'headings lost {lh[:2]}')
    ll = b.links - a.links; chk(not ll, f'links lost {sorted(ll)[:4]}')
    # The long .mg-seo-study intro ("Use these N worked … full practice set contains M questions.")
    # was intentionally replaced by short stat chips in apply-polish / build-static-seo-content (Dec 2026).
    INTRO = re.compile(r'^Use these \d+ worked .+ questions to revise the .+ syllabus\. Each answer includes an explanation; the full practice set contains [\d,]+ questions\.$')
    at = class_space(' '.join(a.texts)); lost = [t for t in b.texts if class_space(t) not in at and t != '?' and not INTRO.match(t)]; chk(not lost, f'text lost {lost[:2]}')  # a lone '?' was the broken ' \u00b7 ' separator between guide links; apply-polish.cjs now writes it correctly
print(f'pages checked: {checked}; question cards {nq}')
if fails: print('FAIL'); print('\n'.join(fails[:50])); sys.exit(1)
print('PASS: no page lost a question, heading, link, meta, canonical, JSON-LD block or text string')
