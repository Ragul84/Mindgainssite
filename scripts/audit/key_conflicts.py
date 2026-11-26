"""Compare keys across copies, respecting shuffled options and official multi-answer sets."""
import csv
import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path

out=Path(__file__).resolve().parent
root=out.parents[1]
def normalize(text):
    return ' '.join(str(text).casefold().split())
def records():
    for file in sorted((root/'assets/quiz-data').glob('*/*/*.json')):
        for i,q in enumerate(json.loads(file.read_bytes())['questions'],1):
            if not q.get('retired'):
                yield file.relative_to(root).as_posix(),i,q['question'],q['options'],[q['answer_index']]
    for q in json.loads((root/'scripts/data/pyq.json').read_bytes()):
        yield 'scripts/data/pyq.json:'+q['src'],'/'.join(str(q[k]) for k in ['exam','year','slug','n']),q['q'],q['opts'],q.get('acc',[q['a']])
    for subject,rows in json.loads((root/'worker/rank-mock-pack.json').read_bytes()).items():
        for q in rows:
            yield 'worker/rank-mock-pack.json',subject+'/'+q['h'],q['q'],q['o'],[q['a']]
def prepared():
    for source,locator,stem,options,keys in records():
        if not keys or any(type(i) is not int or not 0<=i<len(options) for i in keys): continue
        normalized=list(map(normalize,options))
        if len(set(normalized))!=len(normalized): continue
        serialized=json.dumps([normalize(stem),sorted(normalized)],ensure_ascii=False)
        fingerprint=hashlib.sha256(serialized.encode()).hexdigest()
        yield fingerprint,{normalized[i] for i in keys},(source,locator,stem,options,keys)

agreed={}
conflicts=set()
for fingerprint,answers,_ in prepared():
    if fingerprint in agreed:
        agreed[fingerprint].intersection_update(answers)
        if not agreed[fingerprint]: conflicts.add(fingerprint)
    else: agreed[fingerprint]=answers
members=defaultdict(list)
holds={}
with (out/'CONFLICTING_KEYS.csv').open('w',newline='',encoding='utf8') as handle:
    writer=csv.writer(handle)
    writer.writerow(['Normalized group','Source','Record locator','Question','Original option order','Accepted answers','Disposition'])
    for fingerprint,answers,(source,locator,stem,options,keys) in prepared():
        if fingerprint in conflicts:
            if source.startswith('assets/quiz-data/'):
                clean=lambda value:' '.join(str(value).split())
                holds[(clean(stem),tuple(sorted(clean(o) for o in options)))]=True
            members[fingerprint].append(tuple(sorted(answers)))
            writer.writerow([fingerprint,source,locator,stem,json.dumps(options,ensure_ascii=False),json.dumps([options[i] for i in keys],ensure_ascii=False),'NEEDS_REVIEW: compare wording, option references and original source'])
# Version the groups and their incompatible answer variants, independent of order.
snapshot={key:sorted(set(variants)) for key,variants in sorted(members.items())}
evidence=json.dumps(snapshot,ensure_ascii=False,sort_keys=True,indent=2)+'\n'
baseline=out/'conflicting-key-baseline.json'
if '--record-baseline' in sys.argv:
    baseline.write_text(evidence,encoding='utf8')
else:
    accepted=json.loads(baseline.read_bytes())
    for group,variants in json.loads(evidence).items():
        if group not in accepted or any(v not in accepted[group] for v in variants):
            sys.exit('New conflicting answer variants. Review CONFLICTING_KEYS.csv.')
print(f'{len(conflicts)} conflicting groups, {sum(map(len,members.values()))} record occurrences')

hold_file=root/'worker/practice-holds.json'
hold_data=json.dumps(sorted(holds),ensure_ascii=False,separators=(',',':'))+'\n'
if '--record-baseline' in sys.argv: hold_file.write_bytes(hold_data.encode())
elif hold_file.read_bytes().decode().strip()!=hold_data.strip(): sys.exit('Publication hold inventory differs; review before refreshing.')
