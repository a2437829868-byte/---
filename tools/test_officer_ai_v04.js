
'use strict';
const assert=require('node:assert/strict');
const {runOfficerAI,traits}=require('../ui/officer-ai-v04.js');
global.window=global;
require('../ui/map-data.js');
require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));
Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');
global.POPULATION_RULES=require('../ui/population-v031.js');
const {makeTreasury}=require('../ui/treasury.js');
const EMPIRE='帝国', p='直隶', k='直隶/1';
function setup(){
 const d=structuredClone(LITE_DATA),seats=d.appointments,officers=Object.fromEntries(d.people.map(p=>[p.id,p]));
 const api=makeTreasury(d.world,d.commanderies,seats,officers,()=>[]);
 api.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true});
 const state={lastYear:0,history:[]};
 return {api,seats,officers,state,areaKeys:Object.keys(d.commanderies),provinceNames:d.world.provinces.map(x=>x.name)};
}
const strong={军事:90,行政:90,野心:75,廉洁:90,悟性:90,外交:85};
function give(o,id,t=strong){Object.assign(o[id].dims,t);if(o[id].stats)Object.assign(o[id].stats,t);o[id].admin=t.行政??90;}
function invoke(x,allow,more={}){return runOfficerAI({...x,year:x.api.year,quarter:x.api.quarter,tick:x.api.tick,locks:(kind,area)=>!allow(kind,area),...more});}
const reviewQuarter=(x,allow)=>{x.api.advanceQuarter();return invoke(x,allow,{reviewOnly:true});};
const rich=x=>{x.api.books[k].money=1000000;x.api.books[k].grain=1000000;x.api.books[k].support=80;};
{
 const x=setup();rich(x);give(x.officers,x.seats.staff[k].都尉.actor);
 let r=invoke(x,(kind,area)=>kind==='army'&&area===k);
 assert.equal(x.api.books[k].army,2);
 assert.ok(r.some(t=>t.kind==='army'&&t.ok&&t.area===k));
 assert.equal(invoke(x,()=>true).length,0,'idempotent for the same year');
 assert.equal(x.state.lastYear,x.api.year);
 assert.equal(x.api.militaryInfo(k).experience,0);
}
{
 const x=setup();rich(x);give(x.officers,x.seats.staff[k].都尉.actor);
 const r=invoke(x,()=>false);
 assert.equal(x.api.books[k].army,1);
 assert.equal(r.length,0);
}
{
 const x=setup();rich(x);x.api.books[k].tax=2;x.api.books[k].support=30;give(x.officers,x.seats.staff[k].郡丞.actor);
 let r=invoke(x,(kind,area)=>kind==='tax'&&area===k||kind==='review');
 const q=x.api.requests.find(r=>r.kind==='tax'&&r.area===k);
 assert.ok(q&&q.data.value===1,'low support prompts relief');
 assert.equal(q.status,'待审核');
 r.push(...reviewQuarter(x,(kind)=>kind==='review'));
 assert.equal(q.chain[q.step],'户部');assert.equal(x.api.caseTiming(q).ready,false);
 r.push(...reviewQuarter(x,(kind)=>kind==='review'));
 assert.ok(['待生效','已完成'].includes(q.status),'real local and central approval chain');
 assert.ok(r.some(t=>t.kind==='tax'&&t.ok));
 assert.ok(!r.some(t=>t.office==='皇帝'));
}
{
 const x=setup();rich(x);give(x.officers,x.seats.staff[k].郡丞.actor);
 let money=x.api.balanceTotal('money');
 const r=invoke(x,(kind,area)=>kind==='build'&&area===k||kind==='review');
 assert.ok(r.some(t=>t.kind==='build'&&t.ok));
 r.push(...reviewQuarter(x,kind=>kind==='review'));
 assert.ok(x.api.orders.some(o=>o.area===k&&o.status==='施工中'));
 assert.equal(x.api.balanceTotal('money'),money,'reservation remains part of money');
}
{
 const x=setup();x.api.books[p].money=20000000;x.api.books[p].grain=10000000;
 x.api.books[k].money=0;x.api.books[k].grain=0;x.api.books[k].arrears={money:500000,grain:0};
 give(x.officers,x.seats.provinces[p].州牧.actor);x.api.refreshPetitions();
 const before=x.api.books[k].money,all=x.api.balanceTotal('money');
 const grant=x.api.grants.find(g=>g.area===k&&g.resource==='money');
 assert.ok(grant&&grant.amount>0);
 x.api.advanceQuarter();
 const r=invoke(x,(kind,area)=>kind==='budget'&&area===p||kind==='grant'&&(area===String(grant.id)||area===grant.id));
 assert.ok(r.some(t=>t.kind==='grant'&&t.ok));
 assert.ok(x.api.books[k].money>before);
 assert.equal(x.api.balanceTotal('money'),all);
}
{
 const x=setup();x.api.books[p].status='独立';rich(x);
 x.api.books[k].tax=2;x.api.books[k].support=25;give(x.officers,x.seats.staff[k].郡丞.actor);
 const r=invoke(x,(kind,area)=>kind==='tax'&&area===k||kind==='review');
 const q=x.api.requests.find(r=>r.kind==='tax'&&r.area===k);
 assert.ok(q&&q.realm===p);assert.deepEqual(q.chain,['州牧']);
 r.push(...reviewQuarter(x,kind=>kind==='review'));assert.equal(q.status,'待生效');
 assert.ok(r.filter(t=>t.kind==='review').every(t=>t.office==='州牧'));
}
{
 const x=setup(), gov=x.seats.provinces[p].州牧.actor,weak=x.seats.provinces[p].都督.actor;
 give(x.officers,gov);give(x.officers,weak,{军事:10,行政:10,野心:20,廉洁:10,悟性:10,外交:10});
 for(const candidate of x.seats.unassigned)give(x.officers,candidate,strong);
 const r=invoke(x,(kind,area)=>kind==='appointment'&&area===p||kind==='review');
 assert.ok(r.some(t=>t.kind==='appointment'&&t.ok));
 const q=x.api.requests.find(r=>r.kind==='appointment'&&r.area===p);
 assert.equal(q.data.role,'都督');
 r.push(...reviewQuarter(x,kind=>kind==='review'));
 assert.equal(q.status,'待审核','must await the human emperor');
 assert.equal(q.chain[q.step],'皇帝');
 r.push(...reviewQuarter(x,kind=>kind==='review'));assert.equal(x.api.caseTiming(q).ready,true);
 assert.equal(q.status,'待审核');assert.equal(x.seats.provinces[p].都督.actor,weak);
 assert.ok(!r.some(t=>t.office==='皇帝'));
}
{
 const x=setup(),y=setup();
 const allow=(kind,area)=>kind==='army'&&area===k||kind==='build'&&area===k||kind==='review';
 rich(x);rich(y);give(x.officers,x.seats.staff[k].都尉.actor);give(y.officers,y.seats.staff[k].都尉.actor);
 assert.deepEqual(invoke(x,allow),invoke(y,allow),'deterministic');
}
assert.deepEqual(traits({dims:strong}),strong);
assert.ok(Number.isFinite(traits({dims:{意志:80,思辨:50,洞察:70,悟性:65},admin:60}).军事));
console.log('V0.4 actual treasury officer AI: role actions, fiscal conservation, independent jurisdiction, emperor priority, locks and deterministic traces passed.');

