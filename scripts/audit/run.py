"""Offline inventory and review queue. Run from any directory with Python 3."""
from math_checks import check
import unicodedata
from difflib import SequenceMatcher
import sys
import csv
import hashlib
import json
import re
import subprocess
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
SITE = 'https://mindgains.ai'
BANK_FILTER = next((arg[7:] for arg in sys.argv if arg.startswith('--bank=')),None)
BASELINE = OUT/'baseline.json'
CORRECTIONS = OUT/'corrections.json'
if BANK_FILTER:
    selected = (ROOT/BANK_FILTER).resolve()
    if not selected.is_file() or selected.parent.parent.parent != ROOT/'assets/quiz-data':
        sys.exit('Expected --bank=assets/quiz-data/EXAM/SUBJECT/TOPIC.json')
    if '--record-baseline' in sys.argv: sys.exit('Baseline requires a full scan')
    OUT=OUT/'incremental'
    OUT.mkdir(exist_ok=True)
stats = Counter()
issues = Counter()
seen = {}
neighbors = {}
ids = set()
final_option = re.compile(r'(?:the (?:correct )?answer is|correct (?:answer|option)\s*[:=])\s*(?:option\s+)?[\[(]?([A-D])[\])]?[.!]?\s*$',re.I)

critical = Counter()
official = {}
for source_row in json.loads((ROOT/'scripts/data/pyq.json').read_bytes()):
    if source_row.get('src') not in ('key','ticked'): continue
    options = source_row.get('opts',[])
    accepted = {options[i].strip().casefold() for i in source_row.get('acc',[source_row.get('a')]) if type(i) is int and 0<=i<len(options)}
    ref = (source_row['q'].strip().casefold(),tuple(sorted(o.strip().casefold() for o in options)))
    official.setdefault(ref,set()).update(accepted)

reasoning = re.compile(r"\b(?:hmm[,.:]|let me (?:recheck|recalculate|re-examine|think|verify|redo)|on second thought|as an AI language model|none of the options match|wait[:,] (?:\d|let me)|conventionally[, ]+the answer)", re.I)
def writer(handle, fields):
    out = csv.writer(handle)
    out.writerow(fields.split('|'))
    return out

