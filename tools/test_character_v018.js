'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');
for(const name of ['traits-v018','interactions-v018']){try{Object.assign(global,require('../ui/'+name+'.js'))}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}}
require('../ui/career-v011.js');require('../ui/official-order-v012.js');Object.assign(global,require('../ui/officer-ai-v04.js'));
const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p]));const l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[]});return {l,s,o};}
const {l,s,o}=setup(),em=s.court.find(t=>t.office==='皇帝').actor,li=s.court.find(t=>t.office==='吏部尚书').actor,g=s.provinces['豫州'].州牧.actor,c=s.commanderies['豫州/1'].actor,staff=s.staff['豫州/1'].郡丞.actor,foreign=s.commanderies['直隶/1'].actor;
// Study/personality modifiers must affect real military forecasts and loyalty, not just labels.
const mil=o[s.staff['豫州/1'].都尉.actor],md=TRAITS_V018.ensure(mil);
md.traits=md.traits.filter(t=>!['bold','circumspect','study:军事:core'].includes(t.id));md.traits.push({id:'bold',level:1},{id:'study:军事:core',level:2});
assert.equal(l.militaryInfo('豫州/1').militaryQuality,Math.min(100,mil.stats.军事+TRAITS_V018.modifiers(mil).military));
const cp=o[c],cd=TRAITS_V018.ensure(cp);cd.traits=cd.traits.filter(t=>!['ambitious','faithful'].includes(t.id));cd.traits.push({id:'faithful',level:1});
const loyal=l.relationships.loyalty(c,g);cd.traits=cd.traits.map(t=>t.id==='faithful'?{id:'ambitious',level:1}:t);
assert(l.relationships.loyalty(c,g)<loyal,'personality loyalty directly affects relationship');
assert(l.selectPlayerActor(em).ok);assert(l.setAutonomy(false).ok);
assert(l.selectPlayerActor(c).ok);
assert.equal(typeof l.chooseStudy,'function');
assert(l.chooseStudy('行政').ok);assert.equal(l.developmentProfile(c).path,'行政');
assert(!l.chooseStudy('野心').ok);
assert(l.interactionContacts().some(x=>x.id===g));
assert(l.interactionContacts().some(x=>x.id===staff));
assert(!l.interactionReachable(foreign));
assert(!l.interact(foreign,'gift',{amount:1}).ok);
assert(!l.interact(g,'gift',{amount:100}).ok,'cannot mint gold');
const sway=l.interact(g,'sway');assert(sway.ok,sway.message);
assert(!l.interact(staff,'sway').ok,'one active sway');
const before=l.interactionProfile().sway;
l.advanceQuarter();assert(l.interactionProfile().sway.remaining<before.remaining);
let state=l.saveState();let z=setup();assert(z.l.loadState(state));assert.deepEqual(z.l.interactionProfile(),l.interactionProfile());
const y=l.year;while(l.year===y)l.advanceQuarter();
assert(l.personalTreasury(c).balance>=700,'actual salary paid');
const total=()=>Object.values(o).reduce((n,p)=>n+(p.personalCash?.balance||0),0);
const bal=l.personalTreasury(c).balance,oldTotal=total(),publicBefore=l.balanceTotal('money'),favor=l.relationships.favor(g,c);
const gift=l.interact(g,'gift',{amount:100});assert(gift.ok,gift.message);
assert.equal(l.personalTreasury(c).balance,bal-100);assert.equal(total(),oldTotal);assert.equal(l.balanceTotal('money'),publicBefore);assert(l.relationships.favor(g,c)>=favor);
assert.equal(l.personalTreasury(g),null);
assert(l.selectPlayerActor(g).ok);assert(l.personalTreasury(g).entries.some(e=>e.amount===100&&e.counterparty===c));
assert(l.selectPlayerActor(c).ok);assert(l.personalTreasury(c).entries.some(e=>e.amount===-100&&e.counterparty===g));
state=l.saveState();z=setup();assert(z.l.loadState(state));assert.equal(z.l.personalTreasury(c).balance,bal-100);
const invalid=structuredClone(state);invalid.people.find(p=>p.id===c).personalCash.entries.at(-1).amount=-101;assert(!z.l.loadState(invalid));
assert.equal(z.l.personalTreasury(c).balance,bal-100);
const old=structuredClone(state);delete old.interactions;for(const p of old.people)delete p.development;z=setup();assert(z.l.loadState(old));assert(z.l.developmentProfile(c).traits.length<=3);
console.log('V0.18 learning, reachability, private transfers, single sway, save reload, no public money mutation, legacy migration passed');

