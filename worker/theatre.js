// MindGains Theatre: one live room per hall (Durable Object, WebSocket hibernation).
// Clients connect to /api/theatre/<hall>/ws. The room keeps who sits where, broadcasts the live count
// and seat map, runs MIGA's quiz rounds (question -> answers -> reveal) and a per-show top 5.
// Messages (JSON):
//   client -> {t:'hello', name, seat?}   {t:'sit', seat}   {t:'ans', qid, i}   {t:'react', e}
//   server -> {t:'state', count, seats:{seat:name}, top, quiz?}   {t:'seats', ...}   {t:'quiz', q}
//             {t:'reveal', qid, correct, pct, top}   {t:'react', e, seat}
import { DurableObject } from 'cloudflare:workers';
import TT from '../play/theatre/timetable.json';
import CH from '../play/theatre/chapters.json';
import { dailyBoard, creditPlayback } from './daily-board.mjs';
import { verifyUser } from './auth.js';
import { proUntil, addWatch, watchedToday, recordAnswers, FREE_SECS } from './pro.js';
// PRO_SEATS, SEAT_RE and clean are shared with the engagement hooks (./theatre-hooks.js)
import { PRO_SEATS, SEAT_RE, clean } from './theatre-shared.js';
import { HOOKS, MGPROF } from './theatre-hooks.js';
// Sunday State Rank Mock: hold the hall quiz back around a mock for this hall's exam (weekly window + admin tests)
import { rmHallPauseUntil } from './rank-mock.js';