def audit_record(row, options, key, stem, explanation, exam, subject, topic, source, uid, pyq=False):
    stats['pyq_rows' if pyq else 'practice_rows'] += 1
    findings = []
    def flag(issue, evidence, severity):
        findings.append((issue,evidence,severity))
    if uid in ids:
        flag('INVALID','Duplicate record identifier','P1')
    ids.add(uid)
    if pyq and row.get('src') not in ('key','ticked','mg'):
        flag('SOURCE_UNVERIFIED','Missing or unknown PYQ provenance','P1')
    if pyq and (type(row.get('year')) is not int or type(row.get('n')) is not int or row['n']<1):
        flag('INVALID','Malformed paper year or question number','P1')
    text=' '.join([stem,explanation]+[str(o) for o in (options or [])])
    if re.search(r'<(?:script|div|span|br|p|img)\b[^>]*>',text,re.I):
        flag('NEEDS_REVIEW','Embedded HTML in plain-text fields','P2')
    if re.search(r'\\(?:frac|sqrt|begin|end)\b',text):
        flag('NEEDS_REVIEW','Check math typesetting in plain-text player','P2')
    if re.search(r'(?:Ã.|Â·|à®|à¯)',text):
        flag('NEEDS_REVIEW','Possible UTF-8 decoding artifact','P1')
    if not pyq and explanation.strip().endswith((' =',' because',' therefore',' hence')):
        flag('NEEDS_REVIEW','Explanation ends mid-calculation or clause','P2')
    if not stem.strip() or not isinstance(options,list) or len(options)<2 or any(not str(o).strip() for o in options):
        flag('INVALID','Empty stem or options','P1')
    options = options if isinstance(options,list) else []
    valid = type(key) is int and 0 <= key < len(options)
    if not valid or any(type(i) is not int or not 0 <= i < len(options) for i in row.get('acc',[])):
        flag('INVALID','Answer index outside options','P0')
    normalized = [' '.join(str(x).casefold().split()) for x in options]
    if len(set(normalized)) != len(options):
        flag('AMBIGUOUS','Identical normalized option text','P1')
    if valid and not pyq:
        trusted=official.get((stem.strip().casefold(),tuple(sorted(o.strip().casefold() for o in options))))
        if trusted:
            stats['exact_official_snapshot_matches']+=1
            if options[key].strip().casefold() not in trusted:
                flag('NEEDS_REVIEW','Selected option differs from exact official snapshot match','P0')

        result = check(stem,options,key)
        if result:
            stats['math_'+result[0].lower()] += 1
            if result[0]=='MISMATCH':
                flag('NEEDS_REVIEW','Exact arithmetic expects '+result[1],'P0')
    if not pyq and not explanation.strip():
        flag('NEEDS_REVIEW','Missing explanation','P2')
    match = reasoning.search(explanation)
    if match:
        flag('NEEDS_REVIEW','Reasoning marker: '+match[0],'P1')
    if '\ufffd' in str(row):
        flag('NEEDS_REVIEW','Unicode replacement character','P1')
    signature = hashlib.sha256(json.dumps([' '.join(stem.casefold().split()),sorted(normalized)],ensure_ascii=False).encode()).digest()
    final=final_option.search(explanation)
    if valid and final and ord(final[1].upper())-ord('A')!=key:
        flag('NEEDS_REVIEW','Explicit concluding option label contradicts key','P0')
    # Limit pair comparisons to matching options and a common initial word sequence.
    words=re.findall(r'\w+',unicodedata.normalize('NFKC',stem).casefold())
    if len(words)>=10:
        bucket=(subject,tuple(sorted(normalized)),tuple(words[:3]))
        compact=' '.join(words)
        history=neighbors.setdefault(bucket,[])
        if signature not in seen:
            for other,other_uid in history[-4:]:
                if compact!=other and abs(len(compact)-len(other))<=15 and SequenceMatcher(None,compact,other,autojunk=False).ratio()>=.95:
                    flag('DUPLICATE_CANDIDATE','Near-identical wording and same choices as '+other_uid,'P2')
                    break
        if len(history)==4: history.pop(0)
        history.append((compact,uid))
    if signature in seen:
        flag('DUPLICATE_CANDIDATE','Same stem and options as '+seen[signature],'P2')
    else:
        seen[signature]=uid
    if topic=='simple-interest' and re.search(r'\b(compound interest|compounded|EMI|instalments?|installments?)\b',stem,re.I):
        flag('NEEDS_REVIEW','Primary topic candidate: compound interest or repayments','P1')
    answer = options[key] if valid else ''
    for category, evidence, severity in findings:
        issues[evidence.split(':')[0] if category=='NEEDS_REVIEW' else category]+=1
        if severity in ("P0","P1") and not row.get("retired"):
            fingerprint = json.dumps([source,row,category,evidence],sort_keys=True,ensure_ascii=False)
            critical[hashlib.sha256(fingerprint.encode()).hexdigest()]+=1
        errors.writerow([uid,subject,topic,exam,source,category,answer,'',evidence,'candidate' if category!='INVALID' else 'high',severity,'open'])
    status = findings[0][0] if findings else 'SOURCE_UNVERIFIED'
    if findings or not pyq or row.get('src')!='key':
        queue.writerow([uid,source,status,' | '.join(f[1] for f in findings) or 'Independent factual verification pending',json.dumps(row,ensure_ascii=False)])
        stats['queued_rows']+=1

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.meta={}
        self.links=[]
        self.title=''
        self.canonical=''
        self.in_title=False
        self.schema=None
        self.schemas=[]
        self.lang=''
        self.alternates={}
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='html': self.lang=a.get('lang','')
        if tag=='link' and a.get('hreflang'): self.alternates[a['hreflang']]=a.get('href','')
        if tag=='meta':
            self.meta[a.get('name',a.get('property','')).lower()]=a.get('content','')
        if tag=='link' and a.get('rel')=='canonical':
            self.canonical=a.get('href','')
        if tag=='a' and a.get('href'):
            self.links.append(a['href'])
        if tag=='title': self.in_title=True
        if tag=='script' and a.get('type')=='application/ld+json': self.schema=''
    def handle_data(self,data):
        if self.in_title: self.title+=data
        if self.schema is not None: self.schema+=data
    def handle_endtag(self,tag):
        if tag=='title': self.in_title=False
        if tag=='script' and self.schema is not None:
            try:
                json.loads(self.schema)
                self.schemas.append('parsed')
            except ValueError: self.schemas.append('invalid')
            self.schema=None

