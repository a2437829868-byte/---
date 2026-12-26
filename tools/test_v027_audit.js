'use strict';
// Independent integration audit; only isolated in-memory new games/saves.
const assert=require('node:assert/strict');global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');Object.assign(global,require('../ui/equipment-v027.js'));const {makeTreasury}=require('../ui/treasury.js');
function setup(auto=false){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>['0/1'],edgeOpen:()=>true});l.setAutonomy(auto);return {l,s,o};}
const A='豫州/1',B='豫州/2',E='帝国';
const opts={quantity:100,investment:'frugal',purpose:'army'};
function shop(st,a,money=1000000){const pre=a===E?'imperial':a.includes('/')?'county':'province';st.buildings[a][pre+'_workshop']={level:8,condition:100,operating:1,missed:0,edges:[]};st.books[a].money=money;st.current[a].money.opening=money;}
function moneyResidual(r){assert.deepEqual([r.moneyResidual,r.grainResidual,r.personalResidual],[0,0,0]);}
function select(l,id){assert(l.selectPlayerActor(id).ok,id);}
{
 const {l}=setup(),fresh=l.saveState(),historical=fresh.equipment;assert.equal(Object.keys(historical.items).length,EQUIPMENT_V027.history.length);
 delete fresh.equipment;for(const p of fresh.people)delete p.equipmentModifiers;for(let i=0;i<3;i++){assert(l.loadState(fresh));assert.deepEqual(l.saveState().equipment,historical);}
}
{
 const {l,s}=setup(),st=l.saveState();shop(st,A);st.books[A].status='独立';st.books[E].money=0;st.current[E].money.opening=0;st.annualBase=null;assert(l.loadState(st));
 select(l,s.staff[A].都尉.actor);let quote=l.equipmentQuote(A,'army_blades',opts);assert(quote.ok,JSON.stringify(quote));let balance=l.books[A].money;
 assert(l.orderEquipment(A,'army_blades',opts).ok);assert.equal(l.books[A].money,balance-quote.cost);assert.equal(l.books[E].money,0);
 assert.equal(l.equipmentArsenal(A).orders.length,1);assert.equal(l.equipmentArsenal(B),null);assert(!l.orderEquipment(B,'army_blades',opts).ok);
 for(let i=0;i<quote.quarters;i++)l.advanceQuarter();
 const rows=l.equipmentArsenal(A).stock;assert.equal(rows.reduce((n,r)=>n+r.quantity,0),opts.quantity);
 select(l,s.staff[A].郡丞.actor);let civil=l.equipmentArsenal(A);assert(civil);assert.deepEqual(civil.stock,[]);assert.deepEqual(civil.orders,[]);assert.deepEqual(civil.units,[]);assert(!civil.canManage);assert(!l.orderEquipment(A,'army_blades',opts).ok);
 select(l,s.provinces['豫州'].都督.actor);assert.equal(l.equipmentArsenal(A),null);
 select(l,s.court.find(t=>t.office==='兵部尚书').actor);assert.equal(l.equipmentArsenal(A),null);
 select(l,s.staff[A].都尉.actor);for(const row of rows)assert(l.transferArmyEquipment(A,A,row.templateId,row.quality,row.quantity,'issue').ok);
 assert(l.militaryInfo(A).equipmentBonus>0);assert.equal(l.militaryInfo(A).experience,0);assert(!l.transferArmyEquipment(A,B,rows[0].templateId,rows[0].quality,1,'issue').ok);
 moneyResidual(l.settle());
}
{
 const x=setup(),y=setup(),st=x.l.saveState();shop(st,A);assert(x.l.loadState(st));assert(y.l.loadState(st));const id=x.s.staff[A].都尉.actor;
 for(const l of [x.l,y.l])select(l,id);const q=x.l.equipmentQuote(A,'army_blades',opts);assert(q.ok);
 const opening=x.l.books[A].money;assert(x.l.orderEquipment(A,'army_blades',opts).ok);assert.equal(x.l.books[A].money,opening-q.cost);
 const category='军器造作 · '+EQUIPMENT_V027.catalog.army_blades.name,fx=x.l.fiscal(A).forecast.money,fy=y.l.fiscal(A).forecast.money;
 assert.equal(fx.expense[category],q.cost);assert.equal(fx.totalExpense-fy.totalExpense,q.cost+(fx.expense['预计上解上级']||0)-(fy.expense['预计上解上级']||0));
 moneyResidual(x.l.settle());moneyResidual(y.l.settle());const ax=x.l.fiscal(A).last.money,ay=y.l.fiscal(A).last.money;
 assert.equal(ax.expense[category],q.cost);
 assert.equal((ay.expense['上解上级']||0)-(ax.expense['上解上级']||0),FISCAL_RULES.rateReceipt(q.cost,x.l.fiscal(A).rate.money));
 assert.equal(y.l.books[A].money-x.l.books[A].money,q.cost-((ay.expense['上解上级']||0)-(ax.expense['上解上级']||0)));
}
{
 const {l,s}=setup(),st=l.saveState();shop(st,E,7000000);assert(l.loadState(st));
 const min=s.court.find(t=>t.office==='兵部尚书').actor,low=s.staff[A].都尉.actor,civil=s.court.find(t=>t.office==='工部尚书').actor;select(l,min);
 const q=l.equipmentQuote(E,'army_blades',opts);assert(q.ok);const balance=l.books[E].money;assert(l.orderEquipment(E,'army_blades',opts).ok);assert.equal(l.books[E].money,balance-q.cost);
 const replay=l.saveState(),twin=setup();assert(twin.l.loadState(replay));for(let i=0;i<q.quarters;i++){l.advanceQuarter();twin.l.advanceQuarter();}
 let rows=l.equipmentArsenal(E).stock;assert.deepEqual(rows,twin.l.equipmentArsenal(E).stock);assert.equal(rows.reduce((n,x)=>n+x.quantity,0),opts.quantity);
 select(l,civil);const civilView=l.equipmentArsenal(E);assert(civilView);assert.deepEqual(civilView.stock,[]);assert.deepEqual(civilView.orders,[]);assert.deepEqual(civilView.units,[]);assert(!civilView.canManage);
 select(l,min);for(const r of rows)assert(l.transferArmyEquipment(E,E,r.templateId,r.quality,r.quantity,'issue').ok);
 let unit=l.militaryInfo(E);assert(unit.equipmentBonus>0);assert.equal(unit.experience,0);const flag=ARMY_FLAGS_V027.defaultFlag(E);assert(l.setArmyFlag(E,{...flag,motif:'moon'}).ok);
 const moved=l.saveState();moved.military.units[E].location=A;assert(l.loadState(moved));assert.equal(l.militaryInfo(E).equipmentBonus,unit.equipmentBonus);assert.equal(l.militaryInfo(E).flag.motif,'moon');assert.equal(l.militaryInfo(E).experience,0);
 select(l,low);assert(!l.canSetArmyFlag(E));assert(!l.setArmyFlag(E,flag).ok);assert(!l.transferArmyEquipment(E,E,rows[0].templateId,rows[0].quality,1,'return',min).ok);
 select(l,min);const before=l.saveState(),corrupt=structuredClone(before);corrupt.equipment.army[E][Object.keys(corrupt.equipment.army[E])[0]]++;corrupt.military.units[E].flag.motif='tiger';assert(!l.loadState(corrupt));assert.deepEqual(l.saveState(),before);
 for(const r of rows)assert(l.transferArmyEquipment(E,E,r.templateId,r.quality,r.quantity,'return').ok);assert.equal(l.militaryInfo(E).equipmentBonus,0);assert.equal(l.equipmentArsenal(E).stock.reduce((n,r)=>n+r.quantity,0),opts.quantity);moneyResidual(l.settle());
 const own=l.personalTreasury(min);const p=l.equipmentQuote(E,'p_sword',{quantity:1,investment:'frugal',purpose:'personal'});assert(p.ok);const publicBalance=l.books[E].money;
 assert(l.orderEquipment(E,'p_sword',{quantity:1,investment:'frugal',purpose:'personal'}).ok);assert.equal(l.personalTreasury(min).balance,own.balance-p.cost);assert.equal(l.books[E].money,publicBalance);
 select(l,civil);assert.deepEqual(l.equipmentProfile(min).inventory,[]);assert.deepEqual(l.equipmentProfile(min).orders,[]);assert(!l.equipmentProfile(min).canManage);
 select(l,min);const pending=l.saveState();const bad=structuredClone(pending);delete bad.equipment;assert(!l.loadState(bad));assert.deepEqual(l.saveState(),pending);
 for(let i=0;i<p.quarters;i++)l.advanceQuarter();const item=l.equipmentProfile(min).inventory.find(x=>x.templateId==='p_sword'&&x.id.startsWith('item:'));assert(item);assert(l.equipItem(item.id).ok);assert(l.loadState(l.saveState()));
}
{
 const {l}=setup(true);for(let i=0;i<6;i++){moneyResidual(l.settle());assert(l.loadState(l.saveState()));}
 const e=l.saveState().equipment;assert(e.orders.length>0);assert(Object.keys(e.army).length>0);console.log('Autonomous six-year actual orders:',e.orders.length,'equipped units:',Object.keys(e.army).length);
}
console.log('V0.27 independent audit: sovereignty, forecast/remittance, role privacy, stock/flag movement, deterministic replay, tamper atomicity, historical migration and treasury isolation PASS');