const DAY_SETS = {"main": {"mon": ["upsc/polity/constitution-features", "upsc/polity/constitutional-bodies", "upsc/polity/dpsp", "upsc/polity/executive", "upsc/polity/federalism", "upsc/polity/fundamental-rights", "upsc/polity/int-relations", "upsc/polity/judiciary", "upsc/polity/local-govt", "upsc/polity/parliament"], "tue": ["upsc/history/ancient-kingdoms", "upsc/history/indus-valley", "upsc/history/medieval-india", "upsc/history/prehistoric"], "wed": ["upsc/geography/agriculture-geo", "upsc/geography/climate", "upsc/geography/environment-eco", "upsc/geography/map-based", "upsc/geography/natural-resources", "upsc/geography/physical-india", "upsc/geography/physical-world", "upsc/geography/population", "upsc/geography/rivers-drainage", "upsc/geography/transport-infra"], "thu": ["upsc/economics/agriculture-eco", "upsc/economics/budget-fiscal", "upsc/economics/economic-reforms", "upsc/economics/industry-msme", "upsc/economics/inflation", "upsc/economics/money-banking", "upsc/economics/national-income", "upsc/economics/poverty-inclusion", "upsc/economics/trade-balance"], "fri": ["upsc/science/biology", "upsc/science/biotech", "upsc/science/chemistry", "upsc/science/defence-tech", "upsc/science/disease-health", "upsc/science/energy", "upsc/science/physics", "upsc/science/space-tech", "upsc/environment/biodiversity", "upsc/environment/climate-change", "upsc/environment/ecology-basics", "upsc/environment/env-laws", "upsc/environment/pollution", "upsc/environment/protected-areas"], "sat": ["upsc/history/1857-revolt", "upsc/history/art-culture", "upsc/history/british-conquest", "upsc/history/gandhi-era", "upsc/history/national-movement", "upsc/history/post-1947"], "sun": ["upsc/polity/constitution-features", "upsc/polity/constitutional-bodies", "upsc/polity/dpsp", "upsc/geography/agriculture-geo", "upsc/geography/climate", "upsc/geography/environment-eco", "upsc/economics/agriculture-eco", "upsc/economics/budget-fiscal", "upsc/economics/economic-reforms"]}, "tnpsc": {"mon": ["tnpsc/polity/constitution-making", "tnpsc/polity/dpsp", "tnpsc/polity/elections", "tnpsc/polity/fundamental-rights", "tnpsc/polity/governance", "tnpsc/polity/judiciary", "tnpsc/polity/local-bodies", "tnpsc/polity/parliament", "tnpsc/polity/preamble", "tnpsc/polity/president-pm", "tnpsc/polity/state-govt", "tnpsc/polity/tn-polity"], "tue": ["tnpsc/history/art-culture", "tnpsc/history/british-rule", "tnpsc/history/chola-pandya", "tnpsc/history/freedom-struggle", "tnpsc/history/gupta-post-gupta", "tnpsc/history/indus-valley", "tnpsc/history/jainism-buddhism", "tnpsc/history/maratha", "tnpsc/history/mauryan", "tnpsc/history/medieval-india", "tnpsc/history/mughal", "tnpsc/history/post-independence", "tnpsc/history/social-reform", "tnpsc/history/tamil-history", "tnpsc/history/unit-viii-tamil-nadu-history-culture", "tnpsc/history/vedic-age", "tnpsc/history/vijayanagara"], "wed": ["tnpsc/geography/earth-universe", "tnpsc/geography/india-climate", "tnpsc/geography/india-physical", "tnpsc/geography/india-resources", "tnpsc/geography/india-rivers", "tnpsc/geography/india-soils", "tnpsc/geography/tn-districts", "tnpsc/geography/tn-geography", "tnpsc/geography/transport-trade", "tnpsc/geography/world-geography", "tnpsc/geography/world-oceans"], "thu": ["tnpsc/economics/agriculture", "tnpsc/economics/banking-finance", "tnpsc/economics/budget-taxation", "tnpsc/economics/current-schemes", "tnpsc/economics/industry", "tnpsc/economics/international-trade", "tnpsc/economics/national-income", "tnpsc/economics/planning", "tnpsc/economics/poverty-welfare", "tnpsc/economics/tn-economy", "tnpsc/economics/unit-ix-development-administration"], "fri": ["tnpsc/science/biology-cells", "tnpsc/science/biology-human", "tnpsc/science/biology-plants", "tnpsc/science/chemistry-acids", "tnpsc/science/chemistry-matter", "tnpsc/science/chemistry-reactions", "tnpsc/science/computer-basics", "tnpsc/science/environment", "tnpsc/science/physics-electricity", "tnpsc/science/physics-motion", "tnpsc/science/physics-optics", "tnpsc/science/science-tech"], "sat": ["tnpsc/tamil/bhakti-literature", "tnpsc/tamil/epic-literature", "tnpsc/tamil/ezhuthu-ilakkanam", "tnpsc/tamil/modern-tamil", "tnpsc/tamil/porul-ilakkanam", "tnpsc/tamil/post-sangam", "tnpsc/tamil/sangam", "tnpsc/tamil/sol-ilakkanam", "tnpsc/tamil/thirukkural", "tnpsc/tamil/tolkappiyam"], "sun": ["tnpsc/history/art-culture", "tnpsc/history/british-rule", "tnpsc/history/chola-pandya", "tnpsc/history/freedom-struggle", "tnpsc/polity/constitution-making", "tnpsc/polity/dpsp", "tnpsc/polity/elections", "tnpsc/polity/fundamental-rights"]}};
const QUIZ_EVERY_MS = 4 * 60 * 1000, ANSWER_MS = 15000;
const BAD = /\b(fuck\w*|shit\w*|bitch\w*|bastard|asshole|dick|madarchod|bhenchod|chutiya|punda|sunni|otha|thevdiya)\b/gi;
const LB = 'https://yuntwerxahgmaoduxvqc.supabase.co/rest/v1/nationlap_scores', LBK = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1bnR3ZXJ4YWhnbWFvZHV4dnFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU3OTk4OTMsImV4cCI6MjA3MTM3NTg5M30.1mFUH9yp55uxN8n9tyRHLFbve36_kpaJs41nPU85S74';
let topCache = { at: 0, ids: [] };
async function todayTop() {   // today's NationLap top 3 (best score per player), refreshed every 5 min
  if (Date.now() - topCache.at < 3e5) return topCache.ids;
  try { const d = new Date().toISOString().slice(0, 10);
    const r = await (await fetch(LB + '?heat_id=eq.turbo-kart-rally&date_key=eq.' + d + '&order=score.desc&limit=60&select=player_id', { headers: { apikey: LBK, Authorization: 'Bearer ' + LBK } })).json();
    const ids = []; for (const x of r) if (x.player_id && !ids.includes(x.player_id)) { ids.push(x.player_id); if (ids.length === 3) break; }
    topCache = { at: Date.now(), ids }; } catch { topCache.at = Date.now() - 24e4; }
  return topCache.ids;
}

