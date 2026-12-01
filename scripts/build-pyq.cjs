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
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const L = 'ABCDE';
// ---- PYQ design (Dec 2026): white, roomy, MindGains teal + blue/cyan/purple/pink accents. Layout only: every question,
// option, answer, heading, link and schema block is the same text as before (scripts/audit/verify_pyq_parity.py checks it).
const CSS = `<style>
body.inner-v2 main.pyqm{width:min(1120px,calc(100% - 32px))!important}
.py{--t:#00d4c7;--td:#0a6f68;--b:#2563eb;--c:#0891b2;--p:#7c3aed;--k:#db2777;--ink:#0d1b2a;--mu:#4a5b70;--ln:#e3eaf0;--soft:#f4f8fa;--hh:60px;
  color:var(--ink);font:400 16px/1.6 Inter,"Noto Sans Tamil","Nirmala UI",Latha,system-ui,sans-serif;padding-bottom:8px}
.py .ic{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.py .vh{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.py a{color:inherit}
.py :focus-visible{outline:3px solid var(--b)!important;outline-offset:2px!important;border-radius:10px}
/* hero */
body.inner-v2 .py .pyh{position:relative;display:block!important;width:auto!important;max-width:none!important;margin:14px 0 0!important;padding:clamp(24px,4.4vw,48px)!important;border:1.5px solid var(--ln)!important;border-radius:28px!important;background:#fff!important;box-shadow:0 6px 0 var(--ln)!important;overflow:hidden}
@media(min-width:1000px){body.inner-v2 .py .pyh{display:grid!important;grid-template-columns:minmax(0,1.45fr) minmax(300px,1fr);column-gap:56px;align-items:start}
  .py .pyh>*{grid-column:1}.py .pyh>.mg-flow,.py .pyh>.mg-flow-glow{grid-column:auto;grid-row:auto}.py .pyh .eyebrow-chip{justify-self:start}.py .pyh .meta{grid-column:2;grid-row:1/4;align-self:center;display:grid;grid-template-columns:1fr 1fr;margin:0}
  .py .pyh .meta>:only-child,.py .pyh .meta>:nth-child(3){grid-column:1/-1}.py .pyh .cta{margin-top:24px}.py .pyh .meta .tag{justify-content:center}}
.py .pyh .eyebrow-chip{display:inline-flex;align-items:center;gap:8px;padding:7px 13px 7px 10px;border-radius:999px;background:#e6fbf9;color:var(--td);font:800 12.5px/1 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase}
.py .pyh .eyebrow-chip .ic{width:16px;height:16px}
body.inner-v2 .py .pyh h1{margin:16px 0 0!important;max-width:20ch;font:800 clamp(30px,5.2vw,52px)/1.05 "Inter Tight",Inter,sans-serif!important;letter-spacing:-.035em!important;color:var(--ink)!important;-webkit-text-fill-color:var(--ink)!important}
body.inner-v2 .py .pyh>p{margin:14px 0 0!important;max-width:60ch;color:var(--mu)!important;font-size:clamp(15.5px,1.6vw,17.5px)!important;line-height:1.6!important}
.py .meta{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 0}
.py .meta .st{display:flex;flex-direction:column;justify-content:center;min-width:120px;padding:12px 16px;border-radius:16px;background:var(--soft);border:1.5px solid var(--ln);font:600 13px/1.3 Inter,sans-serif;color:var(--mu)}
.py .meta .st b{display:block;font:800 clamp(21px,2.6vw,28px)/1.1 "Inter Tight",Inter,sans-serif;color:var(--ink);letter-spacing:-.02em}
.py .meta .st:nth-child(1){background:#e6fbf9;border-color:#b5efe9}.py .meta .st:nth-child(1) b{color:var(--td)}
.py .meta .st:nth-child(2){background:#eef4ff;border-color:#cfdcfb}.py .meta .st:nth-child(2) b{color:#1d4ed8}
.py .meta .st:nth-child(3){background:#f4efff;border-color:#e0d4fb}.py .meta .st:nth-child(3) b{color:#6d28d9}
.py .meta .tag{display:inline-flex;align-items:center;gap:6px;padding:0 14px;min-height:44px;border-radius:14px;border:1.5px solid var(--ln);background:#fff;font:700 13.5px Inter,sans-serif;color:var(--ink)}
.py .meta .tag .ic{width:16px;height:16px;color:var(--td)}
.py .cta{display:flex;flex-wrap:wrap;gap:12px;margin:26px 0 0}
.py .btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:52px;padding:0 24px;border-radius:16px;border:0;font:800 16px/1 Inter,sans-serif;text-decoration:none!important;cursor:pointer;transition:transform .12s,box-shadow .12s}
.py .btn .ic{width:18px;height:18px}
.py .btn-p{background:var(--t);color:#03302c!important;box-shadow:0 5px 0 #00a397}
.py .btn-p:hover{transform:translateY(-1px);box-shadow:0 6px 0 #00a397}.py .btn-p:active{transform:translateY(4px);box-shadow:0 1px 0 #00a397}
.py .btn-s{background:#fff;color:var(--ink)!important;border:2px solid var(--ln);box-shadow:0 4px 0 var(--ln)}
.py .btn-s:hover{border-color:#c9d6e0}.py .btn-s:active{transform:translateY(3px);box-shadow:0 1px 0 var(--ln)}
/* section headings + in-page nav */
.py .sec{margin:44px 0 0;scroll-margin-top:calc(var(--hh) + 70px)}
body.inner-v2 .py h2{display:flex;align-items:center;gap:10px;margin:0 0 16px!important;font:800 clamp(22px,3vw,30px)/1.2 "Inter Tight",Inter,sans-serif!important;color:var(--ink)!important}
body.inner-v2 .py h2 .ico{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:12px;background:#e6fbf9;color:var(--td)}
.py .sec-n{margin:-10px 0 16px;color:var(--mu);font:500 14.5px/1.5 Inter,sans-serif}
.py .inav{position:sticky;top:var(--hh);z-index:20;display:flex;gap:8px;margin:18px -4px 0;padding:10px 4px;overflow-x:auto;scrollbar-width:none;background:rgba(251,252,253,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.py .inav::-webkit-scrollbar{display:none}
.py .inav a{flex:none;display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 15px;border-radius:999px;border:1.5px solid var(--ln);background:#fff;font:700 14px Inter,sans-serif;color:var(--ink);text-decoration:none}
.py .inav a .ic{width:16px;height:16px;color:var(--td)}.py .inav a:hover{border-color:var(--t)}
/* cards (year / paper / exam) */
.py .yr{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.py .yr a{position:relative;display:flex;flex-direction:column;gap:2px;padding:16px 16px 14px;border-radius:18px;border:2px solid var(--ln);background:#fff;color:var(--ink);text-decoration:none;box-shadow:0 4px 0 var(--ln);transition:transform .12s,border-color .12s,box-shadow .12s}
.py .yr a:hover{border-color:var(--t);box-shadow:0 4px 0 #8fe8e0;transform:translateY(-2px)}
.py .yr a:active{transform:translateY(2px);box-shadow:0 1px 0 var(--ln)}
.py .yr a b{display:block;font:800 26px/1.1 "Inter Tight",Inter,sans-serif;letter-spacing:-.02em}
.py .yr a small{color:var(--mu);font:600 13px/1.35 Inter,sans-serif}
.py .yr.big{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.py .yr.big a{flex-direction:row;align-items:center;gap:14px;padding:18px}
.py .yr.big a .pi{display:grid;place-items:center;width:46px;height:46px;flex:none;border-radius:14px;background:#e6fbf9;color:var(--td)}
.py .yr.big a .pi .ic{width:22px;height:22px}
.py .yr.big a:nth-child(5n+2) .pi{background:#eef4ff;color:#1d4ed8}.py .yr.big a:nth-child(5n+3) .pi{background:#f4efff;color:#6d28d9}
.py .yr.big a:nth-child(5n+4) .pi{background:#fdeef6;color:#be185d}.py .yr.big a:nth-child(5n+5) .pi{background:#e5f7fb;color:#0e7490}
.py .yr.big a b{font-size:18px;line-height:1.25}
.py .yr.big a .tx{min-width:0;flex:1}
.py .yr.big a .go{color:#9aabbb;width:18px;height:18px}
.py .yr.chips{display:flex;flex-wrap:wrap;gap:8px}
.py .yr.chips a{flex-direction:row;align-items:baseline;gap:8px;padding:9px 14px;border-radius:999px;box-shadow:0 3px 0 var(--ln)}
.py .yr.chips a b{font-size:16px}.py .yr.chips a small{font-size:12.5px}
.py .exams{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin:28px 0 0}
.py .exam{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:12px;padding:26px;border-radius:24px;border:2px solid var(--ln);background:#fff;box-shadow:0 5px 0 var(--ln)}
.py .exam .ei{display:grid;place-items:center;width:52px;height:52px;border-radius:16px;background:#e6fbf9;color:var(--td)}.py .exam .ei .ic{width:26px;height:26px}
.py .exam.up .ei{background:#eef4ff;color:#1d4ed8}
.py .exam h3{margin:0!important;font:800 24px/1.2 "Inter Tight",Inter,sans-serif!important}
.py .exam p{margin:0!important;color:var(--mu)!important;font-size:15px!important}
.py .exam .btn{align-self:flex-start;margin-top:4px}
/* paper page: progress rail + questions */
.py .pwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:18px;margin:26px 0 0}.py .pwrap>*{min-width:0}
.py .pbar{position:sticky;top:var(--hh);z-index:20;display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:18px;border:1.5px solid var(--ln);background:rgba(255,255,255,.97);box-shadow:0 8px 24px -18px rgba(13,27,42,.35)}
.py .pbar .row{display:flex;align-items:center;gap:10px;justify-content:space-between}
.py .pbar .cnt{font:700 14px Inter,sans-serif;color:var(--ink)}
.py .pbar .trk{height:10px;border-radius:99px;background:#e8eef3;overflow:hidden}
.py .pbar .pfill{display:block;height:100%;width:0;border-radius:99px;background:var(--t);transition:width .3s}
.py .pbar .rv{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 14px;border-radius:12px;border:2px solid var(--ln);background:#fff;font:800 13.5px Inter,sans-serif;color:var(--ink);cursor:pointer;box-shadow:0 3px 0 var(--ln)}
.py .pbar .rv[aria-pressed="true"]{border-color:var(--t);background:#e6fbf9;color:var(--td)}
.py .pbar .rv .ic{width:16px;height:16px}
.py .jump{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -2px;padding:0 2px 2px}.py .jump::-webkit-scrollbar{display:none}
.py .jump a{flex:none;padding:6px 11px;border-radius:10px;background:var(--soft);font:700 12.5px Inter,sans-serif;color:var(--mu);text-decoration:none;white-space:nowrap}
.py .jump a:hover{background:#e6fbf9;color:var(--td)}
.py .jl{font:800 11px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7b8a9b}
.py .qlist{display:grid;gap:14px;min-width:0}
.py .qg{font:800 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7b8a9b;margin:14px 0 -4px;scroll-margin-top:calc(var(--hh) + 120px)}
.py .qg:first-child{margin-top:0}
@media(min-width:1060px){.py .pwrap{grid-template-columns:250px minmax(0,1fr);align-items:start;gap:28px}
  .py .pbar{top:calc(var(--hh) + 16px);padding:18px}.py .pbar .row{flex-wrap:wrap}.py .pbar .rv{width:100%;justify-content:center}
  .py .jump{flex-wrap:wrap;overflow:visible}.py .jump a{flex:1 0 calc(50% - 6px);text-align:center}}
body.inner-v2 .py .pq{position:relative;margin:0!important;padding:22px!important;border-radius:22px!important;border:2px solid var(--ln)!important;background:#fff!important;box-shadow:0 4px 0 var(--ln)!important;scroll-margin-top:calc(var(--hh) + 130px)}
.py .pq .qt{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 0 10px}
.py .pq .qt span{padding:4px 10px;border-radius:99px;background:var(--soft);font:700 11.5px/1.3 Inter,sans-serif;color:var(--mu);letter-spacing:.02em}
.py .pq .qt span.yt{background:#eef4ff;color:#1d4ed8}
body.inner-v2 .py .pq h3{margin:0!important;font:650 17px/1.6 Inter,"Noto Sans Tamil","Nirmala UI",Latha,sans-serif!important;letter-spacing:0!important;color:var(--ink)!important;white-space:pre-line;overflow-wrap:anywhere}
body.inner-v2 .py .pq.ta h3{line-height:1.85!important}
.py .pq h3 .qn{font-family:"Inter Tight",Inter,sans-serif;color:var(--td);font-weight:800}
.py .pq .o{display:grid;gap:8px;margin:16px 0 0}
.py .pq .o button{display:flex;gap:12px;align-items:center;width:100%;min-height:50px;padding:10px 14px;border-radius:14px;border:2px solid var(--ln);background:#fff;color:var(--ink);font:500 15.5px/1.5 Inter,"Noto Sans Tamil","Nirmala UI",Latha,sans-serif;text-align:left;cursor:pointer;box-shadow:0 3px 0 var(--ln);transition:border-color .12s,transform .1s}
.py .pq.ta .o button{line-height:1.75}
.py .pq .o button b{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:9px;border:2px solid var(--ln);font:800 13px Inter,sans-serif;color:var(--mu)}
.py .pq .o button span{min-width:0;overflow-wrap:anywhere}
.py .pq:not(.d) .o button:hover{border-color:#9fe7e0;background:#fbfffe}
.py .pq:not(.d) .o button:active{transform:translateY(2px);box-shadow:0 1px 0 var(--ln)}
.py .pq.d .o button{cursor:default}
.py .pq .o button.ok,.py .qlist.reveal .pq .o button[data-c]{border-color:var(--t);background:#e9fbf9;color:#04403b;box-shadow:0 3px 0 #7fe3da}
.py .pq .o button.ok b,.py .qlist.reveal .pq .o button[data-c] b{background:var(--t);border-color:var(--t);color:#03302c}
.py .pq .o button.no{border-color:#f0a3bf;background:#fdf0f5;color:#8a1243;box-shadow:0 3px 0 #f5c6d7}
.py .pq .o button.no b{background:var(--k);border-color:var(--k);color:#fff}
.py .pq .ex{display:none}.py .pq.d .ex,.py .qlist.reveal .pq .ex{display:block}
.py .pq.d .ex{animation:pyin .22s ease-out}
@keyframes pyin{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
html body .py .pq .ex.mg-x p.mg-x-key{display:block!important;font-size:15.5px!important}
.py .pq .fig{display:block;max-width:100%;height:auto;margin:12px 0 0;border-radius:12px;border:1px solid var(--ln);background:#fff}
.py .pq .uo{display:inline-flex;vertical-align:middle;color:#b45309}.py .pq .uo .ic{width:16px;height:16px}
/* notes */
.py .search-intent-guide{margin:18px 0 0;padding:14px 18px;border-radius:16px;background:var(--soft);border:1.5px solid var(--ln)}.py .search-intent-guide p{margin:0;color:var(--mu);font:500 15px/1.6 Inter,sans-serif}
.py .note{margin:22px 0 0;padding:14px 16px;border-radius:16px;background:var(--soft);font:400 14px/1.6 Inter,sans-serif;color:var(--mu)}
.py .note a{color:var(--td);font-weight:700}
.py .gap{display:inline-block;margin:14px 0 0;padding:10px 14px;border:1.5px solid #f6d7a8;background:#fff8ec}
.py .gap summary{display:inline-flex;align-items:center;gap:7px;cursor:pointer;list-style:none;color:#92400e;font:700 13.5px Inter,sans-serif}
.py .gap summary::-webkit-details-marker{display:none}.py .gap summary .ic{width:16px;height:16px}.py .gap[open]{display:block}.py .gap p{margin:8px 0 0;color:#6b4a1f}
.py .note .ic{width:15px;height:15px;vertical-align:-2px;color:#b45309}
.py .runcta{display:flex;align-items:center;gap:16px;margin:28px 0 0;padding:20px 22px;border-radius:22px;border:2px solid #cfdcfb;background:#f3f7ff}
.py .runcta .ri{display:grid;place-items:center;width:46px;height:46px;flex:none;border-radius:14px;background:#fff;color:#1d4ed8}
.py .runcta b{display:block;font:800 18px/1.3 "Inter Tight",Inter,sans-serif;color:var(--ink)}.py .runcta div span{display:block;margin-top:3px;font:500 14px/1.5 Inter,sans-serif;color:var(--mu)}
/* topic intelligence */
.py .topic-frequency{margin:44px 0 0;padding:clamp(20px,3.4vw,32px);border-radius:24px;border:1.5px solid var(--ln);background:#fff}
.py .topic-frequency>p{margin:0 0 4px;max-width:80ch;color:var(--mu);font:400 13.5px/1.6 Inter,sans-serif}
.py .topic-frequency h3{margin:26px 0 2px!important;font:800 20px/1.3 "Inter Tight",Inter,sans-serif!important}
.py .topic-frequency h3+p{margin:0;color:var(--mu);font-size:14px}
.py .topic-frequency h4{margin:18px 0 10px;font:800 12px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7b8a9b}
.py .tf-years{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;padding:0;margin:0;list-style:none}
.py .tf-years li{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:14px;background:var(--soft);font:800 15px Inter,sans-serif}
.py .tf-years li span{font:600 12px/1.3 Inter,sans-serif;color:var(--mu)}
.py .tf-years li i{display:block;height:6px;border-radius:9px;background:#dfe7ee;overflow:hidden}.py .tf-years li i::after{content:"";display:block;height:100%;width:var(--w);background:var(--c);border-radius:9px}
.py .tf-topics{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;padding:0;margin:0;list-style:none}
.py .tf-topics li{display:flex;flex-direction:column;gap:6px;padding:14px;border-radius:16px;border:1.5px solid var(--ln)}
.py .tf-topics li a{display:flex;align-items:center;gap:10px;font:800 15px/1.3 Inter,sans-serif;color:var(--ink);text-decoration:none}
.py .tf-topics li a:hover{color:var(--td)}
.py .tf-topics li a .ti{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:10px;background:#e6fbf9;color:var(--td)}.py .tf-topics li a .ti .ic{width:18px;height:18px}
.py .tf-topics li[data-s="History"] .ti{background:#fdeef6;color:#be185d}.py .tf-topics li[data-s="Geography"] .ti{background:#e5f7fb;color:#0e7490}
.py .tf-topics li[data-s="Economy"] .ti{background:#eef4ff;color:#1d4ed8}.py .tf-topics li[data-s="Science and Technology"] .ti{background:#f4efff;color:#6d28d9}
.py .tf-topics li span{font:500 12.5px/1.5 Inter,sans-serif;color:var(--mu)}
@media(max-width:1059px){.py .pbar{padding:9px 10px;gap:7px;border-radius:16px}.py .pbar .jl{display:none}.py .pbar .rv{min-height:36px;padding:0 11px;white-space:nowrap}.py .pbar .cnt{font-size:13px}.py .pbar .trk{height:7px}}
@media(max-width:600px){.py .sec{margin-top:40px}body.inner-v2 .py h2{font-size:22px!important;margin-bottom:14px!important}body.inner-v2 .py h2 .ico{width:32px;height:32px;border-radius:10px}
  body.inner-v2 .py .pyh{padding:26px 18px 22px!important;border-radius:22px!important}body.inner-v2 .py .pyh h1{font-size:clamp(26px,7.8vw,32px)!important;line-height:1.1!important;margin-top:14px!important}
  body.inner-v2 .py .pyh>p{font-size:15px!important;margin-top:12px!important}.py .meta{gap:8px;margin-top:18px}.py .meta .st{padding:10px 12px;border-radius:14px}.py .meta .st b{font-size:20px}.py .meta .tag{min-height:40px;font-size:13px}
  .py .cta{gap:10px;margin-top:20px}.py .btn{min-height:48px;font-size:15px}
  .py .yr{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.py .yr a{padding:11px 10px 10px;border-radius:14px}.py .yr a b{font-size:19px}.py .yr a small{font-size:11.5px}
  .py .yr.big{grid-template-columns:1fr}.py .yr.big a{padding:14px;border-radius:16px}.py .yr.big a b{font-size:16.5px}.py .yr.big a small{font-size:12.5px}
  .py .yr.chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:2px 16px 8px;scroll-snap-type:x proximity}.py .yr.chips::-webkit-scrollbar{display:none}.py .yr.chips a{flex:none;scroll-snap-align:start}
  .py .inav{margin-top:14px}.py .exams{gap:14px;margin-top:22px}
  .py .topic-frequency{margin-top:40px;padding:20px 16px;border-radius:20px}.py .topic-frequency>p{font-size:13px}
  .py .tf-years,.py .tf-topics{display:flex;overflow-x:auto;scrollbar-width:none;gap:10px;margin:0 -16px;padding:2px 16px 6px;scroll-snap-type:x proximity}.py .tf-years::-webkit-scrollbar,.py .tf-topics::-webkit-scrollbar{display:none}
  .py .tf-years li{flex:0 0 132px;scroll-snap-align:start}.py .tf-topics li{flex:0 0 78%;scroll-snap-align:start}
  .py .qlist{gap:16px}.py .pwrap{gap:16px;margin-top:22px}.py .note{margin-top:20px}.py .runcta{margin-top:24px;padding:18px 16px}
  .py .meta .st{flex:1 1 calc(50% - 10px);min-width:0}.py .btn{width:100%}.py .cta{flex-direction:column}
  body.inner-v2 .py .pq{padding:16px!important;border-radius:18px!important}.py .exam{padding:20px}
  .py .runcta{align-items:flex-start}}
@media(prefers-reduced-motion:reduce){.py *{transition:none!important;animation:none!important;scroll-behavior:auto!important}}
</style>`;
const JS = `<script>(function(){var f=document.querySelectorAll('.mg-flow,.mg-flow-glow');if(!f.length||!('IntersectionObserver' in window))return;var o=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('mg-paused',!e.isIntersecting)})});f.forEach(function(n){o.observe(n)})})();(function(){var L=document.querySelector('.qlist');var bar=document.querySelector('.pbar');var h=document.querySelector('.hh');var py=document.querySelector('.py');if(h&&py)py.style.setProperty('--hh',h.offsetHeight+'px');
var qs=document.querySelectorAll('.pq'),N=qs.length,a=0,c=0,cnt=bar&&bar.querySelector('[data-cnt]'),fill=bar&&bar.querySelector('.pfill');
function upd(){if(cnt)cnt.textContent=a+'/'+N+' answered \\u00b7 '+c+' correct';if(fill)fill.style.width=(N?a/N*100:0)+'%'}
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
<script defer src="/assets/pv.js"></script>
<script defer src="/assets/nav-mobile.js"></script>
</body>
</html>
`;
}
// meta strings keep their exact text; a leading number becomes the big stat figure
const stat = (m) => { const x = String(m).match(/^([\d,]+|\d{4}–\d{4})(\s.*)?$/); return x ? `<span class="st"><b>${esc(x[1])}</b>${esc(x[2] || '')}</span>` : `<span class="tag">${I('check')}${esc(m)}</span>`; };
const hero = (chip, h1, p, meta, cta = '', icon = 'book') => `<section class="topic-hero pyh"><span class="mg-flow-glow" aria-hidden="true"></span><span class="mg-flow" aria-hidden="true"></span><div class="eyebrow-chip">${I(icon)}${esc(chip)}</div><h1>${esc(h1)}</h1><p>${p}</p><div class="meta">${meta.map(stat).join('')}</div>${cta ? `<div class="cta">${cta}</div>` : ''}</section>`;
const btn = (href, label, icon = 'play', kind = 'p') => `<a class="btn btn-${kind}" href="${href}">${I(icon)}<span>${esc(label)}</span></a>`;
const sec = (id, icon, h, body, sub = '') => `<section class="sec" id="${id}"><h2><span class="ico">${I(icon)}</span>${h}</h2>${sub ? `<p class="sec-n">${sub}</p>` : ''}${body}</section>`;
const okSet = (q) => q.acc || [q.a];
const TA = /[\u0B80-\u0BFF]/;
const qcard = (q, i, tag) => {
  const ok = okSet(q), grace = q.acc && q.acc.length === 4;
  const ans = grace ? `${q.exam.toUpperCase()} dropped this question and gave every candidate a grace mark, so all options count.`
    : q.acc && q.src === 'mg' ? `More than one option is correct: ${ok.map((k) => L[k] + '. ' + esc(q.opts[k])).join(' / ')}` : q.acc ? `${q.exam.toUpperCase()} accepted more than one answer: ${ok.map((k) => L[k] + '. ' + esc(q.opts[k])).join(' / ')}`
    : `Answer: ${L[q.a]}. ${esc(q.opts[q.a])}`;
  const ta = TA.test(q.q + q.opts.join(''));
  return `<article class="pq mg-seo-question${ta ? ' ta' : ''}" id="q-${q.n || i}"${ta ? ' lang="ta"' : ''}><div class="qt" aria-hidden="true"><span class="yt">${esc(tag)}</span>${q.src === 'mg' ? '<span>Unofficial answer</span>' : ''}</div><h3><span class="qn">${q.n || i}.</span> ${esc(q.q)}${q.src === "mg" && q.part ? ` <small class="uo" title="Unofficial answer">${warn('⚠')}</small>` : ""}</h3>${q.img ? `<img class="fig" src="/pyq/img/${q.img}" alt="Figure for question ${q.n || i}" loading="lazy">` : ""}<div class="o">${q.opts.map((o, k) => `<button type="button"${ok.includes(k) ? ' data-c="1"' : ''}><b>${L[k]}</b><span>${esc(o)}</span></button>`).join('')}</div><div class="ex mg-x" role="status"><div class="mg-x-head">${I('key', 'mg-x-ico')}<span class="mg-x-label">Answer key</span></div><p class="mg-x-key"><b>${ans}</b></p></div></article>`;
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
    sec('years', 'cal', 'Other years', `<div class="yr chips">${years.filter((x) => x !== y).map((x) => card(`/pyq/tnpsc/${x}/`, x, `${tn.filter((q) => q.year === x).length} questions`)).join('')}${card('/pyq/upsc/', 'UPSC', 'Prelims papers')}</div>`);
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
    sec('gs1', 'layers', 'GS Paper I by year', `<div class="yr">${uy.map((y) => card(`/pyq/upsc/${y}/`, y, `${up.filter((q) => q.year === y && q.slug === 'gs1').length} questions`)).join('')}</div>`) +
    sec('csat', 'target', 'CSAT (GS Paper II)', `<div class="yr">${uy.filter((y) => up.some((q) => q.year === y && q.slug === 'csat')).map((y) => card(`/pyq/upsc/${y}/csat/`, y, `${up.filter((q) => q.year === y && q.slug === 'csat').length} questions`)).join('')}</div>`) +
    pyqTopicIntelligence.render(topicAnalysis) +
    sec('tnpsc', 'cal', 'TNPSC by year', `<div class="yr chips">${years.map((x) => card(`/pyq/tnpsc/${x}/`, x, `TNPSC · ${tn.filter((q) => q.year === x).length} questions`)).join('')}</div>`);
  out('pyq/upsc', page({ url, title: `UPSC Prelims Question Papers ${uy[uy.length - 1]}–${uy[0]} with Answers | MindGains`,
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
  const gcards = groups.map((g) => {
    const qs = tn.filter((q) => grp(q) === g), ys = yrs(qs);
    const links = ys.map((y) => { const ps = papersOf(qs.filter((q) => q.year === y)); return ps.map((p) => card(`/pyq/tnpsc/${y}/${p[0].slug}/`, y, `${p[0].paper.includes(' · ') ? p[0].paper.split(' · ')[1] : 'All questions'} · ${p.length} Qs`)).join(''); }).join('');
    return sec(`g-${g.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, paperIcon(g === 'Assistant Conservator of Forests' ? 'acf' : 'gs'), `TNPSC ${esc(g)} previous year papers`, `<div class="yr chips">${links}</div>`, `${n(qs.length)} available questions · ${ys[ys.length - 1]}–${ys[0]}`);
  }).join('');
  const body = hero('TNPSC', 'TNPSC Previous Year Question Papers with Answers', `Group 1, Group 2, Group 2A and Group 4 papers from ${years[years.length - 1]} to ${years[0]}, in English and Tamil. Pick a paper and check every answer as you go. ${n(tn.length)} available questions.`,
    [`${n(tn.length)} available questions`, `${years[years.length - 1]}–${years[0]}`, `${new Set(tn.map((q) => q.year + q.slug)).size} papers`],
    btn(`/pyq/tnpsc/${years[0]}/`, `Start with TNPSC ${years[0]}`, 'play') + btn('#years', 'Browse by year', 'cal', 's'), 'layers') +
    `<nav class="inav" aria-label="On this page">${groups.map((g) => `<a href="#g-${g.toLowerCase().replace(/[^a-z0-9]+/g, '-')}">${esc(g)}</a>`).join('')}<a href="#years">${I('cal')}By year</a></nav>` +
    gcards +
    sec('years', 'cal', 'TNPSC papers by year', `<div class="yr">${years.map((x) => card(`/pyq/tnpsc/${x}/`, x, `${tn.filter((q) => q.year === x).length} questions`)).join('')}</div>`);
  out('pyq/tnpsc', page({ url, title: `TNPSC Previous Year Question Papers ${years[years.length - 1]}–${years[0]} with Answers | MindGains`,
    desc: `TNPSC Group 1, Group 2, Group 2A and Group 4 previous year question papers ${years[years.length - 1]}–${years[0]} with answers, in English and Tamil. ${n(tn.length)} questions, free.`,
    crumbs: [HOME, HUB, ['TNPSC', url]], body }));
}
// hub
out('pyq', page({ url: '/pyq/', title: 'TNPSC & UPSC Previous Year Question Papers with Answers | MindGains',
  desc: `Choose a TNPSC or UPSC exam year and practise available previous year questions online, with answer sources shown. ${Q.length} questions, free.`,
  crumbs: [HOME, HUB],
  body: hero('Previous year questions', 'Attempt TNPSC & UPSC Previous Year Questions Online', `Choose an exam and year, then practise available questions in paper order. Tap each option to check the answer and review its source. ${Q.length.toLocaleString('en-IN')} questions across TNPSC and UPSC.`, [`${Q.length.toLocaleString('en-IN')} available questions`, 'TNPSC', 'UPSC'], '', 'book') +
    `<div class="exams"><div class="exam"><span class="mg-flow-glow" aria-hidden="true"></span><span class="mg-flow" aria-hidden="true"></span><span class="ei">${I('layers')}</span><h3>TNPSC papers</h3><p>${n(tn.length)} questions · Group 1, 2, 2A and 4 · ${years[years.length - 1]}–${years[0]}</p>${btn('/pyq/tnpsc/', 'Open TNPSC papers', 'arrow')}</div><div class="exam up"><span class="mg-flow-glow" aria-hidden="true"></span><span class="mg-flow" aria-hidden="true"></span><span class="ei">${I('landmark')}</span><h3>UPSC prelims</h3><p>${n(up.length)} questions · GS Paper I and CSAT · ${uy[uy.length - 1]}–${uy[0]}</p>${btn('/pyq/upsc/', 'Open UPSC papers', 'arrow')}</div></div>` +
    `<section class="sec" id="tnpsc"><h2>TNPSC</h2><div class="yr">${years.map((x) => card(`/pyq/tnpsc/${x}/`, x, `${tn.filter((q) => q.year === x).length} questions`)).join('')}</div></section>` +
    `<section class="sec" id="upsc"><h2>UPSC prelims</h2><div class="yr">${uy.map((y) => card(`/pyq/upsc/${y}/`, y, `${up.filter((q) => q.year === y).length} questions`)).join('')}</div></section>` }));
// sitemap
const smP = path.join(ROOT, 'sitemap.xml'); let sm = fs.readFileSync(smP, 'utf8');
sm = sm.replace(/\s*<!-- PYQ_START -->[\s\S]*?<!-- PYQ_END -->/, '');
sm = sm.replace('</urlset>', `  <!-- PYQ_START -->\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n  <!-- PYQ_END -->\n</urlset>`);
fs.writeFileSync(smP, sm);
require('./seo/intelligence/apply-guidance.cjs').applyAll(ROOT);
console.log('pages', urls.length);
