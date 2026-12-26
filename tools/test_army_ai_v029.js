'use strict';
const assert=require('node:assert/strict');global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));Object.assign(global,require('../ui/equipment-v027.js'));Object.assign(global,require('../ui/battle-v029.js'));Object.assign(global,require('../ui/command-prestige-v029.js'));global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');const {makeTreasury}=require('../ui/treasury.js');
const A='豫州',K='豫州/1',E='帝国';
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>[],edgeOpen:()=>true,route:()=>[0,1],routeCost:()=>10});l.setAutonomy(false);return {d,s,o,l};}
const general=x=>x.s.provinces[A].都督.actor;
function rich(x){
 const save=x.l.saveState();for(const k of [A,E]){save.books[k].money+=10000000;save.books[k].grain+=10000000;save.current[k].money.opening=save.books[k].money;save.current[k].grain.opening=save.books[k].grain;}
 const p=save.people.find(p=>p.id===general(x));Object.assign(p.stats,{军事:95,行政:90,野心:70,廉洁:80,外交:80,悟性:80});
 save.buildings[A].province_workshop={level:5,condition:100,operating:1,missed:0,edges:[]};
 assert(x.l.loadState(save));return save;
}
function invoke(x,{playerActor=null,allow=true}={}){
 const l=x.l;return runOfficerAI({year:l.year,quarter:l.quarter,tick:l.tick,reviewOnly:true,playerActor,seats:x.s,officers:x.o,provinceNames:x.d.world.provinces.map(p=>p.name),areaKeys:Object.keys(x.d.commanderies),state:x.state??={history:[]},locks:(k,a)=>k!=='armyFormation'||a!==A||!allow,api:l});
}
{
 const x=setup();rich(x);const before=x.l.balanceTotal('money');const r=invoke(x);
 const q=x.l.requests.find(r=>r.kind==='armyFormation'&&r.area===A&&r.actor===general(x));
 assert(q,'qualified NPC must pursue lawful independent formation through a real submission');
 assert(['待审核','待资金','待生效'].includes(q.status));
 assert.equal(x.l.balanceTotal('money'),before,'submission does not print or debit money');
 assert(r.some(r=>r.kind==='armyFormation'&&r.ok));const n=x.l.requests.length;invoke(x);assert.equal(x.l.requests.length,n);
 const y=setup();rich(y);invoke(y,{playerActor:general(y)});assert(!y.l.requests.some(r=>r.kind==='armyFormation'&&r.area===A),'AI does not act as player');
 const z=setup();rich(z);invoke(z,{allow:false});assert(!z.l.requests.some(r=>r.kind==='armyFormation'&&r.area===A),'manual lock respected');
}
{
 const x=setup();const save=rich(x);save.books[A].money=0;save.books[A].grain=0;save.current[A].money.opening=0;save.current[A].grain.opening=0;assert(x.l.loadState(save));invoke(x);assert(!x.l.requests.some(r=>r.kind==='armyFormation'&&r.area===A),'AI avoids creating discretionary unfunded cases');
}
{
 const strong=setup(),weak=setup();
 for(const [x,ability] of [[strong,95],[weak,25]]){
  const s=rich(x),p=s.people.find(p=>p.id===general(x));Object.assign(p.stats,{军事:ability,行政:ability,廉洁:ability,外交:ability});s.autonomy=true;assert(x.l.loadState(s));
  assert(x.l.selectPlayerActor(x.s.court.find(r=>r.office==='皇帝').actor).ok);
  x.l.settle();
 }
 const a=strong.l.saveState().equipment.orders.find(j=>j.area===A&&j.source==='官员自主');
 const b=weak.l.saveState().equipment.orders.find(j=>j.area===A&&j.source==='官员自主');
 assert(a&&b,'rich NPC workshops act on real public budgets');
 assert(a.investment!==b.investment||a.quantity>b.quantity,'effective official traits/skills change actual workshop decision');
}

// Actual treasury integration rather than only a manually assembled API.
{
 const x=setup();rich(x);const emperor=x.s.court.find(r=>r.office==='皇帝').actor;assert(x.l.selectPlayerActor(emperor).ok);assert(x.l.setAutonomy(true).ok);const ar=x.l.runAnnualAI(true);assert(ar.filter(r=>r.kind.startsWith('army')&&r.ok).length<=4);
 assert(x.l.requests.some(r=>r.kind==='armyFormation'&&r.actor===general(x)),'core AI hook supports autonomous NPC independent army requests');
 assert(!x.l.requests.some(r=>r.kind==='armyFormation'&&r.actor===emperor));
 const form=x.l.requests.find(r=>r.kind==='armyFormation'&&r.actor===general(x)),source=form.data.sources[0]?.unit,before=source?x.l.militaryInfo(source).troops:0;
 for(let i=0;i<4&&form.status!=='已完成';i++)x.l.advanceQuarter();
 assert.equal(form.status,'已完成','NPC ministry reviews legal funded proposal through real time');
 const formed=x.l.mobileArmies().find(u=>u.owner===A&&u.name===form.data.name);assert(formed&&formed.troops===form.quote.troops);
 if(source)assert.equal(x.l.militaryInfo(source).troops,before-form.data.sources[0].troops);
 assert(x.l.armyMandate(formed.area).active);
}

console.log('army NPC AI through actual workshops/proposals and treasury PASS');