export class TheatreHall extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.env = env;
    this.quiz = null; this.board = {}; this.qi = 0; this.chat = [];
    ctx.blockConcurrencyWhile(async () => { this.quiz = (await ctx.storage.get('quiz')) || null; this.board = (await ctx.storage.get('board')) || {}; this.chat = (await ctx.storage.get('chat')) || []; });
  }
  async save() { await this.ctx.storage.put({ quiz: this.quiz, board: this.board }); }
  peers() { return this.ctx.getWebSockets().map((ws) => ({ ws, a: ws.deserializeAttachment() || {} })); }
  seatMap() { const m = {}; for (const { a } of this.peers()) if (a.seat) m[a.seat] = a.name; return m; }
  seatPros() { const m = []; for (const { a } of this.peers()) if (a.seat && a.pro) m.push(a.seat); return m; }
  seatLooks() { const m = {}; for (const { a } of this.peers()) if (a.seat && a.look) m[a.seat] = a.look; return m; }
  top() { return Object.entries(this.board).filter(([, v]) => v.pts > 0).sort((x, y) => y[1].pts - x[1].pts || x[1].ms - y[1].ms).slice(0, 5).map(([id, v]) => ({ name: v.name, seat: v.seat, pts: v.pts })); }
  send(ws, m) { try { ws.send(JSON.stringify(m)); } catch {} }
  all(m) { const s = JSON.stringify(m); for (const ws of this.ctx.getWebSockets()) { try { ws.send(s); } catch {} } }
  broadcastSeats() { this.all({ t: 'seats', count: this.ctx.getWebSockets().length, seats: this.seatMap(), looks: this.seatLooks(), pros: this.seatPros(), ...HOOKS.seatExtras(this) }); }

  async fetch(request) {
    // internal stores on dedicated instances of this class: Duo Streaks ("duo-v1") and the shared profile ("profile-v1")
    if (request.method === 'POST' && new URL(request.url).pathname === '/__duo') return HOOKS.duoFetch(this, request);
    if (request.method === 'POST' && new URL(request.url).pathname === '/__profile') return MGPROF.store(this, request);
    if (request.method === 'POST' && new URL(request.url).pathname === '/__rmpause') return this.rmPauseSet(request);
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
    const hall = new URL(request.url).searchParams.get('hall'); if (hall) await this.ctx.storage.put('hall', hall);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), name: 'Guest', seat: null });
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + QUIZ_EVERY_MS);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    let m; try { m = JSON.parse(raw); } catch { return; }
    const a = ws.deserializeAttachment() || {};
    if (m.t === 'hello') {
      if (Array.isArray(m.look)) a.look = [Math.max(0, Math.min(9, m.look[0] | 0)), Math.max(0, Math.min(9, m.look[1] | 0)), Math.max(0, Math.min(3, m.look[2] | 0)), Math.max(0, Math.min(216, m.look[3] | 0))];   // 3rd value: gender (0 unknown, 1-3)
      a.name = clean(m.name, 20) || 'Guest'; a.pid = clean(m.pid, 64); if (a.pid) a.id = 'p:' + a.pid.slice(0, 40);
      a.host = !!(this.env.THEATRE_ADMIN && m.admin && m.admin === this.env.THEATRE_ADMIN);
      ws.serializeAttachment(a);
      const rmp = await this.rmPausedUntil(Date.now());
      this.send(ws, { t: 'state', ...(rmp ? { paused: 'rankmock', until: rmp } : {}), me: a.id, count: this.ctx.getWebSockets().length, seats: this.seatMap(), looks: this.seatLooks(), pros: this.seatPros(), ...HOOKS.seatExtras(this), top: this.top(), chat: this.chat.slice(-40), next: await this.ctx.storage.getAlarm(), quiz: this.quiz && { qid: this.quiz.qid, from: this.quiz.from, q: this.quiz.q, opts: this.quiz.opts, ends: this.quiz.ends } });
      this.broadcastSeats();
      // invite links: the friend who joins earns the inviter 150 points on tonight's board (once per friend per day)
      const ref = clean(m.ref, 64), uid = m.token ? await verifyUser(String(m.token)) : HOOKS.testUid(this.env, m);
      if (uid) { a.uid = uid; a.pid = uid; a.id = 'p:' + uid.slice(0, 40); a.pro = !!(await proUntil(this.env, uid)); }
      // free allowance: signed-in accounts by account, guests by their player id
      a.who = uid ? 'u:' + uid : a.pid ? 'p:' + a.pid.slice(0, 40) : 'g:' + a.id;
      ws.serializeAttachment(a);
      await HOOKS.onHello(this, ws, a, m);
      const w = a.pro ? 0 : await watchedToday(this.env, a.who);
      this.send(ws, { t: 'pro', pro: !!a.pro, signedIn: !!uid, freeLeft: a.pro ? null : Math.max(0, FREE_SECS - w) });
      if (!a.pro && w >= FREE_SECS) this.send(ws, { t: 'wall' });
      if (a.pro) this.broadcastSeats();
      // only signed-in friends count, and only invites from signed-in accounts (uuid ids)
      if (ref && uid && /^[0-9a-f-]{36}$/i.test(ref) && ref !== uid) {
        const day = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10), k = 'ref:' + day + ':' + uid;
        if (!(await this.ctx.storage.get(k))) {
          await this.ctx.storage.put(k, ref);
          const rid = 'p:' + ref.slice(0, 40), host = this.peers().find((p) => p.a.id === rid);
          const b = this.board[rid] || (this.board[rid] = { name: host ? host.a.name : 'Friend', seat: host ? host.a.seat : null, pts: 0, ms: 0 });
          b.pts += 150; await this.save();
          if (this.__scrBonus) this.__scrBonus(rid, b, 150, a.name);   // auto screens: same +150 on the hall's combined board
          if (host) this.send(host.ws, { t: 'refok', name: a.name, pts: 150 });
          const msg = { name: 'NationLap', sys: 1, text: `🎉 ${a.name} joined on ${b.name}'s invite · ${b.name} +150 pts`, at: 0 };
          this.chat.push(msg); this.all({ t: 'chat', m: msg }); this.all({ t: 'board', top: this.top() });
        }
      }
    } else if (m.t === 'playback') {
      const now = Date.now();
      if (!a.uid || now - (a.lastPlayback || 0) < 29000) return;
      if (!a.pro && (await watchedToday(this.env,a.who)) >= FREE_SECS) return;
      a.lastPlayback = now; ws.serializeAttachment(a);
      await creditPlayback(this.env.GAME_DB,a.uid,a.name,now);
    } else if (m.t === 'tick') {   // the page is open and visible: count 30 s toward today's free allowance
      if (!a.uid) return this.send(ws, { t: 'wall', why: 'signin' });   // watching needs an account
      const now = Date.now(); if (a.pro || now - (a.lt || 0) < 25000) return; a.lt = now; ws.serializeAttachment(a);
      const w = await addWatch(this.env, a.who, 30), left = Math.max(0, FREE_SECS - w);
      this.send(ws, { t: 'free', left }); if (!left) this.send(ws, { t: 'wall' });
    } else if (m.t === 'sit') {
      const seat = String(m.seat || '');
      if (!SEAT_RE.test(seat)) return;
      if (HOOKS.sitLocked(this, ws, a, seat)) return;
      if (PRO_SEATS.has(seat) && !a.pro) return this.send(ws, { t: 'taken', seat, pro: 1 });
      if (this.peers().some((p) => p.ws !== ws && p.a.seat === seat)) return this.send(ws, { t: 'taken', seat });
      a.seat = seat; ws.serializeAttachment(a); this.broadcastSeats();
    } else if (m.t === 'ans') {
      const Q = this.quiz; if (!Q || m.qid !== Q.qid || Date.now() > Q.ends || Q.answers[a.id]) return;
      const i = Number(m.i); if (!Number.isInteger(i) || i < 0 || i >= Q.opts.length) return;
      Q.answers[a.id] = { i, ms: Date.now() - Q.start, name: a.name, seat: a.seat, uid: a.uid || null };
      await this.save();
      this.all({ t: 'answered', qid: Q.qid, n: Object.keys(Q.answers).length });
    } else if (HOOKS.TYPES.has(m.t)) {
      await HOOKS.onMsg(this, ws, a, m);
    } else if (m.t === 'react') {
      const now = Date.now(); if (now - (a.lr || 0) < 700) return; a.lr = now; ws.serializeAttachment(a);
      const e = ['1f525', '1f602', '1f92f', '1f44f', '2764_fe0f', '1f4af', '1f389', '1f9e0', '1f64f', '1f62e', '1f680', '1f4a1'].includes(m.e) ? m.e : null;
      if (e) this.all({ t: 'react', e, seat: a.seat || null });
    } else if (m.t === 'chat') {
      const now = Date.now(); if (!a.host && now < (a.mute || 0)) return this.send(ws, { t: 'slow', wait: a.mute - now, why: 'Slow down — chat paused for you for a minute' });
      if (!a.host && now - (a.lc || 0) < 10000) { a.hits = (a.hits || 0) + 1; if (a.hits >= 4) { a.mute = now + 60000; a.hits = 0; } ws.serializeAttachment(a); return this.send(ws, { t: 'slow', wait: Math.max(10000 - (now - (a.lc || 0)), (a.mute || 0) - now) }); }
      let text = clean(m.text, 140).replace(/\s+/g, ' '); if (!text) return;
      if (/https?:|www\.|\.com\b/i.test(text)) return this.send(ws, { t: 'slow', why: 'No links in chat' });
      text = text.replace(BAD, (w) => '*'.repeat(w.length)).replace(/(.){5,}/g, '$1$1$1');
      const norm = text.toLowerCase().replace(/[^a-z0-9஀-௿]/g, '');
      if (!a.host && (norm === a.lastNorm || this.chat.slice(-6).some((c) => c.text.toLowerCase().replace(/[^a-z0-9஀-௿]/g, '') === norm && norm.length > 3))) return this.send(ws, { t: 'slow', why: 'Same message was just sent' });
      if (!a.host && text.length > 12 && text === text.toUpperCase() && /[A-Z]{8}/.test(text)) text = text.toLowerCase();
      a.lastNorm = norm; a.hits = 0;
      a.lc = now; ws.serializeAttachment(a);
      const re = m.re && m.re.name ? { name: clean(m.re.name, 20), text: clean(m.re.text, 60) } : null;
      const rank = a.pid ? (await todayTop()).indexOf(a.pid) + 1 : 0;
      const msg = { ...(a.pro && !a.host ? { pro: 1 } : {}), name: a.host ? 'MindGains' : a.name, seat: a.seat, text, at: now, ...(re ? { re } : {}), ...(a.host ? { host: 1 } : rank ? { rank } : {}) };
      this.chat.push(msg); if (this.chat.length > 60) this.chat = this.chat.slice(-60);
      this.all({ t: 'chat', m: msg }); await this.ctx.storage.put('chat', this.chat);
    }
  }
  async webSocketClose(ws) { try { ws.close(); } catch {} this.broadcastSeats(); }
  async webSocketError(ws) { this.broadcastSeats(); }

  // alarm drives the quiz: start a round, then reveal it ANSWER_MS later
  async alarm() {
    if (!this.ctx.getWebSockets().length) { this.quiz = null; this.board = {}; await this.save(); return; }   // nobody here: sleep and reset the show
    if (this.quiz && !this.quiz.revealed) {
      this.reveal(); await this.save();
      let at = Date.now() + QUIZ_EVERY_MS; const rmp = await this.rmPausedUntil(at); if (rmp) at = rmp;   // next round would land in a Rank Mock window
      await this.ctx.storage.setAlarm(at); this.all({ t: 'next', at, ...(rmp ? { paused: 'rankmock', until: rmp } : {}) }); return;
    }
    // Rank Mock for this hall's exam about to start or running: no hall quiz until it is over, then the 4-min rounds resume
    const rmp = await this.rmPausedUntil(Date.now());
    if (rmp) { await this.ctx.storage.setAlarm(rmp); this.all({ t: 'next', at: rmp, paused: 'rankmock', until: rmp }); return; }
    const q = await this.pickQuestion();
    if (q) {
      const now = Date.now();
      this.quiz = { qid: 'q' + now, from: q.from || '', q: q.question, opts: q.options, correct: q.answer_index, start: now, ends: now + ANSWER_MS, answers: {}, revealed: false };
      await this.save();
      this.all({ t: 'quiz', qid: this.quiz.qid, from: this.quiz.from, q: q.question, opts: q.options, ends: this.quiz.ends });
      HOOKS.onQuiz(this);   // live 1v1 duels between adjacent signed-in players
      await this.save();
      await this.ctx.storage.setAlarm(now + ANSWER_MS + 500);
    } else await this.ctx.storage.setAlarm(Date.now() + QUIZ_EVERY_MS);
  }
  // Rank Mock pause: end of the current pause window for this hall at time `at`, else 0
  async rmPausedUntil(at) {
    const hall = (await this.ctx.storage.get('hall')) || 'main';
    const t = (await this.ctx.storage.get('rmPause')) || 0;
    return rmHallPauseUntil(hall, at, t);
  }
  // admin test mocks: the RankMock instance posts {until} (0 = test over)
  async rmPauseSet(request) {
    let b = {}; try { b = await request.json(); } catch {}
    const now = Date.now(), until = Number(b.until) > now ? Math.min(Number(b.until), now + 3 * 36e5) : 0;
    await this.ctx.storage.put('rmPause', until);
    const live = this.ctx.getWebSockets().length, alarm = await this.ctx.storage.getAlarm(), quizOn = this.quiz && !this.quiz.revealed;
    if (live && !quizOn) {
      if (until && (!alarm || alarm < until)) { await this.ctx.storage.setAlarm(until); this.all({ t: 'next', at: until, paused: 'rankmock', until }); }
      else if (!until && alarm && alarm > now + QUIZ_EVERY_MS) {   // test stopped early: back to the normal cadence
        const rmp = await this.rmPausedUntil(now + QUIZ_EVERY_MS), at = rmp || now + QUIZ_EVERY_MS;
        await this.ctx.storage.setAlarm(at); this.all({ t: 'next', at, ...(rmp ? { paused: 'rankmock', until: rmp } : {}) });
      }
    }
    return new Response(JSON.stringify({ ok: true, until }), { headers: { 'content-type': 'application/json' } });
  }
  reveal() {
    const Q = this.quiz; Q.revealed = true;
    let right = 0;
    for (const [id, x] of Object.entries(Q.answers)) {
      const b = this.board[id] || (this.board[id] = { name: x.name, seat: x.seat, pts: 0, ms: 0 });
      b.name = x.name; b.seat = x.seat;
      if (x.i === Q.correct) { right++; b.pts += 100 + Math.max(0, Math.round((ANSWER_MS - x.ms) / 150)); b.ms += x.ms; }
    }
    const n = Object.keys(Q.answers).length, pct = n ? Math.round(right / n * 100) : 0;
    this.ctx.waitUntil(recordAnswers(this.env, Object.entries(Q.answers).filter(([, x]) => x.uid).map(([, x]) => [x.uid, Q.qid, Q.from || 'General', x.i === Q.correct, x.ms])));
    const fast = Object.values(Q.answers).filter((x) => x.i === Q.correct).sort((a, b) => a.ms - b.ms)[0];
    this.all({ t: 'reveal', qid: Q.qid, correct: Q.correct, pct, n, top: this.top(), fastest: fast ? { name: fast.name, s: +(fast.ms / 1000).toFixed(1) } : null });
    // everyone's own place tonight (for the study receipt): rank among players with points
    const order = Object.entries(this.board).filter(([, v]) => v.pts > 0).sort((x, y) => y[1].pts - x[1].pts || x[1].ms - y[1].ms).map(([id]) => id);
    for (const { ws, a } of this.peers()) { const r = order.indexOf(a.id); this.send(ws, { t: 'me', rank: r >= 0 ? r + 1 : 0, of: order.length, pts: r >= 0 ? this.board[a.id].pts : 0 }); }
    HOOKS.afterReveal(this);   // earned front-row seats + duel results
  }
  // the hall's quiz bank: the day's subject from the site's quiz data (set by the client on connect)
  async pickQuestion() {
    const hall = (await this.ctx.storage.get('hall')) || 'main';
    const d = new Date(Date.now() + 5.5 * 3600e3), day = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][d.getUTCDay()];
    // the chapter the hall is watching right now (same week/block maths as the page), else the day's subject
    let sets = null;
    try {
      const m = d.getUTCHours() * 60 + d.getUTCMinutes(), mins = (hm) => { const [h, x] = hm.split(':').map(Number); return h * 60 + x; };
      const b = TT.halls[hall].daily.find((x) => { const f = mins(x.from), t = mins(x.to); return t > f ? m >= f && m < t : m >= f || m < t; });
      const wk = Math.max(0, Math.floor((Date.now() + 5.5 * 3600e3 - Date.parse(TT.season_start + 'T00:00:00Z')) / 6048e5));
      const list = (CH.chapters[hall] || {})[day] || [], k = b && b.use === 'ep' ? wk : b && b.use === 'ep_prev' ? wk - 1 : -1;
      if (k >= 0 && list.length) { const c = list[Math.min(k, list.length - 1)]; if (c && c.length) sets = c; }
    } catch {}
    const chapter = !!sets; sets = sets || DAY_SETS[hall][day] || DAY_SETS.main.mon;
    for (let tries = 0; tries < 5; tries++) {
      const set = sets[(Math.random() * sets.length) | 0];
      try {
        const r = await this.env.ASSETS.fetch(new Request('https://x/assets/quiz-data/' + set + '.json'));
        if (!r.ok) continue;
        const strip = (o) => String(o).replace(/^\s*\(?[A-Da-d][.):]\s+/, '').trim();
        const qs = (await r.json()).questions.filter((q) => !q.retired && Array.isArray(q.options) && q.options.length === 4 && q.question.length < 160 && Number.isInteger(q.answer_index)
          && q.options.map(strip).every((o) => o.length > 2 && o.length < 60 && !/\b(above|both|neither|none of)\b/i.test(o)) && new Set(q.options.map((o) => strip(o).toLowerCase())).size === 4)
          .map((q) => ({ ...q, options: q.options.map(strip) }));
        if (qs.length) return { ...qs[(Math.random() * qs.length) | 0], from: String(CH.titles[set] || '').replace(/ Quiz$/, '') };   // always name the topic (the weak-chapters report groups by it)
      } catch {}
    }
    return null;
  }
}