{
 const x=setup(),before=x.api.balanceTotal('money');
 const r=invoke(x,(kind)=>kind==='memorandum');
 assert.ok(r.some(t=>t.office==='礼部尚书'&&t.advisory===true&&t.executed===false));
 assert.ok(r.some(t=>['关将','渡将'].includes(t.office)&&x.api.books[t.area]));
 assert.ok(r.every(t=>t.advisory===true&&t.executed===false&&t.result.advisory===true));
 assert.equal(x.api.balanceTotal('money'),before);
}
assert.equal(traits({dims:{军事:10,行政:20},stats:{军事:90,行政:91}}).军事,90);
{
 const x=setup(),gov=x.seats.provinces[p].州牧.actor,weak=x.seats.provinces[p].都督.actor;
 give(x.officers,gov);give(x.officers,weak,{军事:10,行政:10,野心:20,廉洁:10,悟性:10,外交:10});
 const candidates=[...x.seats.unassigned].sort(),favored=candidates[candidates.length-1];
 for(const id of candidates)give(x.officers,id,strong);
 invoke(x,(kind,area)=>kind==='appointment'&&area===p,{courtLoyalty:a=>a===gov||a===favored?100:10,loyalty:()=>50});
 const r=x.api.requests.find(r=>r.kind==='appointment'&&r.area===p);
 assert.equal(r.data.candidate,favored,'loyal governor favours an equally qualified court-loyal candidate');
}
{
 const x=setup();x.api.books[p].money=20000000;x.api.books[k].money=0;x.api.books[k].arrears.money=500000;
 give(x.officers,x.seats.provinces[p].州牧.actor);x.api.refreshPetitions();
 const stale=x.api.grants.find(g=>g.area===k&&g.resource==='money');assert.ok(stale);
 x.api.books[k].money=20000000;x.api.books[k].arrears.money=0;
 const before=x.api.books[k].money;x.api.advanceQuarter();
 invoke(x,(kind,area)=>kind==='budget'&&area===p||kind==='grant'&&(String(area)===String(stale.id)));
 assert.equal(x.api.books[k].money,before,'no automatic payment of superseded shortage');
}

