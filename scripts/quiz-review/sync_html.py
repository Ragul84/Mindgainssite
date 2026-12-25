"""Push quiz-review changes into already-built pages, one question block at a time.
Usage: python scripts/quiz-review/sync_html.py <before.json> <after.json> <set> [<set>...]
For each sample question shown on a page (<article class="mg-seo-question"> and its JSON-LD Question),
matched by the old question text: retired -> block removed; otherwise question, options, answer line and
explanation text are rewritten inside that block only."""
import json, sys, os, html, re, glob
os.chdir(os.path.join(os.path.dirname(__file__), '..', '..'))
before, after, sets = sys.argv[1], sys.argv[2], sys.argv[3:]
B = json.load(open(before, encoding='utf-8')); A = json.load(open(after, encoding='utf-8'))
E = lambda v: html.escape(v, quote=False)
J = lambda v: json.dumps(v, ensure_ascii=False)[1:-1]
ans = lambda q: q['options'][q['answer_index']]
changes = {}
for s in sets:
    for x, y in zip(B[s], A[s]):
        if x == y: continue
        changes.setdefault(s, []).append((x, y))
def text_of(h): return html.unescape(re.sub(r'<[^>]+>', '', h)).strip()
pages = 0; stats = {'removed': 0, 'edited': 0}
for f in glob.glob('**/index.html', recursive=True):
    if f.startswith(('node_modules', '.git', 'assets', 'scripts')): continue
    t = open(f, encoding='utf-8').read()
    m = re.search(r'data-quiz-src="/assets/quiz-data/([^"]+)\.json"', t)
    if not m or m.group(1) not in changes: continue
    o = t
    for x, y in changes[m.group(1)]:
        def art(mm):
            a = mm.group(0); h3 = re.search(r'<h3>(.*?)</h3>', a, re.S)
            if not h3 or re.sub(r'^\d+\.\s*', '', text_of(h3.group(1))) != x['question'].strip(): return a
            if y.get('retired'): stats['removed'] += 1; return ''
            for enc in (E, html.escape, lambda v: E(v).replace("'", '&#39;')):
                if enc(x['question']) in a: a = a.replace(enc(x['question']), enc(y['question']), 1); break
            ol = re.search(r'<ol[^>]*>.*?</ol>', a, re.S)
            if ol and x['options'] != y['options']:
                head = re.match(r'<ol[^>]*>', ol.group(0)).group(0)
                a = a.replace(ol.group(0), head + ''.join(f'<li>{E(q)}</li>' for q in y['options']) + '</ol>', 1)
            a = a.replace(f'<strong>Answer:</strong> {E(ans(x))}</p>', f'<strong>Answer:</strong> {E(ans(y))}</p>', 1)
            if x.get('explanation') != y.get('explanation') and x.get('explanation'):
                xm = re.search(r'(<div class="mg-x.*)', a, re.S)
                if xm:
                    body = xm.group(1)
                    ex_old = next((enc(x['explanation']) for enc in (E, lambda v: E(v).replace("'", '&#39;')) if enc(x['explanation']) in body), None)
                    if ex_old: a = a.replace(body, body.replace(ex_old, E(y['explanation']).replace("'", '&#39;')), 1)
                    elif False: a = a.replace(body, body.replace(E(x['explanation']), E(y['explanation'])), 1)
                    else:  # explanation was split into steps by the renderer: replace the body with one paragraph
                        a = re.sub(r'(<div class="mg-x)[^"]*("[^>]*>)(<div class="mg-x-head">.*?</div>).*(</div></article>\s*)$', lambda z: z.group(1) + ' mg-x-single' + (' mg-x-ta' if 'mg-x-ta' in a else '') + z.group(2) + z.group(3) + f'<p class="mg-x-solo">{E(y["explanation"])}</p>' + z.group(4), a, count=1, flags=re.S)
            stats['edited'] += 1; return a
        t = re.sub(r'<article class="mg-seo-question">.*?</article>\s*', art, t, flags=re.S)
        # JSON-LD Question object
        old = '{"@type":"Question","name":"' + J(x['question']) + '","acceptedAnswer":{"@type":"Answer","text":"' + J(ans(x)) + '"}}'
        if old in t:
            if y.get('retired'):
                t = t.replace(old + ',', '', 1) if old + ',' in t else t.replace(',' + old, '', 1).replace(old, '', 1)
            else:
                t = t.replace(old, '{"@type":"Question","name":"' + J(y['question']) + '","acceptedAnswer":{"@type":"Answer","text":"' + J(ans(y)) + '"}}', 1)
    if t != o:
        # renumber the sample questions of each list and refresh the "N solved" count
        for sec in re.findall(r'<div class="mg-seo-questions">.*?(?=<div class="mg-seo-questions">|</section>)', t, re.S):
            k = iter(range(1, 10**6))
            t = t.replace(sec, re.sub(r'<h3>\d+\.', lambda _: f'<h3>{next(k)}.', sec))
        n = len(re.findall(r'<article class="mg-seo-question">', t))
        t = re.sub(r'<b>\d+</b> solved', f'<b>{n}</b> solved', t)
        open(f, 'w', encoding='utf-8', newline='').write(t); pages += 1
print(stats, pages, 'pages updated')
