'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../ui/map-data.js');
const {regionBadgeV0272,POST_BADGES_V0274,REGION_BADGES_V0272}=require('../ui/region-badges-v0272.js');
assert(POST_BADGES_V0274,'Post badges not implemented');
const posts=Object.entries(LITE_DATA.appointments.posts);
assert.equal(posts.length,18);
assert.equal(Object.keys(POST_BADGES_V0274).length,18);
assert.equal(Object.keys(REGION_BADGES_V0272).length,14);
const all=[];
for(const [name,p] of posts){
 const kind=p.office==='关将'?'gate':'ferry',svg=regionBadgeV0272(name,{size:32});
 assert.equal(POST_BADGES_V0274[name].kind,kind);
 assert(svg.includes('data-r272-region-kind="'+kind+'"'),name);
 assert(svg.includes('<title>'+name+'</title>'),name);
 assert.match(svg,/width="32" height="32"/);
 assert.match(svg,/<path\b/);
 assert.doesNotMatch(svg,/<script|<image|onload=|href=|undefined|\bNaN\b/i);
 all.push(svg.replace(/<title>[^<]*<\/title>/,''));
}
assert.equal(new Set(all).size,posts.length,'all named gates/ferries have intrinsic art variants, not only titles');
console.log('18要津徽记：10关城、8舟渡，全数独立图案、实际名称、安全SVG通过。');
if(process.argv[2]){
 const fs=require('node:fs');
 fs.writeFileSync(process.argv[2],'<meta charset="utf-8"><style>body{background:#f3ead5;color:#243d37;font:14px Microsoft YaHei,sans-serif;padding:18px}h1{font:24px KaiTi,serif}section{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}.dark{background:#1b3b38;color:#f8dfad;padding:12px}article{display:flex;align-items:center;gap:8px;padding:6px;border-bottom:1px solid #ae946966}svg{flex:none}small{display:block}</style><h1>关城与舟渡 · 十八要津徽记</h1>'+['','dark'].map(cl=>'<section class="'+cl+'">'+posts.map(([name])=>'<article>'+[32,40,60].map(size=>regionBadgeV0272(name,{size})).join('')+'<span>'+name+'<small>'+POST_BADGES_V0274[name].motif+'</small></span></article>').join('')+'</section>').join(''),'utf8');
}