{
 // Review-only phases cannot duplicate an annual government's tax/build/army
 // proposals, and repeated calls in the same incoming quarter are idempotent.
 const x=setup();rich(x);give(x.officers,x.seats.staff[k].郡丞.actor);
 const proposed=invoke(x,(kind,area)=>kind==='build'&&area===k);
 assert.ok(proposed.some(t=>t.kind==='build'&&t.ok));
 x.api.advanceQuarter();const reviews=invoke(x,()=>true,{reviewOnly:true});
 assert.ok(reviews.every(r=>['grant','review'].includes(r.kind)||r.kind==='remit'&&r.area==='帝国'));assert.ok(reviews.filter(r=>r.kind==='remit').length<=1);
 assert.deepEqual(invoke(x,()=>true,{reviewOnly:true}),[]);
 assert.equal(x.api.requests.filter(r=>r.area===k&&r.kind==='build').length,1);
}
{
 const x=setup();x.api.books[p].money=20000000;x.api.books[k].money=0;x.api.books[k].arrears.money=1000000;
 give(x.officers,x.seats.provinces[p].州牧.actor,{军事:50,行政:40,野心:50,廉洁:40,悟性:50,外交:50});x.api.refreshPetitions();
 const g=x.api.grants.find(r=>r.area===k&&r.resource==='money');assert.ok(g);
 x.api.advanceQuarter();const allow=(kind,area)=>kind==='budget'&&area===p||kind==='grant'&&String(area)===String(g.id);
 const a=invoke(x,allow,{reviewOnly:true});assert.ok(a.some(t=>t.kind==='grant'&&t.ok));assert.equal(g.status,'部分拨付');
 const paid=g.paid;
 invoke(x,allow);
 assert.equal(g.paid,paid,'opening the annual phase after arrival review must not re-pay in the same quarter');
}

{
 // Memoranda closed loop (production path): shortage advice is persisted
 // with a convertible suggestion; conversion files a real petition marked
 // 奏议转呈; ignored advice expires after two years.
 global.runOfficerAI=runOfficerAI;global.PEOPLE_V04=global.PEOPLE_V04||require('../ui/people-v04.js');
 const x=setup();x.api.books[p].money=20000000;x.api.books[k].money=0;x.api.books[k].grain=0;
 x.api.books[k].arrears={money:500000,grain:0};give(x.officers,x.seats.commanderies[k].actor);
 x.api.refreshPetitions();
 x.api.runAnnualAI(false);
 const memos=x.api.memoranda();
 const mine=memos.find(m=>m.area===k&&m.suggest&&m.suggest.kind==='aid');
 assert.ok(mine,'shortage memorandum carries a convertible aid suggestion');
 assert.equal(mine.status,'new');
 const before=x.api.requests.length;
 const conv=x.api.convertMemoranda(mine.id);
 assert.ok(conv.ok,'memoranda convert to formal petitions');
 assert.equal(x.api.requests.length,before+1);
 const req=x.api.requests[x.api.requests.length-1];
 assert.equal(req.kind,'aid');assert.equal(req.source,'奏议转呈');
 assert.equal(x.api.memoranda().find(m=>m.id===mine.id).status,'converted');
 assert.ok(x.api.convertMemoranda(mine.id).ok===false,'converted memoranda cannot convert twice');
 assert.ok(x.api.dismissMemoranda(mine.id).ok===false,'converted memoranda cannot be dismissed');
 // Ignored advice expires after eight quarters and is kept as a record.
 const x2=setup();x2.api.books[k].arrears={money:500000,grain:0};
 give(x2.officers,x2.seats.commanderies[k].actor);x2.api.refreshPetitions();
 x2.api.runAnnualAI(false);
 const m2=x2.api.memoranda().find(m=>m.area===k&&m.status==='new');
 assert.ok(m2,'advice persists for the player');
 for(let i=0;i<8;i++)x2.api.advanceQuarter();
 x2.api.runAnnualAI(false);
 assert.equal(x2.api.memoranda().find(m=>m.id===m2.id).status,'expired','two-year-old ignored advice expires');
}
