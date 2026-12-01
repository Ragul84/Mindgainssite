/*
 * MGExplain: presentation-only formatter for quiz explanations.
 * One file, two users: the static page builder (scripts/build-static-seo-content.cjs, via require) and the
 * interactive player (assets/quiz-search.js, via <script>). It never invents facts. It
 *   1. tidies generation junk that is reliably detectable (see clean()),
 *   2. splits the text into lines/steps,
 *   3. derives a "key step" for worked maths (the final equation of the working),
 *   4. wraps equations and styles fractions / powers with CSS-only markup.
 * The full explanation text stays in the DOM. Slashes, carets and underscores that are restyled are kept as
 * visually-hidden characters, so copy/paste and crawlers still read "3/8", "x^2".
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MGExplain = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

  // ── cleanup ───────────────────────────────────────────────────────────────
  // Sentence split: ". " + capital/digit/opening symbol, without splitting abbreviations or initials.
  const ABBR = /(?:\b(?:e\.g|i\.e|Rs|No|Dr|Mr|Mrs|Ms|St|Fig|vs|etc|viz|approx|ca|cf|Sr|Jr|Prof)|\b[A-Z])\.$/;
  function sentences(line) {
    const parts = line.split(/(?<=[.!?])\s+(?=[A-Z0-9(√α-ωΑ-ΩΔ'"‘“\u0B80-\u0BFF])/);
    const out = [];
    for (const p of parts) {
      const prev = out[out.length - 1];
      if (out.length && (ABBR.test(prev) || /(?:^|[\s:(])\d{1,2}\.$/.test(prev))) out[out.length - 1] += ' ' + p; else out.push(p);
    }
    return out.map((s) => s.trim()).filter(Boolean);
  }
  // Bookkeeping that leaked from key-fixing passes ("answer_index", "Correct index is 3", "options updated").
  const META = /\b(?:answer_index|(?:correct|my|new|updated|right) (?:answer )?(?:option )?index|option index|index [0-3]\b|options? (?:are |is )?(?:updated|adjusted)|correct options updated|adjust(?:ing|ed)? (?:the )?options|need to correct (?:the )?answer|(?:is|are|corresponds? to|equals?) (?:option|index) ?\d\b|Correction:|choose [^.]{1,24} as (?:the )?option)/i;
  // A sentence that only narrates re-checking: no numbers, no equations.
  const FILLER = /^(?:wait|hmm+|oops|actually|let me|let's|let us|i need to|i should|i will|re-?check|re-?evaluat|re-?calcul|re-?verify|re-?do|rechecking)\b/i;
  const LEAD = /^(?:(?:wait|hmm+|oops)\b[\s,.:;!\u2014-]*)(?:(?:let me|let's|i will|i'll)\s+)?(?:(?:re-?check|re-?calc\w*|re-?evaluat\w*|re-?verify|check(?:ing)?)\b[\s,.:;!\u2014-]*)?/i;
  const SOLVER_LABEL = /^(?:exact rational arithmetic|linear equation \(general form\)): (?=the result is)/;
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\u0B80-\u0BFF=+\-*\/^().]+/g, ' ').trim();

  // Returns { units: string[], removed: {...counts} }. Never returns an empty unit list for non-empty input.
  function clean(text) {
    const src = String(text == null ? '' : text).replace(/\r/g, '').trim();
    const removed = { draft: 0, meta: 0, filler: 0, lead: 0, label: 0, repeat: 0, markdown: 0 };
    if (!src) return { units: [], removed };
    let body = src;
    const ce = body.match(/Corrected explanation:\s*/i);
    if (ce) { body = body.slice(ce.index + ce[0].length); removed.draft++; }
    body = body.replace(SOLVER_LABEL, () => { removed.label++; return ''; });
    // Markdown bold markers that leaked from the generator ("**Capacitance:**")
    if (/\*\*[^*\n]{1,80}\*\*/.test(body)) { body = body.replace(/\*\*([^*\n]{1,80})\*\*/g, '$1'); removed.markdown++; }
    let units = [];
    for (const raw of body.split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      // Keep a numbered/bulleted line whole; otherwise split into sentences.
      for (const s of (line.length < 70 ? [line] : sentences(line))) units.push(s);
    }
    const kept = [], seen = new Set();
    for (let u of units) {
      if (META.test(u)) { removed.meta++; continue; }
      if (FILLER.test(u) && !/[0-9=]/.test(u) && u.length < 140) { removed.filler++; continue; }
      const stripped = u.replace(LEAD, '');
      if (stripped !== u && stripped.trim()) { u = stripped.trim().replace(/^[a-z](?=[a-z]{2})/, (c) => c.toUpperCase()); removed.lead++; }
      const k = norm(u);
      if (k.length >= 12 && seen.has(k)) { removed.repeat++; continue; }
      seen.add(k);
      kept.push(u);
    }
    if (!kept.length) return { units: units.length ? units : [src], removed: { draft: 0, meta: 0, filler: 0, lead: 0, label: 0, repeat: 0, markdown: 0 } };
    return { units: kept, removed };
  }

  // ── maths markup ──────────────────────────────────────────────────────────
  const STOP = new Set('so is are the then and we get gets gives give thus therefore hence be of to a an that which as by with has have if when now using use becomes become for from in on at it its this these those find finding put substituting substitute simplify simplifying solve solving given where whose also but or not no yes can will'.split(' '));
  const UNIT = /^(?:cm|mm|m|km|kg|g|mg|s|sec|min|h|hr|hrs|units?|sq|cm²|m²|cm³|m³|km²|°|%|Rs|₹|eV|J|kJ|N|V|A|Hz|W|mol|L|mL|ml|years?|days?|rupees?|metres?|meters?)\W*$/i;
  function mathy(tok) {
    const core = tok.replace(/[.,;:!?]+$/, '');
    if (!core) return false;
    if (/[=+×÷*\/^√%±<>≤≥≈⇒→∴²³¹⁰⁴-⁹₀-₉]/.test(core)) return true;
    if (/^\(/.test(core)) return true;
    if (/^\W*\d/.test(core) || /\d\W*$/.test(core)) return true;
    if (/^[A-Za-zα-ωΑ-ΩΔλμπθ]$/.test(core)) return true;
    if (/^[A-Za-zα-ωΑ-ΩΔ][A-Za-z0-9_₀-₉'′]{0,5}\([^)]*\)?$/.test(core)) return true;   // P(Red), f(x)
    if (/^[()\-−]+$/.test(core)) return true;
    return false;
  }
  // [{t:'text'|'eq', s}] segments for one unit
  function segment(u) {
    const re = /\S+/g, toks = []; let m;
    while ((m = re.exec(u))) toks.push({ s: m[0], i: m.index, e: m.index + m[0].length });
    if (!/=/.test(u) || toks.length > 80) return [{ t: 'text', s: u }];
    const spans = []; let i = 0;
    while (i < toks.length) {
      if (!toks[i].s.includes('=')) { i++; continue; }
      // grow left over mathy tokens (stop at a token that ended a clause)
      let a = i;
      while (a > 0 && mathy(toks[a - 1].s) && !/[,;:.!?]$/.test(toks[a - 1].s)) a--;
      if (a > 0) {
        const w = toks[a - 1].s;
        if (!STOP.has(w.toLowerCase()) && /^[A-Za-zα-ωΑ-ΩΔ][A-Za-z0-9_₀-₉'′()]*$/.test(w) && w.length <= 14 && !/[,;:.!?]$/.test(w) && (a - 1 === 0 || !/[A-Za-z]$/.test(toks[a - 2].s) || STOP.has(toks[a - 2].s.toLowerCase()) || /[,;:.!?]$/.test(toks[a - 2].s))) a--;
      }
      // grow right
      let z = i;
      let depth = 0; for (let k = a; k <= i; k++) depth += (toks[k].s.match(/\(/g) || []).length - (toks[k].s.match(/\)/g) || []).length;
      while (z + 1 < toks.length && !/[,;:.!?]$/.test(toks[z].s.replace(/\)+[.,;:!?]*$/, ')')) ) {
        const nx = toks[z + 1].s;
        if (!(mathy(nx) || depth > 0)) break;
        depth += (nx.match(/\(/g) || []).length - (nx.match(/\)/g) || []).length;
        z++;
        if (/[,;.!?]$/.test(nx) && depth <= 0) break;
      }
      if (z + 1 < toks.length && !/[,;:.!?]$/.test(toks[z].s) && UNIT.test(toks[z + 1].s)) z++;
      spans.push([a, z]); i = z + 1;
    }
    if (!spans.length) return [{ t: 'text', s: u }];
    const out = []; let pos = 0;
    for (const [a, z] of spans) {
      let from = toks[a].i, to = toks[z].e;
      const tail = u.slice(from, to).match(/[.,;:!?]+$/);       // keep trailing punctuation outside the equation
      if (tail) to -= tail[0].length;
      if (from < pos) continue;
      if (from > pos) out.push({ t: 'text', s: u.slice(pos, from) });
      out.push({ t: 'eq', s: u.slice(from, to) });
      pos = to;
    }
    if (pos < u.length) out.push({ t: 'text', s: u.slice(pos) });
    // Whole line is one equation → fine as is.
    return out;
  }
  const FR = /(?<![\w.\/]|\/\s)(\d+(?:\.\d+)?)\s?\/\s?(\d+(?:\.\d+)?)(?![\w\/]|\.\d|\s?\/)/g;
  function mathify(rawText) {
    let s = esc(rawText);
    // powers and subscripts first (they produce tags; fractions never touch tag text because digits there are single)
    s = s.replace(/(?<=[\w)\]])\^(\d{1,3}|\([^)]{1,12}\))/g, (_, p) => p.charAt(0) === '(' ? `<sup><span class="mg-sr">^(</span>${p.slice(1, -1)}<span class="mg-sr">)</span></sup>` : `<sup><span class="mg-sr">^</span>${p}</sup>`);
    s = s.replace(/(?<=[A-Za-z])_(\d{1,2}|[a-z]{1,2})(?![A-Za-z0-9])/g, (_, p) => `<sub><span class="mg-sr">_</span>${p}</sub>`);
    s = s.replace(FR, (_, n, d) => `<span class="mg-frac"><span class="mg-n">${n}</span><span class="mg-sr">/</span><span class="mg-d">${d}</span></span>`);
    return s;
  }
  const STAR = /(?<=[\d)\]A-Za-z])\s?\*\s?(?=[\d(A-Za-z])/g;
  function inline(u, wholeEq) {
    u = u.replace(STAR, ' × ');
    let segs;
    if (wholeEq) {
      const tail = u.match(/[.,;:!?]+$/);
      segs = [{ t: 'eq', s: tail ? u.slice(0, -tail[0].length) : u }];
      if (tail) segs.push({ t: 'text', s: tail[0] });
    } else segs = segment(u);
    return segs.map((g) => g.t === 'eq' ? `<span class="mg-eq">${mathify(g.s)}</span>` : mathify(g.s)).join('');
  }
  // "label = value" lines are one equation
  const isEqLine = (u) => /^[^=]{1,72}(?:=[^=]{1,60}){1,3}$/.test(u) && !/[a-z]{2,}[.!?]\s+[A-Z]/.test(u) && !/[,;]/.test(u.replace(/\d,\d/g, '')) && u.split(/\s+/).length <= 18 && !/\b(?:is|are|given|so|which|where|because|since|hence|therefore|thus)\b/i.test(u.split('=')[0]) && !/[:.]/.test(u.split('=')[0].replace(/\d\.\d/g, ''));

  // ── structure ─────────────────────────────────────────────────────────────
  function isMath(units) {
    const eq = units.filter((u) => /=/.test(u) && /\d/.test(u)).length;
    return eq >= 1 && (eq >= 2 || /[+×*÷\/^]|\d\s?[-−]\s?\d/.test(units.join(' ')));
  }
  function keyOf(units) {
    for (let i = units.length - 1; i >= Math.max(0, units.length - 2); i--) {
      const u = units[i].replace(/[.!?]+$/, '');
      if (/=/.test(u)) {
        const eqs = segment(u).filter((g) => g.t === 'eq');
        const last = eqs[eqs.length - 1];
        if (last) {
          const parts = last.s.split('=').map((x) => x.trim());
          if (parts.length >= 2) {
            const lhs = parts[0], rhs = parts[parts.length - 1];
            if (lhs && rhs && lhs.length <= 40 && rhs.length <= 32 && !/[a-z]{4,}\s+[a-z]{4,}\s+[a-z]{4,}/i.test(rhs) && lhs !== rhs) return `${lhs} = ${rhs}`;
          }
        }
      }
      const m = u.match(/\b(?:answer|result|value|probability|area|perimeter|volume)\s+is\s+([^,.;=]{1,30})$/i);
      if (m && /\d/.test(m[1])) return m[1].trim();
    }
    return null;
  }
  function parse(text) {
    const { units, removed } = clean(text);
    const math = units.length >= 2 && isMath(units);
    return { units, removed, mode: units.length <= 1 ? 'single' : math ? 'math' : 'prose', key: math && units.length >= 3 ? keyOf(units) : null };
  }

  const ICON = '<svg class="mg-x-ico" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M9 21h6M10 17h4M12 3a6 6 0 0 0-3.6 10.8c.4.3.6.8.6 1.2V16h6v-1c0-.4.2-.9.6-1.2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const KEYICO = '<svg class="mg-x-kico" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const TAMIL = /[\u0B80-\u0BFF]/;

  // Full explanation block. `label` keeps the word "Explanation" in the text for crawlers and screen readers.
  function html(text, opts) {
    const p = parse(text);
    if (!p.units.length) return '';
    const o = opts || {};
    const ta = TAMIL.test(p.units.join(' ')) ? ' mg-x-ta' : '';
    const head = `<div class="mg-x-head">${ICON}<span class="mg-x-label">Explanation</span></div>`;
    let body = '';
    if (p.mode === 'single') {
      body = `<p class="mg-x-solo">${inline(p.units[0], isEqLine(p.units[0]))}</p>`;
    } else if (p.mode === 'math') {
      if (p.key) body += `<p class="mg-x-key">${KEYICO}<span class="mg-x-klabel">Key step</span><span class="mg-eq mg-eq-key">${mathify(p.key)}</span></p>`;
      body += `<ol class="mg-x-steps">${p.units.map((u) => `<li><span class="mg-x-t">${inline(u, isEqLine(u))}</span></li>`).join('')}</ol>`;
    } else {
      body += `<p class="mg-x-lead">${inline(p.units[0], false)}</p>`;
      const rest = p.units.slice(1);
      body += rest.length === 1 ? `<p class="mg-x-more">${inline(rest[0], false)}</p>`
        : `<ul class="mg-x-points">${rest.map((u) => `<li>${inline(u, false)}</li>`).join('')}</ul>`;
    }
    return `<div class="mg-x mg-x-${p.mode}${ta}${o.cls ? ' ' + esc(o.cls) : ''}">${head}${body}</div>`;
  }

  return { html, parse, clean, esc, version: '1' };
}));
