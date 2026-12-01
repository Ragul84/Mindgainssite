#!/usr/bin/env python3
"""SEO parity for the /pyq/ pages: compares every PYQ page at a base git ref with the working tree.
Usage: python3 scripts/audit/verify_pyq_parity.py [baseRef] [--root DIR | --live https://mindgains.ai]
Checks per page: title, meta description, canonical, og/twitter meta, every JSON-LD block (exact), question count,
each question's text / options / correct-option set / answer text, every h1-h4 text, every internal link target,
and that every visible text string of the old page still appears in the new page. Sitemap PYQ URLs must be kept.
Pages may ADD text, links or sections; they may not lose any."""
import sys, re, subprocess, json, os, urllib.request
from html.parser import HTMLParser

VOID = {'area','base','br','col','embed','hr','img','input','link','meta','source','track','wbr'}
class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.stack=[]; s.title=''; s.meta={}; s.canon=None; s.ld=[]; s.links=set()
        s.heads=[]; s.qs=[]; s.cur=None; s.texts=[]; s.in_ld=False; s.ldbuf=''; s.skip=0; s.hbuf=None; s.opt=None; s.ex=None; s.q_h3=None
    def handle_starttag(s,t,a):
        a=dict(a); cls=(a.get('class') or '').split()
        if t=='meta' and (a.get('name') or a.get('property')): s.meta[a.get('name') or a.get('property')]=a.get('content')
        if t=='link' and a.get('rel')=='canonical': s.canon=a.get('href')
        if t=='a' and a.get('href'): s.links.add(a['href'].split('#')[0] or '#')
        if t=='script':
            s.skip+=1
            if a.get('type')=='application/ld+json': s.in_ld=True; s.ldbuf=''
        if t in ('style','svg'): s.skip+=1
        if t in VOID: return
        s.stack.append((t,cls))
        if t=='article' and 'pq' in cls: s.cur={'h3':'','opts':[],'c':[],'ex':''}; s.qs.append(s.cur)
        if t in ('h1','h2','h3','h4'): s.hbuf=[t,'']
        if s.cur is not None and t=='button': s.opt=''; (s.cur['c'].append(len(s.cur['opts'])) if a.get('data-c') else None)
        if s.cur is not None and t=='div' and 'ex' in cls: s.ex=len(s.stack)
    def handle_endtag(s,t):
        if t=='script':
            s.skip-=1
            if s.in_ld: s.ld.append(json.dumps(json.loads(s.ldbuf),sort_keys=True)); s.in_ld=False
        if t in ('style','svg'): s.skip-=1
        if t in VOID: return
        while s.stack:
            x,_=s.stack.pop()
            if x==t: break
        if t in ('h1','h2','h3','h4') and s.hbuf:
            txt=norm(s.hbuf[1]); s.heads.append(s.hbuf[0]+':'+txt)
            if t=='h3' and s.cur is not None and not s.cur['h3']: s.cur['h3']=txt
            s.hbuf=None
        if t=='button' and s.opt is not None: s.cur['opts'].append(norm(s.opt)); s.opt=None
        if s.ex is not None and len(s.stack)<s.ex: s.ex=None
        if t=='article': s.cur=None
    def handle_data(s,d):
        if s.in_ld: s.ldbuf+=d; return
        if s.skip: return
        if any(t=='title' for t,_ in s.stack): s.title+=d
        if s.hbuf is not None: s.hbuf[1]+=d
        if s.opt is not None: s.opt+=d
        if s.ex is not None and s.cur is not None: s.cur['ex']+=d
        if d.strip() and any(t=='body' for t,_ in s.stack): s.texts.append(norm(d))
def norm(x): return re.sub(r'\s+',' ',x).strip()
def parse(h): p=P(); p.feed(h); return p

def main():
    args=sys.argv[1:]; base=args[0] if args and not args[0].startswith('--') else 'HEAD'
    root='.'; live=None
    if '--root' in args: root=args[args.index('--root')+1]
    if '--live' in args: live=args[args.index('--live')+1].rstrip('/')
    files=subprocess.run(['git','ls-tree','-r','--name-only',base,'pyq/'],capture_output=True,text=True,check=True).stdout.split()
    files=[f for f in files if f.endswith('index.html')]
    fails=[]; tot_b=tot_a=0
    for f in files:
        b=parse(subprocess.run(['git','show',f'{base}:{f}'],capture_output=True,text=True,check=True).stdout)
        if live:
            url=live+'/'+f[:-len('index.html')]
            try: html=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'mg-parity'}),timeout=30).read().decode()
            except Exception as e: fails.append(f'{f}: fetch {e}'); continue
        else: html=open(os.path.join(root,f),encoding='utf-8').read()
        a=parse(html); tot_b+=len(b.qs); tot_a+=len(a.qs)
        def chk(cond,msg):
            if not cond: fails.append(f'{f}: {msg}')
        chk(norm(b.title)==norm(a.title),'title')
        for k,v in b.meta.items(): chk(a.meta.get(k)==v,f'meta {k}')
        chk(b.canon==a.canon,'canonical')
        chk(sorted(b.ld)==sorted(a.ld),'json-ld')
        chk(len(b.qs)==len(a.qs),f'question count {len(b.qs)} -> {len(a.qs)}')
        for i,(x,y) in enumerate(zip(b.qs,a.qs)):
            chk(x['h3']==y['h3'],f'q{i} text'); chk(x['opts']==y['opts'],f'q{i} options'); chk(x['c']==y['c'],f'q{i} correct set')
            chk(norm(x['ex']) in norm(y['ex']),f'q{i} answer text')
        missing_h=[h for h in b.heads if h not in a.heads]; chk(not missing_h,f'headings lost {missing_h[:3]}')
        missing_l=b.links-a.links; chk(not missing_l,f'links lost {sorted(missing_l)[:5]}')
        at=' '.join(a.texts); lost=[t for t in b.texts if t not in at]; chk(not lost,f'text lost {lost[:3]}')
    if not live:
        sb=set(re.findall(r'<loc>([^<]*/pyq/[^<]*)</loc>',subprocess.run(['git','show',f'{base}:sitemap.xml'],capture_output=True,text=True).stdout))
        sa=set(re.findall(r'<loc>([^<]*/pyq/[^<]*)</loc>',open(os.path.join(root,'sitemap.xml')).read()))
        if sb-sa: fails.append(f'sitemap lost {sorted(sb-sa)[:5]}')
        print(f'sitemap PYQ urls: {len(sb)} -> {len(sa)} (added {sorted(sa-sb)})')
    print(f'pages checked: {len(files)}; questions {tot_b} -> {tot_a}')
    if fails: print('FAIL'); print('\n'.join(fails[:60])); sys.exit(1)
    print('PASS: no PYQ page lost a question, option, answer, heading, link, meta, canonical, JSON-LD block or text string')
main()
