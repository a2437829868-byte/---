'use strict';
const assert=require('node:assert/strict');global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');const {makeTreasury}=require('../ui/treasury.js');
function setup(auto=false){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>['0/1'],edgeOpen:()=>true});l.setAutonomy(auto);return{d,s,o,l};}
const regional=BUILDINGS.filter(b=>b.special&&b.scope==='郡'),royal=BUILDINGS.filter(b=>b.special&&b.scope==='帝国');assert.equal(regional.length,26);assert.equal(royal.length,2);
for(const p of LITE_DATA.world.provinces){assert.equal(regional.filter(b=>b.areas[0].startsWith(p.name+'/')).length,2,p.name);}
for(const b of regional){assert(b.beneficiaries.length&&b.beneficiaries.includes(b.areas[0]));assert(b.beneficiaries.every(key=>LITE_DATA.commanderies[key]));assert(b.funding==='local');assert(b.payer);assert(b.benefitLabel);assert(b.maxLevel>=4);}
assert(royal.every(b=>b.funding==='central'&&b.payer==='国库专款'));
const K='益州/1',B='益州/2',F='益州/3',Z='益州/6',Y='益州/9',U='益州/4',E='帝国';
const {l}=setup();const base=l.saveState(),before=Object.fromEntries([K,B,F,Z,Y,U].map(k=>[k,l.land(k).grainPotential]));
const inst=(level,operating=1,condition=100)=>({level,operating,condition,missed:0,edges:[]});
base.buildings[K].specialty_dujiangyan=inst(1);assert(l.loadState(base));assert(l.land(K).grainPotential>before[K]);assert(l.land(B).grainPotential>before[B]);for(const a of [F,Z,Y,U])assert.equal(l.land(a).grainPotential,before[a]);
base.buildings[K].specialty_dujiangyan.level=8;assert(l.loadState(base));for(const a of [K,B,F,Z,Y])assert(l.land(a).grainPotential>before[a]);assert.equal(l.land(U).grainPotential,before[U]);assert(l.wonderSources(B).some(x=>x.id==='specialty_dujiangyan'));assert(l.wonderBeneficiaries(K,'specialty_dujiangyan').includes(Y));assert.equal(l.quote(B,'specialty_dujiangyan'),null);
base.books[B].status='独立';assert(l.loadState(base));assert.equal(l.land(B).grainPotential,before[B]);assert(!l.wonderSources(B).some(x=>x.id==='specialty_dujiangyan'));assert(l.land(K).grainPotential>before[K]);
base.books[B].status='安定';base.buildings[K].specialty_dujiangyan.condition=0;assert(l.loadState(base));assert.equal(l.land(B).grainPotential,before[B]);
for(const b of royal){assert(l.quote(E,b.id));for(const p of LITE_DATA.world.provinces)assert.equal(l.quote(p.name,b.id),null);}
// An independent state's own dependent counties still share its irrigation.
base.books['益州'].status='独立';base.buildings[K].specialty_dujiangyan=inst(8);assert(l.loadState(base));
assert.equal(l.realm(B),'益州');assert(l.land(B).grainPotential>before[B]);assert(l.land(Y).grainPotential>before[Y]);
assert.equal(l.quote('益州','specialty_canal'),null);
// Isolated ledger fixture for actual multi-level appropriations. Funds are part of the
// test's opening balance, not inserted into the player save nor gained from gameplay.
function fund(x,rich=false){const st=x.l.saveState();for(const a of Object.keys(st.books)){
 const amt=rich?(a===E?12000000:a.includes('/')?350000:1000000):0;
 st.books[a].money+=amt;st.current[a].money.opening=st.books[a].money;
 }return st;}
{
 const x=setup(),t=x.l,st=fund(x);st.books[K].money=25000;const pf=t.forecast('益州'),reserve=Math.max(Math.ceil(pf.essentialCash*.25),Math.ceil(pf.essentialCash+pf.maintenance-pf.statement.money.totalIncome+pf.essentialCash*.20),0);st.books['益州'].money=reserve+200000;st.books[E].money=2500000;
 for(const a of [K,'益州',E])st.current[a].money.opening=st.books[a].money;
 assert(t.loadState(st));const q=t.quote(K,'specialty_dujiangyan'),f=q.funding;
 assert.equal(f.unfunded,0,JSON.stringify(f));assert(f.local>0&&f.province>0&&f.central>0,JSON.stringify(f));assert.equal(f.local+f.province+f.central,q.cost);
 const d={building:'specialty_dujiangyan',edges:[]},actor=t.proposalActor('build',K,d);assert(t.request('build',K,d,actor).ok);const r=t.requests.at(-1);
 assert(r.chain.includes('州牧')&&r.chain.includes('工部')&&r.chain.includes('户部'));
 assert.equal(t.review(r.id,'户部',true,t.actorFor(K,'户部')).ok,false);
 for(let i=0;i<12&&r.status==='待审核';i++){
  if(!t.caseTiming(r).ready){const step=t.advanceQuarter();if(step.annual)assert.equal(step.settlement.moneyResidual,0);continue;}
  const prior=Object.fromEntries([K,'益州',E].map(a=>[a,t.books[a].money])),total=t.balanceTotal('money'),agency=r.chain[r.step];
  const reply=t.review(r.id,agency,true,t.actorFor(K,agency));assert(reply.ok);
  if(r.status==='执行中'){
   assert.equal(t.books[K].money,prior[K]-f.local);assert.equal(t.books['益州'].money,prior['益州']-f.province);assert.equal(t.books[E].money,prior[E]-f.central);assert.equal(t.reserved(K),q.cost);assert.equal(t.balanceTotal('money'),total);
  }else for(const a of [K,'益州',E])assert.equal(t.books[a].money,prior[a]);
 }
 assert.equal(r.status,'执行中');assert.equal(t.getBuilding(K,d.building).level,0);
 const restart=setup();assert(restart.l.loadState(t.saveState()));assert.equal(restart.l.reserved(K),q.cost);
}
{
 const x=setup(true),t=x.l;assert(t.loadState(fund(x,true)));
 const emperor=x.s.court.find(s=>s.office==='皇帝').actor;assert(t.selectPlayerActor(emperor).ok);
 t.runAnnualAI();const r=t.requests.find(r=>r.area===E&&r.kind==='build'&&BUILDING_BY[r.data.building].special);assert(r);
 assert.deepEqual(r.quote.funding.sources,[{area:E,amount:r.quote.cost}]);assert(r.chain.includes('皇帝'));assert(!r.chain.some(a=>t.actorFor(E,a)===r.actor));
 for(let i=0;i<4&&r.chain[r.step]!=='皇帝';i++)t.advanceQuarter();
 assert.equal(r.chain[r.step],'皇帝');assert.equal(r.status,'待审核');assert(!t.orders.some(o=>o.id===r.id),'AI cannot approve the player emperor');
 // Advance to real arrival but no farther than the approval deadline.
 while(!t.caseTiming(r).ready)t.advanceQuarter();
 assert.equal(r.status,'待审核');const prior=t.books[E].money;
 const result=t.review(r.id,'皇帝',true,emperor);assert(result.ok);if(result.vetoed)assert(t.review(r.id,'皇帝',true,emperor).ok);
 assert.equal(r.status,'执行中');assert.equal(t.books[E].money,prior-r.quote.cost);
}
{
 const started=Date.now(),counts=[];
 for(const rich of [false,true]){
  const x=setup(true),t=x.l;if(rich){assert(t.loadState(fund(x,true)));assert(t.selectPlayerActor(x.s.commanderies['豫州/2'].actor).ok);}
  for(let year=0;year<6;year++){const r=t.settle();assert.equal(r.moneyResidual,0);assert.equal(r.grainResidual,0);assert.equal(r.personalResidual,0);}
  const filings=t.requests.filter(r=>r.kind==='build'&&BUILDING_BY[r.data.building]?.special),orders=t.orders.filter(o=>BUILDING_BY[o.building]?.special),activated=orders.filter(o=>o.activated);
  assert(filings.length>=5&&activated.length>=3);assert(filings.every(r=>r.source==='官员自主'));
  if(rich){assert(activated.some(o=>o.building==='specialty_greatwall'));assert(activated.some(o=>o.building==='specialty_canal'));assert(new Set(activated.filter(o=>o.area!==E).map(o=>o.area.split('/')[0])).size>=8);}
  else assert(activated.some(o=>o.building==='specialty_dujiangyan'));
  counts.push({rich,filings:filings.length,orders:orders.length,activated:activated.length});
 }
 console.log('V0.26 AI six-year simulations',JSON.stringify(counts),'elapsed ms',Date.now()-started);
}

console.log('V0.26 regional catalog, phased weighted catchment, stop and sovereignty PASS');