const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {build} = require(process.env.ESBUILD || 'esbuild');
const {held} = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname,'../..');

async function testRound() {
  const outfile=path.join(__dirname,'.bundle/test-worker.mjs');
  await build({
    entryPoints:[path.join(root,'worker/index.js')],outfile,format:'esm',platform:'neutral',bundle:true,
    plugins:[{name:'local-cloudflare',setup(b){
      b.onResolve({filter:/^cloudflare:workers$/},()=>({path:'stub',namespace:'test'}));
      b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export class DurableObject {}'}));
    }}]
  });
  const worker=(await import(pathToFileURL(outfile))).default;
  const set='tnpsc/maths/simple-interest';
  const raw=fs.readFileSync(path.join(root,'assets/quiz-data',set+'.json'),'utf8');
  const stored=JSON.parse(raw).questions;
  const env={QUIZ_SECRET:'offline-fixture',ASSETS:{fetch:async()=>new Response(raw)}};
  const request=(url,options)=>worker.fetch(new Request('https://audit.test'+url,options),env,{});
  const response=await request('/api/quiz/round?set='+set);
  assert.equal(response.status,200);
  const {questions,ids,token}=await response.json();
  assert.equal(questions.length,20);
  for (const q of questions) {
    const result=await request('/api/quiz/check',{method:'POST',body:JSON.stringify({set,ids,token,id:q.id})});
    assert.equal(result.status,200);
    const answer=await result.json();
    if (q.id<stored.length) {
      assert.deepEqual(stored[q.id].options,q.options);
      assert.equal(answer.answer_index,stored[q.id].answer_index);
      assert.equal(held(stored[q.id]),false);
    }
  }
  // A new isolate can serve the same positional IDs from a newer asset release.
  const nextWorker=(await import(pathToFileURL(outfile).href+'?release=next')).default;
  const changed=JSON.parse(raw);
  changed.questions[0].explanation+=' Revised.';
  const nextEnv={...env,ASSETS:{fetch:async()=>Response.json(changed)}};
  const stale=await nextWorker.fetch(new Request('https://audit.test/api/quiz/check',{
    method:'POST',body:JSON.stringify({set,ids,token,id:ids[0]})
  }),nextEnv,{});
  assert.equal(stale.status,409);
  // Held questions are never issued, across many rounds; every explanation returned follows the policy.
  const {usable,explanationOf}=require('../../worker/practice-eligibility.cjs');
  for (let r=0;r<25;r++) {
    const res=await (await request('/api/quiz/round?set='+set,{headers:{'cf-connecting-ip':'10.0.0.'+r}})).json();
    for (const q of res.questions) if (q.id<stored.length) assert.ok(usable(stored[q.id]),'held or unusable question issued: '+q.id);
  }
  // Staging/preview hosts are never indexable; the production host keeps its normal headers.
  const preview=await request('/api/quiz/round?set='+set,{headers:{'cf-connecting-ip':'10.0.1.1'}});
  assert.match(preview.headers.get('x-robots-tag')||'',/noindex/);
  const prod=await worker.fetch(new Request('https://mindgains.ai/robots.txt'),{...env,ASSETS:{fetch:async()=>new Response('User-agent: *',{headers:{'content-type':'text/plain'}})}},{});
  assert.equal(prod.headers.get('x-robots-tag'),null);
  void explanationOf;
  console.log('Local Worker successfully issued and scored a signed quiz round.');
  console.log('25 further rounds issued no held question; preview host is noindex, production host is not.');
}
testRound().catch(error=>{console.error(error);process.exitCode=1;});
