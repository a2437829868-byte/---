'use strict';
const assert=require('node:assert/strict');global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
assert.equal(ARMY_RULES_V029?.mandateQuarters,8);
Object.assign(global,require('../ui/equipment-v027.js'));Object.assign(global,require('../ui/battle-v029.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>[],edgeOpen:()=>true,route:()=>[0,1],routeCost:()=>10});l.setAutonomy(false);return{d,s,o,l};}
const A='豫州',K='豫州/1',D='豫州/2',E='帝国';

const x=setup(),l=x.l,royal=x.s.court.find(t=>t.office==='皇帝').actor,routeNodes=['直隶/1','直隶/2','直隶/3'];
l.setGeography({nodeFor:a=>routeNodes.indexOf(a),nodeArea:i=>routeNodes[i],route:(a,b)=>{let i=routeNodes.indexOf(a),j=routeNodes.indexOf(b);if(i<0||j<0)return [];return Array.from({length:Math.abs(i-j)+1},(_,n)=>i+(j>=i?n:-n));},routeCost:p=>(p.length-1)*60});
const initial=l.saveState();for(const a of [E,...routeNodes]){initial.books[a].money+=1000000;initial.books[a].grain+=1000000;initial.current[a].money.opening=initial.books[a].money;initial.current[a].grain.opening=initial.books[a].grain;}assert(l.loadState(initial));assert(l.selectPlayerActor(royal).ok);assert.equal(l.militaryInfo(E).location,routeNodes[0]);
assert(l.requestArmyMarch(E,routeNodes[2],royal).ok);l.advanceQuarter();
assert.equal(l.militaryInfo(E).location,routeNodes[1],'a two-edge game graph move may not teleport to its endpoint in one quarter');
assert.equal(l.requests.at(-1).status,'待生效');assert(l.requests.at(-1).travel?.progress>0);assert.equal(l.armySupplyPlan(E,1,royal).source,null,'虚拟在途长边不冒用上一个驻地粮仓');const midSave=l.saveState(),mid=setup();assert(mid.l.loadState(midSave));assert.deepEqual(mid.l.requests.at(-1).travel,l.requests.at(-1).travel);l.advanceQuarter();assert.equal(l.militaryInfo(E).location,routeNodes[2]);assert.equal(l.requests.at(-1).status,'已完成');
console.log('Actual two-edge quarterly game move PASS');

// Real local two-unit task: one docket, actual assembly, a single group report.
const y=setup(),t=y.l,srcArea='豫州',k='豫州/1',d='豫州/2',middle='豫州/3',lord=y.s.provinces[srcArea].都督.actor;
const rich=t.saveState();for(const a of [E,srcArea,k,d,middle]){rich.books[a].money+=2000000;rich.books[a].grain+=2000000;rich.current[a].money.opening=rich.books[a].money;rich.current[a].grain.opening=rich.books[a].grain;}rich.books[d].status='独立';assert(t.loadState(rich));
const graph=[k,middle,d];t.setGeography({nodeArea:i=>graph[i],route:(a,b)=>{const i=graph.indexOf(a),j=graph.indexOf(b);return i<0||j<0?[]:Array.from({length:Math.abs(i-j)+1},(_,n)=>i+(j>=i?n:-n));},routeCost:p=>(p.length-1)*60});
function drain(l,r){for(let i=0;i<16&&r.status==='待审核';i++){if(l.caseTiming(r).ready){const a=r.chain[r.step];assert(l.review(r.id,a,true,l.actorFor(r.area,a)).ok);}else l.advanceQuarter();}}
const candidates=t.armyCommanderCandidates(srcArea);const s0=t.armyFormationSources(srcArea).find(r=>r.available>=500);for(let j=0;j<2;j++){const a=t.requestArmyFormation(srcArea,{name:'合编验收'+j,commander:candidates[j].id,sources:[{unit:s0.unit,troops:500}],recruits:2000,recruitArea:k,home:k},lord);assert(a.ok,JSON.stringify(a));drain(t,t.requests.at(-1));assert.equal(t.requests.at(-1).status,'已完成');}
const cp=t.armyCampaignPlan(d,lord);assert(cp.ok,JSON.stringify(cp));assert.equal(cp.kind,'local');assert.equal(cp.members.length,2);const cr=t.requestArmyCampaign(d,lord);assert(cr.ok,JSON.stringify(cr));const caseRow=t.requests.at(-1);assert(!t.requestArmyCampaign(d,lord).ok);drain(t,caseRow);const pre=t.armyTotals();t.advanceQuarter();assert.equal(caseRow.status,'待生效');assert.equal(t.armyBattleReports().length,0);for(const id of cp.members)assert.equal(t.militaryInfo(id).location,middle);
t.advanceQuarter();assert.equal(caseRow.status,'已完成');const br=t.armyBattleReports().find(r=>r.id===caseRow.id);assert(br&&br.attacker.members.length===2);assert.equal(t.armyTotals().troops,pre.troops-br.attacker.losses-br.defender.losses);
for(const p of br.attacker.members)assert.equal(t.militaryInfo(p.id).troops,p.after);
const rt=setup();assert(rt.l.loadState(t.saveState()));assert.deepEqual(rt.l.armyBattleReports(),t.armyBattleReports());console.log('Actual local two-unit quarterly assembly and one shared game encounter PASS');

// Strong/independent whole-state target belongs to the central ministry,
// not separate local commanders. Existing units retain identity and costs.
const z=setup(),v=z.l,home='直隶',goal='豫州',fk='直隶/1',fmid='直隶/2',dest='豫州/1';
const zz=v.saveState();for(const a of [E,home,goal,fk,fmid,dest]){zz.books[a].money+=2000000;zz.books[a].grain+=2000000;zz.current[a].money.opening=zz.books[a].money;zz.current[a].grain.opening=zz.books[a].grain;}zz.books[goal].status='独立';assert(v.loadState(zz));
const gg=[fk,fmid,dest];v.setGeography({nodeArea:i=>gg[i],route:(a,b)=>{const i=gg.indexOf(a),j=gg.indexOf(b);return i<0||j<0?[]:Array.from({length:Math.abs(i-j)+1},(_,n)=>i+(j>=i?n:-n));},routeCost:p=>(p.length-1)*60});
const governor=z.s.provinces[home].都督.actor,m=z.s.court.find(r=>r.office==='兵部尚书').actor;
const p0=v.armyCommanderCandidates(home)[0],source=v.armyFormationSources(home).find(a=>a.available>=500);
assert(v.requestArmyFormation(home,{name:'中央任务验收',commander:p0.id,sources:[{unit:source.unit,troops:500}],recruits:2000,recruitArea:fk,home:fk},governor).ok);drain(v,v.requests.at(-1));assert.equal(v.requests.at(-1).status,'已完成');
assert(!v.armyCampaignPlan(goal,governor).ok);const central=v.armyCampaignPlan(goal,m);assert(central.ok,JSON.stringify(central));assert.equal(central.kind,'central');assert(central.members.includes(E)&&central.members.length>=2);assert.deepEqual(central.chain,['中书令','侍中','尚书令']);
assert(v.requestArmyCampaign(goal,m).ok);const task=v.requests.at(-1);drain(v,task);assert.equal(task.status,'待生效');const before=v.armyTotals();v.advanceQuarter();assert.equal(v.armyBattleReports().length,0);for(let i=0;i<4&&task.status==='待生效';i++)v.advanceQuarter();assert.equal(task.status,'已完成');const rr=v.armyBattleReports().find(r=>r.id===task.id);assert(rr&&rr.attacker.members.length>=2);assert.equal(v.armyTotals().troops,before.troops-rr.attacker.losses-rr.defender.losses);
console.log('Actual central large task with Three Offices order and combined conserved result PASS');

// Rich real warehouses, two short virtual segments followed by a long edge.
// Previous code loaded only the current-quarter fraction and stranded the unit
// partway through that long edge after leaving its real warehouse.
const g=setup(),gl=g.l,gr=g.s.court.find(t=>t.office==='皇帝').actor,chain=['直隶/1','直隶/2','直隶/3','直隶/4'],lens=[20,20,120];
const gameGraph={nodeArea:i=>chain[i],nodeFor:a=>chain.indexOf(a),route:(a,b)=>{let i=chain.indexOf(a),j=chain.indexOf(b);if(i<0||j<0)return [];return Array.from({length:Math.abs(i-j)+1},(_,n)=>i+(j>=i?n:-n));},routeCost:p=>p.slice(1).reduce((n,v,i)=>n+lens[Math.min(v,p[i])],0)};
gl.setGeography(gameGraph);const gst=gl.saveState();for(const a of [E,...chain]){gst.books[a].money+=1000000;gst.books[a].grain+=1000000;gst.current[a].money.opening=gst.books[a].money;gst.current[a].grain.opening=gst.books[a].grain;}assert(gl.loadState(gst));assert(gl.selectPlayerActor(gr).ok);
const totalGrain=gl.balanceTotal('grain'),troops=gl.militaryInfo(E).troops;assert(gl.requestArmyMarch(E,chain[3],gr).ok);gl.advanceQuarter();
const pending=gl.armyMovement(E);assert(pending?.travel?.progress>0&&pending.travel.progress<pending.travel.total);assert.equal(gl.militaryInfo(E).location,chain[2]);assert(gl.armyMandate(E).grainCargo>0,'reserve whole virtual edge before departure, not only this quarter');
const frozen=gl.saveState(),resumed=setup();resumed.l.setGeography(gameGraph);assert(resumed.l.loadState(frozen));assert.equal(resumed.l.armySupplyPlan(E,1,gr).source,null);resumed.l.advanceQuarter();assert.equal(resumed.l.militaryInfo(E).location,chain[3]);assert.equal(resumed.l.requests.at(-1).status,'已完成');assert.equal(resumed.l.balanceTotal('grain'),totalGrain-3*troops*2,'only actual edge game grain is consumed, loading is an internal transfer');
console.log('Long virtual edge reserves real warehouse grain, no mid-edge free supply, completes restored route PASS');
