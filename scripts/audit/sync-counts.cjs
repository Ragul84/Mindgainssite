const fs = require('node:fs');
const path = require('node:path');
const {usable,held} = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname,'../..');
const indexFile = path.join(root,'assets/quiz-index.json');
const hubFile = path.join(root,'quiz/index.html');
const entries = JSON.parse(fs.readFileSync(indexFile));
const destinations = new Set(entries.map(entry=>entry.url));
const redirects = new Map([...fs.readFileSync(path.join(root,'_redirects'),'utf8').matchAll(/^(\/\S*)\s+(\/\S*)\s+301\s*$/gm)].map(m=>[m[1],m[2]]));
const index = entries.filter(entry=>!destinations.has(redirects.get(entry.url)));
const counts = new Map();
const source = path.join(root,'assets/quiz-data');
for (const exam of fs.readdirSync(source)) {
  for (const subject of fs.readdirSync(path.join(source,exam))) {
    for (const name of fs.readdirSync(path.join(source,exam,subject)).filter(n=>n.endsWith('.json'))) {
      const bank=JSON.parse(fs.readFileSync(path.join(source,exam,subject,name)));
      counts.set(`/${exam}/${subject}/${name.slice(0,-5)}/`,bank.questions.filter(usable).length);
    }
  }
}
// Chapter rollouts publish a combined bank at ncertv2/<subject>/class<N>/all-practice.json.
// For those hubs this is the live practice set; the older ncert/<subject>/class<N>.json is only its legacy subset.
const ncertv2 = path.join(source,'ncertv2');
if (fs.existsSync(ncertv2)) {
  for (const subject of fs.readdirSync(ncertv2)) {
    const subjectDir = path.join(ncertv2,subject);
    if (!fs.statSync(subjectDir).isDirectory()) continue;
    for (const clsDirName of fs.readdirSync(subjectDir)) {
      const match = /^class(\d+)$/.exec(clsDirName);
      if (!match) continue;
      const bankFile = path.join(subjectDir,clsDirName,'all-practice.json');
      const hubUrl = `/ncert/${subject}/${clsDirName}/`;
      if (!fs.existsSync(bankFile) || !fs.existsSync(path.join(root,hubUrl.slice(1),'index.html'))) continue;
      const bank = JSON.parse(fs.readFileSync(bankFile,'utf8'));
      counts.set(hubUrl,bank.questions.filter(usable).length);
    }
  }
}
for (const entry of index.filter(e=>e.type==='Topic' && counts.has(e.url))) {
  entry.copy=entry.copy.replace(/[\d,]+ questions\b/,counts.get(entry.url).toLocaleString('en-IN')+' questions');
}
const hub=fs.readFileSync(hubFile,'utf8').replace(/(<h3>[^<]*<\/h3><p>[^<]*?)[\d,]+( questions<\/p><a href="([^"]+)")/g,
  (original,prefix,suffix,url)=>counts.has(url)?prefix+counts.get(url).toLocaleString('en-IN')+suffix:original);
function update(file,updated) {
  if (updated!==fs.readFileSync(file,'utf8')) {
    if (process.argv.includes('--check')) throw Error('Stale question counts in '+file);
    fs.writeFileSync(file,updated);
  }
}

update(hubFile,hub);
update(indexFile,JSON.stringify(index,null,2));
for (const [url,n] of counts) {
  for (const suffix of ['index.html','mcq-questions/index.html']) {
    const file=path.join(root,url.slice(1),suffix);
    if (!fs.existsSync(file)) continue;
    const formatted=n.toLocaleString('en-IN');
    const original=fs.readFileSync(file,'utf8');
    let updated=original.replace(/(the full practice set contains )[\d,]+( questions)/g,(_,a,b)=>a+formatted+b)
      .replace(/(Take the full )[\d,]+(-question )/g,(_,a,b)=>a+formatted+b)
      .replace(/(<meta\b[^>]*content=["'][^"']*?)([\d,]+)( free MCQs\b)/gi,(_,a,b,c)=>a+formatted+c)
      .replace(/(<meta\b[^>]*content=["']Practice )[\d,]+( [^"']*? MCQ questions for )/gi,(_,a,b)=>a+formatted+b);
    const decode = text => text.replace(/&(amp|quot|lt|gt|#39);/g,(_,entity)=>({amp:'&',quot:'"',lt:'<',gt:'>','#39':"'"}[entity]));
    let removed=0;
    updated=updated.replace(/<article class="mg-seo-question"><h3>\d+\. ([\s\S]*?)<\/h3><ol type="A">([\s\S]*?)<\/ol>[\s\S]*?<\/article>/g,(article,stem,list)=>{
      const options=[...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m=>decode(m[1]));
      if (!held({question:decode(stem),options})) return article;
      removed++;
      return '';
    });
    if (removed) {
      const count=(updated.match(/<article class="mg-seo-question">/g)||[]).length;
      updated=updated.replace(/Use these \d+ worked /,'Use these '+count+' worked ');
      let ordinal;
      updated=updated.replace(/(<article class="mg-seo-question"><h3>)(\d+)\. /g,(_,prefix,first)=>{
        ordinal=ordinal===undefined?Number(first):ordinal+1;
        return prefix+ordinal+'. ';
      });
    }
    const visible=[...updated.matchAll(/<article class="mg-seo-question"><h3>\d+\. ([\s\S]*?)<\/h3>[\s\S]*?<strong>Answer:<\/strong> ([\s\S]*?)<\/p>/g)].slice(0,10);
    const aligned=updated.replace(/(<script type="application\/ld\+json">)([^<]*)(<\/script>)/g,(original,open,json,close)=>{
      let schema;
      try { schema=JSON.parse(json); } catch { return original; }
      if (!Array.isArray(schema['@type']) || !schema['@type'].includes('LearningResource')) return original;
      schema.url='https://mindgains.ai'+url+(suffix.startsWith('mcq-')?'mcq-questions/':'');
      schema.numberOfItems=n;
      schema.description=schema.description.replace(/^\d+ /,n+' ');
      schema.hasPart=visible.map(([,q,a])=>({'@type':'Question',name:decode(q),acceptedAnswer:{'@type':'Answer',text:decode(a)}}));
      return open+JSON.stringify(schema).replace(/</g,'\\u003c')+close;
    });
    update(file,aligned);
  }
}
