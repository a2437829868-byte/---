'use strict';
const assert=require('node:assert/strict');global.window=global;
require('../ui/map-data.js');require('../ui/people-v04.js').apply(LITE_DATA);const H=require('../ui/historical-traits-v020.js').HISTORICAL_TRAITS_V020;
const T=require('../ui/tactics-v030.js').TACTICS_V030;
const {tacticsIconV030,tacticsClassIconV030}=require('../ui/tactics-icons-v030.js');const C=T.buildCatalog(LITE_DATA.people,H),items=Object.values(C.tactics);
assert.equal(C.count,213);assert.equal(C.studyIds.length,16);assert.equal(items.length,C.count+C.studyIds.length);assert.equal(items.length,229);
const xun=C.mainByActor.P0186;assert(xun&&xun.person==='荀彧'&&xun.name==='计守三城');assert(tacticsIconV030(xun).includes('data-t30-motif="threecities"'));
const shapes=items.map(x=>tacticsIconV030(x));assert(shapes.every(x=>x.includes('<svg')&&!/https?:|<script|undefined|NaN/.test(x.replace('http://www.w3.org/2000/svg',''))));
for(const x of items){const a=tacticsIconV030(x);assert.equal(a,tacticsIconV030({...x}));assert(a.includes('data-t30-style="'+x.style+'"'));assert(a.includes('data-t30-motif='));}
const motifs=a=>new Set(a.map(x=>x.match(/data-t30-motif="([^"]+)"/)[1]));
assert(motifs(shapes).size>=24);assert(new Set(shapes.map(x=>x.match(/<svg[\s\S]+<\/svg>/)[0])).size>=180);
for(const k of Object.keys(T.styles))assert(motifs(items.filter(x=>x.style===k).map(x=>tacticsIconV030(x))).size>=4,k);
const allClasses=Object.keys(T.classes).map(x=>tacticsClassIconV030(x));assert.equal(new Set(allClasses).size,3);assert(allClasses.every(x=>x.includes('<svg')));
const bad=tacticsIconV030({id:'"><script>alert(1)</script>',style:'evil',name:'<img>',icon:'<img>'},{size:'"><script>',className:'" onclick="alert(1)'});assert(!/<script|<img|onclick=|NaN/.test(bad));assert(bad.includes('data-t30-style="strategy"'));
assert.equal(tacticsIconV030(null),tacticsIconV030(undefined));
console.log('V0.30 tactics visual catalogue: '+items.length+' skills, '+motifs(shapes).size+' sculpted motifs, 3 class badges PASS');
