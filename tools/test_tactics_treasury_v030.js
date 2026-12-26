'use strict';
const assert=require('node:assert/strict');global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
assert.equal(ARMY_RULES_V029?.mandateQuarters,8);
Object.assign(global,require('../ui/equipment-v027.js'));Object.assign(global,require('../ui/battle-v029.js'));Object.assign(global,require('../ui/tactics-v030.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>[],edgeOpen:()=>true,route:()=>[0,1],routeCost:()=>10});l.setAutonomy(false);return{d,s,o,l};}
const A='豫州',K='豫州/1',D='豫州/2',E='帝国';
function drain(t,r){for(let i=0;i<16&&r.status==='待审核';i++){if(t.caseTiming(r).ready){const agency=r.chain[r.step],reply=t.review(r.id,agency,true,t.actorFor(r.area,agency));assert(reply.ok,JSON.stringify(reply));}else t.advanceQuarter();}return r;}
// A fictional independent county remains an actual opposing game entity.
// Approval and report apply once to the persistent model, not to a shadow unit.
const w=setup(),v=w.l,state=v.saveState();
for(const area of [A,E,K,D]){state.books[area].money+=2000000;state.books[area].grain+=2000000;state.current[area].money.opening=state.books[area].money;state.current[area].grain.opening=state.books[area].grain;}
state.books[D].status='独立';assert(v.loadState(state));
const lord=w.s.provinces[A].都督.actor,gen=v.armyCommanderCandidates(A)[0],src=v.armyFormationSources(A).find(r=>r.troops>=2000);
assert(gen&&src);assert.equal(typeof v.commandProgression,'function','new progression profile must be exposed by real treasury');const initial=v.commandProgression(gen.id);assert.equal(initial.xp,0);assert.equal(initial.level,1);assert.equal(initial.slots.length,1);const r0=v.requestArmyFormation(A,{name:'战报验收军',commander:gen.id,sources:[{unit:src.unit,troops:500}],recruits:4000,recruitArea:K},lord);assert(r0.ok,JSON.stringify(r0));const f0=v.requests.at(-1);drain(v,f0);assert.equal(f0.status,'已完成');const unit=f0.data.unit;
const beforeBattle=v.armyTotals(),planBattle=v.armyBattlePlan(unit,D,gen.id);assert(planBattle.ok,JSON.stringify(planBattle));
assert(v.requestArmyBattle(unit,D,gen.id).ok);const b0=v.requests.at(-1);drain(v,b0);v.advanceQuarter();assert.equal(b0.status,'已完成');
const report=v.armyBattleReports().find(r=>r.id===b0.id);assert(report);assert(report.rounds.length>0&&report.rounds.length<=8);assert(Array.isArray(report.events));assert(v.commandProgression(gen.id).xp>0);assert.equal(v.armyTotals().troops,beforeBattle.troops-report.attacker.losses-report.defender.losses);assert.equal(v.militaryInfo(unit).troops,report.attacker.after);
const after=v.saveState();const replay=setup();assert(replay.l.loadState(after));assert.deepEqual(replay.l.armyBattleReports(),v.armyBattleReports());assert.deepEqual(replay.l.commandProgression(gen.id),v.commandProgression(gen.id));
v.advanceQuarter();assert.equal(v.armyBattleReports().filter(r=>r.id===b0.id).length,1);
assert.equal(v.commandProgression(gen.id).xp,replay.l.commandProgression(gen.id).xp); console.log('V0.30 real battle, eight-round game report, commander XP and save replay PASS');


// Old V029 saves have no commander XP ledger: reconstruct cleanly, not from army experience.
const legacy=structuredClone(after);delete legacy.commandProgression;delete legacy.commandStudies;for(const q of legacy.armyReports){delete q.rounds;delete q.events;delete q.tactics;delete q.settled;}
const old=setup();assert(old.l.loadState(legacy));assert.equal(old.l.commandProgression(gen.id).xp,0);
const bad=structuredClone(after);bad.commandProgression[gen.id].xp+=1;assert(!setup().l.loadState(bad));
// Real annual study is not experience: this year at level 1 should not open an extra tactic.
const xp=v.commandProgression(gen.id).xp;while(v.saveState().year===after.year)v.advanceQuarter();assert.equal(v.commandProgression(gen.id).xp,xp);assert.equal(v.commandProgression(gen.id).slots.length,1);
console.log('V0.30 old V029 migration, forged XP rejection and no experience from annual study PASS');

// Long-service fixture: replay recorded, settled game reports solely inside this isolated
// test save to reach L5 (the actual report shape previously verified above).
const veteran=structuredClone(after),original=structuredClone(report),baseReq=structuredClone(b0);let nextId=Math.max(veteran.seq,...veteran.requests.map(r=>r.id))+1;
while(veteran.armyReports.filter(r=>r.settled&&[r.attacker.commander,r.defender.commander].includes(gen.id)).length<15){
 const q=structuredClone(original),rq=structuredClone(baseReq);q.id=nextId;rq.id=nextId;rq.reportId=nextId;veteran.armyReports.push(q);veteran.requests.push(rq);nextId++;
}
veteran.seq=nextId;
const fakeProgress=TACTICS_V030.makeProgression({catalog:v.tacticsCatalog,people:veteran.people,lookupBattle:id=>veteran.armyReports.find(r=>String(r.id)===id),lookupStudy:()=>null});
for(const item of veteran.armyReports.filter(r=>r.settled))for(const actor of new Set([item.attacker.commander,item.defender.commander]))if(fakeProgress.profile(actor))assert(fakeProgress.recordBattle(actor,String(item.id)).ok);
veteran.commandProgression=fakeProgress.save();veteran.commandStudies=[];
for(const [a,entries] of Object.entries(veteran.buildings)){const id=(a===E?'imperial':a.includes('/')?'county':'province')+'_academy';entries[id]={level:2,condition:100,operating:1,edges:[]};veteran.books[a].money+=100000;veteran.current[a].money.opening+=100000;}
veteran.playerActor=gen.id;veteran.playerSeat=null;veteran.playerLocked=true;
const st=setup();assert(st.l.loadState(veteran));assert(st.l.commandProgression(gen.id).level>=5);assert(st.l.chooseStudy('军事').ok);
const veteranXP=st.l.commandProgression(gen.id).xp;
for(let i=0;i<8&&!st.l.saveState().commandStudies.some(q=>q.actor===gen.id);i++)st.l.advanceQuarter();
const trained=st.l.saveState(),attempt=trained.commandStudies.find(q=>q.actor===gen.id);assert(attempt&&attempt.schoolLevel>0&&attempt.completed&&attempt.path==='军事');assert.equal(st.l.commandProgression(gen.id).xp,veteranXP);assert(st.l.commandProgression(gen.id).slots.length<=2);
const roundtrip=setup();assert(roundtrip.l.loadState(trained));assert.deepEqual(roundtrip.l.commandProgression(gen.id),st.l.commandProgression(gen.id));
console.log('V0.30 actual annual study with operating academy, unlocked slot and unchanged XP, deterministic reload PASS');
