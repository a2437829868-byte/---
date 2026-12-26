'use strict';
const assert=require('node:assert/strict');
const {BATTLE_V029:B}=require('../ui/battle-v029.js');
const {EQUIPMENT_V027:E}=require('../ui/equipment-v027.js');
const unit=(troops=1000,horses=200)=>({troops,horses,training:55,experience:20,receivedRate:90,grainRate:95});
assert.deepEqual(Object.keys(B.types),['militia','armored','spear','shield','bow','crossbow','cavalry','chariot','elite','imperial']);
for(const t of Object.values(B.types)){assert(t.name);for(const k of ['attack','defense','morale','mobility','maintenance'])assert(Number.isFinite(t[k])&&t[k]>0);}
assert(B.formation(unit(),null,[]).ok);
assert.deepEqual(B.formation(unit(),null,[]).composition,{militia:1000});
assert(!B.formation(unit(),{militia:1001},[]).ok);
assert(!B.formation(unit(),{militia:999},[]).ok);
assert(!B.formation(unit(),{militia:1001,spear:-1},[]).ok);
assert(!B.formation(unit(),{unrecognized:1000},[]).ok);
assert(!B.formation(unit(),{spear:1000},[]).ok);
const gear=[{templateId:'army_blades',quality:'common',quantity:400},{templateId:'army_shields',quality:'fine',quantity:200},{templateId:'army_harness',quality:'common',quantity:200}];
const formation={militia:200,spear:400,shield:200,cavalry:200};
assert(B.formation(unit(),formation,gear).ok);
assert(!B.formation(unit(),{spear:500,militia:500},gear).ok);
assert(!B.formation(unit(1000,100),formation,gear).ok);
assert(!B.formation(unit(),formation,[...gear,{templateId:'p_spear',quality:'legend',quantity:300}]).ok);
assert(!B.formation(unit(),formation,[...gear,{templateId:'army_blades',quality:'mythical',quantity:300}]).ok);
assert(!B.formation(unit(),formation,[...gear,{templateId:'army_bows',quality:'common',quantity:1001}]).ok);
const gearTypes=['army_shields','army_crossbows','army_chariots','army_imperial'];
for(const id of gearTypes) {
 const t=E.catalog[id];assert(t&&t.purpose==='army',id);
 assert(t.level>=1&&t.level<=8,id);
}
const allComposition={militia:10,armored:10,spear:10,shield:10,bow:10,crossbow:10,cavalry:10,chariot:10,elite:10,imperial:10};
const needGear=[['army_armor',20],['army_blades',10],['army_shields',10],['army_bows',10],['army_crossbows',10],['army_harness',10],['army_chariots',10],['army_elite',10],['army_imperial',10]].map(([templateId,quantity])=>({templateId,quantity,quality:'common'}));
assert(B.formation(unit(100,20),allComposition,needGear).ok);
assert(!B.formation(unit(100,20),allComposition,needGear.filter(r=>r.templateId!=='army_crossbows')).ok);
const base=B.summarize(unit(),{});
const strong=B.summarize(unit(),{composition:formation,equipment:gear,commander:{military:90}});
assert(base.ok&&strong.ok);
assert(strong.rating>base.rating);
assert(strong.maintenance>base.maintenance);
const qualityBase=B.summarize(unit(),{composition:formation,equipment:gear});
const qualityHigh=B.summarize(unit(),{composition:formation,equipment:gear.map(r=>({...r,quality:'legend'}))});
assert(qualityHigh.rating>qualityBase.rating);
assert(B.summarize({...unit(),training:90},{composition:formation,equipment:gear}).rating>qualityBase.rating);
const input={attacker:{unit:unit(2000,0),commander:{military:85}},defender:{unit:unit(900,0),commander:{military:45}},seed:'test-1',terrain:'plain'};
const preserved=JSON.stringify(input),r=B.resolve(input);
assert(r.ok);assert.equal(r.winner,'attacker');assert.deepEqual(r,B.resolve(input));assert.equal(JSON.stringify(input),preserved);
for(const s of [r.attacker,r.defender]){
 assert(Number.isSafeInteger(s.before));assert(Number.isSafeInteger(s.after));assert(Number.isSafeInteger(s.losses));assert(s.losses>=0&&s.after>=0);assert.equal(s.before-s.losses,s.after);assert(Object.values(s.composition).reduce((a,b)=>a+b,0)===s.after);assert(s.experienceGain>=0);assert(s.experience<=100);assert(s.horsesAfter<=s.after);
}
assert(B.resolve({attacker:{unit:unit(0,0)},defender:{unit:unit(500,0)},seed:'x'}).ok===false);
assert(B.resolve({...input,terrain:'bad'}).ok===false);
assert(Object.values(B.terrains).every(t=>Number.isFinite(t.variance)&&t.variance>=0));
assert(new Set(Object.values(B.terrains).map(t=>t.variance)).size>1);
assert.equal(r.terrainVariance,B.terrains.plain.variance);
assert(B.resolve({...input,attacker:{unit:unit(),composition:{elite:1000}}}).ok===false);
const two={attacker:{unit:unit(),composition:formation,equipment:gear},defender:{unit:unit()},seed:'replay',terrain:'plain'};
const result=B.resolve(two);assert(result.ok);assert(Object.entries(result.attacker.composition).every(([key,n])=>n<=formation[key]));
assert(result.attacker.horsesAfter<=200);assert(result.attacker.equipment.length<=gear.length);
for(const e of result.attacker.equipment){assert(e.quantity<=gear.find(x=>x.templateId===e.templateId&&x.quality===e.quality).quantity);}
assert(B.formation({...two.attacker.unit,troops:result.attacker.after,horses:result.attacker.horsesAfter},result.attacker.composition,result.attacker.equipment).ok);
console.log('V0.29 abstract deterministic game encounters, type catalog, equipment coverage, unit and equipment conservation PASS');
// Exercise the same real treasury/workshop API used by the game; no synthetic stock.
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));
Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');
const {makeTreasury}=require('../ui/treasury.js');
const setup=()=>{const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const seats=d.appointments,officers=Object.fromEntries(d.people.map(p=>[p.id,p]));const ledger=makeTreasury(d.world,d.commanderies,seats,officers,()=>[]);ledger.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,roadEdges:()=>['0/1'],edgeOpen:()=>true});ledger.setAutonomy(false);return {ledger,seats};};
const {ledger:L,seats:S}=setup(),area='豫州/1';
const save=L.saveState();save.buildings[area].county_workshop={level:8,condition:100,operating:1,missed:0,edges:[]};save.books[area].money+=1000000;save.current[area].money.opening=save.books[area].money;
assert(L.loadState(save));assert(L.selectPlayerActor(S.staff[area].都尉.actor).ok);
const amounts={};
for(const id of gearTypes){
 const q=L.equipmentQuote(area,id,{purpose:'army',quantity:10,investment:'frugal'});assert(q.ok,JSON.stringify(q));
 const before=L.books[area].money;
 const o=L.orderEquipment(area,id,{purpose:'army',quantity:10,investment:'frugal'});assert(o.ok,JSON.stringify(o));assert.equal(L.books[area].money,before-q.cost);
 for(let i=0;i<q.quarters;i++)L.advanceQuarter();
 const stock=L.equipmentArsenal(area).stock.filter(r=>r.templateId===id);
 assert.equal(stock.reduce((n,r)=>n+r.quantity,0),10,id);amounts[id]=10;
}
const saveWithNewGear=L.saveState(),next=setup();assert(next.ledger.loadState(saveWithNewGear));
assert.deepEqual(next.ledger.equipmentArsenal(area).stock,L.equipmentArsenal(area).stock);
assert.equal(L.settle().moneyResidual,0);
console.log('V0.29 new game workshop product recipes use real public payments, quarterly delivery, stock and restored saves PASS');
