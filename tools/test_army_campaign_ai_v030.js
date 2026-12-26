'use strict';
const assert=require('node:assert/strict');global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));Object.assign(global,require('../ui/equipment-v027.js'));Object.assign(global,require('../ui/battle-v029.js'));Object.assign(global,require('../ui/command-prestige-v029.js'));global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');const {makeTreasury}=require('../ui/treasury.js');
const E='帝国',A='豫州',K='豫州/2';
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>[],edgeOpen:()=>true,route:(from,to)=>[from,to],routeCost:()=>10});l.setAutonomy(false);const sv=l.saveState();for(const k of [E,A,'直隶/1',K]){sv.books[k].money+=10000000;sv.books[k].grain+=10000000;sv.current[k].money.opening=sv.books[k].money;sv.current[k].grain.opening=sv.books[k].grain;}assert(l.loadState(sv));return{l,s,o};}
function active(v){return v.l.armyCampaigns().filter(c=> !['已完成','已取消','已驳回','撤销'].includes(c.status));}
{
 const x=setup(),l=x.l,royal=x.s.court.find(o=>o.office==='皇帝').actor,minister=x.s.court.find(o=>o.office==='兵部尚书').actor;
 assert.equal(typeof l.armyCampaignTargets,'function','unified game campaign API not wired');
 const sv=l.saveState();sv.books[K].status='独立';assert(l.loadState(sv));assert(l.selectPlayerActor(royal).ok);assert(l.setAutonomy(true).ok);
 assert(!l.armyCampaignTargets(minister).length,'player cannot impersonate ministry actor');
 l.runAnnualAI(true);
 const tasks=active(x);assert(tasks.length===1,'NPC authority creates exactly one unified campaign for actual rebellion, not individual local battle petitions');
 assert(tasks[0].target===K||JSON.stringify(tasks[0]).includes(K),'task uses real rebellious region');
 assert(!l.requests.some(q=>q.kind==='armyBattle'&&q.actor!==minister),'local officials did not compete with central task');
 const snapshot=l.saveState(),n=active(x).length;l.runAnnualAI(true);assert.equal(active(x).length,n);
 const y=setup();assert(y.l.loadState(snapshot));assert.deepEqual(y.l.armyCampaigns(),l.armyCampaigns());
}

{
 // Local county with actual two-unit game force is assigned only to its
 // governor's lawful military officer, not a competing central request.
 const x=setup(),l=x.l,home='豫州/1',mid='豫州/3',actor=x.s.provinces[A].都督.actor;
 const save=l.saveState();for(const area of [home,mid]){save.books[area].money+=2000000;save.books[area].grain+=2000000;save.current[area].money.opening=save.books[area].money;save.current[area].grain.opening=save.books[area].grain;}save.books[K].status='独立';assert(l.loadState(save));
 const graph=[home,mid,K];l.setGeography({nodeArea:i=>graph[i],route:(a,b)=>{const i=graph.indexOf(a),j=graph.indexOf(b);return i<0||j<0?[]:Array.from({length:Math.abs(i-j)+1},(_,n)=>i+(j>=i?n:-n));},routeCost:p=>(p.length-1)*60});
 const candidates=l.armyCommanderCandidates(A),src=l.armyFormationSources(A).find(r=>r.available>=500);
 const drain=r=>{for(let i=0;i<16&&r.status==='待审核';i++)if(l.caseTiming(r).ready){const agency=r.chain[r.step];assert(l.review(r.id,agency,true,l.actorFor(r.area,agency)).ok);}else l.advanceQuarter();};
 for(let j=0;j<2;j++){
  const r=l.requestArmyFormation(A,{name:'州军自治试'+j,commander:candidates[j].id,sources:[{unit:src.unit,troops:500}],recruits:2000,recruitArea:home,home},actor);assert(r.ok,JSON.stringify(r));drain(l.requests.at(-1));assert.equal(l.requests.at(-1).status,'已完成');
 }
 const q=l.armyCampaignPlan(K,actor);assert(q.ok&&q.kind==='local'&&q.members.length===2);
 assert(l.setAutonomy(true).ok);l.runAnnualAI(true);
 const tasks=active(x);assert.equal(tasks.length,1);assert.equal(tasks[0].kind,'local');assert.equal(tasks[0].actor,actor);assert.equal(tasks[0].target,K);
 assert.equal(l.requests.filter(r=>r.kind==='armyBattle').length,1);
}

console.log('V0.30 NPC campaign unique, real scope, local/central approval, idempotent and saved PASS');
