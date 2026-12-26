'use strict';
const assert=require('node:assert/strict');const fs=require('node:fs');global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');
assert(BUILDING_BY.county_workshop.enabled&&BUILDING_BY.imperial_workshop&&BUILDING_BY.province_workshop,'workshops must unlock equipment');
Object.assign(global,require('../ui/equipment-v027.js'));const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>['0/1'],edgeOpen:()=>true});l.setAutonomy(false);return {d,s,o,l};}
const K='豫州/1',E='帝国',X='豫州/2';const x=setup(),l=x.l;
const profile=l.equipmentProfile('P0532');assert(profile.slots.some(s=>s.item?.name==='青龙偃月刀'&&s.item.basis.includes('演义')));assert(profile.modifiers.military>0);assert(PEOPLE_V04.effectiveStats(x.o.P0532).军事>x.o.P0532.stats.军事);
let s=l.saveState();const old=structuredClone(s);delete old.equipment;for(const p of old.people)delete p.equipmentModifiers;assert(l.loadState(old));const seeded=l.saveState().equipment;assert(l.loadState(l.saveState()));assert.deepEqual(l.saveState().equipment,seeded);
s=l.saveState();s.buildings[K].county_workshop={level:1,condition:100,operating:1,missed:0,edges:[]};s.books[K].money+=500000;s.current[K].money.opening=s.books[K].money;assert(l.loadState(s));const actor=x.s.staff[K].都尉.actor;assert(l.selectPlayerActor(actor).ok);
assert(!l.equipmentQuote(K,'army_bows',{quantity:20,investment:'standard',purpose:'army'}).ok);s=l.saveState();s.buildings[K].county_workshop.level=8;assert(l.loadState(s));assert(l.selectPlayerActor(actor).ok);
const q=l.equipmentQuote(K,'army_blades',{quantity:100,investment:'standard',purpose:'army'});assert(q.ok,JSON.stringify(q));assert.equal(q.odds.reduce((n,x)=>n+x.chance,0),100);
const cheap=l.equipmentQuote(K,'army_blades',{quantity:100,investment:'frugal',purpose:'army'}),dear=l.equipmentQuote(K,'army_blades',{quantity:100,investment:'lavish',purpose:'army'});
assert(dear.cost>cheap.cost);assert(dear.odds.find(x=>x.quality==='legend').chance>cheap.odds.find(x=>x.quality==='legend').chance);
assert(l.equipmentQuote(K,'army_elite',{quantity:10,investment:'frugal',purpose:'army'}).ok);
assert(!l.equipmentQuote(K,'p_ritual_jade',{quantity:1,investment:'frugal',purpose:'personal'}).ok);

