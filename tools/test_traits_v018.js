'use strict';
const assert=require('node:assert/strict');
const {TRAITS_V018:T}=require('../ui/traits-v018.js');
const person=(id,悟性=80)=>({id,name:'原名',stats:{军事:45,行政:45,野心:65,廉洁:75,悟性,外交:45},admin:45,era:'测试'});
let p=person('same'),q=person('same');
assert.deepEqual(T.ensure(p),T.ensure(q));
assert.equal(T.validateDevelopment(p.development),true);
assert.equal(T.profile(p).traits.length,5);
const initial=JSON.parse(JSON.stringify(p));
assert.equal(T.select(p,'财富',1).ok,false);
assert.equal(T.select(p,'行政',1).ok,true);
assert.equal(T.select(p,'行政',1).ok,true);
assert.equal(T.profile(p).path,'行政');
const a=T.annual(p,1),st=JSON.parse(JSON.stringify(p));
assert.equal(T.annual(p,1).ok,false);
assert.deepEqual(p,st);
assert.equal(T.profile(p).years,1);
assert.equal(p.stats.军事,initial.stats.军事);
assert.equal(p.stats.野心,initial.stats.野心);
assert.equal(p.name,'原名');
assert.equal(T.select(p,'军事',2).ok,true);
assert.equal(T.profile(p).years,0);
assert.equal(T.annual(p,2).path,'军事');
assert.equal(T.profile(p).years,1);
assert.equal(T.profile(p).traits.length,5);
let high=0,low=0,learned=0,traits=0;
for(let i=0;i<500;i++){
 const x=person('batch'+i,100),y=person('batch'+i,0);
 T.select(x,'行政',1);T.select(y,'行政',1);
 for(let yr=1;yr<=9;yr++){
   const prior=x.development.acquired.行政;
   high+=T.annual(x,yr).gain||0;low+=T.annual(y,yr).gain||0;
   if(yr%3!==0)assert.equal(x.development.acquired.行政,prior);
   else assert.ok(x.development.acquired.行政-prior>=0&&x.development.acquired.行政-prior<=1);
 }
 if(x.development.acquired.行政>0){learned++;assert.ok(T.profile(x).traits.some(t=>t.category==='研习'));assert.ok(x.development.acquired.行政<=3);}
 traits+=x.development.acquired.行政;
 assert.equal(T.validateDevelopment(x.development),true);
 assert.ok(x.stats.行政<=100);
}
assert.ok(high>low*2);
assert.ok(learned>100&&learned<500);
assert.ok(traits>100&&traits<=1500);
const z=person('save');T.select(z,'外交',1);T.annual(z,1);let restored=JSON.parse(JSON.stringify(z));assert.deepEqual(T.annual(z,2),T.annual(restored,2));assert.deepEqual(z,restored);
const bad=JSON.parse(JSON.stringify(z.development));bad.acquired.行政=4;assert.equal(T.validateDevelopment(bad),false);
const capped=person('cap',100);capped.stats.行政=100;T.select(capped,'行政',1);for(let yr=1;yr<=10;yr++)assert.equal(T.annual(capped,yr).gain,0);
assert.equal(capped.stats.行政,100);assert.equal(capped.development.events.length,10);
assert.equal(T.profile(capped).traits.filter(t=>t.category==='研习').length<=1,true);
console.log('V0.18 traits tests passed');
