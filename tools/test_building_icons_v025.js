const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const artPath=path.resolve(__dirname,'../ui/building-icons-v025.js');
assert(fs.existsSync(artPath),'V0.25 original building icon module is not implemented');
const {buildingIconV025,BUILDING_ICONS_V025}=require(artPath);
const names=['granary','office','academy','seed','register','instructors','transport','works','camp','armory','horses','road','post','market','farm','water','workshop','ferry','drill','tuntian','wall','dujiangyan','zhengguo','greatwall','canal'];
const svgs=names.map(icon=>buildingIconV025({id:'demo',icon}));
assert.equal(new Set(svgs).size,names.length,'each family has its own original artwork');
for(const [i,svg] of svgs.entries()){
 assert.equal(svg,BUILDING_ICONS_V025[names[i]]);
 assert.match(svg,/^<svg[^>]+class="building-icon-v025"[^>]+viewBox="0 0 64 64"/);
 assert.match(svg,/aria-hidden="true"/);
 assert.match(svg,/<path|<rect|<circle|<ellipse/);
 assert.doesNotMatch(svg,/<(?:script|image|foreignObject)|(?:href|onload|onclick)\s*=|url\(/i);
 assert.doesNotMatch(svg,/NaN|undefined/);
 assert.match(svg,/<\/svg>$/);
}
const {BUILDINGS}=require('../ui/building-catalog.js');
for(const b of BUILDINGS) {
 const svg=buildingIconV025(b);
 assert(svg.startsWith('<svg'),b.id);
 if(b.icon) assert(BUILDING_ICONS_V025[b.icon] || ['irrigation','seeds','zhengzhou','grandcanal'].includes(b.icon),'Unknown icon family: '+b.icon);
}
assert.equal(buildingIconV025('imperial_granary'),BUILDING_ICONS_V025.granary);
assert.equal(buildingIconV025('county_water'),BUILDING_ICONS_V025.water);
assert.equal(buildingIconV025('province_register'),BUILDING_ICONS_V025.register);
assert.equal(buildingIconV025({icon:'__proto__',id:'toString'}),BUILDING_ICONS_V025.works);
assert.equal(buildingIconV025({icon:'"><script>',id:'"><img onload="x"'}),BUILDING_ICONS_V025.works);
console.log('Original building art:',names.length,'unique safe SVG families and',BUILDINGS.length,'catalog entries verified.');
if(process.argv[2]) {
 const labels=['太仓','官府','太学','良种圃','计簿曹','武学馆','转输仓','工官苑','大营','武库','太仆牧苑','驰道','邮亭','大市','广田苑','官渠陂堰','百工院','津渡','校场','军屯','城垣','都江堰','郑国渠','长城','大运河'];
 fs.writeFileSync(process.argv[2],'<meta charset="utf-8"><title>营造图鉴 QA</title><style>body{background:#f4ead3;color:#183a38;font:15px Microsoft YaHei,sans-serif;padding:20px}h1{font-family:serif}section{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin:10px 0}.dark{background:#183a38;color:#f5e2b4;padding:16px}article{display:flex;align-items:center;gap:8px;padding:7px 9px;border-bottom:1px solid #baa47766}svg{flex:none}</style><h1>营造图鉴 · 原创古风徽标</h1>'+['','dark'].map(cl=>'<section class="'+cl+'">'+svgs.map((s,i)=>'<article>'+s+'<span>'+labels[i]+'<br><small>'+names[i]+'</small></span></article>').join('')+'</section>').join(''),'utf8');
}