// An actual documented slander -> complaint -> next-quarter minister decision -> triennial assessment.
assert(l.interact(g,'slander').ok);
assert(l.selectPlayerActor(g).ok);const filed=l.interact(c,'impeach',{reason:'具名诋毁，有往来记录'});assert(filed.ok,filed.message);
assert(!l.reviewInteraction(filed.caseId,true).ok);
assert(l.selectPlayerActor(li).ok);assert(!l.reviewInteraction(filed.caseId,true).ok);
l.advanceQuarter();const verdict=l.reviewInteraction(filed.caseId,true);assert(verdict.ok,verdict.message);
assert(l.interactionProfile().cases.some(x=>x.id===filed.caseId&&x.status==='成立'));
assert(l.selectPlayerActor(c).ok);
while(l.year<4){const q=l.advanceQuarter();if(q.annual){assert.equal(q.settlement.moneyResidual,0);assert.equal(q.settlement.grainResidual,0);assert.equal(q.settlement.personalResidual,0);}}
const exam=l.career.profile(c).records.find(r=>r.year===3&&r.office==='太守');assert(exam&&exam.impeachmentPenalty===5);assert(exam.score===Math.max(0,exam.rawScore-5));assert(exam.reviewers.some(v=>v.cohortSize>1&&v.objectiveRank>0));
assert.equal(l.developmentProfile(c).events.length,3);assert.equal(l.developmentProfile(c).years,3);
assert(l.developmentProfile(g).events.length>=1);
const final=setup();assert(final.l.loadState(l.saveState()));assert.deepEqual(final.l.interactionProfile(),l.interactionProfile());assert.deepEqual(final.l.developmentProfile(c),l.developmentProfile(c));
console.log('V0.18 real minister review, annual deduction, triennial ranked assessment, three-year study and save replay passed');

// Autonomous officials learn, use traits and make only real authorized private interactions.
const auto=setup(), ae=auto.s.court.find(t=>t.office==='皇帝').actor;auto.l.selectPlayerActor(ae);assert(auto.l.autonomyEnabled());auto.l.chooseStudy('外交');
for(let i=1;i<=6;i++){const r=auto.l.settle();assert.equal(r.moneyResidual,0);assert.equal(r.grainResidual,0);assert.equal(r.personalResidual,0);assert.equal(r.personalOpening+r.personalIncome,r.personalClosing);console.log('V0.18 autonomous year',i,'fiscal OK');}
const as=auto.l.saveState();assert(as.interactions.logs.some(x=>x.kind==='sway'&&x.actor!==ae));assert(!as.interactions.logs.some(x=>x.actor===ae));assert(as.people.every(p=>p.development?.lastYear===6));assert(as.people.some(p=>TRAITS_V018.profile(p).acquired.行政>0));assert(as.career.records.some(r=>r.year===6&&r.reviewers.some(v=>v.cohortSize>1)));assert.equal(auto.l.rotationPlan().cycle,6);
const clone=setup();assert(clone.l.loadState(as));assert.deepEqual(clone.l.saveState().interactions,as.interactions);assert.deepEqual(clone.l.developmentProfile(ae),auto.l.developmentProfile(ae));
console.log('V0.18 six autonomous years, private/public conservation, career rankings, NPC interactions and saved study passed');
