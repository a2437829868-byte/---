'use strict';
const assert=require('node:assert/strict');global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
assert.equal(ARMY_RULES_V029?.mandateQuarters,8);
Object.assign(global,require('../ui/equipment-v027.js'));Object.assign(global,require('../ui/battle-v029.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>[],edgeOpen:()=>true,route:()=>[0,1],routeCost:()=>10});l.setAutonomy(false);return{d,s,o,l};}
const A='豫州',K='豫州/1',D='豫州/2',E='帝国';
const x=setup(),l=x.l,p=x.s.provinces[A].都督.actor;
const initial=l.saveState();for(const a of [A,E,K,D]){initial.books[a].money+=1000000;initial.books[a].grain+=1000000;initial.current[a].money.opening=initial.books[a].money;initial.current[a].grain.opening=initial.books[a].grain;}
assert(l.loadState(initial));const c=l.armyCommanderCandidates(A)[0];assert(c);
const rows=l.armyFormationSources(A),source=rows.find(r=>r.troops>=2000);assert(source);
const spec={name:'试编军',commander:c.id,sources:[{unit:source.unit,troops:500}],recruits:0};
assert(l.armyFormationPlan(A,spec,p).ok);assert(!l.armyFormationPlan(A,{...spec,sources:[{unit:'益州/1',troops:500}]},p).ok);
const before=l.militaryInfo(source.unit).troops;assert(l.requestArmyFormation(A,spec,p).ok);
function drain(t,r){for(let i=0;i<16&&r.status==='待审核';i++){if(t.caseTiming(r).ready){const agency=r.chain[r.step],reply=t.review(r.id,agency,true,t.actorFor(r.area,agency));assert(reply.ok,JSON.stringify(reply));}else t.advanceQuarter();}return r;}
const f=l.requests.at(-1);drain(l,f);assert.equal(f.status,'已完成');const u=l.mobileArmies().find(r=>r.name==='试编军');assert(u&&u.owner===A);assert.equal(l.militaryInfo(source.unit).troops,before-500);assert.equal(l.armyMandate(u.area).remaining,8);
assert(!l.requestArmyMarch(u.area,D,'bogus').ok);const m=l.requestArmyMarch(u.area,D,c.id);assert(m.ok,JSON.stringify(m));drain(l,l.requests.at(-1));l.advanceQuarter();assert.equal(l.militaryInfo(u.area).location,D);
const saved=l.saveState();const y=setup();assert(y.l.loadState(saved));assert.equal(y.l.militaryInfo(source.unit).troops,before-500);
console.log('V0.29 formation, authority, real detachment, quarterly operation and save PASS');
// Royal authority and durable ministry switch, with actual grain warehouse accounting.
const z=setup(),t=z.l;const save=z.l.saveState();for(const area of [E,'直隶/1','直隶/2','直隶']){if(!save.books[area])continue;save.books[area].money+=1000000;save.books[area].grain+=1000000;save.current[area].money.opening=save.books[area].money;save.current[area].grain.opening=save.books[area].grain;}assert(t.loadState(save));
const royal=z.s.court.find(v=>v.office==='皇帝').actor,min=z.s.court.find(v=>v.office==='兵部尚书').actor;
assert(t.selectPlayerActor(royal).ok);assert(t.canDirectArmyMarch(E));assert(t.canSetMinistryMobilization(E));assert(t.setArmyMobilizationAllowed(E,false).ok);
const loc=t.militaryInfo(E).location,old=t.books[loc].grain,gb=t.balanceTotal('grain'),q=t.armySupplyPlan(E,500,royal);assert(q.ok,JSON.stringify(q));assert.equal(q.source,loc);assert(t.supplyArmy(E,500,royal).ok);assert.equal(t.books[loc].grain,old-500);assert.equal(t.balanceTotal('grain'),gb);
const rq=t.armyMarchPlan(E,'直隶/2',royal);assert(rq.ok,JSON.stringify(rq));assert.deepEqual(rq.chain,[]);assert(t.requestArmyMarch(E,'直隶/2',royal).ok);assert.equal(t.requests.at(-1).status,'待生效');t.advanceQuarter();assert.equal(t.militaryInfo(E).location,'直隶/2');assert.equal(t.armyMandate(E).ministryMobilizationAllowed,false);
const zz=setup();assert(zz.l.loadState(t.saveState()));assert.equal(zz.l.armyMandate(E).ministryMobilizationAllowed,false);assert.equal(zz.l.armyMandate(E).grainCargo,t.armyMandate(E).grainCargo);
console.log('V0.29 emperor direct march, durable permission and conserved game cargo PASS');

// A fictional independent county remains an actual opposing game entity.
// Approval and report apply once to the persistent model, not to a shadow unit.
const w=setup(),v=w.l,state=v.saveState();
for(const area of [A,E,K,D]){state.books[area].money+=2000000;state.books[area].grain+=2000000;state.current[area].money.opening=state.books[area].money;state.current[area].grain.opening=state.books[area].grain;}
state.books[D].status='独立';assert(v.loadState(state));
const lord=w.s.provinces[A].都督.actor,gen=v.armyCommanderCandidates(A)[0],src=v.armyFormationSources(A).find(r=>r.troops>=2000);
assert(gen&&src);const r0=v.requestArmyFormation(A,{name:'战报验收军',commander:gen.id,sources:[{unit:src.unit,troops:500}],recruits:4000,recruitArea:K},lord);assert(r0.ok,JSON.stringify(r0));const f0=v.requests.at(-1);drain(v,f0);assert.equal(f0.status,'已完成');const unit=f0.data.unit;
const beforeBattle=v.armyTotals(),planBattle=v.armyBattlePlan(unit,D,gen.id);assert(planBattle.ok,JSON.stringify(planBattle));
assert(v.requestArmyBattle(unit,D,gen.id).ok);const b0=v.requests.at(-1);drain(v,b0);v.advanceQuarter();assert.equal(b0.status,'已完成');
const report=v.armyBattleReports().find(r=>r.id===b0.id);assert(report);assert.equal(v.armyTotals().troops,beforeBattle.troops-report.attacker.losses-report.defender.losses);assert.equal(v.militaryInfo(unit).troops,report.attacker.after);
const after=v.saveState();const replay=setup();assert(replay.l.loadState(after));assert.deepEqual(replay.l.armyBattleReports(),v.armyBattleReports());
v.advanceQuarter();assert.equal(v.armyBattleReports().filter(r=>r.id===b0.id).length,1);
console.log('V0.29 actual approved fictional battle, losses, report and save PASS');

// Independent test fixture for the minister role: the closed switch is honored,
// within-province direct orders and across-province Three Offices chains.
const n=setup(),nl=n.l,ns=nl.saveState();for(const a of [E,'直隶/1','直隶/2','直隶']){if(!ns.books[a])continue;ns.books[a].money+=1000000;ns.books[a].grain+=1000000;ns.current[a].money.opening=ns.books[a].money;ns.current[a].grain.opening=ns.books[a].grain;}
ns.military.units[E].ministryMobilizationAllowed=false;assert(nl.loadState(ns));const minister=n.s.court.find(r=>r.office==='兵部尚书').actor;assert(nl.selectPlayerActor(minister).ok);assert(!nl.armyMarchPlan(E,'直隶/2',minister).ok);assert(!nl.requestArmyMarch(E,'直隶/2',minister).ok);assert(!nl.setArmyMobilizationAllowed(E,true).ok);
const o=setup(),ol=o.l;ns.military.units[E].ministryMobilizationAllowed=true;assert(ol.loadState(ns));assert(ol.selectPlayerActor(minister).ok);assert.deepEqual(ol.armyMarchPlan(E,'直隶/2',minister).chain,[]);assert.deepEqual(ol.armyMarchPlan(E,'豫州/1',minister).chain,['中书令','侍中','尚书令']);
assert(ol.requestArmyMarch(E,'直隶',minister).ok);ol.advanceQuarter();assert.equal(ol.militaryInfo(E).location,'直隶');assert.equal(ol.armySupplyPlan(E,1,minister).source,'直隶');
console.log('V0.29 ministry lock, Three Offices-only cross-province and actual state node warehouse PASS');

// Expired mandates block direct appointed commander; renew and disband returns
// all surviving troops and separately carried grain through actual books.
while(l.armyMandate(u.area).remaining>0)l.advanceQuarter();
assert.equal(l.armyMandate(u.area).active,false);assert(!l.requestArmyMarch(u.area,K,c.id).ok);
const renewal=l.requestArmyMandate(u.area,c.id,p);assert(renewal.ok,JSON.stringify(renewal));const ren=l.requests.at(-1);drain(l,ren);assert.equal(ren.status,'已完成');assert(l.armyMandate(u.area).active);
const totals=l.armyTotals(),dism=l.requestArmyDisband(u.area,p);assert(dism.ok,JSON.stringify(dism));drain(l,l.requests.at(-1));assert.equal(l.requests.at(-1).status,'已完成');assert(!l.mobileArmies().some(a=>a.area===u.area));assert.deepEqual(l.armyTotals(),totals);
console.log('V0.29 mandate expiry, lawful renewal and exact disband troop conservation PASS');
