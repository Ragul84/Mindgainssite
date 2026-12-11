// Builds /pyq/ (hub), /pyq/tnpsc/<year>/<paper>/ and /pyq/upsc/<year>/[csat/] from scripts/data/pyq.json.
// pyq.json comes from mindwhite's verified PYQ layer (official keys): node scripts/import-pyq.cjs <export.json>
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const Q = require('./data/pyq.json');
const tpl = fs.readFileSync(path.join(ROOT, 'tnpsc/tamil/thirukkural/index.html'), 'utf8');
const HEADER = tpl.slice(tpl.indexOf('<header class="hh">'), tpl.indexOf('</header>') + 9);
const FOOTER = tpl.slice(tpl.indexOf('<footer class="mg-foot">'), tpl.indexOf('</footer>') + 9);
const HEADSTY = tpl.slice(tpl.indexOf('<link rel="preconnect"'), tpl.indexOf('</head>'))
  .replace(/<!-- MG_LEARNING_SCHEMA_START -->[\s\S]*?<!-- MG_LEARNING_SCHEMA_END -->/g, '')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '').replace(/<link rel="canonical"[^>]*>/g, '').replace(/<link rel="stylesheet" href="\/assets\/mg-polish\.css[^"]*">\n?/g, '');
const BENTO = tpl.slice(tpl.indexOf('<section class="ibento"'), tpl.indexOf('</section>', tpl.indexOf('<section class="ibento"')) + 10);
const SITE = 'https://mindgains.ai';
const POLISH_V = require('crypto').createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets/mg-polish.css'))).digest('hex').slice(0, 8);
const LIQ_V = require('crypto').createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets/mg-liquid.js'))).digest('hex').slice(0, 8);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const L = 'ABCDE';
const CSS = `<style>
/* PYQ v3 (Dec 2026): calm, white, lots of air. One small hero card (the app's liquid glow on top), plain headings, hairline lists
   instead of boxed cards, one column on phones, two at most on desktop. Layout only: every question, option, answer, heading,
   link and schema block is the same text as before (scripts/audit/verify_pyq_parity.py checks it). */
body.inner-v2{background:#fff!important}
body.inner-v2 main.pyqm{width:min(1040px,calc(100% - 40px))!important}
.py{display:flex;flex-direction:column;--depth:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(15,23,42,.04),0 8px 24px -8px rgba(15,23,42,.10),0 24px 48px -24px rgba(0,128,120,.12);--depth-up:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(15,23,42,.05),0 12px 28px -8px rgba(15,23,42,.13),0 30px 56px -24px rgba(0,128,120,.18);--edge:1px solid rgba(15,23,42,.06);--raise:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(15,23,42,.05),0 6px 14px -6px rgba(15,23,42,.12);--raise-up:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(15,23,42,.06),0 10px 20px -8px rgba(15,23,42,.16),0 18px 32px -20px rgba(0,128,120,.2);--t:#00d4c7;--td:#0a6f68;--ink:#0d1b2a;--mu:#5b6b7c;--ln:#e8eef2;--soft:#f6f9fa;--hh:60px;
  color:var(--ink);font:400 16px/1.65 Inter,"Noto Sans Tamil","Nirmala UI",Latha,system-ui,sans-serif;padding-bottom:24px}
.py .ic{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.py .vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.py a{color:inherit}
.py :focus-visible{outline:3px solid #2563eb!important;outline-offset:3px!important;border-radius:8px}
/* the long study-guidance paragraph reads better after the lists than between the hero and the first action */
.py>.search-intent-guide{order:3}.py>.ibento{order:4}
/* hero: one small card, the liquid band on top */
body.inner-v2 .py .pyh{position:relative;display:block!important;width:auto!important;max-width:none!important;margin:20px 0 0!important;padding:56px 24px 28px!important;border:var(--edge)!important;border-radius:20px!important;background:#fff!important;box-shadow:var(--depth)!important;overflow:hidden}
.py .pyh>*:not(.mg-liquid){position:relative;z-index:1}
.py .pyh .eyebrow-chip,body.inner-v2 .py .pyh .eyebrow-chip{display:block;padding:0!important;border:0!important;border-radius:0!important;background:none!important;color:var(--td)!important;overflow:visible;white-space:normal;font:700 12px/1.2 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase}
.py .pyh .eyebrow-chip .ic{display:none}
body.inner-v2 .py .pyh h1{margin:12px 0 0!important;max-width:24ch;font:600 clamp(24px,6.2vw,36px)/1.2 "Inter Tight",Inter,sans-serif!important;letter-spacing:-.022em!important;color:var(--ink)!important;-webkit-text-fill-color:var(--ink)!important}
body.inner-v2 .py .pyh>p{margin:14px 0 0!important;max-width:58ch;color:var(--mu)!important;font-size:15.5px!important;line-height:1.65!important}
.py .meta{display:flex;flex-wrap:wrap;gap:2px 20px;margin:18px 0 0;color:var(--mu);font:500 14px/1.6 Inter,sans-serif}
.py .meta .st,.py .meta .tag{display:inline;padding:0;border:0;background:none;min-height:0;font:inherit;color:inherit}
.py .meta .st b{display:inline;margin-right:5px;font:600 14px/1.6 Inter,sans-serif;color:var(--ink)}
.py .meta .tag .ic{display:none}
.py .cta{display:flex;flex-wrap:wrap;align-items:center;gap:14px 24px;margin:26px 0 0}
.py .btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;font:600 15px/1 Inter,sans-serif;text-decoration:none!important;cursor:pointer;transition:background .15s,color .15s}
.py .btn .ic{width:16px;height:16px}
.py .btn-p{min-height:48px;padding:0 24px;border-radius:14px;border:0;background:linear-gradient(180deg,#1de0d4,var(--t));color:#032f2c!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 1px 2px rgba(0,110,104,.28),0 8px 18px -6px rgba(0,190,178,.5);transition:transform .15s ease,box-shadow .15s ease}
.py .btn-p:hover{transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 1px 2px rgba(0,110,104,.3),0 12px 24px -6px rgba(0,190,178,.55)}
.py .btn-p:active{transform:translateY(1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 1px 2px rgba(0,110,104,.3),0 3px 8px -4px rgba(0,190,178,.5)}
.py .btn-s{min-height:44px;padding:0;border:0;background:none;color:var(--td)!important}
.py .btn-s:hover span{text-decoration:underline;text-underline-offset:4px}
.py .btn-s .ic{display:none}
/* sections */
.py .sec{margin:56px 0 0;scroll-margin-top:calc(var(--hh) + 24px)}
body.inner-v2 .py h2{display:block;margin:0!important;font:600 clamp(22px,5.4vw,28px)/1.25 "Inter Tight",Inter,sans-serif!important;letter-spacing:-.018em;color:var(--ink)!important}
body.inner-v2 .py h2 .ico{display:none}
.py .sec-n{margin:8px 0 0;color:var(--mu);font:400 15px/1.6 Inter,sans-serif}
.py .sec>h2+*:not(.sec-n),.py .sec>.sec-n+*{margin-top:24px}
.py .inav{display:flex;gap:6px 22px;flex-wrap:wrap;margin:28px 0 0;padding:0 0 14px;border-bottom:1px solid var(--ln)}
.py .inav a{display:inline-flex;align-items:center;min-height:32px;font:500 14.5px Inter,sans-serif;color:var(--mu);text-decoration:none}
.py .inav a .ic{display:none}.py .inav a:hover{color:var(--td)}
/* lists of years / papers: plain rows with hairlines */
.py .yr{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:0;padding:0}
.py .yr a{display:flex;align-items:center;gap:14px;min-height:60px;padding:13px 18px;border:var(--edge);border-radius:14px;background:#fff;box-shadow:var(--raise);color:var(--ink);text-decoration:none;transition:transform .18s ease,box-shadow .18s ease}
.py .yr a:hover{transform:translateY(-2px);box-shadow:var(--raise-up)}.py .yr a:active{transform:translateY(1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(15,23,42,.06)}
.py .yr a>b{flex:none;min-width:3.4em;font:600 18px/1.3 "Inter Tight",Inter,sans-serif;letter-spacing:-.01em}
.py .yr a>small{flex:1;min-width:0;color:var(--mu);font:400 14px/1.45 Inter,sans-serif;text-align:right}
.py .yr a:hover>b{color:var(--td)}
.py .yr.big a>b,.py .yr.chips a>b{font-size:17px}
.py .yr.big a .pi{display:grid;place-items:center;width:36px;height:36px;flex:none;border-radius:10px;background:#e8f8f6;color:var(--td)}
.py .yr.big a .tx{flex:1;min-width:0}.py .yr.big a .tx b{display:block;font:600 16.5px/1.35 Inter,sans-serif}.py .yr.big a .tx small{display:block;margin-top:2px;color:var(--mu);font:400 14px/1.45 Inter,sans-serif}
.py .yr.big a .go{width:18px;height:18px;color:#9aabbb;transition:transform .15s,color .15s}.py .yr.big a:hover .go{color:var(--td);transform:translateX(3px)}

.py .more{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:14px 0 0;padding:0;border:0;background:none;color:var(--td);font:600 14.5px Inter,sans-serif;cursor:pointer}
.py .more:hover{text-decoration:underline;text-underline-offset:4px}
.py .fold>*:nth-child(n+7){display:none}
/* hub: two exam entries */
.py .exams{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;margin:40px 0 0}
.py .exam{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:28px 24px;border-radius:20px;border:var(--edge);background:#fff;box-shadow:var(--depth);transition:transform .2s ease,box-shadow .2s ease}
.py .exam:hover{transform:translateY(-3px);box-shadow:var(--depth-up)}.py .exam:active{transform:translateY(-1px)}
.py .exam .ei{display:none}
.py .exam h3{margin:0!important;font:600 20px/1.3 "Inter Tight",Inter,sans-serif!important;letter-spacing:-.01em}
.py .exam p{margin:0!important;color:var(--mu)!important;font-size:15px!important;line-height:1.6!important}
.py .exam .btn,.py .exam .btn-p{box-shadow:none;width:auto;min-height:44px;margin-top:10px;padding:0;background:none;color:var(--td)!important;border-radius:0}
.py .exam .btn:hover,.py .exam .btn-p:hover,.py .exam .btn-p:active{background:none;box-shadow:none;transform:none}.py .exam .btn:hover span{text-decoration:underline;text-underline-offset:4px}
.py .exam .btn .ic{transition:transform .15s}.py .exam .btn:hover .ic{transform:translateX(3px)}
/* paper page: slim progress + questions */
.py .pwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:28px;margin:40px 0 0}.py .pwrap>*{min-width:0}
.py .pbar{display:flex;flex-direction:column;gap:12px;padding:0 0 20px;border-bottom:1px solid var(--ln)}
.py .pbar .row{display:flex;align-items:center;gap:12px;justify-content:space-between}
.py .pbar .cnt{font:500 14px Inter,sans-serif;color:var(--mu)}
.py .pbar .trk{height:4px;border-radius:99px;background:var(--ln);overflow:hidden}
.py .pbar .pfill{display:block;height:100%;width:0;border-radius:99px;background:var(--t);transition:width .3s}
.py .pbar .rv{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0;border:0;background:none;font:600 14px Inter,sans-serif;color:var(--td);cursor:pointer}
.py .pbar .rv:hover span{text-decoration:underline;text-underline-offset:4px}
.py .pbar .rv .ic{width:16px;height:16px}
.py .jl{font:700 11px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#8494a5}
.py .jump{display:flex;flex-wrap:wrap;gap:4px 18px}
.py .jump a{padding:4px 0;font:500 14px Inter,sans-serif;color:var(--mu);text-decoration:none;white-space:nowrap}
.py .jump a:hover{color:var(--td)}
.py .qlist{display:block;min-width:0}
.py .qg{margin:48px 0 20px;padding:0;font:700 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#8494a5;scroll-margin-top:calc(var(--hh) + 24px)}
.py .qg:first-child{margin-top:0}
body.inner-v2 .py .pq{position:relative;margin:0 0 20px!important;padding:26px 22px!important;border:var(--edge)!important;border-radius:18px!important;background:#fff!important;box-shadow:var(--depth)!important;transition:box-shadow .2s ease;scroll-margin-top:calc(var(--hh) + 20px)}
body.inner-v2 .py .pq:not(.d):hover{box-shadow:var(--depth-up)!important}
.py .pq .qt{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0 0 14px}
.py .pq .qt span{padding:0;background:none;font:600 12px/1.4 Inter,sans-serif;color:#8494a5;letter-spacing:.03em}
.py .pq .qt span.yt{color:#8494a5}
.py .pq .qt span.tp{display:inline-flex;align-items:center;padding:6px 12px;border-radius:99px;background:#e8f8f6;color:var(--td);font:700 12px/1 Inter,sans-serif;letter-spacing:.01em}
body.inner-v2 .py .pq h3{display:flex;flex-direction:column;max-width:32em;margin:0!important;font:500 18.5px/1.42 Inter,"Noto Sans Tamil","Nirmala UI",Latha,sans-serif!important;letter-spacing:-.005em!important;color:var(--ink)!important;white-space:pre-line;overflow-wrap:anywhere}
body.inner-v2 .py .pq.ta h3{line-height:1.9!important}
.py .pq .qb{order:1;display:block}.py .pq .qa{order:3;display:block;margin-top:12px;font-weight:600}.py .pq .fb{order:2}
.py .pq .qb.f{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.py .pq .qb[data-f]{font-size:.9em;font-weight:400;line-height:1.55}
.py .pq .passage-source{display:block;margin-bottom:.35em;font-size:.88em;font-weight:600;color:#475569}
.py .pq .qb.bl{white-space:normal}.py .pq .qb.bl.f{display:block;-webkit-line-clamp:unset;max-height:158px;-webkit-mask-image:linear-gradient(#000 calc(100% - 30px),transparent);mask-image:linear-gradient(#000 calc(100% - 30px),transparent)}
.py .pq .ql,.py .pq .ql2,.py .pq .sx,.py .pq .tr{white-space:pre-line}.py .pq .ql{display:inline}.py .pq .it .qn{margin-right:6px;font-size:18.5px;line-height:1}
.py .pq .ql{font-weight:700}
.py .pq .px{display:block;margin-top:.55em;white-space:pre-line;font-weight:400}
.py .pq .match-lists{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px;margin-top:.35em}
.py .pq .match-lists>span:last-child{border-inline-start:1px solid #e2e8f0;padding-inline-start:12px}
.py .pq .match-lists .it{border:0;padding-inline-start:0}
@media(max-width:540px){.py .pq .match-lists{column-gap:8px}.py .pq .match-lists>span:last-child{padding-inline-start:8px}.py .pq .match-lists .it{overflow-wrap:break-word}}
.py .pq .ql2{display:block;margin-top:16px;font-weight:600;font-size:15px;color:var(--ink)}
.py .pq .it{display:block;margin-top:10px;padding:1px 0 1px 12px;border-left:2px solid #cdeeea;font:400 15.5px/1.55 Inter,"Noto Sans Tamil",sans-serif;letter-spacing:0;color:#475569}
.py .pq .ql+.it{margin-top:12px}
.py .pq .it .sl{display:inline;margin-right:3px;color:var(--td);font:600 13.5px/1 Inter,sans-serif;letter-spacing:.01em}
.py .pq .it.ar{padding-inline-start:0;border:0;color:var(--ink)}
.py .pq .it.ar .sl{font:700 1em/1.5 Inter,"Noto Sans Tamil","Nirmala UI",Latha,sans-serif;color:var(--ink)}
.py .pq .gs{display:none}.py .pq .tr{display:block;margin-top:12px;white-space:pre-line;font:400 15px/1.55 Inter,sans-serif;color:#64748b}
.py .pq .fb{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;min-height:36px;margin-top:6px;padding:0;border:0;background:none;color:var(--td);font:600 14.5px Inter,sans-serif;cursor:pointer;white-space:normal}
.py .pq .fb:hover span{text-decoration:underline;text-underline-offset:4px}
.py .pq .fb .ic{width:16px;height:16px;transition:transform .2s}.py .pq .fb[aria-expanded="true"] .ic{transform:rotate(180deg)}
.py .pq mark.kw{background:rgba(0,212,199,.16);color:inherit;padding:0 3px;margin:0 -1px;border-radius:5px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.py .pq h3 .qn{color:var(--td);font-weight:600;margin-right:2px}
.py .pq .o{display:grid;gap:10px;margin:22px 0 0}
.py .pq .o button{display:flex;gap:14px;align-items:flex-start;width:100%;min-height:52px;padding:14px 16px;border-radius:14px;border:var(--edge);background:#fff;box-shadow:var(--raise);color:var(--ink);font:400 16px/1.6 Inter,"Noto Sans Tamil","Nirmala UI",Latha,sans-serif;text-align:left;cursor:pointer;transition:transform .15s ease,box-shadow .15s ease,border-color .15s,background .15s}
.py .pq.ta .o button{line-height:1.8}
.py .pq .o button b{flex:none;width:1.4em;font:600 14px/1.9 Inter,sans-serif;color:#8494a5}
.py .pq .o button span{min-width:0;overflow-wrap:anywhere}
.py .pq .o button>span,.py .pq .mg-x-key{white-space:pre-line}
.py .pq .pc{display:inline-block;min-width:3em;font-variant-numeric:tabular-nums;margin-inline-end:.3em}
.py .pq .option-code{display:inline-grid;grid-template-columns:repeat(4,minmax(2.5em,auto));gap:2px 10px;white-space:normal}
.py .pq .option-code .pc{min-width:0;margin:0;white-space:nowrap}
@media(max-width:540px){
  body.inner-v2 .py .pq h3,body.inner-v2 .py .pq.ta h3{font-size:16px!important;line-height:1.55!important}
  body.inner-v2 .py .pq .it{margin-top:6px;font-size:14px;line-height:1.55}
  .py .pq .it .qn{font-size:16px}
  .py .pq .o{gap:6px;margin-top:14px}
  body.inner-v2 .py .pq .o button,body.inner-v2 .py .pq.ta .o button{font-size:14px;line-height:1.45;min-height:44px;padding:9px 11px;gap:9px;border-radius:10px}
  .py .pq .o button b{font-size:13px;line-height:1.55}
  .py .pq .option-code{grid-template-columns:repeat(2,minmax(2.5em,auto))}
  html body .py .pq .ex.mg-x p.mg-x-key{font-size:14px!important}
}
.py .pq:not(.d) .o button:hover{transform:translateY(-1px);border-color:#8fe3dc;background:#fbfffe;box-shadow:var(--raise-up)}
.py .pq:not(.d) .o button:active{transform:translateY(1px);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(15,23,42,.06)}
.py .pq.d .o button{cursor:default;box-shadow:0 1px 2px rgba(15,23,42,.04)}
.py .pq .o button.ok,.py .qlist.reveal .pq .o button[data-c]{border-color:#00b8ac;background:#eefbf9;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 1px 2px rgba(0,128,120,.12),0 8px 18px -8px rgba(0,184,172,.35)}
.py .pq .o button.ok b,.py .qlist.reveal .pq .o button[data-c] b{color:var(--td)}
.py .pq .o button.no{border-color:#eab3c4;background:#fef6f8;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 1px 2px rgba(180,35,90,.08),0 6px 14px -8px rgba(180,35,90,.25)}
.py .pq .o button.no b{color:#b4235a}
.py .pq .ex{display:none;margin-top:20px}.py .pq.d .ex,.py .qlist.reveal .pq .ex{display:block}
/* mg-explain.css forces every .mg-x open with !important; a practice question keeps its answer key closed until the option is tapped or Show answers is on */
html body .py .qlist:not(.reveal) .pq:not(.d) .ex.mg-x{display:none!important}
html body .py .pq.d .ex.mg-x,html body .py .qlist.reveal .pq .ex.mg-x{display:block!important}
.py .pq.d .ex{animation:pyin .22s ease-out}
@keyframes pyin{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
html body .py .pq .ex.mg-x p.mg-x-key{display:block!important;font-size:16px!important}
.py .pq .fig{display:block;max-width:100%;height:auto;margin:18px 0 0;border-radius:10px;border:1px solid var(--ln);background:#fff}
.py .pq .uo{display:inline-flex;vertical-align:middle;color:#b45309}.py .pq .uo .ic{width:15px;height:15px}
/* notes */
.py .search-intent-guide{margin:28px 0 0;padding:0}.py .search-intent-guide p{margin:0;max-width:62ch;color:var(--mu);font:400 15px/1.7 Inter,sans-serif}
.py .note{margin:40px 0 0;padding:0;max-width:66ch;background:none;font:400 14.5px/1.7 Inter,sans-serif;color:var(--mu)}
.py .note a{color:var(--td);font-weight:600}
.py .gap{display:block;margin:28px 0 0;padding:0;border:0;background:none;max-width:66ch}
.py .gap summary{display:inline-flex;align-items:center;gap:7px;min-height:36px;cursor:pointer;list-style:none;color:#92400e;font:600 14px Inter,sans-serif}
.py .gap summary::-webkit-details-marker{display:none}.py .gap summary .ic{width:15px;height:15px}.py .gap p{margin:6px 0 0;color:var(--mu);font-size:14.5px}
.py .note .ic{width:14px;height:14px;vertical-align:-2px;color:#b45309}
.py .runcta{display:block;margin:64px 0 0;padding:32px 0 0;border:0;border-top:1px solid var(--ln);background:none}
.py .runcta .ri{display:none}
.py .runcta b{display:block;font:600 20px/1.35 "Inter Tight",Inter,sans-serif;color:var(--ink)}.py .runcta div span{display:block;margin-top:8px;max-width:56ch;font:400 15px/1.65 Inter,sans-serif;color:var(--mu)}
/* topic intelligence. The year-wise question-count bars are visual only: kept in the DOM, hidden from view */
.py .tf-years,.py .topic-frequency h4:has(+.tf-years){position:absolute!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important;border:0!important}
.py .topic-frequency{margin:56px 0 0;padding:0;border:0;background:none}
.py .topic-frequency>p{margin:12px 0 0;max-width:66ch;color:var(--mu);font:400 15px/1.7 Inter,sans-serif}
.py .topic-frequency h3{margin:40px 0 0!important;font:600 20px/1.3 "Inter Tight",Inter,sans-serif!important;letter-spacing:-.01em}
.py .topic-frequency h3+p{margin:6px 0 0;color:var(--mu);font-size:15px}
.py .topic-frequency h4{margin:32px 0 8px;font:700 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#8494a5}
.py .tf-years,.py .tf-topics{display:grid;grid-template-columns:minmax(0,1fr);gap:0 56px;padding:0;margin:16px 0 0;list-style:none}
.py .tf-years li,.py .tf-topics li{display:flex;flex-direction:column;gap:6px;padding:16px 0;border:0;border-bottom:1px solid var(--ln);border-radius:0;background:none;font:600 16px Inter,sans-serif}
.py .tf-years li:first-child,.py .tf-topics li:first-child{border-top:1px solid var(--ln)}
.py .tf-years li span{font:400 14px/1.4 Inter,sans-serif;color:var(--mu)}
.py .tf-years li i{display:block;height:4px;border-radius:9px;background:var(--ln);overflow:hidden}.py .tf-years li i::after{content:"";display:block;height:100%;width:var(--w);background:var(--t);border-radius:9px}
.py .tf-topics li a{display:flex;align-items:center;gap:12px;font:600 16px/1.35 Inter,sans-serif;color:var(--ink);text-decoration:none}
.py .tf-topics li a:hover{color:var(--td)}
.py .tf-topics li a .ti{display:grid;place-items:center;width:32px;height:32px;flex:none;border-radius:9px;background:#e8f8f6;color:var(--td)}.py .tf-topics li a .ti .ic{width:17px;height:17px}
.py .tf-topics li span{font:400 14px/1.6 Inter,sans-serif;color:var(--mu)}
.py+.ibento,.py .ibento{margin-top:80px}
@media(min-width:700px){body.inner-v2 main.pyqm{width:min(1040px,calc(100% - 64px))!important}
  .py .yr,.py .tf-years,.py .tf-topics{grid-template-columns:repeat(2,minmax(0,1fr))}.py .yr{gap:14px 20px}.py .tf-years li:nth-child(2),.py .tf-topics li:nth-child(2){border-top:1px solid var(--ln)}
  .py .fold>*:nth-child(n+7){display:flex}.py .fold>*:nth-child(n+9){display:none}
  .py .exams{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}}
@media(min-width:900px){
  body.inner-v2 .py .pyh{padding:76px 56px 44px!important}
  body.inner-v2 .py .pyh h1{font-size:40px!important}
  .py .sec{margin-top:96px}.py .topic-frequency{margin-top:96px}.py .runcta{margin-top:96px}
  body.inner-v2 .py h2{font-size:30px!important}
  .py .note{margin-top:56px}
  .py .pwrap{grid-template-columns:200px minmax(0,720px);gap:72px;align-items:start;margin-top:56px}
  .py .pbar{position:sticky;top:calc(var(--hh) + 24px);padding:0;border:0}
  .py .pbar .row{flex-direction:column;align-items:flex-start;gap:8px}.py .jump{flex-direction:column;gap:2px}
  .py .qg{margin-top:64px}.py .exam{padding:36px 32px}}
@media(max-width:699px){.py .yc>a>small{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important}
  .py .yc>a{justify-content:space-between;min-height:58px}.py .yc>a::after{content:"";flex:none;width:8px;height:8px;margin-right:4px;border-top:2px solid #a9b8c6;border-right:2px solid #a9b8c6;transform:rotate(45deg)}.py .yc>a:hover::after{border-color:var(--td)}}
@media(max-width:600px){.py .sec{margin-top:56px}.py .btn-p{width:100%}.py .cta{gap:6px 24px}
  body.inner-v2 .py .pq{padding:22px 16px!important}.py .pq .o button{padding:13px 14px;gap:12px}}
@media(prefers-reduced-motion:reduce){.py *{transition:none!important;animation:none!important;scroll-behavior:auto!important}.py a,.py button{transform:none!important}}
</style>`;
const JS = `<script>(function(){document.querySelectorAll('.py .yr,.py .tf-topics,.py .tf-years').forEach(function(l){var n=l.children.length;if(n<9)return;l.classList.add('fold');var b=document.createElement('button');b.type='button';b.className='more';b.setAttribute('aria-expanded','false');b.textContent='Show all '+n;b.onclick=function(){var f=l.classList.toggle('fold');b.setAttribute('aria-expanded',f?'false':'true');b.textContent=f?'Show all '+n:'Show fewer'};l.parentNode.insertBefore(b,l.nextSibling)})})();(function(){var L=document.querySelector('.qlist');var bar=document.querySelector('.pbar');var h=document.querySelector('.hh');var py=document.querySelector('.py');if(h&&py)py.style.setProperty('--hh',h.offsetHeight+'px');
var qs=document.querySelectorAll('.pq'),N=qs.length,a=0,c=0,cnt=bar&&bar.querySelector('[data-cnt]'),fill=bar&&bar.querySelector('.pfill');
function upd(){if(cnt)cnt.textContent=a+'/'+N+' answered \\u00b7 '+c+' correct';if(fill)fill.style.width=(N?a/N*100:0)+'%'}
document.querySelectorAll('.pq .qb[data-f]').forEach(function(b){b.classList.add('f');if(b.scrollHeight<=b.clientHeight+2){b.classList.remove('f');return}var x=document.createElement('button');x.type='button';x.className='fb';x.setAttribute('aria-expanded','false');x.innerHTML='<span>Read full question</span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';x.onclick=function(){var f=b.classList.toggle('f');x.setAttribute('aria-expanded',f?'false':'true');x.firstChild.textContent=f?'Read full question':'Show less'};b.parentNode.appendChild(x)});
qs.forEach(function(q){q.querySelectorAll('.o button').forEach(function(b){b.onclick=function(){if(q.classList.contains('d'))return;q.classList.add('d');a++;b.setAttribute('aria-pressed','true');if(b.dataset.c){b.classList.add('ok');c++}else{b.classList.add('no');q.querySelectorAll('[data-c]').forEach(function(x){x.classList.add('ok')})}upd()}})});
var t=document.querySelector('[data-reveal]');if(t&&L)t.onclick=function(){var on=L.classList.toggle('reveal');t.setAttribute('aria-pressed',on?'true':'false');t.querySelector('span').textContent=on?'Hide answers':'Show answers'};upd()})()</script>`;
const ICONS = {
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h7M8 11h5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M7.5 12.5l3 3 6-6.5"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  scale: '<path d="M12 3v18M6 21h12M5 7h14M6 7l-3 7a3.5 3.5 0 0 0 6 0zM18 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
  landmark: '<path d="M3 21h18M4 10h16M12 3l9 6H3zM6 10v8M10 10v8M14 10v8M18 10v8"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  rupee: '<path d="M7 4h10M7 8.5h10M8 4c6 0 6 9 0 9h-1l8 7"/>',
  leaf: '<path d="M5 20c0-9 6-15 15-15 0 9-5 15-14 15"/><path d="M5 20l7-7"/>',
  atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(-60 12 12)"/>',
  lang: '<path d="M3 18l4-12 4 12M4.5 14h5"/><path d="M14 7h7M17.5 5v2c0 4-1.8 8-4.5 9.5M16 11.5c1.2 2.4 3 4 5 5"/>',
  alert: '<path d="M12 4l9.5 16h-19z"/><path d="M12 10v4.5M12 17.5v.3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
};
const I = (id, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"${id === 'play' ? ' style="fill:currentColor;stroke:none"' : ''}>${ICONS[id]}</svg>`;
// '⚠' stays in the text (it was part of the page copy) but is drawn as an SVG icon
const warn = (s) => String(s).replace(/⚠/g, `${I('alert')}<span class="vh">⚠</span>`);
function page({ url, title, desc, crumbs, body, ld = [] }) {
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + u })) };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${SITE + url}" />
<meta property="og:type" content="article" /><meta property="og:site_name" content="MindGains" />
<meta property="og:title" content="${esc(title)}" /><meta property="og:description" content="${esc(desc)}" />
<meta property="og:url" content="${SITE + url}" /><meta property="og:image" content="${SITE}/assets/og-home.png" />
<meta name="twitter:card" content="summary_large_image" />
${HEADSTY}
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@500;600&display=swap">
<script type="application/ld+json">${JSON.stringify(bc)}</script>
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>`).join('\n')}
${CSS}
<link rel="stylesheet" href="/assets/mg-polish.css?v=${POLISH_V}">
</head>
<body class="inner-v2">
${HEADER}
<main class="pyqm"><nav class="crumbs" aria-label="Breadcrumb">${crumbs.map(([n, u], i) => i === crumbs.length - 1 ? `<span>${esc(n)}</span>` : `<a href="${u}">${esc(n)}</a><span>›</span>`).join('')}</nav>
<div class="py">
${body}
${BENTO}
</div>
</main>
${FOOTER}
${JS}
<script defer src="/assets/mg-liquid.js?v=${LIQ_V}"></script>
<script defer src="/assets/pv.js"></script>
<script defer src="/assets/nav-mobile.js"></script>
</body>
</html>
`;
}
// meta strings keep their exact text; a leading number becomes the big stat figure
const stat = (m) => { const x = String(m).match(/^([\d,]+|\d{4}–\d{4})(\s.*)?$/); return x ? `<span class="st"><b>${esc(x[1])}</b>${esc(x[2] || '')}</span>` : `<span class="tag">${I('check')}${esc(m)}</span>`; };
const hero = (chip, h1, p, meta, cta = '', icon = 'book') => `<section class="topic-hero pyh"><div class="mg-liquid" aria-hidden="true"><canvas></canvas></div><div class="eyebrow-chip">${I(icon)}${esc(chip)}</div><h1>${esc(h1)}</h1><p>${p}</p><div class="meta">${meta.map(stat).join('')}</div>${cta ? `<div class="cta">${cta}</div>` : ''}</section>`;
const btn = (href, label, icon = 'play', kind = 'p') => `<a class="btn btn-${kind}" href="${href}">${I(icon)}<span>${esc(label)}</span></a>`;
const sec = (id, icon, h, body, sub = '') => `<section class="sec" id="${id}"><h2><span class="ico">${I(icon)}</span>${h}</h2>${sub ? `<p class="sec-n">${sub}</p>` : ''}${body}</section>`;
const okSet = (q) => q.acc || [q.a];
const TA = /[\u0B80-\u0BFF]/;
const FOCUS = require('./pyq-focus.cjs');
const qcard = (q, i, tag) => {
  const ok = okSet(q), grace = q.acc && q.acc.length === 4;
  const ans = grace ? `${q.exam.toUpperCase()} dropped this question and gave every candidate a grace mark, so all options count.`
    : q.acc && q.src === 'mg' ? `More than one option is correct: ${ok.map((k) => L[k] + '. ' + FOCUS.optionHtml(q.opts[k])).join(' / ')}` : q.acc ? `${q.exam.toUpperCase()} accepted more than one answer: ${ok.map((k) => L[k] + '. ' + FOCUS.optionHtml(q.opts[k])).join(' / ')}`
    : `Answer: ${L[q.a]}. ${FOCUS.optionHtml(q.opts[q.a])}`;
  const ta = TA.test(q.q + q.opts.join(''));
  const chip = FOCUS.topicChip(q);
  return `<article class="pq mg-seo-question${ta ? ' ta' : ''}" id="q-${q.n || i}"${ta ? ' lang="ta"' : ''}><div class="qt" aria-hidden="true">${chip ? `<span class="tp">${esc(chip.label)}</span>` : ''}<span class="yt">${esc(tag)}</span>${q.src === 'mg' ? '<span>Unofficial answer</span>' : ''}</div><h3>${FOCUS.stemHtml(q, `<span class="qn">${q.n || i}.</span> `, q.src === "mg" && q.part ? ` <small class="uo" title="Unofficial answer">${warn('⚠')}</small>` : "").html}</h3>${q.img ? `<img class="fig" src="/pyq/img/${q.img}" alt="Figure for question ${q.n || i}" loading="lazy">` : ""}<div class="o">${q.opts.map((o, k) => `<button type="button"${ok.includes(k) ? ' data-c="1"' : ''}><b>${L[k]}</b><span>${FOCUS.optionHtml(o)}</span></button>`).join('')}</div><div class="ex mg-x" role="status"><div class="mg-x-head">${I('key', 'mg-x-ico')}<span class="mg-x-label">Answer key</span></div><p class="mg-x-key"><b>${ans}</b></p></div></article>`;
};
const out = (rel, html) => { const f = path.join(ROOT, rel, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const runCta = (exam) => `<aside class="runcta"><span class="ri">${I('trophy')}</span><div><b>Turn this paper into a 3-minute race</b><span>Practise verified ${exam.toUpperCase()} questions, review mistakes, and climb the all-India board.</span></div></aside>`;
const quizLd = (name, url, qs) => ({ '@context': 'https://schema.org', '@type': 'Quiz', name, url: SITE + url, inLanguage: 'en-IN', about: name, hasPart: qs.filter((q) => !q.acc).slice(0, 20).map((q) => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: q.opts[q.a] } })) });
const MAIL = ' Spot a mistake? Write to <a href="mailto:contact@mindgains.ai">contact@mindgains.ai</a>.';
function srcNote(qs) {
  const body = qs[0].exam === 'upsc' ? 'UPSC' : 'TNPSC', nul = qs.filter((q) => q.acc).length;
  const mg = qs.filter((q) => q.src === 'mg').length;
  const s = mg ? (mg === qs.length ? 'Unofficial answers: worked out by MindGains, not from an official key.' : mg + ' answers are unofficial (worked out by MindGains, marked ⚠ on the question); the rest are verified answers.') : qs.some((q) => q.src === 'ticked')
    ? `Answers are taken from a candidate's ticked answer booklet and cross-checked by MindGains; ${body} has not published a key for this paper online.`
    : `Answers follow the official ${body} final answer key.`;
  return `<p class="note">${s}${nul ? ` ${nul} question${nul > 1 ? 's were' : ' was'} officially changed in the final key (more than one answer accepted, or a grace mark); those show every accepted option as correct.` : ''}${MAIL}</p>`;
}
const urls = ['/pyq/'];
const HOME = ['Home', '/'], HUB = ['Previous year questions', '/pyq/'];
const pyqTopicIntelligence = require('./seo/intelligence/pyq-topic-intelligence.cjs');
const yrs = (qs) => [...new Set(qs.map((q) => q.year))].sort((a, b) => b - a);
const papersOf = (qs) => [...new Set(qs.map((q) => q.slug))].map((s) => qs.filter((q) => q.slug === s));
// card text is unchanged (<b>big</b><small>small</small>); the icon and arrow are decoration
const card = (href, big, small, icon = '') => icon
  ? `<a href="${href}"><span class="pi">${I(icon)}</span><span class="tx"><b>${esc(big)}</b><small>${esc(small)}</small></span>${I('arrow', 'go')}</a>`
  : `<a href="${href}"><b>${esc(big)}</b><small>${esc(small)}</small></a>`;
