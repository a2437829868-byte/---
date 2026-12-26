'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');
Object.assign(global,require('../ui/traits-v018.js'),require('../ui/interactions-v018.js'));require('../ui/career-v011.js');require('../ui/official-order-v012.js');Object.assign(global,require('../ui/officer-ai-v04.js'));
const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p]));const l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[]});return {l,s,o};}
const {l,s,o}=setup(),em=s.court.find(t=>t.office==='皇帝').actor,g=s.provinces['豫州'].州牧.actor,m=s.provinces['豫州'].都督.actor,d=s.court.find(t=>t.office==='礼部尚书').actor;
assert.equal(l.developmentProfile(g).path,'行政','civil governor chooses before advancing');
assert.equal(l.developmentProfile(m).path,'军事','military official chooses before advancing');
assert.equal(l.developmentProfile(d).path,'外交','diplomatic office selects diplomacy');
assert(l.developmentProfile(g).reason&&l.developmentProfile(m).reason);
assert.equal(Object.values(o).filter(p=>p.id!==em&&!p.development.path).length,0);
assert(l.selectPlayerActor(em).ok);assert(l.setAutonomy(false).ok);
assert(l.chooseStudy('军事').ok);assert.equal(l.developmentProfile(em).path,'军事');
let state=l.saveState();const old=structuredClone(state);
for(const p of old.people)if(p.id!==em){p.development.path=null;p.development.startedYear=null;p.development.years=0;delete p.npcStudyReason;}
const z=setup();assert(z.l.loadState(old));assert.equal(z.l.developmentProfile(em).path,'军事');assert.equal(z.l.developmentProfile(g).path,'行政');assert.equal(z.l.developmentProfile(m).path,'军事');
assert.equal(z.l.developmentProfile(g).years,0,'no historic study invented');
assert(l.selectPlayerActor(g).ok);assert(l.chooseStudy('外交').ok);assert.equal(l.developmentProfile(g).path,'外交');
l.settle();assert.equal(l.developmentProfile(g).path,'外交');assert.equal(l.developmentProfile(g).years,1);
assert(l.selectPlayerActor(em).ok);l.settle();assert.equal(l.developmentProfile(g).path,'外交','NPC honors incomplete three-year course after player switch');
console.log('V0.19 NPC role-based study active at opening, old migration without retroactive learning, human path and mid-cycle stability passed');