let newsCache = null;
async function latestNews() {
  if (newsCache && Date.now() - newsCache.at < 3 * 3600e3) return newsCache.data;
  const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120 Safari/537.36', 'Accept-Language': 'en-IN,en;q=0.9' };
  const pick = async (q, okChannel) => {
    try {
      const h = await (await fetch('https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '&sp=CAISBAgCEAE%253D', { headers: UA })).text();
      const k = h.indexOf('var ytInitialData = '); if (k < 0) return [];
      const d = JSON.parse(h.slice(k + 20, h.indexOf(';</script>', k)));
      const vr = []; (function walk(o) { if (o && typeof o === 'object') { if (o.videoRenderer) vr.push(o.videoRenderer); for (const x of Object.values(o)) walk(x); } })(d);
      const out = [];
      for (const v of vr) {
        const title = (v.title?.runs || []).map((r) => r.text).join(''), ch = (v.ownerText?.runs || []).map((r) => r.text).join(''), len = v.lengthText?.simpleText || '';
        if (!len || !okChannel.test(ch) || /[ऀ-ॿ]|hindi/i.test(title)) continue;
        const secs = len.split(':').reduce((a, x) => a * 60 + +x, 0);
        if (secs > 900) out.push({ id: v.videoId, secs, title: title.slice(0, 100), channel: ch });
        if (out.length >= 2) break;
      }
      return out;
    } catch { return []; }
  };
  const data = { main: await pick('The Hindu newspaper analysis today UPSC English', /English/i), tnpsc: await pick('The Hindu editorial analysis in Tamil TNPSC', /Tamil|TNPSC/i) };
  if (data.main.length || data.tnpsc.length) newsCache = { at: Date.now(), data };
  return data;
}
export function theatreRoute(request, env, pathname) {
  if (pathname === '/api/theatre/daily-board') return dailyBoard(request, env);
  if (pathname === '/api/theatre/profile') return MGPROF.route(request, env);
  if (pathname === '/api/theatre/news') return latestNews().then((d) => new Response(JSON.stringify(d), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=1800' } }));
  const m = pathname.match(/^\/api\/theatre\/(main|tnpsc)\/ws$/);
  if (!m) return new Response('not found', { status: 404 });
  const stub = env.THEATRE.get(env.THEATRE.idFromName(m[1]));
  return stub.fetch(new Request(request.url + (request.url.includes('?') ? '&' : '?') + 'hall=' + m[1], request));
}