const tn = Q.filter((q) => q.exam === 'tnpsc'), up = Q.filter((q) => q.exam === 'upsc'), years = yrs(tn), uy = yrs(up);
const paperIcon = (slug) => /tamil|english/.test(slug) ? 'lang' : slug === 'csat' ? 'target' : slug === 'acf' ? 'leaf' : 'layers';
const n = (x) => x.toLocaleString('en-IN');

// Missing-question explanations (shown in a tap-to-open note on incomplete papers)
const FULL = { gs1: 100, csat: 80, 'group-1': 200, acf: 200 };
const START = { 'tnpsc|2024|group-2-english': 101, 'tnpsc|2024|group-4': 101, 'tnpsc|2025|group-4': 101 };
const WHY = {
  'tnpsc|2014|group-2-english': 'TNPSC never published an official answer key for this paper. Answers come from a candidate\'s ticked answer booklet, checked by MindGains; questions the candidate left blank or marked unclearly could not be verified, so they are left out rather than guessed.',
  'tnpsc|2024|group-2': 'These questions are built around a diagram or figure that cannot be shown as text, so they are left out.',
  'tnpsc|2025|group-4': 'Q189 is a field-book survey diagram that cannot be shown as text, so it is left out.',
  'tnpsc|2025|group-1': 'Q194 is a multi-level fraction and Q200 asks about pictures of a cube; neither can be shown as text, so both are left out.',
  'tnpsc|2025|group-4-english': 'Q94 refers to a reading passage that is not printed in the question booklet, so it is left out.',
};
const DEF = { upsc: 'These questions have no answer in the official UPSC final key — UPSC usually deletes one to three questions every year after reviewing objections.', tnpsc: 'These questions have no usable answer in the official TNPSC final key (deleted after objections), so they are left out.' };
function gapNote(exam, y, ps) {
  const k = `${exam}|${y}|${ps[0].slug}`, full = FULL[ps[0].slug] || 100, s = START[k] || 1;
  const have = new Set(ps.map((q) => q.n)), miss = [];
  for (let i = s; i < s + full; i++) if (!have.has(i)) miss.push(i);
  if (!miss.length && !ps.some((q) => q.src === 'mg')) return '';
  if (ps.every((q) => q.src === 'mg') && k === 'tnpsc|2015|group-2-tamil') return '<details class="note gap"><summary title="About these answers">⚠ Unofficial · ' + ps.length + '/' + full + '</summary><p>Answers worked out by MindGains, then checked against the TNPSC answer-marked booklet: every answer matches. Q24 is left out (statements unreadable in the scan).</p></details>';
  if (ps.every((q) => q.src === 'mg') && k === 'tnpsc|2024|group-4') return '<details class="note gap"><summary title="About these answers">⚠ Unofficial · ' + ps.length + '/' + full + '</summary><p>The official key for this paper was published for a different booklet version, so these answers were worked out by MindGains. Q136 is left out: none of its four options is correct (the swamp deer is the state animal of Uttar Pradesh and Madhya Pradesh).</p></details>';
  if (ps.every((q) => q.src === 'mg')) return '<details class="note gap"><summary title="About these answers" aria-label="About these answers">⚠ Unofficial' + (ps.length < full ? ' · ' + ps.length + '/' + full : '') + '</summary><p>The official key for this paper was published for a different booklet version, so these answers were worked out by MindGains.' + (ps.length < full ? ' Questions we could not read clearly from the scan, or could not answer with certainty, are left out' + '.' : '') + '</p></details>';
  if (!miss.length) { const u = ps.filter((q) => q.src === 'mg').map((q) => 'Q' + q.n); return `<details class="note gap"><summary title="About these answers">⚠ ${u.length} unofficial</summary><p>${u.join(', ')}: TNPSC never published an official key for this paper, so these answers were worked out by MindGains. The rest come from a candidate's ticked answer booklet, cross-checked.</p></details>`; }
  return `<details class="note gap"><summary title="Why some questions are missing" aria-label="Why some questions are missing">⚠ ${ps.length}/${full}</summary><p>Missing: ${miss.map((n) => 'Q' + n).join(', ')}.</p><p>${WHY[k] || WHY[`${exam}|${y}|${ps[0].slug.replace('-english', '')}`] || DEF[exam]}</p></details>`;
}
function paperPage(exam, y, ps, url, crumbs, siblings) {
  const mixed = ps.some((q) => q.src === "mg") && !ps.every((q) => q.src === "mg"); ps.forEach((q) => { q.part = mixed; });
  const name = `${exam.toUpperCase()} ${y} ${ps[0].paper}`;
  const tag = `${exam.toUpperCase()} ${y} · ${ps[0].slug === 'gs1' ? 'GS Paper I' : ps[0].slug === 'csat' ? 'CSAT' : ps[0].paper}`;
  const first = `#q-${ps[0].n || 1}`;
  const cta = btn(first, 'Start practising', 'play') + btn('#src', 'Answer source', 'check', 's');
  // questions in blocks of 25, each with an anchor for the jump list
  const groups = [];
  for (let i = 0; i < ps.length; i += 25) groups.push(ps.slice(i, i + 25).map((q, j) => [q, i + j + 1]));
  const lab = (g) => `${g[0][0].n || g[0][1]}–${g[g.length - 1][0].n || g[g.length - 1][1]}`;
  const bar = `<aside class="pbar" aria-label="Your progress"><div class="row"><span class="cnt" data-cnt aria-live="polite">0/${ps.length} answered · 0 correct</span><button type="button" class="rv" data-reveal aria-pressed="false">${I('eye')}<span>Show answers</span></button></div><div class="trk"><span class="pfill"></span></div>${groups.length > 1 ? `<span class="jl">Jump to</span><nav class="jump" aria-label="Jump to questions">${groups.map((g, k) => `<a href="#g${k + 1}">Q ${lab(g)}</a>`).join('')}</nav>` : ''}</aside>`;
  const list = `<div class="qlist">${groups.map((g, k) => `${groups.length > 1 ? `<p class="qg" id="g${k + 1}">Questions ${lab(g)}</p>` : ''}${g.map(([q, i]) => qcard(q, i, tag)).join('')}`).join('')}</div>`;
  const body = hero(`${exam.toUpperCase()} · ${y}`, `${name}: Questions with Answers`, `Attempt ${ps.length} available questions from the ${name} paper in paper order. Tap an option to check your answer instantly.`, [`${ps.length} available questions`, ps.every((q) => q.src === 'mg') ? 'Unofficial answers' : ps.some((q) => q.src === 'ticked') ? 'Verified answers' : 'Official answer key'], cta, 'cal') + warn(gapNote(exam, y, ps)) +
    `<div class="pwrap">${bar}${list}</div>` + warn(srcNote(ps)).replace('<p class="note">', '<p class="note" id="src">') + runCta(exam) +
    (siblings.length ? sec('more', 'layers', `More ${exam.toUpperCase()} ${y} papers`, `<div class="yr big">${siblings.join('')}</div>`) : '');
  urls.push(url);
  out(url.slice(1, -1), page({ url, title: `${name} Question Paper with Answers (${ps.length} available) | MindGains`,
    desc: `Practise ${ps.length} available ${name} previous year questions online. Tap each option to check the answer. ${ps.some((q) => q.src === 'key') ? `Answers follow the official ${exam.toUpperCase()} final key.` : 'Answer source is explained on the page.'} Free.`, crumbs, body, ld: [quizLd(`${name} previous year questions`, url, ps)] }));
}

