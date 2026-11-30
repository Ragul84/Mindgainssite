import {SB, SB_ANON, bearer, verifyUser} from './auth.js';

export const watchSQL = `INSERT INTO theatre_viewing(day,uid,name,seconds,last_tick) VALUES(?,?,?,30,?)
 ON CONFLICT(day,uid) DO UPDATE SET seconds=seconds+min(30,round((excluded.last_tick-last_tick)/1000.0)),last_tick=excluded.last_tick,name=excluded.name
 WHERE excluded.last_tick-last_tick>=29000`;
const dayOf = now => new Date(now+19800000).toISOString().slice(0,10);
export async function creditPlayback(db,uid,name,now){
  await db.prepare(watchSQL).bind(dayOf(now),uid,name,now).run();
}
export const totalsSQL = `WITH activity AS (
 SELECT uid,name,seconds,0 attempts,0 correct FROM theatre_viewing WHERE day=?
 UNION ALL SELECT uid,'',0,count(*),sum(ok) FROM quiz_hist WHERE at>=? AND at<? AND qid NOT LIKE 'room:%' AND qid NOT LIKE 'rq:%' GROUP BY uid
) SELECT uid,max(name) name,sum(seconds) seconds,sum(attempts) attempts,sum(correct) correct FROM activity GROUP BY uid`;
const keyOf = async(day,uid)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(day+'|'+uid))),b=>b.toString(16).padStart(2,'0')).join('');
export function rankRows(rows){
  for(const row of rows) row.xp=Math.min(60,Math.floor(row.seconds/60))+5*row.attempts+15*row.correct;
  rows=rows.filter(r=>r.xp>0).sort((a,b)=>b.xp-a.xp||a.key.localeCompare(b.key));
  rows.forEach((r,i)=>{r.rank=i && rows[i-1].xp===r.xp?rows[i-1].rank:i+1;});
  return rows;
}
let snapshot;
async function build(env,day){
  const start=Date.parse(day+'T00:00:00+05:30');
  const [hall,event]=await Promise.all([env.GAME_DB.prepare(totalsSQL).bind(day,start,start+86400000).all(),
    fetch(SB+'/rest/v1/rpc/theatre_daily_quiz_scores',{method:'POST',headers:{apikey:SB_ANON,Authorization:'Bearer '+SB_ANON,'Content-Type':'application/json'},body:'{}'})]);
  if(!event.ok) throw Error('Daily quiz totals unavailable');
  const rows=new Map();
  await Promise.all(hall.results.map(async ({uid,...r})=>{const key=await keyOf(day,uid);rows.set(key,{...r,key});}));
  for(const e of await event.json()){
    const r=rows.get(e.key)||{key:e.key,name:'',seconds:0,attempts:0,correct:0};
    r.attempts+=e.attempts;r.correct+=e.correct;rows.set(e.key,r);
  }
  return rankRows([...rows.values()]);
}
export async function dailyBoard(req,env){
  const day=dayOf(Date.now()), offset=Math.max(0,parseInt(new URL(req.url).searchParams.get('offset'),10)||0);
  const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'};
  if(req.method!=='GET')return new Response(null,{status:405,headers});
  try{
    if(!snapshot||snapshot.day!==day||snapshot.until<Date.now()){
      const pending=build(env,day);snapshot={day,until:Date.now()+15000,pending};
      pending.catch(()=>{if(snapshot?.pending===pending)snapshot=null;});
    }
    const [rows,uid]=await Promise.all([snapshot.pending,verifyUser(bearer(req))]);
    const mine=uid?await keyOf(day,uid):null;
    const format=r=>({name:r.name||'Scholar '+r.key.slice(0,6).toUpperCase(),rank:r.rank,xp:r.xp,minutes:Math.floor(r.seconds/60),attempts:r.attempts,correct:r.correct,mine:r.key===mine});
    const own=rows.find(r=>r.key===mine);
    return Response.json({day,total:rows.length,rows:rows.slice(offset,offset+50).map(format),own:own?format(own):null},{headers});
  }catch{return Response.json({error:'Leaderboard temporarily unavailable'},{status:503,headers});}
}
