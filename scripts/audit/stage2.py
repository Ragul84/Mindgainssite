"""Reproduce stage-two decisions against the immutable starting snapshot."""
import csv
import io
import json
import re
import subprocess
import sys
import tarfile
from collections import Counter,defaultdict
from pathlib import Path
from stage2_math import evaluate

OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[1]
BASE='8679eb9a'
APPLY='--apply' in sys.argv
def historical(path):
    return subprocess.check_output(['git','show',BASE+':'+path],cwd=ROOT)
def report(name,rows,fields):
    output=io.StringIO(newline='')
    writer=csv.DictWriter(output,fieldnames=fields)
    writer.writeheader()
    writer.writerows(rows)
    (OUT/name).write_bytes(output.getvalue().encode())
def encode(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
def update(path,data):
    if path.exists() and path.read_bytes()==data:return
    if not APPLY:raise SystemExit('Expected release artifact differs: '+str(path))
    path.write_bytes(data)
def records(path):
    return list(csv.DictReader(io.StringIO(historical('scripts/audit/'+path).decode())))
leads=records('CONTENT_ERRORS.csv')
conflicts=records('CONFLICTING_KEYS.csv')
by_id={(r['Source'],int(r['Record locator'])):r for r in conflicts}
markers={r['Question ID']:r['Verification evidence'] for r in leads if r['Verification evidence'].startswith('Reasoning marker:')}
topics={r['Question ID'] for r in leads if r['Verification evidence'].startswith('Primary topic candidate:')}
polity='upsc/polity/constitution-features#318'
reports=defaultdict(list)
coverage=defaultdict(Counter)
variants=defaultdict(list)
holds=set()
ledger=[]
mapped={'percentage':'Percentage','simple-interest':'Simple Interest','profit-loss':'Profit and Loss','ratio-proportion':'Ratio and Proportion','time-work':'Time and Work','time-distance':'Speed, Time and Distance','hcf-lcm':'HCF and LCM','algebra':'Algebra','geometry':'Mensuration','number-system':'Number Systems'}
def evidence_class(text,marker,result):
    if result and result[1]=='incorrect key': return 'Incorrect calculation or key'
    if re.search(r"(?:none of the options match|not (?:an|among the) option|no (?:valid|correct) option|doesn.t match (?:any|the) option)",text,re.I):
        return 'Contradictory explanation'
    if re.search(r'\b(?:let me (?:redo|recalculate|recheck|think)|hmm[,.:]|wait[:,]\s*(?:let me|\d))',text,re.I):
        return 'Genuine unfinished AI reasoning'
    return 'Requires manual verification'
def interest_class(stem):
    s=stem.casefold()
    if 'emi' in s:return 'Installment repayment',['Compound Interest']
    if 'repay' in s:return 'Installment repayment',['Compound Interest']
    if 'simple interest' in s and 'compound interest' in s:
        return 'Simple and Compound Interest',['Simple Interest','Compound Interest']
    return 'Compound Interest',['Simple Interest']
def hold(q):
    holds.add((' '.join(q['question'].split()),tuple(sorted(' '.join(str(x).split()) for x in q['options']))))

archive=subprocess.Popen(['git','archive','--format=tar',BASE,'assets/quiz-data'],cwd=ROOT,stdout=subprocess.PIPE)
with tarfile.open(fileobj=archive.stdout,mode='r|') as tar:
    for member in tar:
        if not member.isfile() or not member.name.endswith('.json'):continue
        file=member.name
        bank=json.load(tar.extractfile(member))
        underlying=ROOT/file
        before=encode(bank)
        tag=file.removeprefix('assets/quiz-data/').removesuffix('.json')
        for i,q in enumerate(bank['questions'],1):
            uid=f'{tag}#{i}'
            stem=q['question']; opts=q['options']; key=q['answer_index']
            if q.get('retired'):continue
            calc=evaluate(stem,opts,key)
            confirmed=False
            updates={}
            method=''
            if calc:
                topic,status,idx,explanation,expected=calc
                cov=coverage[topic];cov['detected']+=1
                if status!='detected only':
                    cov['parsed']+=1
                    if status in ('verified','incorrect key'):
                        confirmed=True
                        cov['unique mathematical answer']+=1
                        cov[status]+=1
                        method='Exact calculation: '+expected
                        if status=='incorrect key' or uid in markers or (file,i) in by_id:
                            if explanation:
                                updates.update(answer_index=idx,explanation=explanation)
                            elif status=='incorrect key':
                                hold(q)
                                confirmed=False
                    else:
                        cov['unresolved options']+=1
                        hold(q)
                    reports['math'].append(dict(id=uid,topic=topic,status=status,expected=expected,original_index=key,verified_index=idx))
            if (file,i) in by_id:
                group=by_id[file,i]
                # IUPAC defines ionization as generation of ions. Only accept the exact textbook term.
                if stem=="What is the term for the process by which an atom gains or loses electrons to form ions?" and opts.count('Ionization')==1:
                    updates.update(answer_index=opts.index('Ionization'),explanation='An atom becomes an ion when its electron count changes. The formation of ions is called ionization.')
                    method='IUPAC Gold Book I03183: https://goldbook.iupac.org/terms/view/I03183'
                    confirmed=True
                variants[group['Normalized group']].append((uid,q,confirmed,method,tuple(opts),key))
            if uid in markers:
                cls=evidence_class(q.get('explanation',''),markers[uid],calc)
                resolved=confirmed and bool(updates.get('explanation'))
                if not resolved:hold(q)
                reports['reasoning'].append(dict(id=uid,classification=cls,disposition='rewritten and verified' if resolved else 'withheld',evidence=method or markers[uid],original=q['explanation'],replacement=updates.get('explanation','')))
            if uid==polity:hold(q)
            primary=None; related=[]
            if uid in topics:primary,related=interest_class(stem)
            elif calc and calc[1]!='detected only' and tag.split('/')[-1] in mapped and mapped[tag.split('/')[-1]]!=calc[0]:
                primary=calc[0]
            if primary:
                updates.update(primary_topic=primary,related_topics=related)
                reports['classification'].append(dict(id=uid,primary=primary,related=' | '.join(related),evidence='Original interest candidate' if uid in topics else 'Whole-stem formula match',stem=stem))
            if updates:
                delta={k:v for k,v in updates.items() if q.get(k)!=v}
                if delta:
                    ledger.append(dict(bank=file,ordinal=i,original=q,updated=delta,method=method or 'Topic classification'))
                    bank['questions'][i-1]={**q,**delta}
        after=encode(bank)
        if after!=before:
            if encode(json.loads(underlying.read_bytes())) not in (before,after):raise SystemExit('Unexpected local edits in '+file)
            update(underlying,after)
if archive.wait():raise SystemExit('Unable to read reference snapshot')
for group,rows in variants.items():
    resolved=all(item[2] for item in rows)
    same_order=len({item[4] for item in rows})==1
    for uid,q,confirmed,method,options,key in rows:
        if not resolved:hold(q)
        reports['conflicts'].append(dict(group=group,id=uid,status='source or arithmetic verified' if resolved else 'withheld',
            evidence=method or ('Same option order; incompatible stored keys' if same_order else 'Different option orders; accepted text still differs after alignment'),
            origin='Incorrect original key' if resolved else 'Duplicate bank occurrence; upstream cause unverified'))
update(OUT/'stage2-ledger.json',encode(ledger))
update(ROOT/'worker/stage2-holds.json',encode(sorted(holds)))
for name,rows in reports.items():
    if rows:report('STAGE2_'+name.upper()+'.csv',rows,list(rows[0]))
result={'baseline':BASE,'reasoning':dict(Counter(r['disposition'] for r in reports['reasoning'])),
        'reasoning_classifications':dict(Counter(r['classification'] for r in reports['reasoning'])),
        'conflict_records':dict(Counter(r['status'] for r in reports['conflicts'])),
        'conflict_groups':dict(Counter(next(r['status'] for r in reports['conflicts'] if r['group']==g) for g in variants)),
        'original_interest_candidates':len(topics),'classified':len(reports['classification']),
        'scoped_hold_signatures':len(holds),'changed_records':len(ledger),'math':coverage}
(OUT/'stage2-summary.json').write_text(json.dumps(result,indent=2,sort_keys=True)+'\n',encoding='utf8')
print(json.dumps({k:v for k,v in result.items() if k!='math'}))
