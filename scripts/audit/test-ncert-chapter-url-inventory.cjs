#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),manifestDir=path.join(root,'scripts/data/ncert-chapters');
const class10=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-class10-chapters.json'),'utf8'));
const expected10=[];for(const subject of ['science','maths'])for(const c of class10[subject])expected10.push(`/ncert/${subject}/class10/${c.slug}/`);
const expected=[...expected10];
for(const file of fs.readdirSync(manifestDir).filter(f=>f.endsWith('.json')).sort()){
 const group=JSON.parse(fs.readFileSync(path.join(manifestDir,file),'utf8'));
 for(const c of group.chapters){const url=`${group.hub}${c.slug}/`;expected.push(url);if(group.cls===10)expected10.push(url);}
}
const unique=[...new Set(expected)];assert.equal(unique.length,expected.length,'duplicate chapter URL in source manifests');
const all=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapter-urls.json'),'utf8'));
const ten=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-class10-chapter-urls.json'),'utf8'));
assert.deepEqual(new Set(all),new Set(unique),'global chapter URL inventory differs from all manifests');
assert.deepEqual(new Set(ten),new Set(expected10),'Class 10 URL inventory differs from source');
const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
for(const url of unique){
 const page=path.join(root,url.slice(1),'index.html');assert(fs.existsSync(page),`missing chapter page ${url}`);
 const html=fs.readFileSync(page,'utf8');assert(html.includes(`<link rel="canonical" href="https://mindgains.ai${url}"`),`canonical mismatch ${url}`);
 assert(!/<meta[^>]+name="robots"[^>]*noindex/i.test(html),`unexpected noindex ${url}`);
 assert(sitemap.includes(`<loc>https://mindgains.ai${url}</loc>`),`missing sitemap URL ${url}`);
}
console.log(`NCERT chapter URL inventories pass: ${unique.length} canonical pages, including ${expected10.length} Class 10 routes, match the manifests and sitemap.`);