def seo():
    observation=json.loads((Path(__file__).parent/'live-observations.json').read_bytes())
    urls=[n.text for n in ET.parse(ROOT/'sitemap.xml').iterfind('.//{*}loc')]
    stats['sitemap_entries']=len(urls)
    listed=set(urls)
    paths=subprocess.check_output(['git','ls-files','-z','*.html'],cwd=ROOT).decode().split('\0')
    pages={}
    for path in filter(None,paths):
        if path.startswith(('art/','scripts/','.')) or path=='home-legacy.html': continue
        raw=(ROOT/path).read_bytes()
        url=SITE+'/'+path.removesuffix('index.html') if path.split('/')[-1]=='index.html' else SITE+'/'+path
        page=Page()
        page.feed(raw.decode('utf8'))
        pages[url]=page
        stats['largest_html_bytes']=max(stats['largest_html_bytes'],len(raw))
    inbox=Counter()
    graph={}
    for url,p in pages.items():
        graph[url]={urlsplit(urljoin(url,h))._replace(query='',fragment='').geturl() for h in p.links if h and not h.startswith(('#','javascript:','mailto:','tel:'))}
        inbox.update(graph[url]-{url})
    depth={SITE+'/':0}
    frontier=list(depth)
    for parent in frontier:
        for child in graph.get(parent,set()):
            if child in pages and child not in depth:
                depth[child]=depth[parent]+1
                frontier.append(child)
    titles=Counter(p.title for u,p in pages.items() if p.canonical in ('',u))
    with (OUT/'SEO_AUDIT.csv').open('w',newline='',encoding='utf8') as handle:
        report=writer(handle,'URL|HTTP status|Indexability (HTML only)|Canonical URL|Title|Meta description|Sitemap inclusion|Outgoing internal links|JSON-LD syntax|Issues|Severity|Resolution status|HTML language|Incoming static pages|Click depth')
        for url,p in pages.items():
            links=graph[url]
            internal=[h for h in links if urlsplit(h).netloc=='mindgains.ai']
            missing=[h for h in internal if h not in pages and not (ROOT/unquote(urlsplit(h).path).lstrip('/')).exists()]
            noindex='noindex' in p.meta.get('robots','').lower()
            findings=[]
            if url in listed and (noindex or p.canonical!=url): findings.append('Sitemap canonical/indexability mismatch')
            if not noindex and (not p.canonical or not p.title or not p.meta.get('description')): findings.append('Missing metadata')
            if url in listed and (not p.lang or not p.meta.get('og:title') or not p.meta.get('og:description')): findings.append('Missing language or Open Graph metadata')
            for alternate in p.alternates.values():
                if alternate in pages and alternate!=url and url not in pages[alternate].alternates.values():
                    findings.append('Check reciprocal language alternate')
            if not noindex and titles[p.title]>1: findings.append('Repeated title')
            if 'invalid' in p.schemas: findings.append('Invalid JSON-LD')
            if url in listed and not inbox[url] and url!=SITE+'/': findings.append('No incoming static anchor')
            if missing: findings.append('Check runtime routes: '+' '.join(sorted(missing)))
            report.writerow([url,(str(observation['final_status'])+' on '+observation['date']) if url==observation['final_url'] else '','noindex' if noindex else 'no HTML noindex',p.canonical,p.title,p.meta.get('description',''),url in listed,len(internal),','.join(p.schemas),'; '.join(findings),'P1' if findings and 'Sitemap' in findings[0] else 'P2' if findings else '', 'review' if findings else 'scanned',p.lang,inbox[url],depth.get(url,'')])
            if url in listed and (noindex or p.canonical!=url):
                critical['sitemap canonical mismatch '+url]+=1
        for url in sorted(listed-pages.keys()):
            if url==SITE+'/teach/' and '"/teach/*"' in (ROOT/'wrangler.jsonc').read_text():
                report.writerow([url,'','Worker route','','','',True,'','','Worker handles /teach/; live status untested','','runtime route','','',''])
            else:
                report.writerow([url,'','unknown','','','',True,'','','No tracked HTML at exact URL; check routing','P1','review','','',''])
    stats['static_html_pages']=len(pages)
    stats['sitemap_without_exact_static_html']=len(listed-pages.keys())

