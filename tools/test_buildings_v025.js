'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));
Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');
const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>['0/1'],edgeOpen:()=>true});l.setAutonomy(false);return {d,s,o,l};}
const K='益州/1',P='益州',E='帝国',N='直隶/4',other='豫州/1';
const {l,s,o}=setup();
assert(BUILDING_BY.county_granary.maxLevel>=12);
assert(BUILDING_BY.imperial_granary.maxLevel>12);
assert(new Set(BUILDINGS.map(b=>b.maxLevel)).size>3);
for(const b of BUILDINGS){assert.equal(b.values.length,b.maxLevel,b.id);for(let n=1;n<=b.maxLevel;n++){assert(Number.isSafeInteger(buildingCost(b,n))&&buildingCost(b,n)>0,b.id);assert(Number.isSafeInteger(buildingUpkeep(b,n))&&buildingUpkeep(b,n)>0,b.id);assert(buildingEffectText(b,n).length>3,b.id);if(n>1)assert(buildingCost(b,n)>buildingCost(b,n-1),b.id);}}
for(const [id,area] of [['specialty_dujiangyan',K],['specialty_zhengguo',N],['specialty_greatwall',E],['specialty_canal',E]]){
 const b=BUILDING_BY[id];assert(b.special&&b.maxLevel>=4);assert(buildingAvailable(b,area));assert(!buildingAvailable(b,other));assert(l.quote(area,id));assert(!l.quote(other,id));assert.equal(l.eligible(area,id,[]),'');assert(buildingCost(b,1)>10000);
}
const initial=l.saveState(),base=l.forecast(K),baseFertility=l.land(K).fertility,initialCapacity=l.capacity(K),baseMilitary=l.militaryInfo(K),p=o[s.staff[K].郡丞.actor],initialStudy=l.developmentProfile(p.id).next.annualChance,initialPersonal=l.compensation(p.id).annual,preOffice=l.forecast(K).offices['郡丞署'];
const built=(area,id,level,operating=1)=>{initial.buildings[area][id]={level,operating,condition:100,edges:[],missed:0};};
built(K,'county_granary',11);built(K,'county_office',8);built(K,'county_academy',9);built(K,'county_water',5);built(K,'county_armory',8);built(K,'specialty_dujiangyan',4);built(E,'specialty_greatwall',4);built(E,'specialty_canal',4);
assert(l.loadState(initial));
assert(l.capacity(K)>initialCapacity);
assert(l.forecast(K).offices['郡丞署']>preOffice);assert.equal(l.compensation(p.id).annual,initialPersonal);
assert(l.administration(K).value>=base.admin.value);assert(l.forecast(K).taxEfficiency.money>=base.taxEfficiency.money);
assert(l.developmentProfile(p.id).next.annualChance>=initialStudy);assert(l.developmentProfile(p.id).schoolBonus>0);
assert(l.land(K).fertility>baseFertility);
assert(l.militaryInfo(K).trainingBonus>baseMilitary.trainingBonus);
assert.equal(l.quote(K,'county_granary').level,12);assert(l.quote(K,'county_granary').quarters>0);
assert(l.buildingEffects(K,'county_granary').length>5);
const state=l.saveState();const restored=setup();assert(restored.l.loadState(state));assert.equal(restored.l.getBuilding(K,'county_granary').level,11);
for(let year=0;year<3;year++){const q=restored.l.settle();assert.equal(q.moneyResidual,0);assert.equal(q.grainResidual,0);assert.equal(q.personalResidual,0);assert(restored.l.land(K).fertility<=restored.l.land(K).fertilityCap);assert(restored.l.militaryInfo(K).training<=100);}
const topped=restored.l.saveState();topped.buildings[K].county_granary.level=BUILDING_BY.county_granary.maxLevel;assert(restored.l.loadState(topped));assert.equal(restored.l.quote(K,'county_granary'),null);
const damaged=restored.l.saveState();const learnBefore=restored.l.developmentProfile(p.id).schoolBonus;for(const b of Object.values(damaged.buildings[K]))b.condition=10;assert(restored.l.loadState(damaged));assert(restored.l.developmentProfile(p.id).schoolBonus<learnBefore||learnBefore===0);
// True upgrade beyond level III: submit using the actual officer, review through legal timing,
// reserve exactly the quote and pay it in nonduplicated instalments; activate only the year after.
{
 const x=setup(),t=x.l,save=t.saveState();
 save.buildings[K].county_granary={level:3,operating:1,condition:100,missed:0,edges:[]};
 save.books[K].money=Math.max(save.books[K].money,buildingCost(BUILDING_BY.county_granary,4)*8);save.current[K].money.opening=save.books[K].money;
 assert(t.loadState(save));const q=t.quote(K,'county_granary'),d={building:'county_granary',edges:[]};assert.equal(q.level,4);

 assert(t.request('build',K,d,t.proposalActor('build',K,d)).ok);
 const r=t.requests.at(-1);
 for(let i=0;i<20&&r.status==='待审核';i++){if(t.caseTiming(r).ready){const agency=r.chain[r.step];assert(t.review(r.id,agency,true,t.actorFor(r.area,agency)).ok);}else t.advanceQuarter();}
 assert.equal(r.status,'执行中');const order=t.orders.find(x=>x.id===r.id);
 assert.equal(order.target,4);assert.equal(order.cost,q.cost);assert.equal(t.reserved(K),q.cost);assert.equal(t.getBuilding(K,'county_granary').level,3);
 let spent=0,final=null;
 for(let i=0;i<50&&t.getBuilding(K,'county_granary').level===3;i++){
  const before=order.remaining,step=t.advanceQuarter();spent+=before-order.remaining;
  if(step.annual){assert.equal(step.settlement.moneyResidual,0);assert.equal(step.settlement.grainResidual,0);assert.equal(step.settlement.personalResidual,0);}
  if(order.status==='已完成'&&!order.activated){assert.equal(t.getBuilding(K,'county_granary').level,3);final=order.activationYear;}
 }
 assert.equal(spent,q.cost);assert.equal(order.remaining,0);assert(order.activated);assert.equal(t.getBuilding(K,'county_granary').level,4);assert(t.year>=order.activationYear);assert.equal(t.quote(K,'county_granary').level,5);
}
// Region-specific effects and sovereignty, no bonus for mobile guard or unrelated land.
{
 const x=setup(),t=x.l,save=t.saveState(),wall='并州/1',canal='豫州/1',untouched='益州/2',foreign='幽州/1';
 const plain=t.militaryInfo(wall).combat,baseGrain=t.grainLimit(E),baseTax=t.forecast(canal).taxEfficiency.money,otherTax=t.forecast(untouched).taxEfficiency.money;
 const imperial=t.militaryInfo(E).combat;
 save.buildings[E].specialty_greatwall={level:4,operating:1,condition:100,edges:[]};
 save.buildings[E].specialty_canal={level:4,operating:1,condition:100,edges:[]};
 assert(t.loadState(save));
 assert(t.militaryInfo(wall).combat>plain);assert.equal(t.militaryInfo(wall).fortificationBonus,buildingValue(BUILDING_BY.specialty_greatwall,4));
 assert.equal(t.militaryInfo(E).combat,imperial);assert.equal(t.militaryInfo(untouched).fortificationBonus,0);
 assert(t.grainLimit(E)>baseGrain);assert(t.forecast(canal).taxEfficiency.money>baseTax);assert.equal(t.forecast(untouched).taxEfficiency.money,otherTax);
 const seceded=t.saveState();seceded.books.幽州.status='独立';seceded.books.豫州.status='独立';assert(t.loadState(seceded));
 assert.equal(t.militaryInfo(foreign).fortificationBonus,0);assert.equal(t.forecast(canal).taxEfficiency.money,baseTax);
}
// A school changes actual learning outcomes, not just a label. Compare two equivalent profiles
// with identical identity and RNG and observe annual chance/gains using the model itself.
{
 const x=setup(),t=x.l,p=x.o[x.s.staff[K].郡丞.actor];p.stats.悟性=30;PEOPLE_V04.normalize(p);
 const baseline=structuredClone(p),educated=structuredClone(p);TRAITS_V018.select(baseline,'行政',1);TRAITS_V018.select(educated,'行政',1);
 assert.equal(t.developmentProfile(p.id).schoolBonus,0);assert.equal(t.developmentProfile(p.id).next.annualChance,TRAITS_V018.profile(p).next.annualChance);
 let gainsA=0,gainsB=0;for(let year=1;year<=30;year++){gainsA+=TRAITS_V018.annual(baseline,year,0).gain;gainsB+=TRAITS_V018.annual(educated,year,36).gain;}
 assert(gainsB>gainsA);
}

// Every major irrigation phase has an actual positive harvest benefit, even when generic irrigation saturates.
{
 for(const [area,id] of [[K,'specialty_dujiangyan'],[N,'specialty_zhengguo']]){
  const x=setup(),t=x.l,base=t.saveState();let yieldBefore=t.land(area).grainPotential;
  assert.equal(t.land(area).fertilityCap,1.65);
  for(let n=1;n<=BUILDING_BY[id].maxLevel;n++){
   base.buildings[area][id]={level:n,condition:100,operating:1,edges:[],missed:0};assert(t.loadState(base));
   const d=t.land(area);assert.equal(d.fertilityCap,Math.round((1.65+.07*n)*100)/100);assert(d.grainPotential>yieldBefore,id+' phase '+n+' must improve harvest');yieldBefore=d.grainPotential;
  }
  base.buildings[area][id].condition=0;assert(t.loadState(base));assert.equal(t.land(area).fertilityCap,1.65);
 }
}
console.log('V0.25 catalog tiers, regional wonders, high levels, annual study, payroll, landscape, military, maintenance and conservation PASS');