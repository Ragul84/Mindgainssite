/* MindGains quiz search: one engine for the /quiz/ hub and every exam / subject page that has #quiz-search.
 * Searches a build-time index (assets/mg-search-index.<hash>.json: exams, subjects, topics with bank keywords, PYQ papers, Thirukkural
 * adhikarams) - never the question text. Field-weighted scorer, class / exam / group / year facets, synonyms + Tamil glossary,
 * typo tolerance, grouped results, keyboard navigation, ?q= deep links, recents, empty-state chips.
 * Exports (node + browser): MGSearch.create(index) -> { search(q), suggest(q), parse(q) }.  Index is built by scripts/build-search-index.cjs. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.MGSearch = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TAMIL = /[\u0B80-\u0BFF]/;
  var W = { t: 6, a: 4.5, k: 2.8, s: 2.5 };           // title, aliases, bank keywords, sub (exam / subject names)
  var ROMAN = { i: '1', ii: '2', iii: '3', iv: '4' };
  var FREE = { year: 1, years: 1, answers: 1, with: 1 };
  var KIND_PRIOR = { e: 1.0, s: 0.7, h: 0.9, q: 0.3, p: 0.3, t: 0.2 };

  function norm(s) {
    s = String(s == null ? '' : s).normalize('NFC').toLowerCase().replace(/&/g, ' and ').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ');
    s = s.replace(/\b(class|std|standard|grade|cl)\s*(\d{1,2})(?=[a-z]|\b)/g, '$1 $2 ').replace(/\b(group|grp|gr|g)(\d)/g, '$1 $2');
    s = s.replace(/\b(\d{1,2})(st|nd|rd|th)\b/g, '$1 th').replace(/\b(\d{1,2})([a-z]{3,})/g, '$1 $2');
    return s.replace(/\s+/g, ' ').trim();
  }
  function toks(s) { return s ? norm(s).split(' ').filter(Boolean) : []; }

  // Damerau-Levenshtein with an early exit (returns max+1 when over the limit)
  function dist(a, b, max) {
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var p2 = null, p1 = [], i, j, c, min;
    for (j = 0; j <= lb; j++) p1[j] = j;
    for (i = 1; i <= la; i++) {
      var cur = [i]; min = i;
      for (j = 1; j <= lb; j++) {
        c = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        var v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + c);
        if (p2 && i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, p2[j - 2] + 1);
        cur[j] = v; if (v < min) min = v;
      }
      if (min > max) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[lb];
  }
  function typoLimit(t) { var n = t.length; if (TAMIL.test(t)) return n >= 10 ? 2 : n >= 6 ? 1 : 0; return n >= 8 ? 2 : n >= 4 ? 1 : 0; }

  // how well does query token `q` match any word in `arr`?  1 exact, .8 prefix, .5 typo / inside a word.  `pos` = decay by position (keywords)
  function tokenScore(q, arr, isLast, pos, exact, fuzzy) {
    var best = 0, lim = exact || (pos && q.length < 5) ? 0 : typoLimit(q), n = arr.length;
    for (var i = 0; i < n; i++) {
      var w = arr[i], s = 0;
      if (w === q) s = 1;
      else if (!exact && q.length >= (isLast ? 2 : 3) && w.length > q.length && w.lastIndexOf(q, 0) === 0) s = 0.5 + 0.35 * (q.length / w.length);
      else if (!exact && q.length >= 6 && w.length > q.length && w.indexOf(q) > 0) s = 0.4;
      else if (lim && Math.abs(w.length - q.length) <= lim && (w.charAt(0) === q.charAt(0) || (q.length >= 6 && lim === 1))) {
        s = fuzzy.get(w);
        if (s === undefined) {
          var d = dist(q, w, lim);
          s = d <= lim ? (d === 1 ? 0.6 : 0.5) : 0;
          if (!s && isLast && q.length >= 5 && w.length > q.length && dist(q, w.slice(0, q.length), 1) <= 1) s = 0.45;
          fuzzy.set(w, s);
        }
      }
      if (s && pos) s *= 1 - 0.3 * (i / Math.max(1, n));
      if (s > best) { best = s; if (best === 1 && !pos) break; }
    }
    return best;
  }

  // URL slug of an NCERT chapter title (same rule as the chapter table): "India's Cultural Roots" -> "indias-cultural-roots"
  function slugify(t) { return String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  // chapter pages are stored compactly in index.c; rebuild them as normal 'q' rows (once)
  function expandChapters(index) {
    var c = index.c; if (!c || index.cx) return index; index.cx = 1;
    c.r.forEach(function (r) {
      var sub = c.s[r[0]], cls = r[1], slug = r[4] || slugify(r[3]);
      index.e.push(['q', r[3] + ' Class ' + cls, '/ncert/' + sub + '/class' + cls + '/' + slug + '/', 'NCERT ' + c.l[r[0]] + ' Chapter ' + r[2],
        'class ' + cls + ' ' + cls + 'th ncert chapter ' + slug.replace(/-/g, ' ') + (r[6] ? ' ' + r[6] : ''), r[7], 'ncert', cls, null, null, r[5]]);
    });
    return index;
  }
  function create(index) {
    expandChapters(index);
    var stop = {}; (index.s || []).forEach(function (w) { stop[w] = 1; });
    var examOf = {}; Object.keys(index.x || {}).forEach(function (id) { index.x[id].forEach(function (w) { examOf[norm(w)] = id; }); });
    var syn = {};
    (index.g || []).forEach(function (g) {
      var m = g.map(norm);
      m.forEach(function (w) { var s = syn[w] || (syn[w] = {}); m.forEach(function (o) { if (o !== w) s[o] = 1; }); });
    });
    Object.keys(syn).forEach(function (w) { syn[w] = Object.keys(syn[w]); });
    var synKeys = Object.keys(syn);
    var phrases = (index.h || []).map(function (p) { return [' ' + norm(p[0]) + ' ', ' ' + norm(p[1]) + ' ']; });
    var kuralWords = {}; ['thirukkural', 'kural', 'kurals', 'adhikaram', 'திருக்குறள்', 'குறள்'].forEach(function (w) { kuralWords[w] = 1; });
    var vocab = {};
    var entries = index.e.map(function (r, i) {
      var e = { i: i, k: r[0], title: r[1], url: r[2], sub: r[3] || '', ex: r[6] || null, c: r[7] || null, g: r[8] || null, y: r[9] || null, n: r[10] || 0,
        tt: toks(r[1]), st: toks(r[3]), at: toks(r[4]), kt: toks(r[5]) };
      e.tn = e.tt.join(' ');
      [e.tt, e.st, e.at, e.kt].forEach(function (a) { a.forEach(function (w) { if (w.length >= 4 && !/^\d+$/.test(w)) vocab[w] = (vocab[w] || 0) + 1; }); });
      return e;
    });

    // split a query into facets (class / exam / group / year / adhikaram number) and the remaining text tokens
    function parse(q) {
      var consumed = {};
      var nq = ' ' + norm(q) + ' '; phrases.forEach(function (p) { nq = nq.split(p[0]).join(p[1]); });
      var t = nq.split(' ').filter(Boolean), f = { cls: null, exam: null, grp: null, yr: null, num: null, kural: false }, rest = [], i, w, nx;
      var hasKural = t.some(function (x) { return kuralWords[x] || (syn[x] || []).some(function (y) { return kuralWords[y]; }); });
      f.kural = hasKural;
      for (i = 0; i < t.length; i++) {
        w = t[i]; nx = t[i + 1];
        if (/^(class|std|standard|grade|cl)$/.test(w) && nx && /^\d{1,2}$/.test(nx) && +nx >= 1 && +nx <= 12) { f.cls = +nx; consumed[w] = consumed[nx] = 1; i++; continue; }
        if (/^\d{1,2}$/.test(w) && /^(th|class|std|standard|grade)$/.test(nx || '') && +w >= 1 && +w <= 12 && !hasKural) { f.cls = +w; consumed[w] = consumed[nx] = 1; i++; continue; }
        if (/^(group|grp|gr|g)$/.test(w) && nx && (/^\d[a-z]?$/.test(nx) || ROMAN[nx])) { f.grp = ROMAN[nx] || nx; consumed[w] = consumed[nx] = 1; i++; continue; }
        if (/^(19|20)\d\d$/.test(w)) { f.yr = +w; consumed[w] = 1; continue; }
        if (examOf[w] && !(w === 'railway' && !t.length)) { f.exam = examOf[w]; consumed[w] = 1; continue; }
        if (/^\d+$/.test(w) && !hasKural && +w >= 1 && +w <= 12 && f.cls == null) { f.cls = +w; f.clsImplicit = true; consumed[w] = 1; continue; }
        if (/^\d+$/.test(w) && hasKural && +w >= 1 && +w <= 133) { f.num = +w; continue; }
        if (stop[w]) continue;
        rest.push(w);
      }
      return { facets: f, tokens: rest, text: rest.join(' '), consumed: consumed };
    }

    function expand(tok, isLast) {
      var out = [{ w: tok, m: 1 }], seen = {}; seen[tok] = 1;
      (syn[tok] || []).forEach(function (o) { if (!seen[o]) { seen[o] = 1; out.push({ w: o, m: 0.9 }); } });
      if (isLast && tok.length >= 2) synKeys.forEach(function (k) { if (k.length > tok.length && k.lastIndexOf(tok, 0) === 0) (syn[k] || []).concat([k]).forEach(function (o) { if (!seen[o]) { seen[o] = 1; out.push({ w: o, m: 0.8 }); } }); });
      return out;
    }

    function scoreAll(p, partial) {
      var f = p.facets, T = p.tokens, nT = T.length, hasF = f.cls != null || f.exam || f.grp || f.yr != null || f.num != null;
      var cands = T.map(function (t, i) { return expand(t, i === nT - 1).map(function (candidate) { candidate.fuzzy = new Map(); return candidate; }); });
      var out = [];
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i], k = e.k, pen = 0, bonus = 0, pos = 0;
        // ── facets: hard filters with a few soft exceptions (hubs of a matching exam stay, ranked lower)
        if (f.exam) {
          if (e.ex) { if (e.ex !== f.exam) continue; bonus += 2.5; pos++; } else if (!((k === 'h' || (k === 't' && f.kural)) && nT)) continue;
        }
        if (f.cls != null) {
          if (e.c) { if (e.c !== f.cls) continue; bonus += 3; pos++; }
          else if (k === 's' && (e.ex === 'ncert' || e.ex === 'samacheer')) pen -= 2; else if (k === 'e' && f.exam) pen -= 1; else continue;
        }
        if (f.grp) {
          if (e.g) { if (e.g !== f.grp) continue; bonus += 3; pos++; } else if (k === 'e' || k === 'h' || k === 'p') pen -= 1.2; else continue;
        }
        if (f.yr != null) {
          if (e.y) { if (e.y !== f.yr) continue; bonus += 3; pos++; } else if (k === 'e' || k === 'h') pen -= 1.2; else continue;
        }
        if (f.num != null && k === 't') { if (e.n !== f.num) continue; bonus += 14; pos++; }
        // ── text tokens: every one must match somewhere (partial mode: at least half)
        var sum = 0, hit = 0;
        for (var j = 0; j < nT; j++) {
          var isLast = j === nT - 1, best = 0;
          for (var c = 0; c < cands[j].length && best < 6; c++) {
            var w = cands[j][c].w, m = cands[j][c].m, s;
            if (k === 't' && c) break;                      // adhikarams match only what was typed (no glossary expansion)
            var ex = c > 0 && w.length < 4;                 // short glossary words (gs, tn, ca) only match whole words
            s = tokenScore(w, e.tt, isLast, false, ex, cands[j][c].fuzzy) * W.t; if (s * m > best) best = s * m;
            s = tokenScore(w, e.at, isLast, false, ex, cands[j][c].fuzzy) * W.a; if (s * m > best) best = s * m;
            s = tokenScore(w, e.st, isLast, false, ex, cands[j][c].fuzzy) * W.s; if (s * m > best) best = s * m;
            s = tokenScore(w, e.kt, isLast, true, ex, cands[j][c].fuzzy) * W.k; if (s * m > best) best = s * m;
          }
          if (best > 0) { sum += best; hit++; }
          else if (!partial) break;
        }
        if (nT) {
          if (hit < (partial ? Math.ceil(nT / 2) : nT)) continue;
          if (partial) sum *= hit / nT;
          if (e.tn === p.text) bonus += 8; else if (e.tn.lastIndexOf(p.text, 0) === 0) bonus += 3; else if (e.tn.indexOf(p.text) >= 0) bonus += 2;
        } else if (!pos) continue;                         // facet-only query: must positively match a facet
        var cov = 0;
        if (nT && e.tt.length) {                           // title words the query does not account for ("Class 10 Social Science" vs "science")
          var tm = 0, un = 0;
          for (var x = 0; x < e.tt.length; x++) {
            var tw = e.tt[x], okw = FREE[tw] || stop[tw] || p.consumed[tw] || (f.cls != null && (tw === 'class' || +tw === f.cls)), y, z;
            for (y = 0; y < nT && !okw; y++) for (z = 0; z < cands[y].length; z++) if (tw === cands[y][z].w || tw.lastIndexOf(cands[y][z].w, 0) === 0) { okw = true; break; }
            if (okw) tm++; else un++;
          }
          if (tm) cov = -0.9 * un;
        }
        var score = sum + bonus + pen + cov + KIND_PRIOR[k] + (e.n && k !== 't' ? Math.log10(e.n + 1) * 0.25 : 0) - (k === 't' ? 0 : e.tt.length * 0.04);
        if (k === 't') score -= e.n * 0.0005;               // keep adhikarams in reading order
        if (k === 'p' && e.y) score += (e.y - 2000) * 0.01; // newest paper first
        out.push({ e: e, score: score });
      }
      out.sort(function (a, b) { return b.score - a.score || a.e.i - b.e.i; });
      if (nT) {                                              // drop weak fuzzy hits: below 40% of the best result of the same kind
        var top = {}; out.forEach(function (r) { if (top[r.e.k] == null) top[r.e.k] = r.score; });
        var all = out.length ? out[0].score : 0;
        out = out.filter(function (r) { return r.e.k === 't' || (r.score >= top[r.e.k] * 0.4 && r.score >= all * 0.3); });
      }
      return out;
    }

    var GROUPS = [['e', 'Exams'], ['s', 'Subjects'], ['q', 'Quizzes'], ['p', 'Previous year papers'], ['t', 'Thirukkural'], ['h', 'Pages']];
    var CAPS = { e: 3, s: 4, q: 6, p: 5, t: 5, h: 2 };
    // search(q, {cap}) -> { parsed, total, partial, groups:[{kind,label,total,items:[{e,score}]}] }
    function search(q, opts) {
      opts = opts || {}; var p = parse(q);
      if (!p.tokens.length && p.facets.cls == null && !p.facets.exam && !p.facets.grp && p.facets.yr == null) return { parsed: p, total: 0, partial: false, groups: [] };
      var res = scoreAll(p, false), partial = false;
      if (!res.length && p.tokens.length > 1) { res = scoreAll(p, true); partial = res.length > 0; }
      var by = {}; res.forEach(function (r) { (by[r.e.k] = by[r.e.k] || []).push(r); });
      var groups = GROUPS.filter(function (g) { return by[g[0]]; }).map(function (g) {
        var all = by[g[0]], cap = opts.cap === 0 ? all.length : (opts.cap || CAPS[g[0]]);
        return { kind: g[0], label: g[1], total: all.length, items: all.slice(0, cap), best: all[0].score };
      });
      groups.sort(function (a, b) { return b.best - a.best; });
      return { parsed: p, total: res.length, partial: partial, groups: groups };
    }

    // "did you mean": closest known word for each unknown query word, kept only when the corrected query finds something
    function suggest(q) {
      var p = parse(q), changed = false, out = p.tokens.map(function (t) {
        if (vocab[t] || syn[t] || t.length < 4 || /^\d+$/.test(t)) return t;
        var lim = Math.min(2, Math.max(1, typoLimit(t))), best = null, bd = 9, bf = 0;
        for (var w in vocab) {
          if (Math.abs(w.length - t.length) > lim) continue;
          var d = dist(t, w, lim);
          if (d <= lim && (d < bd || (d === bd && vocab[w] > bf))) { best = w; bd = d; bf = vocab[w]; }
        }
        if (best) { changed = true; return best; } return t;
      });
      if (!changed) return null;
      var fx = p.facets, parts = out.slice();
      if (fx.exam) parts.unshift(fx.exam); if (fx.cls != null) parts.push('class ' + fx.cls);
      var s = parts.join(' ');
      return search(s).total ? s : null;
    }
    return { search: search, suggest: suggest, parse: parse, size: entries.length };
  }

  var api = { create: create, expand: expandChapters, slugify: slugify, norm: norm, dist: dist };
  if (typeof document === 'undefined') return api;

  // ───────────────────────────── UI ─────────────────────────────
  var cs = document.currentScript;
  var script = cs || document.querySelector('script[data-index]');
  var INDEX_URL = (script && script.getAttribute('data-index')) || '/assets/mg-search-index.json';
  var input = document.getElementById('quiz-search'), box = document.getElementById('quiz-search-results');
  if (!input || !box) return api;
  var form = input.form, wrap = (form && form.classList.contains('mgs')) ? form : input.parentNode;
  var isHub = /^\/quiz\/?$/.test(location.pathname);
  var page = document.getElementById('mgs-page');
  var engine = null, loading = null, composing = false, activeIdx = -1, lastQ = '', RKEY = 'mg_recent_q', uid = 0;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  box.className = 'mgs-pop'; box.hidden = true; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Search suggestions');
  wrap.classList.add('mgs-wrap');
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-controls', box.id);
  input.setAttribute('autocomplete', 'off'); input.setAttribute('autocapitalize', 'none'); input.setAttribute('spellcheck', 'false'); input.setAttribute('enterkeyhint', 'search');
  if (!input.getAttribute('aria-label') && !document.querySelector('label[for="quiz-search"]')) input.setAttribute('aria-label', 'Search quizzes');
  if (!input.name) input.name = 'q';
  if (form) form.setAttribute('role', form.getAttribute('role') || 'search');

  function load() {
    if (engine) return Promise.resolve(engine);
    if (!loading) loading = fetch(INDEX_URL).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { engine = create(j); engine.popular = j.p || []; return engine; });
    return loading;
  }
  function recents() { try { return JSON.parse(localStorage.getItem(RKEY) || '[]').filter(function (x) { return typeof x === 'string'; }).slice(0, 5); } catch (e) { return []; } }
  function remember(q) {
    q = (q || '').trim(); if (q.length < 2) return;
    try { var r = recents().filter(function (x) { return x.toLowerCase() !== q.toLowerCase(); }); r.unshift(q); localStorage.setItem(RKEY, JSON.stringify(r.slice(0, 5))); } catch (e) { /* private mode */ }
  }
  function hl(title, tokens) {
    var low = title.normalize('NFC').toLowerCase(), marks = [];
    if (low.length !== title.length) return esc(title);
    tokens.forEach(function (t) { if (t.length < 2) return; var i = low.indexOf(t); while (i >= 0) { if (i === 0 || !/[\p{L}\p{N}]/u.test(low.charAt(i - 1))) marks.push([i, i + t.length]); i = low.indexOf(t, i + t.length); } });
    if (!marks.length) return esc(title);
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var m = [marks[0]]; marks.slice(1).forEach(function (x) { var l = m[m.length - 1]; if (x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else m.push(x); });
    var out = '', pos = 0; m.forEach(function (x) { out += esc(title.slice(pos, x[0])) + '<mark>' + esc(title.slice(x[0], x[1])) + '</mark>'; pos = x[1]; });
    return out + esc(title.slice(pos));
  }
  function hlWords(p) { return p.tokens.concat(Object.keys(p.consumed || {})); }
  function subLine(e) {
    var parts = [];
    if (e.k === 't') parts.push('Adhikaram ' + e.n, e.sub);
    else { if (e.sub) parts.push(e.sub); if (e.n) parts.push(e.n.toLocaleString('en-IN') + ' ' + (e.k === 'p' ? 'questions' : 'questions')); }
    return parts.join(' · ');
  }
  function row(it, hlTokens, big) {
    var e = it.e, id = 'mgs-o' + (++uid);
    return '<a class="mgs-row k-' + e.k + (big ? ' big' : '') + '" id="' + id + '" role="option" aria-selected="false" href="' + esc(e.url) + '" data-k="' + e.k + '"><span class="mgs-tx"><b' + (TAMIL.test(e.title) ? ' lang="ta"' : '') + '>' + hl(e.title, hlTokens) + '</b><small>' + esc(subLine(e)) + '</small></span><i class="mgs-go" aria-hidden="true"></i></a>';
  }
  function chips(list, cls) { return list.map(function (c) { var q = c.q || c, l = c.label || c; return '<a class="mgs-chip ' + (cls || '') + '" href="/quiz/?q=' + encodeURIComponent(q) + '" data-q="' + esc(q) + '">' + esc(l) + '</a>'; }).join(''); }
  function emptyState() {
    var r = recents(), h = '';
    if (r.length) h += '<div class="mgs-gl">Recent <button type="button" class="mgs-clear" data-clear>Clear</button></div><div class="mgs-chips">' + chips(r, 'rec') + '</div>';
    h += '<div class="mgs-gl">Popular searches</div><div class="mgs-chips">' + chips(engine ? engine.popular : []) + '</div>';
    h += '<div class="mgs-tip">Try a topic (<em>photosynthesis</em>, <em>DPSP</em>), a class (<em>class 10 maths</em>) or a Tamil word (<em>திருக்குறள்</em>). Press <kbd>/</kbd> to search anywhere.</div>';
    return h;
  }
  function noResults(q) {
    var s = engine.suggest(q), h = '<div class="mgs-none"><b>No match for “' + esc(q) + '”</b>';
    h += s ? '<p>Did you mean <a href="/quiz/?q=' + encodeURIComponent(s) + '" data-q="' + esc(s) + '">' + esc(s) + '</a>?</p>' : '<p>Check the spelling, or try a broader word like a subject or exam.</p>';
    return h + '</div><div class="mgs-gl">Popular searches</div><div class="mgs-chips">' + chips(engine.popular) + '</div>';
  }
  function setOpen(o) { box.hidden = !o; input.setAttribute('aria-expanded', o ? 'true' : 'false'); if (!o) { activeIdx = -1; input.removeAttribute('aria-activedescendant'); } }
  function items() { return Array.prototype.slice.call(box.querySelectorAll('.mgs-row, .mgs-all')); }
  function setActive(i) {
    var it = items(); if (!it.length) return;
    it.forEach(function (n) { n.classList.remove('on'); n.setAttribute('aria-selected', 'false'); });
    activeIdx = (i + it.length) % it.length; var n = it[activeIdx];
    n.classList.add('on'); n.setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', n.id || '');
    if (n.scrollIntoView) n.scrollIntoView({ block: 'nearest' });
  }

  function renderPop() {
    var q = input.value.trim(); lastQ = q; activeIdx = -1; input.removeAttribute('aria-activedescendant');
    if (!engine) { box.innerHTML = '<div class="mgs-load">Loading…</div>'; setOpen(true); return; }
    if (!q) { box.innerHTML = emptyState(); setOpen(true); return; }
    var r = engine.search(q);
    if (!r.total) { box.innerHTML = noResults(q); setOpen(true); return; }
    var hlt = hlWords(r.parsed);
    var h = r.partial ? '<div class="mgs-note">Closest matches</div>' : '';
    r.groups.forEach(function (g) {
      h += '<div class="mgs-gl" role="presentation">' + g.label + '</div>';
      g.items.forEach(function (it) { h += row(it, hlt); });
    });
    var shown = r.groups.reduce(function (a, g) { return a + g.items.length; }, 0);
    if (r.total > shown || !isHub) h += '<a class="mgs-all" id="mgs-all" role="option" aria-selected="false" href="/quiz/?q=' + encodeURIComponent(q) + '">See all ' + r.total + ' result' + (r.total === 1 ? '' : 's') + '<i class="mgs-go" aria-hidden="true"></i></a>';
    box.innerHTML = h; setOpen(true);
  }

  // full results (hub only): every group, 10 per group, "Show more"
  function renderPage(q) {
    if (!page) return;
    q = (q || '').trim();
    if (!q) { page.hidden = true; page.innerHTML = ''; return; }
    var r = engine.search(q, { cap: 0 }), hlt = hlWords(r.parsed);
    var h = '<div class="wrap"><div class="mgs-ph"><h2>' + (r.total ? r.total + ' result' + (r.total === 1 ? '' : 's') + ' for “' + esc(q) + '”' : 'No results for “' + esc(q) + '”') + '</h2><button type="button" class="mgs-x" data-close>Clear search</button></div>';
    if (r.partial) h += '<p class="mgs-note">No exact match, showing the closest ones.</p>';
    if (!r.total) h += noResults(q).replace(/^.*?<\/div>/, function (m) { return m; });
    r.groups.forEach(function (g) {
      h += '<section class="mgs-pg"><h3>' + g.label + ' <span>' + g.total + '</span></h3><div class="mgs-list">';
      g.items.forEach(function (it, i) { h += (i === 10 ? '<div class="mgs-more" hidden>' : '') + row(it, hlt, true); });
      if (g.items.length > 10) h += '</div><button type="button" class="mgs-showmore" data-more>Show ' + (g.items.length - 10) + ' more</button>';
      h += '</div></section>';
    });
    page.innerHTML = h + '</div>'; page.hidden = false;
  }
  function submit(q, scroll) {
    q = (q || '').trim(); if (!q) return;
    remember(q);
    if (!isHub || !page) { location.href = '/quiz/?q=' + encodeURIComponent(q); return; }
    load().then(function () {
      renderPage(q); setOpen(false);
      try { history.replaceState(null, '', '/quiz/?q=' + encodeURIComponent(q)); } catch (e) { /* file:// */ }
      if (scroll !== false) page.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function run() { if (composing) return; load().then(renderPop, function () { box.innerHTML = '<div class="mgs-none"><b>Search is unavailable right now</b><p>Browse the exams below instead.</p></div>'; setOpen(true); }); if (!engine) renderPop(); }

  input.addEventListener('input', run);
  input.addEventListener('focus', function () { load().then(function () { if (document.activeElement === input) renderPop(); }, function () {}); if (!engine) renderPop(); });
  input.addEventListener('compositionstart', function () { composing = true; });
  input.addEventListener('compositionend', function () { composing = false; run(); });
  input.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { if (box.hidden) { renderPop(); } ev.preventDefault(); setActive(activeIdx < 0 ? (k === 'ArrowDown' ? 0 : -1) : activeIdx + (k === 'ArrowDown' ? 1 : -1)); }
    else if (k === 'Enter' && !composing && !ev.isComposing) {
      var it = items()[activeIdx];
      if (it && !box.hidden) { ev.preventDefault(); remember(input.value); if (it.classList.contains('mgs-all')) submit(input.value); else location.href = it.getAttribute('href'); }
      else if (input.value.trim()) { ev.preventDefault(); submit(input.value); }
    } else if (k === 'Escape') { if (!box.hidden) { setOpen(false); ev.preventDefault(); } else if (input.value) { input.value = ''; if (page) renderPage(''); } }
    else if (k === 'Tab') setOpen(false);
  });
  if (form) form.addEventListener('submit', function (ev) { if (input.value.trim()) { ev.preventDefault(); submit(input.value); } else ev.preventDefault(); });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var a = document.activeElement, tn = a && a.tagName;
    if (tn === 'INPUT' || tn === 'TEXTAREA' || tn === 'SELECT' || (a && a.isContentEditable)) return;
    ev.preventDefault(); input.focus(); input.select();
  });
  document.addEventListener('pointerdown', function (ev) { if (!wrap.contains(ev.target)) setOpen(false); });
  function onClick(ev) {
    var t = ev.target.closest ? ev.target.closest('a[data-q], a.mgs-row, a.mgs-all, [data-clear], [data-more], [data-close]') : null; if (!t) return;
    if (t.hasAttribute('data-clear')) { try { localStorage.removeItem(RKEY); } catch (e) { /* ignore */ } renderPop(); input.focus(); return; }
    if (t.hasAttribute('data-more')) { var m = t.parentNode.querySelector('.mgs-more'); if (m) m.hidden = false; t.remove(); return; }
    if (t.hasAttribute('data-close')) { input.value = ''; renderPage(''); try { history.replaceState(null, '', '/quiz/'); } catch (e) { /* ignore */ } input.focus(); return; }
    if (t.hasAttribute('data-q')) { ev.preventDefault(); input.value = t.getAttribute('data-q'); input.focus(); if (box.contains(t) && !/^mgs-chip/.test(t.className) && false) return; if (t.classList.contains('mgs-chip') || t.closest('.mgs-none')) { remember(input.value); renderPop(); if (isHub && page) submit(input.value, false); } return; }
    if (t.classList.contains('mgs-all')) { ev.preventDefault(); submit(input.value); return; }
    if (t.classList.contains('mgs-row')) remember(input.value);
  }
  box.addEventListener('click', onClick);
  if (page) page.addEventListener('click', onClick);
  var hero = document.querySelectorAll('.mgs-try a[data-q]'); Array.prototype.forEach.call(hero, function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); input.value = a.getAttribute('data-q'); input.focus(); load().then(function () { renderPop(); }); }); });

  // deep link + warm-up
  var m = /[?&]q=([^&#]*)/.exec(location.search);
  if (m) { var qv = ''; try { qv = decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { qv = m[1]; } input.value = qv.slice(0, 120); if (qv.trim()) { if (isHub && page) load().then(function () { renderPage(qv); }); else load().then(function () { renderPop(); }); } }
  else if (window.requestIdleCallback) requestIdleCallback(function () { load().catch(function () {}); }, { timeout: 4000 });
  return api;
});
