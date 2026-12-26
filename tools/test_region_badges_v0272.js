'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const art=path.resolve(__dirname,'../ui/region-badges-v0272.js');
assert(fs.existsSync(art),'V0.27.2 region badge module missing');
global.window=global;
require('../ui/map-data.js');
const {regionBadgeV0272,REGION_BADGES_V0272}=require(art);
const data=global.LITE_DATA,provinces=data.world.provinces.map(p=>p.name),counties=Object.values(data.commanderies);
assert.equal(provinces.length,13);
assert.equal(Object.keys(REGION_BADGES_V0272).length,14); // 13州 + 帝国
const emblems=provinces.map(k=>regionBadgeV0272(k));
assert.equal(new Set(emblems).size,13);
assert(!emblems.includes(regionBadgeV0272('帝国')));
for(const key of [...provinces,'帝国']){
 const svg=regionBadgeV0272(key,{size:32,className:'sample'});
 assert.match(svg,/class="r272-region-badge sample"/);
 assert.match(svg,/width="32" height="32"/);
 assert.match(svg,/viewBox="0 0 64 64"/);
 assert.match(svg,/<path[^>]+>/);
 assert.doesNotMatch(svg,/undefined|NaN|<script|<image|foreignObject|href=|url\(/i);
 assert(svg.includes('<title>'+key+' · '));
}
for(const c of counties){
 const svg=regionBadgeV0272(c.id);
 assert(svg.includes('<title>'+c.name+'</title>'),c.id);
 const chars=[...svg.matchAll(/<text\b[^>]*>([^<]+)<\/text>/g)].map(m=>m[1]).join('');
 assert.equal(chars,c.name.replace(/郡$/,''),'Plaque must contain exactly the local short name '+c.id);
 assert.equal((svg.match(/<text\b/g)||[]).length,1,'Plaque must be one horizontal text run');
 assert(svg.includes('r272-seal-char'));
}
const bad=regionBadgeV0272('bad/1',{name:'<script>"&',className:'x" onload="alert(1)',size:'"><script>'});
assert.doesNotMatch(bad,/<script|onload=|undefined|\bNaN\b/i);
assert.match(bad,/&lt;|&quot;/);
assert.equal(new Set(counties.map(c=>regionBadgeV0272(c.id))).size,new Set(counties.map(c=>c.name)).size);
console.log('地域徽记: 13州独立徽、帝国龙玺、'+counties.length+'郡实际印文及安全输入、32/44px SVG通过。');
if(process.argv[2]){
 const labels=Object.fromEntries(provinces.map(x=>[x,REGION_BADGES_V0272[x].motif]));
 const keys=[...provinces,'帝国','直隶/1','益州/1','直隶/6','荆州/13'];
 fs.writeFileSync(process.argv[2],'<meta charset="utf-8"><title>地域图鉴 QA</title><style>body{background:#f3ead5;color:#243d37;font:14px Microsoft YaHei,sans-serif;padding:18px}h1{font:25px KaiTi,serif}section{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:9px 0}.dark{background:#1b3b38;color:#f8dfad;padding:12px}article{display:flex;align-items:center;gap:6px;padding:5px 7px;border-bottom:1px solid #ae946966}svg{flex:none}small{display:block;font-size:11px;line-height:1.45}</style><h1>十三州地域徽记 · 三种尺寸 / 深浅背景</h1>'+['','dark'].map(cl=>'<section class="'+cl+'">'+keys.map(k=>'<article>'+[32,40,60].map(size=>regionBadgeV0272(k,{size})).join('')+'<span>'+(data.commanderies[k]?.name||k)+'<small>'+(labels[k]||REGION_BADGES_V0272[k]?.motif||'朱底行草郡徽')+'</small></span></article>').join('')+'</section>').join(''),'utf8');
}