const before=l.books[K].money,forecastBefore=l.forecast(K).expense;const order=l.orderEquipment(K,'army_blades',{quantity:100,investment:'standard',purpose:'army'});assert(order.ok);assert.equal(l.books[K].money,before-q.cost);assert.equal(l.forecast(K).statement.money.expense['军器造作 · 长兵'],q.cost);assert.equal(l.forecast(K).expense,forecastBefore+q.cost);assert.equal(l.equipmentArsenal(K).stock.reduce((n,r)=>n+r.quantity,0),0);
assert(!l.orderEquipment(X,'army_blades',{quantity:100,investment:'standard',purpose:'army'},actor).ok);
const replay=l.saveState();const y=setup();assert(y.l.loadState(replay));
for(let i=0;i<q.quarters;i++){l.advanceQuarter();y.l.advanceQuarter();}
assert.deepEqual(l.equipmentArsenal(K).stock,y.l.equipmentArsenal(K).stock);assert.equal(l.equipmentArsenal(K).stock.reduce((n,r)=>n+r.quantity,0),100);
const st=l.equipmentArsenal(K).stock.find(r=>r.quantity>0),priorRejected=l.saveState().equipment;assert(!l.transferArmyEquipment(K,X,st.templateId,st.quality,1,'issue').ok);assert(!l.transferArmyEquipment(K,K,st.templateId,st.quality,st.quantity+1,'issue').ok);assert.deepEqual(l.saveState().equipment,priorRejected);
const m0=l.militaryInfo(K);assert(l.transferArmyEquipment(K,K,st.templateId,st.quality,st.quantity,'issue').ok);const m1=l.militaryInfo(K);assert(m1.equipmentBonus>0&&m1.combat>m0.combat);assert(l.transferArmyEquipment(K,K,st.templateId,st.quality,st.quantity,'return').ok);assert.equal(l.militaryInfo(K).equipmentBonus,0);
const t=l.settle();assert.equal(t.moneyResidual,0);assert.equal(t.grainResidual,0);assert.equal(t.personalResidual,0);assert(l.personalTreasury(actor).balance>0);
const privateQuote=l.equipmentQuote(K,'p_sword',{quantity:1,investment:'frugal',purpose:'personal'});assert(privateQuote.ok,JSON.stringify(privateQuote));const wallet=l.personalTreasury(actor).balance,publicTreasury=l.books[K].money;assert(l.orderEquipment(K,'p_sword',{quantity:1,investment:'frugal',purpose:'personal'}).ok);assert.equal(l.personalTreasury(actor).balance,wallet-privateQuote.cost);assert.equal(l.books[K].money,publicTreasury);
for(let i=0;i<privateQuote.quarters;i++)l.advanceQuarter();const item=l.equipmentProfile(actor).inventory.find(r=>r.templateId==='p_sword');assert(item);assert(l.equipItem(item.id).ok);assert(l.equipmentProfile(actor).slots.some(r=>r.item?.id===item.id));assert(l.unequipItem('weapon').ok);
const final=l.saveState();const z=setup();assert(z.l.loadState(final));assert.deepEqual(z.l.saveState().equipment,final.equipment);
// The player's gift can only move owned and unequipped items within actual contacts.
const target=x.s.commanderies[K].actor;assert(!l.equipItem('hist:P0532:weapon').ok);assert(l.giftEquipment(item.id,target).ok);
assert(!l.equipmentProfile(actor).inventory.some(i=>i.id===item.id));assert(l.selectPlayerActor(target).ok);
assert(l.equipmentProfile(target).inventory.some(i=>i.id===item.id));assert(l.equipItem(item.id).ok);
const gifted=l.saveState();assert(z.l.loadState(gifted));assert.equal(z.l.equipmentProfile(target).slots.find(t=>t.key==='weapon').item.id,item.id);
// New forged probability table is bound to saved workshop and investment; tampering cannot duplicate output.
const manipulated=structuredClone(replay),pending=manipulated.equipment.orders.find(j=>j.id===order.id);pending.odds[0].chance--;pending.odds[1].chance++;
assert(!z.l.loadState(manipulated));const duplicate=structuredClone(gifted);duplicate.equipment.equipped[actor]={weapon:item.id};assert(!z.l.loadState(duplicate));
// An independently governed county may use its own treasury even if the central reserve is empty.
{
 const a=setup(),t=a.l;const save=t.saveState();save.books[K].status='独立';save.books[K].money=1000000;save.current[K].money.opening=1000000;
 save.books[E].money=0;save.current[E].money.opening=0;save.annualBase.money=0;
 save.buildings[K].county_workshop={level:8,condition:100,operating:1,missed:0,edges:[]};
 assert(t.loadState(save));const office=a.s.staff[K].都尉.actor;assert(t.selectPlayerActor(office).ok);
 assert(t.equipmentQuote(K,'army_elite',{quantity:50,investment:'frugal',purpose:'army'}).ok);
 assert(t.orderEquipment(K,'army_elite',{quantity:50,investment:'frugal',purpose:'army'}).ok);assert.equal(t.books[E].money,0);
}

// Autonomous manufacture and issue only in the NPC's own workshop and treasury.
{
 const a=setup(),t=a.l,save=t.saveState();
 for(const k of [K,X,E]){save.books[k].money+=2000000;save.current[k].money.opening=save.books[k].money;save.buildings[k][k===E?'imperial_workshop':'county_workshop']={level:8,condition:100,operating:1,missed:0,edges:[]};}
 save.autonomy=true;assert(t.loadState(save));const own=a.s.staff[K].都尉.actor;assert(t.selectPlayerActor(own).ok);
 for(let y=0;y<3;y++){const r=t.settle();assert.equal(r.moneyResidual,0);assert.equal(r.grainResidual,0);assert.equal(r.personalResidual,0);}
 const gear=t.saveState().equipment;
 assert(gear.orders.some(j=>j.area===X&&j.purpose==='army'&&j.status==='已交付'&&j.source==='官员自主'));
 assert(gear.orders.some(j=>j.area===E&&j.purpose==='army'&&j.status==='已交付'&&j.source==='官员自主'));
 assert(!gear.orders.some(j=>j.actor===own||j.area===K),'player controls own workshop decisions');
 assert(gear.army[X]&&Object.values(gear.army[X]).reduce((n,q)=>n+q,0)>0);
 assert(t.militaryInfo(X).equipmentBonus>0);
}
console.log('V0.27 workshop, deterministic manufacturing, permissions, army allocation, historical inventory, private/public ledger and round-trip PASS');