if __name__=='__main__':
    with (OUT/'CONTENT_ERRORS.csv').open('w',newline='',encoding='utf8') as eh,(OUT/'MANUAL_REVIEW_QUEUE.csv').open('w',newline='',encoding='utf8') as qh:
        errors=writer(eh,'Question ID|Subject|Topic|Examination|Source|Issue|Original answer|Proposed answer|Verification evidence|Confidence|Severity|Resolution status')
        queue=writer(qh,'Question ID|Source|Status|Evidence|Original record')
        for file in sorted((ROOT/'assets/quiz-data').glob('*/*/*.json')):
            if BANK_FILTER and file!=selected: continue
            bank=json.loads(file.read_bytes())
            stats['practice_banks']+=1
            exam,subject=file.parts[-3:-1]
            src=file.relative_to(ROOT).as_posix()
            for i,r in enumerate(bank['questions'],1):
                audit_record(r,r.get('options'),r.get('answer_index'),r.get('question') or '',r.get('explanation') or '',exam,subject,file.stem,src,f'{exam}/{subject}/{file.stem}#{i}')
        for r in ([] if BANK_FILTER else json.loads((ROOT/'scripts/data/pyq.json').read_bytes())):
            uid='/'.join(map(str,[r['exam'],r['year'],r['slug'],r['n']]))
            audit_record(r,r['opts'],r['a'],r['q'],'',r['exam'],r['paper'],r['slug'],'scripts/data/pyq.json:'+r.get('src',''),uid,True)
        if not BANK_FILTER:
            pack_file='worker/rank-mock-pack.json'
            for subject,rows in json.loads((ROOT/pack_file).read_bytes()).items():
                for r in rows:
                    audit_record(r,r.get('o'),r.get('a'),r.get('q') or '',r.get('e') or '','rank mock',subject,subject,pack_file,'rank-mock/'+r['h'])
                    stats['practice_rows']-=1
                    stats['rank_mock_rows']+=1
        for c in json.loads(CORRECTIONS.read_bytes()):
            if BANK_FILTER and ROOT/c['bank']!=selected: continue
            old,new=c['original'],c['updated']
            exam,subject,topic = Path(c['bank']).with_suffix('').parts[-3:]
            errors.writerow([f"{exam}/{subject}/{topic}#{c['ordinal']}",subject,topic,exam,c['bank'],'Incorrect key or option',old['options'][old['answer_index']],new['options'][new['answer_index']],new['explanation'],'high','P0','fixed locally'])
    if not BANK_FILTER: seo()
    (OUT/'summary.json').write_text(json.dumps({'coverage':stats,'findings':issues},indent=2,sort_keys=True)+'\n')

    baseline = BASELINE
    if '--record-baseline' in sys.argv:
        baseline.write_text(json.dumps(critical,indent=2,sort_keys=True)+'\n')
    else:
        regressions = critical-Counter(json.loads(baseline.read_bytes()))
        if regressions:
            sys.exit(f'{sum(regressions.values())} new high-priority findings. Inspect CONTENT_ERRORS.csv.')
