'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const art=path.resolve(__dirname,'../ui/imperial-heraldry-v0281.js');
assert(fs.existsSync(art),'V0.28.1 Han court heraldry module missing');
const {imperialHeraldryV0281,IMPERIAL_HERALDRY_V0281,GAME_TITLE_V0281}=require(art);
assert.equal(GAME_TITLE_V0281,'奄有天下','Exact approved game wordmark');
global.window=global;require('../ui/map-data.js');
const names=LITE_DATA.world.provinces.map(p=>p.name),keys=['帝国',...names];
assert.equal(names.length,13);assert.equal(Object.keys(IMPERIAL_HERALDRY_V0281).length,14);
const unique=new Set();
for(const key of keys){
 const svg=imperialHeraldryV0281(key,{size:32,className:'qa'});
 assert.match(svg,/class="r272-region-badge qa"/);
 assert.match(svg,/width="32" height="32"/);
 assert.match(svg,/data-r272-region-kind="province"/);
 assert.match(svg,/<title>/);
 assert(svg.includes(key+' · '),key);
 assert.match(svg,/<path\b/);
 assert.doesNotMatch(svg,/<script|<image|onload=|href=|undefined|\bNaN\b|url\(/i);
 unique.add(svg.replace(/<title>[^<]*<\/title>/,''));
}
assert.equal(unique.size,keys.length,'all province and imperial symbols unique without labels');
assert(imperialHeraldryV0281('帝国').includes('data-r281-heraldry="empire"'));
const royal=imperialHeraldryV0281('帝国',{size:144});
assert(royal.includes('data-r281-dragon="refined"'));
for(const part of ['head','mane','body','claws','scales','tail'])assert(royal.includes('data-r281-dragon-part="'+part+'"'),'Missing carved dragon '+part);
assert(imperialHeraldryV0281('直隶').includes('data-r281-heraldry="province"'));
assert.equal(imperialHeraldryV0281('蜀郡'),'');
assert.equal(imperialHeraldryV0281('益州/1'),'');
assert.equal(imperialHeraldryV0281('萧关'),'');
assert.equal(imperialHeraldryV0281('__proto__'),'');
const bad=imperialHeraldryV0281('雍州',{className:'x" onload="alert(1)',size:'<script>'});
assert.doesNotMatch(bad,/<script|onload=|undefined|\bNaN\b/i);
console.log('汉家礼制纹章：13州统一规制各异主纹、帝国金龙大徽独立、32px与输入安全全部验证。');
if(process.argv[2]){
 const labels=IMPERIAL_HERALDRY_V0281;
 fs.writeFileSync(process.argv[2],'<meta charset="utf-8"><title>汉家礼制纹章 QA</title><style>body{background:#f4e8cf;color:#243b34;font:14px Microsoft YaHei,sans-serif;padding:18px}h1{font:26px KaiTi,serif;margin:0 0 16px}.imperial{display:flex;align-items:center;gap:15px;padding:14px;border-bottom:1px solid #af9366}.imperial span{font:20px KaiTi,serif}section{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:10px 0}.dark{background:#1a3937;color:#f4dba4;padding:15px}article{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid #ad976a66}svg{flex:none}small{display:block;font-size:11px}</style><h1>汉廷十三州纹章 · 统一礼制</h1>'+['','dark'].map(cl=>'<div class="'+cl+'"><div class="imperial">'+[44,60,100,144].map(size=>imperialHeraldryV0281('帝国',{size})).join('')+'<span>帝国金龙大徽<small>'+labels.帝国.motif+'</small></span></div><section>'+names.map(k=>'<article>'+[32,44,60].map(size=>imperialHeraldryV0281(k,{size})).join('')+'<span>'+k+'<small>'+labels[k].motif+'</small></span></article>').join('')+'</section></div>').join(''),'utf8');
}
