'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');global.runOfficerAI=require('../ui/officer-ai-v04.js').runOfficerAI;
const {makeTreasury}=require('../ui/treasury.js');
const {makeRoleAccess}=require('../ui/role-access-v010.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const people=Object.fromEntries(d.people.map(p=>[p.id,p]));const l=makeTreasury(d.world,d.commanderies,d.appointments,people,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[0,1]});return {d,l,people,r:makeRoleAccess(l,d.appointments,people)};}
const E='帝国',P='直隶',K='直隶/1',Q='豫州',J='豫州/1';
{
 const {l,d,r}=setup(),s=d.appointments,em=s.court.find(p=>p.office==='皇帝').actor,gov=s.provinces[P].州牧.actor,civil=s.staff[K].郡丞.actor,army=s.staff[K].都尉.actor;
 assert(l.selectPlayerActor(em).ok);
 assert(r.canRead(K,'fiscal')&&r.canRead(J,'military'));
 assert.equal(l.request('tax',K,{value:0},civil).ok,false);
 assert.equal(l.setArmy(K,2,army).ok,false);
 assert.equal(l.budget(P,K,100,gov).ok,false);
 assert(l.selectPlayerActor(civil).ok);
 assert(r.canRead(K,'fiscal')&&!r.canRead(K,'military')&&!r.canRead(J,'fiscal'));
 assert(!r.canSeePerson(army));
 assert.equal(l.request('tax',J,{value:0},s.staff[J].郡丞.actor).ok,false);
 assert.equal(l.request('tax',K,{value:0},civil).ok,true);
 const t=l.tick,requestsBefore=JSON.stringify(l.requests),money=l.balanceTotal('money'),grain=l.balanceTotal('grain');assert(l.selectPlayerActor(em).ok);assert(r.canRead(J,'military'));assert(!l.setArmy(K,2,army).ok);assert(l.selectPlayerActor(civil).ok);assert.equal(l.tick,t);assert.equal(JSON.stringify(l.requests),requestsBefore);assert.equal(l.balanceTotal('money'),money);assert.equal(l.balanceTotal('grain'),grain);
 const state=l.saveState();assert.equal(state.playerActor,civil);
 const y=setup();assert(y.l.loadState(state));assert.equal(y.l.playerActor,civil);assert(!y.r.canRead(J,'fiscal'));
 const p=y.l.requests.at(-1);y.l.advanceQuarter();y.l.advanceQuarter();assert(!y.l.aiHistory().some(d=>d.actor===civil&&d.executed));
}
{
 const {l,d,r}=setup(),s=d.appointments,gov=s.provinces[P].州牧.actor;
 assert(l.selectPlayerActor(gov).ok);assert(r.canRead(K,'military')&&!r.canRead(J,'military'));
 assert(r.canSeePerson(s.staff[K].都尉.actor));assert(!r.canSeePerson(s.provinces[Q].州牧.actor));
 assert(l.budget(P,K,100,gov).ok);assert(!l.budget(P,J,100,gov).ok);
}
{
 const {l,d,r}=setup(),s=d.appointments,minister=s.court.find(p=>p.office==='户部尚书').actor;
 assert(l.selectPlayerActor(minister).ok);assert(r.canRead(K,'fiscal')&&!r.canRead(K,'military'));
 assert(!l.setArmy(E,2,s.court.find(p=>p.office==='兵部尚书').actor).ok);
}
console.log('role scope, actor enforcement, persistence, AI exclusion and legal own-office actions OK');

{
 const {l,d,r}=setup(),s=d.appointments,em=s.court.find(p=>p.office==='皇帝').actor,old=s.provinces[P].州牧.actor,cand=s.unassigned[0];
 assert(l.selectPlayerActor(em).ok);
 assert(!l.request('appointment',K,{role:'太守',candidate:cand},em).ok);
 assert(!l.request('appointment',P,{role:'州牧',candidate:cand},old).ok);
 assert(l.request('appointment',P,{role:'州牧',candidate:cand},em).ok);
 const req=l.requests.at(-1);
 assert.deepEqual(req.chain,['吏部','中书令','皇帝']);
 assert.equal(s.provinces[P].州牧.actor,old);
 assert(!l.review(req.id,'吏部',true,l.actorFor(P,'吏部')).ok);
 for(let i=0;i<3&&req.chain[req.step]!=='皇帝';i++)l.advanceQuarter();
 assert.equal(req.chain[req.step],'皇帝');
 while(!l.caseTiming(req).ready)l.advanceQuarter();
 assert(l.review(req.id,'皇帝',true,em).ok);
 if(req.status==='待审核')assert(l.review(req.id,'皇帝',true,em).ok);
 assert.equal(s.provinces[P].州牧.actor,cand);
}
{
 const {l,d}=setup(),s=d.appointments,id=s.staff[K].都尉.actor;
 assert(l.selectPlayerActor(id).ok);assert(l.setArmy(K,1,id).ok);
 let results=[];
 for(let i=0;i<40;i++){const r=l.advanceQuarter();if(r.annual)results.push(r.settlement);}
 assert.equal(results.length,10);assert(results.every(r=>r.moneyResidual===0&&r.grainResidual===0));
 assert(!l.aiHistory().some(d=>d.actor===id&&d.executed));
 const em=s.court.find(p=>p.office==='皇帝').actor;
 assert(l.aiHistory().some(d=>d.actor===em&&d.executed&&d.kind==='review'),'non-player emperor processes legitimate approvals');
 const snap=l.saveState(),legacy=structuredClone(snap);
 delete legacy.playerActor;delete legacy.playerLocked;
 const z=setup();assert(z.l.loadState(legacy));assert.equal(z.l.playerActor,null);
 const y=setup();assert(y.l.loadState(snap));assert.equal(y.l.playerActor,id);
 console.log('10 years: full fiscal conservation, selected official not automated, NPC emperor reviews, legacy save migration pass');
}
