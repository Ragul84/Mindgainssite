"""Apply decisions for the given sets and push the text changes into built pages.
Usage: python scripts/quiz-review/fix_and_sync.py <set> [<set>...]"""
import json, sys, os, subprocess, tempfile
os.chdir(os.path.join(os.path.dirname(__file__), '..', '..'))
sets = sys.argv[1:]
load = lambda: {s: (lambda d: d['questions'] if isinstance(d, dict) else d)(json.load(open(f'assets/quiz-data/{s}.json', encoding='utf-8'))) for s in sets}
tmp = tempfile.mkdtemp(); b, a = os.path.join(tmp, 'b.json'), os.path.join(tmp, 'a.json')
json.dump(load(), open(b, 'w', encoding='utf-8'), ensure_ascii=False)
subprocess.run([sys.executable, 'scripts/quiz-review/apply.py'], check=True, stdout=subprocess.DEVNULL)
json.dump(load(), open(a, 'w', encoding='utf-8'), ensure_ascii=False)
subprocess.run([sys.executable, 'scripts/quiz-review/sync_html.py', b, a, *sets], check=True)
