
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));
Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');
global.POPULATION_RULES=require('../ui/population-v031.js');
const {makeTreasury,approvalTiers}=require('../ui/treasury.js');
const E='帝国',P='直隶',K='直隶/1';
function setup(){
 const d=structuredClone(LITE_DATA),a=d.appointments,officers=Object.fromEntries(d.people.map(p=>[p.id,p]));
 const l=makeTreasury(d.world,d.commanderies,a,officers,()=>[]);
 l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[0,1]});
 return {l,a,officers};
}
function req(x,kind,area,data){
 const l=x.l,r=l.request(kind,area,data,l.proposalActor(kind,area,data));assert.equal(r.ok,true,JSON.stringify(r));return l.requests.find(q=>q.id===r.id);
}
function review(l,r){
 const agency=r.chain[r.step];return l.review(r.id,agency,true,l.actorFor(r.area,agency));
}
function advance(l,n=1){let result;for(let i=0;i<n;i++)result=l.advanceQuarter();return result;}
function ensureCash(l,a,minimum){
 const s=l.saveState(),delta=Math.max(0,minimum-s.books[a].money);
 s.books[a].money+=delta;s.current[a].money.opening+=delta;assert.equal(l.loadState(s),true);
}
{
 assert.deepEqual(approvalTiers(['州牧','工部','户部','皇帝'],'郡'),[1,2,2,3]);
 assert.deepEqual(approvalTiers(['吏部','皇帝'],'州'),[1,2]);
 const x=setup(),l=x.l,pop=l.land(K).population;
 const r=req(x,'tax',K,{value:0});assert.equal(l.quarter,1);assert.equal(l.tick,0);
 assert.equal(l.caseTiming(r).ready,false);assert.equal(l.caseTiming(r).readyTick,1);assert.equal(review(l,r).ok,false);
 let y=advance(l);assert.equal(l.quarter,2);assert.equal(y.annual,false);assert.equal(l.land(K).population,pop);
 assert.equal(l.caseTiming(r).ready,true);assert.equal(review(l,r).ok,true);
 assert.equal(l.caseTiming(r).tier,2);assert.equal(l.caseTiming(r).readyTick,2);assert.equal(review(l,r).ok,false);
 advance(l);assert.equal(l.quarter,3);assert.equal(review(l,r).ok,true);assert.equal(r.status,'待生效');
 assert.equal(l.books[K].tax,1);assert.equal(l.land(K).population,pop);
 const annual=l.settle();assert.equal(annual.moneyResidual,0);assert.equal(annual.grainResidual,0);assert.equal(l.year,2);assert.equal(l.quarter,1);assert.equal(l.tick,4);assert.equal(l.books[K].tax,0);assert.ok(l.land(K).population>pop);
}
{
 const x=setup(),l=x.l,s=l.saveState();
 // Enough central cash, no local cash: military+construction+finance share central tier.
 s.current[K].money.opening-=s.books[K].money;s.books[K].money=0;assert.equal(l.loadState(s),true);
 ensureCash(l,E,1000000);
 const r=req(x,'build',K,{building:'county_drill',edges:[]});
 assert.deepEqual(r.chain,['州牧','兵部','工部','户部']);
 advance(l);assert.equal(review(l,r).ok,true);assert.equal(review(l,r).ok,false);
 advance(l);for(let i=0;i<3;i++){assert.equal(l.caseTiming(r).ready,true);assert.equal(review(l,r).ok,true);}
 assert.equal(r.status,'执行中');assert.equal(r.reviews[0].tick,1);assert.deepEqual(r.reviews.slice(1).map(x=>x.tick),[2,2,2]);
}
{
 const x=setup(),l=x.l,old=x.a.provinces[P].都督.actor,candidate=x.a.unassigned[0];
 const r=req(x,'appointment',P,{role:'都督',candidate});assert.deepEqual(r.chain,['吏部','皇帝']);
 assert.equal(review(l,r).ok,false);advance(l);assert.equal(review(l,r).ok,true);assert.equal(review(l,r).ok,false);
 advance(l);assert.equal(l.caseTiming(r).ready,true);assert.equal(x.a.provinces[P].都督.actor,old);
 assert.equal(review(l,r).ok,true);assert.equal(x.a.provinces[P].都督.actor,candidate);
}
{
 const x=setup(),l=x.l,r=req(x,'tax',K,{value:0});advance(l,4);
 assert.equal(l.tick,4);assert.equal(r.status,'逾期');assert.equal(review(l,r).ok,false);assert.equal(l.books[K].tax,1);
}
{
 const x=setup(),l=x.l;ensureCash(l,K,1000000);const pop=l.land(K).population,r=req(x,'build',K,{building:'county_market',edges:[]});
 advance(l);const before=l.balanceTotal('money');assert.equal(review(l,r).ok,true);assert.equal(l.balanceTotal('money'),before);
 const o=l.orders.find(o=>o.id===r.id);assert.equal(o.progress,0);assert.ok(o.remaining>0);
 const q=advance(l);assert.ok(q.engineeringPaid>0);assert.ok(o.progress>0&&o.progress<.26);assert.equal(l.balanceTotal('money'),before-q.engineeringPaid);
 assert.equal(l.land(K).population,pop);
 const s=l.saveState();assert.equal(s.version,6);assert.equal(s.quarter,3);
 const loaded=setup().l;assert.equal(loaded.loadState(s),true);assert.equal(loaded.tick,l.tick);assert.deepEqual(loaded.orders,l.orders);
 const result=loaded.settle();assert.equal(result.moneyResidual,0);assert.equal(result.grainResidual,0);assert.ok(result.constructed>=q.engineeringPaid);assert.equal(loaded.quarter,1);
}
{
 const x=setup(),l=x.l,r=req(x,'tax',K,{value:0});advance(l);assert.equal(review(l,r).ok,true);
 const legacy=l.saveState();legacy.version=4;delete legacy.quarter;delete legacy.tick;for(const q of legacy.requests)for(const k of ['submittedTick','readyTick','deadlineTick','tierByStep'])delete q[k];
 const restored=setup().l;assert.equal(restored.loadState(legacy),true);assert.equal(restored.quarter,1);
 const q=restored.requests.find(q=>q.id===r.id);assert.equal(restored.caseTiming(q).ready,false);advance(restored);assert.equal(restored.caseTiming(q).ready,true);
}
console.log('V0.5 real treasury: quarterly clock, tier delays/shared central slot, emperor exception, timeout, engineering and conservation, v4 migration verified.');

{
 const x=setup(),l=x.l,s=l.saveState();
 s.current[K].money.opening-=s.books[K].money;s.books[K].money=0;s.books[K].arrears.money=2000000;assert.equal(l.loadState(s),true);l.refreshPetitions();
 const old=l.grants.find(g=>g.area===K&&g.resource==='money');assert.ok(old);l.settle();
 assert.equal(old.status,'逾期');assert.ok(l.books[K].arrears.money>0);
 assert.ok(l.grants.some(g=>g.area===K&&g.resource==='money'&&g.id!==old.id&&g.status==='待审核'),'outstanding shortage renews as a new petition at year boundary');
}
{
 const x=setup(),l=x.l,r=req(x,'tax',K,{value:0}),s=l.saveState();
 s.requests.find(q=>q.id===r.id).readyTick=0;
 assert.equal(setup().l.loadState(s),false,'V5 malformed ready time cannot bypass quarterly review');
}
