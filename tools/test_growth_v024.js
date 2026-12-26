'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');Object.assign(global,require('../ui/traits-v018.js'));Object.assign(global,require('../ui/interactions-v018.js'));
Object.assign(global,require('../ui/officer-ai-v04.js'));Object.assign(global,require('../ui/career-v011.js'));require('../ui/official-order-v012.js');
const {makeTreasury}=require('../ui/treasury.js');
const P=PEOPLE_V04,T=TRAITS_V018;
function setup(){const d=structuredClone(LITE_DATA);P.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[]});return {d,s,o,l};}
const {d,s,o,l}=setup();
for(const p of d.people)for(const x of Object.values(p.stats))assert(x>=0&&x<=100);
const id=s.commanderies['豫州/1'].actor, p=o[id];
const base={军事:101,行政:120,野心:132,廉洁:103,悟性:180,外交:144};
Object.assign(p.stats,base);p.learningProgress.行政=.75;
P.normalize(p);assert.deepEqual(p.stats,base);assert.equal(p.learningProgress.行政,.75);assert.equal(p.admin,120);
assert.equal(P.learn(p,'行政',1),3);assert.equal(p.stats.行政,123);
const effective=P.effectiveStats(p,{administration:7,military:4,diplomacy:8,integrity:-2});
assert.deepEqual(effective,{军事:105,行政:130,野心:132,廉洁:101,悟性:180,外交:152});
const bare=structuredClone(p);P.migratePerson(bare,{preserveIdentity:true});assert.deepEqual(bare.stats,p.stats);
const development=structuredClone(p);T.select(development,'外交',1);
let annualGain=0;for(let y=1;y<=30;y++)annualGain+=T.annual(development,y).gain;
assert(annualGain>10);assert.equal(development.stats.外交,144+annualGain);assert(development.stats.外交>150);
for(const k of ['annualChance','traitChance','bonusChance'])assert(T.profile(development).next[k]>=0&&T.profile(development).next[k]<=100);
const officer=o[s.staff['豫州/1'].都尉.actor];officer.stats.军事=350;officer.stats.廉洁=500;P.normalize(officer);
const civil=o[s.staff['豫州/1'].郡丞.actor];civil.stats.行政=250;P.normalize(civil);
const ins=o[s.provinces.豫州.刺史.actor];ins.stats.行政=1000;ins.stats.廉洁=1000;P.normalize(ins);
l.selectPlayerActor(s.court.find(x=>x.office==='皇帝').actor);
assert(l.militaryInfo('豫州/1').militaryQuality>100);assert.equal(l.militaryInfo('豫州/1').fullPayRate,100);
assert(l.administration('豫州/1').chief>100);assert(l.administration('豫州/1').value<=100);
assert(POPULATION_RULES.rate(500)<=POPULATION_RULES.MAX);
const other=s.commanderies['豫州/2'].actor;assert(l.relationships.favor(id,other)>=0&&l.relationships.favor(id,other)<=100);
assert(l.relationships.courtLoyalty(id)>=0&&l.relationships.courtLoyalty(id)<=100);
const initial=l.saveState();const restart=setup();assert(restart.l.loadState(initial));assert.deepEqual(restart.o[id].stats,p.stats);assert.deepEqual(restart.o[id].learningProgress,p.learningProgress);assert.equal(restart.o[officer.id].stats.军事,350);
// Actual autonomous fiscal+military execution for several years while above 100.
for(let year=0;year<8;year++){
 const r=restart.l.settle();assert.equal(r.moneyResidual,0);assert.equal(r.grainResidual,0);assert.equal(r.personalResidual,0);
 for(const [area,b] of Object.entries(restart.l.books)){assert(Number.isFinite(b.money)&&b.money>=0);assert(Number.isFinite(b.grain)&&b.grain>=0)}
 for(const k of ['豫州/1','豫州','帝国']){const u=restart.l.militaryInfo(k);assert(u.fullPayRate>=0&&u.fullPayRate<=100);assert(u.training>=0&&u.training<=100);assert(u.paid===undefined||u.receivedPay<=u.paid);}
}
assert(restart.o[id].stats.行政>=120);assert(restart.o[officer.id].stats.军事>=350);
console.log('V0.24 open-ended six abilities: bounded initial roster, all six stats >100, continuous aptitude/annual study, trait bonuses, save/restore, autonomous fiscal & military ratios and eight-year conservation PASS');
