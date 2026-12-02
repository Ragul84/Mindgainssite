// Maps verified TNPSC PYQs (official final key or TNPSC answer-ticked booklet; MindGains-answered papers excluded) to the
// Thirukkural adhikaram they test, for internal links. Evidence per match is recorded; only unambiguous matches are kept:
//   - a kural's first line (Tamil, 3+ words) appears in the question or its correct option, or
//   - exactly one adhikaram name (Tamil, or English 6+ chars) appears in the question or its correct option.
// Run: node scripts/thirukkural-pyq-map.cjs  -> scripts/data/thirukkural-pyq.json
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const pyq = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/pyq.json'), 'utf8'));
const K = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/thirukkural.json'), 'utf8'));
const VERIFIED = new Set(['key', 'ticked']);
// Hand-reviewed questions (year/slug/n): the kural is identified from its quoted or paraphrased text; null = exclude.
const REVIEWED = {
  '2021/group-1/85': { ch: 39, why: 'reviewed: paraphrases kural 383 (தூங்காமை கல்வி துணிவுடைமை), adhikaram 39 இறைமாட்சி' },
  '2021/group-1/90': { ch: 63, why: 'reviewed: answer is kural 623 (இடும்பைக்கு இடும்பை படுப்பர்), adhikaram 63 இடுக்கண் அழியாமை' },
  '2024/group-1/101': { ch: 79, why: 'reviewed: kural 788 (உடுக்கை இழந்தவன் கைபோல), adhikaram 79 நட்பு' },
  '2021/group-1/95': { ch: 79, why: 'reviewed: kural 783 (நவில்தொறும் நூல்நயம் போலும்), adhikaram 79 நட்பு' },
  '2021/group-1/94': { ch: 100, why: 'reviewed: quotes kural 997 (அரம்போலும் கூர்மையரேனும்), adhikaram 100 பண்புடைமை' },
  '2023/acf/32': { ch: 22, why: 'reviewed: asks the meaning of "Oppuravu" in Thirukkural, adhikaram 22 ஒப்புரவறிதல்' },
  '2024/group-2/34': { ch: 11, why: 'reviewed: kural 104 (தினைத்துணை நன்றி செயினும்), adhikaram 11 செய்ந்நன்றியறிதல்' },
};
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();
const chOfKural = (n) => K.chapters.find((c) => n >= c.s && n <= c.e);
const firstWords = (s, n) => norm(s).split(' ').slice(0, n).join(' ');
const byCh = {};
let considered = 0;
for (const q of pyq) {
  if (q.exam !== 'tnpsc' || !VERIFIED.has(q.src)) continue;
  const correct = Array.isArray(q.opts) && Number.isInteger(q.a) ? q.opts[q.a] : '';
  const text = ' ' + norm(q.q + ' ' + correct) + ' ';
  if (!/குறள்|திருக்குறள்|kural|valluvar|வள்ளுவ|adhikaram|அதிகாரம்/i.test(q.q + correct)) continue;
  considered++;
  let hit = null;
  for (const k of K.kurals) {
    const fw = firstWords(k.l1, 3);
    if (fw.split(' ').length === 3 && text.includes(' ' + fw + ' ')) { hit = { ch: chOfKural(k.n).n, why: `kural ${k.n} quoted` }; break; }
  }
  const id = `${q.year}/${q.slug}/${q.n}`;
  if (REVIEWED[id] !== undefined) hit = REVIEWED[id] && { ch: REVIEWED[id].ch, why: REVIEWED[id].why };
  else if (!hit) {
    // English chapter names are ordinary words ("The Land", "Giving"): accept them only when the question names a chapter
    const asksChapter = /chapter|adhikaram|அதிகாரம்/i.test(q.q);
    const names = K.chapters.filter((c) => (norm(c.ta).length >= 5 && text.includes(' ' + norm(c.ta) + ' ')) || (asksChapter && norm(c.en).length >= 6 && text.includes(' ' + norm(c.en) + ' ')));
    if (names.length === 1) hit = { ch: names[0].n, why: `adhikaram name "${names[0].ta}" / "${names[0].en}"` };
  }
  if (!hit) continue;
  (byCh[hit.ch] ||= []).push({ exam: 'TNPSC', year: q.year, paper: q.paper, n: q.n, url: `/pyq/tnpsc/${q.year}/${q.slug}/`, provenance: q.src === 'key' ? 'official final key' : 'TNPSC answer-ticked booklet', evidence: hit.why });
}
const out = { generated_from: 'scripts/data/pyq.json (src key|ticked only)', considered, adhikarams: byCh };
fs.writeFileSync(path.join(ROOT, 'scripts/data/thirukkural-pyq.json'), JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify({ considered, matched: Object.values(byCh).flat().length, adhikarams: Object.keys(byCh).length }));
for (const [c, v] of Object.entries(byCh)) console.log(c, v.map((x) => `${x.year} ${x.paper} Q${x.n} (${x.evidence})`).join(' | '));