// TNPSC: /pyq/tnpsc/<year>/ lists papers, /pyq/tnpsc/<year>/<paper>/ holds the questions
for (const y of years) {
  const qs = tn.filter((q) => q.year === y), ps = papersOf(qs), url = `/pyq/tnpsc/${y}/`; urls.push(url);
  const cards = ps.map((p) => card(`${url}${p[0].slug}/`, p[0].paper.replace(/ · .*/, ''), `${p[0].paper.includes(' · ') ? p[0].paper.split(' · ')[1] + ' · ' : ''}${p.length} available questions`, paperIcon(p[0].slug)));
  ps.forEach((p, k) => paperPage('tnpsc', y, p, `${url}${p[0].slug}/`, [HOME, HUB, ['TNPSC ' + y, url], [p[0].paper, `${url}${p[0].slug}/`]], cards.filter((_, j) => j !== k)));
  const body = hero('TNPSC · ' + y, `TNPSC ${y} Previous Year Question Papers with Answers`, `${qs.length} available questions across ${ps.length} TNPSC ${y} paper${ps.length > 1 ? 's' : ''}. Choose a section to practise questions one by one and check each answer.`, [`${qs.length} available questions`, `${ps.length} paper${ps.length > 1 ? 's' : ''}`],
    btn(`${url}${ps[0][0].slug}/`, `Start with ${ps[0][0].paper.replace(/ · .*/, '')}`, 'play') + btn('/pyq/tnpsc/', 'All TNPSC papers', 'layers', 's'), 'cal') +
    sec('papers', 'layers', 'Papers', `<div class="yr big">${cards.join('')}</div>`) +
    sec('years', 'cal', 'Other years', `<div class="yr chips yc">${years.filter((x) => x !== y).map((x) => card(`/pyq/tnpsc/${x}/`, x, `${tn.filter((q) => q.year === x).length} questions`)).join('')}${card('/pyq/upsc/', 'UPSC', 'Prelims papers')}</div>`);
  out(`pyq/tnpsc/${y}`, page({ url, title: `TNPSC ${y} Question Papers with Answers (${qs.length} Qs) | MindGains`,
    desc: `Choose a TNPSC ${y} paper section and practise ${qs.length} available previous year questions online with answers. Free.`,
    crumbs: [HOME, HUB, ['TNPSC ' + y, url]], body }));
}
// UPSC: /pyq/upsc/ lists years, /pyq/upsc/<year>/ = GS Paper I, /pyq/upsc/<year>/csat/
for (const y of uy) {
  const ps = papersOf(up.filter((q) => q.year === y)), base = `/pyq/upsc/${y}/`;
  const href = (p) => p[0].slug === 'gs1' ? base : `${base}${p[0].slug}/`;
  const cards = ps.map((p) => card(href(p), p[0].slug === 'gs1' ? 'GS Paper I' : 'CSAT', `${p.length} available questions`, paperIcon(p[0].slug)));
  ps.forEach((p, k) => paperPage('upsc', y, p, href(p), [HOME, HUB, ['UPSC', '/pyq/upsc/'], [`UPSC ${y}`, base], ...(p[0].slug === 'gs1' ? [] : [['CSAT', href(p)]])], cards.filter((_, j) => j !== k)));
}
{
  const url = '/pyq/upsc/'; urls.push(url);
  const topicAnalysis = pyqTopicIntelligence.build(Q);
  pyqTopicIntelligence.writeReport(ROOT, topicAnalysis);
  const gsY = uy.filter((y) => up.some((q) => q.year === y && q.slug === 'gs1'));
  const body = hero('UPSC Prelims', 'UPSC Prelims Previous Year Question Papers with Answers', `Every UPSC Civil Services prelims General Studies paper from ${uy[uy.length - 1]} to ${uy[0]}, with the official UPSC answer key. ${up.length} available questions.`, [`${up.length} available questions`, `${uy[uy.length - 1]}–${uy[0]}`, 'Official answer keys'],
    btn(`/pyq/upsc/${gsY[0]}/`, `Start with ${gsY[0]} GS Paper I`, 'play') + btn('#csat', 'CSAT papers', 'target', 's'), 'landmark') +
    `<nav class="inav" aria-label="On this page"><a href="#gs1">${I('layers')}GS Paper I</a><a href="#csat">${I('target')}CSAT</a><a href="#pyq-topic-intelligence">${I('chart')}Topic mentions</a><a href="#tnpsc">${I('cal')}TNPSC</a></nav>` +
    sec('gs1', 'layers', 'GS Paper I by year', `<div class="yr yc">${uy.map((y) => card(`/pyq/upsc/${y}/`, y, `${up.filter((q) => q.year === y && q.slug === 'gs1').length} questions`)).join('')}</div>`) +
    sec('csat', 'target', 'CSAT (GS Paper II)', `<div class="yr yc">${uy.filter((y) => up.some((q) => q.year === y && q.slug === 'csat')).map((y) => card(`/pyq/upsc/${y}/csat/`, y, `${up.filter((q) => q.year === y && q.slug === 'csat').length} questions`)).join('')}</div>`) +
    pyqTopicIntelligence.render(topicAnalysis) +
    sec('tnpsc', 'cal', 'TNPSC by year', `<div class="yr chips yc">${years.map((x) => card(`/pyq/tnpsc/${x}/`, x, `TNPSC · ${tn.filter((q) => q.year === x).length} questions`)).join('')}</div>`);
  out('pyq/upsc', page({ url, title: `UPSC Prelims PYQ: Question Papers ${uy[uy.length - 1]}–${uy[0]} with Answers | MindGains`,
    desc: `UPSC prelims GS Paper I and CSAT previous year papers ${uy[uy.length - 1]}–${uy[0]} with official answer keys, year by year. Free.`,
    crumbs: [HOME, HUB, ['UPSC', url]], body }));
}
// TNPSC hub (new, Dec 2026): /pyq/tnpsc/ groups every TNPSC paper by group, then by year
{
  const url = '/pyq/tnpsc/'; urls.push(url);
  const grp = (q) => q.paper.replace(/ · .*/, '').replace(/ Prelims$/, '');
  const groups = [...new Set(tn.map(grp))];
  const order = ['Group 1', 'Group 2', 'Group 2A', 'Group 4'];
  groups.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
  const groupId = (g) => `g-${g.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const papers = years.flatMap((year) => papersOf(tn.filter((q) => q.year === year)));
  const paperHref = (paper) => `/pyq/tnpsc/${paper[0].year}/${paper[0].slug}/`;
  const answerLabel = (paper) => paper.every((q) => q.src === 'key') ? 'Official final key'
    : paper.every((q) => q.src === 'mg') ? 'MindGains answers'
    : paper.some((q) => q.src === 'mg') ? 'Mixed answer sources' : 'Checked answer source';
  const gcards = groups.map((group) => {
    const available = papers.filter((paper) => grp(paper[0]) === group);
    const links = available.map((paper) => {
      const { year, paper: name } = paper[0];
      const variant = name.split(' · ')[1] || 'Prelims paper';
      return card(paperHref(paper), `${year} · ${variant}`, answerLabel(paper));
    }).join('');
    return sec(groupId(group), 'layers', `TNPSC ${esc(group)} previous year papers`, `<div class="yr chips">${links}</div>`);
  }).join('');
  const latestGroup4 = papers.find((paper) => paper[0].slug === 'group-4-tamil' && paper.every((q) => q.src === 'key'));
  const latestCta = latestGroup4
    ? btn(paperHref(latestGroup4), `Practise Group 4 ${latestGroup4[0].year}`, 'play')
    : btn('#years', 'Browse by year', 'cal');
  const range = `${years[years.length - 1]}–${years[0]}`;
  const body = hero('TNPSC', 'TNPSC Previous Year Question Papers with Answers',
    `Practise available Group 1, Group 2, Group 2A and Group 4 papers online. Choose your exam and language section below, then check each answer as you go.`,
    [range], latestCta + btn('#g-group-1', 'Browse exam groups', 'layers', 's'), 'layers') +
    `<nav class="inav" aria-label="Find a TNPSC paper">${groups.map((g) => `<a href="#${groupId(g)}">${esc(g)}</a>`).join('')}<a href="#years">${I('cal')}By year</a></nav>` +
    gcards +
    sec('years', 'cal', 'TNPSC papers by year', `<div class="yr yc">${years.map((year) => card(`/pyq/tnpsc/${year}/`, year, 'Browse papers')).join('')}</div>`) +
    sec('answer-sources', 'key', 'Answer sources', '<p>Papers labelled Official final key use TNPSC’s published answers. Other papers show their answer source and any missing questions on the practice page.</p><p><a href="https://www.tnpsc.gov.in/English/previous-questions.html">Find original papers in the TNPSC archive</a></p>');
  out('pyq/tnpsc', page({ url, title: `TNPSC Previous Year Question Papers with Answers | MindGains`,
    desc: `Practise TNPSC Group 1, 2, 2A and 4 previous year question papers (${range}) online. Find General Tamil, General English and General Studies papers with answers.`,
    crumbs: [HOME, HUB, ['TNPSC', url]], body }));
}
// hub
out('pyq', page({ url: '/pyq/', title: 'TNPSC & UPSC PYQ: Previous Year Question Papers with Answers | MindGains',
  desc: `Choose a TNPSC or UPSC exam year and practise available previous year questions online, with answer sources shown. ${Q.length} questions, free.`,
  crumbs: [HOME, HUB],
  body: hero('Previous year questions', 'Attempt TNPSC & UPSC Previous Year Questions Online', `Choose an exam and year, then practise available questions in paper order. Tap each option to check the answer and review its source. ${Q.length.toLocaleString('en-IN')} questions across TNPSC and UPSC.`, [`${Q.length.toLocaleString('en-IN')} available questions`, 'TNPSC', 'UPSC'], '', 'book') +
    `<div class="exams"><div class="exam"><span class="ei">${I('layers')}</span><h3>TNPSC papers</h3><p>${n(tn.length)} questions · Group 1, 2, 2A and 4 · ${years[years.length - 1]}–${years[0]}</p>${btn('/pyq/tnpsc/', 'Open TNPSC papers', 'arrow')}</div><div class="exam up"><span class="ei">${I('landmark')}</span><h3>UPSC prelims</h3><p>${n(up.length)} questions · GS Paper I and CSAT · ${uy[uy.length - 1]}–${uy[0]}</p>${btn('/pyq/upsc/', 'Open UPSC papers', 'arrow')}</div></div>` +
    `<section class="sec" id="tnpsc"><h2>TNPSC</h2><div class="yr yc">${years.map((x) => card(`/pyq/tnpsc/${x}/`, x, `${tn.filter((q) => q.year === x).length} questions`)).join('')}</div></section>` +
    `<section class="sec" id="upsc"><h2>UPSC prelims</h2><div class="yr yc">${uy.map((y) => card(`/pyq/upsc/${y}/`, y, `${up.filter((q) => q.year === y).length} questions`)).join('')}</div></section>` }));
// sitemap
const smP = path.join(ROOT, 'sitemap.xml'); let sm = fs.readFileSync(smP, 'utf8');
sm = sm.replace(/\s*<!-- PYQ_START -->[\s\S]*?<!-- PYQ_END -->/, '');
sm = sm.replace('</urlset>', `  <!-- PYQ_START -->\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n  <!-- PYQ_END -->\n</urlset>`);
fs.writeFileSync(smP, sm);
require('./seo/intelligence/apply-guidance.cjs').applyAll(ROOT);
console.log('pages', urls.length);

// Topic-wise TNPSC PYQ pages and their hub/quiz links (see scripts/build-pyq-topics.cjs).
require('./build-pyq-topics.cjs');
// Subject-wise analysis block on each UPSC year page (see scripts/seo/upsc-year-guide.cjs).
require('./seo/upsc-year-guide.cjs');
