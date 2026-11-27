'use strict';
// Reproduces the MindWhite app's question identity (utils/redisService.ts normaliseQuestion ->
// utils/questionIdentity.ts canonicalQuestionId) so a migration can keep a row's app ID stable when its
// option text must change. questionIdentity.ts is compiled from the app checkout itself (esbuild, no copy);
// seededRng/shuffleOptionsSeeded are copied verbatim and checked against the app source on load.
const fs = require('fs');
const path = require('path');
const Module = require('module');

const APP = process.env.MINDWHITE_DIR || 'C:/mindwhite';
const SRC_ID = path.join(APP, 'utils/questionIdentity.ts');
const SRC_RS = path.join(APP, 'utils/redisService.ts');

const SEEDED = `function seededRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}`;
const SHUFFLE = `  const rng = seededRng(String(seedText || ''));
  const indices = options.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const newOptions = indices.map((i) => options[i]);
  const newAnswerIndex = indices.indexOf(answerIndex);`;

let cached;
function load() {
  if (cached) return cached;
  const rs = fs.readFileSync(SRC_RS, 'utf8').replace(/\r\n/g, '\n');
  if (!rs.includes(SEEDED) || !rs.includes(SHUFFLE)) throw new Error('app seededRng/shuffleOptionsSeeded changed; update scripts/audit/app_identity.cjs');
  const esbuild = require('esbuild');
  const js = esbuild.transformSync(fs.readFileSync(SRC_ID, 'utf8'), { loader: 'ts', format: 'cjs', target: 'node18' }).code;
  const m = new Module(SRC_ID); m.filename = SRC_ID; m._compile(js, SRC_ID);
  const seededRng = (seedStr) => {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) { h ^= seedStr.charCodeAt(i); h = Math.imul(h, 16777619); }
    let state = h >>> 0;
    return () => { state = (state + 0x6d2b79f5) >>> 0; let t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  const shuffle = (options, answerIndex, seedText) => {
    const rng = seededRng(String(seedText || ''));
    const indices = options.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [indices[i], indices[j]] = [indices[j], indices[i]]; }
    return { options: indices.map((i) => options[i]), answerIndex: indices.indexOf(answerIndex) };
  };
  cached = { id: m.exports, shuffle };
  return cached;
}

// The app's ID for a raw Redis row (same branches as normaliseQuestion).
function appQuestionId(parsed) {
  const { id, shuffle } = load();
  const question = parsed.question_text || parsed.question || parsed.prompt || parsed.passage;
  if (!question) return null;
  const qtype = parsed.question_type || parsed.type || '';
  let options = Array.isArray(parsed.options) ? parsed.options : undefined;
  if (!options && qtype === 'match' && Array.isArray(parsed.pairs)) {
    const rights = parsed.pairs.map((p) => p.right || p.match || p.b || p.value || '').filter(Boolean);
    if (rights.length >= 2) options = rights;
  }
  const raw = typeof parsed.correct_answer === 'number' ? parsed.correct_answer : typeof parsed.answer_index === 'number' ? parsed.answer_index : undefined;
  if (options && options.length >= 2 && (!qtype || /mcq/i.test(qtype)) && typeof raw === 'number' && raw >= 0 && raw < options.length) options = shuffle(options, raw, question).options;
  return id.canonicalQuestionId({ id: parsed.id || parsed.question_id, question, question_text: parsed.question_text, prompt: parsed.prompt, options });
}
const hasStableId = (parsed) => load().id.isStableQuestionId(parsed.id ?? parsed.question_id);

module.exports = { appQuestionId, hasStableId };
