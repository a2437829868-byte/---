'use strict';
const assert=require('node:assert/strict');const {TRAITS_V018:T}=require('../ui/traits-v018.js');
const person=(id,悟性=80)=>({id,name:'原名',stats:{军事:45,行政:45,野心:65,廉洁:75,悟性,外交:45},admin:45,era:'测试'});
const traitsBy=cat=>Object.values(T.catalog).filter(t=>t.path===cat);
assert.ok(Object.keys(T.catalog).length>=40);
for(const path of T.paths)assert.ok(traitsBy(path).length>=9);
let p=person('same'),q=person('same');assert.deepEqual(T.ensure(p),T.ensure(q));assert.equal(T.validateDevelopment(p.development),true);
let sizes=new Set(),kinds=new Set();for(let i=0;i<300;i++){const s=T.profile(person('initial'+i));sizes.add(s.slotsUsed);s.traits.forEach(t=>kinds.add(t.id));assert.ok(s.slotsUsed<=3);assert.equal(s.slotsMax,12);}
assert.ok(sizes.size>=3);assert.ok(kinds.size>=12);
const initial=JSON.parse(JSON.stringify(p));assert.equal(T.select(p,'财富',1).ok,false);assert.equal(T.select(p,'行政',1).ok,true);
T.annual(p,1);const st=JSON.parse(JSON.stringify(p));assert.equal(T.annual(p,1).ok,false);assert.deepEqual(p,st);assert.equal(p.stats.军事,initial.stats.军事);assert.equal(p.name,'原名');
T.select(p,'军事',2);assert.equal(T.profile(p).years,0);assert.equal(T.annual(p,2).path,'军事');
let high=0,low=0,newCount=0,upgradeCount=0;
for(let i=0;i<500;i++){const x=person('batch'+i,100),y=person('batch'+i,0);T.select(x,'行政',1);T.select(y,'行政',1);
 for(let yr=1;yr<=18;yr++){const old=T.profile(x);high+=T.annual(x,yr).gain||0;low+=T.annual(y,yr).gain||0;const after=T.profile(x);if(yr%3!==0)assert.equal(after.acquired.行政,old.acquired.行政);else {assert.ok(after.acquired.行政-old.acquired.行政>=0&&after.acquired.行政-old.acquired.行政<=1);newCount+=Math.max(0,after.slotsUsed-old.slotsUsed);if(after.acquired.行政>old.acquired.行政&&after.slotsUsed===old.slotsUsed)upgradeCount++;}}
 assert.ok(T.profile(x).slotsUsed<=12);assert.equal(T.validateDevelopment(x.development),true);
}
assert.ok(high>low*2);assert.ok(newCount>100);assert.ok(upgradeCount>10);
const z=person('save');T.select(z,'外交',1);T.annual(z,1);let restored=JSON.parse(JSON.stringify(z));assert.deepEqual(T.annual(z,2),T.annual(restored,2));assert.deepEqual(z,restored);
// V1 choices are reduced to 1–3 untouched personality traits, but every earned study level remains intact.
const legacy=person('old');legacy.development={version:1,personality:['faithful','upright','diligent','bold','sociable'],acquired:{行政:3,军事:2,外交:1},path:'行政',startedYear:1,lastYear:6,years:6,events:[]};
assert.equal(T.validateDevelopment(legacy.development),true);
const migrated=T.profile(legacy);assert.equal(legacy.development.version,2);assert.deepEqual(migrated.acquired,{行政:3,军事:2,外交:1});assert.ok(migrated.traits.filter(t=>t.category==='性格').length<=3);assert.equal(migrated.years,6);assert.equal(T.validateDevelopment(legacy.development),true);
// At 12 occupied slots a domain study cycle can upgrade an existing relevant trait, never replace a slot.
const full=person('full',100);T.ensure(full);full.development.traits=[...traitsBy('军事').map(t=>({id:t.id,level:3})),...traitsBy('行政').slice(0,2).map(t=>({id:t.id,level:1}))];assert.equal(full.development.traits.length,12);assert.equal(T.validateDevelopment(full.development),true);
T.select(full,'行政',1);const ids=full.development.traits.map(t=>t.id);const prev=T.profile(full).acquired.行政;
for(let yr=1;yr<=60;yr++){T.annual(full,yr);assert.deepEqual(full.development.traits.map(t=>t.id),ids);assert.equal(T.profile(full).slotsUsed,12);}
assert.ok(T.profile(full).acquired.行政>prev);
T.select(full,'外交',61);const unavailable=T.profile(full);assert.equal(unavailable.next.canGainTrait,false);assert.equal(unavailable.next.eligibleNew,0);assert.equal(unavailable.next.eligibleUpgrade,0);
let last;for(let yr=61;yr<=63;yr++)last=T.annual(full,yr);assert.match(last.message,/无可/);
const bad=JSON.parse(JSON.stringify(full.development));bad.traits.push({id:'faithful',level:1});assert.equal(T.validateDevelopment(bad),false);
const opposite=person('opposite');T.ensure(opposite);opposite.development.traits=[{id:'faithful',level:1},{id:'ambitious',level:1}];assert.equal(T.validateDevelopment(opposite.development),false);
// Derived cache respects field replacement and in-place level edits.
let effect=person('effect');T.ensure(effect);effect.development.traits=[{id:traitsBy('军事')[0].id,level:1}];const base=T.modifiers(effect).military;effect.development.traits[0].level=2;assert.ok(T.modifiers(effect).military>base);effect.development.traits=[{id:'faithful',level:1}];assert.equal(T.has(effect,'忠信'),true);assert.equal(T.has(effect,'徇私'),false);
console.log('V0.19 traits tests passed');
