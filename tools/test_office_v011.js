'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');
const {makeTreasury}=require('../ui/treasury.js');
const E='帝国',P='直隶',Q='豫州',K='直隶/1';
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p]));const l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[]});return {l,s,o};}
function submit(l,id){const r=l.requests.find(x=>x.id===id);for(let i=0;i<20&&r.status==='待审核';i++){if(l.caseTiming(r).ready){const agency=r.chain[r.step];assert(l.review(id,agency,true,l.actorFor(r.area,agency)).ok);}else l.advanceQuarter();}assert.equal(r.status,'已完成',r.message);return r;}
{
 const {l,s,o}=setup();
 const em=s.court.find(x=>x.office==='皇帝').actor,g=s.provinces[P].州牧.actor,m=s.provinces[P].都督.actor,other=s.provinces[Q].州牧.actor;
 assert.equal(l.conclusion(g),'领直隶州牧');
 assert.equal(l.grantNoble(g,3,g).ok,false);
 assert(l.grantNoble(g,3,em).ok);assert.equal(o[g].nobleLevel,3);assert.equal(l.compensation(g).annual,3600);
 assert.equal(l.request('appointment',Q,{role:'州牧',candidate:g,concurrent:true},em).ok,false);
 l.setCareer({power:id=>id===g?90:30,canImpeach:()=>({ok:true})});
 const r=l.request('appointment',Q,{role:'州牧',candidate:g,concurrent:true},em);assert(r.ok,r.message);submit(l,r.id);
 assert.equal(l.officeSeats(g).length,2);assert(!s.unassigned.includes(g));assert(s.unassigned.includes(other));assert(l.conclusion(g).includes('兼领豫州牧'));assert.equal(l.compensation(g).annual,5400);
 assert(l.selectPlayerActor(g).ok);assert(l.selectPlayerSeat(Q,'州牧').ok);assert.equal(l.playerSeat.area,Q);
 assert.equal(l.selectPlayerSeat(P,'都督').ok,false);
 const state=l.saveState();const z=setup();assert(z.l.loadState(state));assert.equal(z.l.playerSeat.area,Q);assert.equal(z.l.officeSeats(g).length,2);assert.equal(z.o[g].nobleLevel,3);
 assert.equal(z.l.selectPlayerActor(em).ok,true);assert.equal(z.l.grantNoble(g,4,g).ok,false);
 l.setCareer({power:()=>90,canImpeach:()=>({ok:true})});assert(l.selectPlayerActor(em).ok);
 assert(l.request('appointment',P,{role:'州牧',candidate:s.unassigned[0]},em).ok);
}
{
 const {l,s}=setup(),ins=s.provinces[P].刺史.actor,c=s.commanderies[K].actor;
 l.setCareer({power:()=>30,canImpeach:()=>({ok:true})});assert.equal(l.request('impeachment',K,{role:'太守'},s.provinces[P].州牧.actor).ok,false);
 const r=l.request('impeachment',K,{role:'太守'},ins);assert(r.ok,r.message);const record=submit(l,r.id);assert.deepEqual(record.chain,['吏部','中书令']);assert.notEqual(s.commanderies[K].actor,c);assert(s.unassigned.includes(c));
}
{
 const {l,s}=setup(),em=s.court.find(x=>x.office==='皇帝').actor,g=s.provinces[P].州牧.actor;
 assert(l.grantNoble(g,5,em).ok);const prior=l.compensation(g);assert.equal(prior.annual,6800);for(let i=0;i<4;i++)l.advanceQuarter();const actual=l.compensation(g);assert.equal(actual.paid+actual.arrears,6800);assert(actual.lines.some(x=>x.office==='爵禄'&&x.paid+x.arrears===5000));
 const z=setup();assert(z.l.loadState(l.saveState()));assert.deepEqual(z.l.compensation(g),actual);
}
console.log('Office conclusion, concurrent approval, actual seats, emperor爵禄, selection persistence, impeachment and salary receipts OK');
