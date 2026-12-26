
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');
require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));
Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');
global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');
global.runOfficerAI=require('../ui/officer-ai-v04.js').runOfficerAI;
const {makeTreasury}=require('../ui/treasury.js');
const E='帝国',P='直隶',K='直隶/1';
function setup(){
 const d=structuredClone(LITE_DATA),seats=d.appointments,officers=Object.fromEntries(d.people.map(p=>[p.id,p]));
 const l=makeTreasury(d.world,d.commanderies,seats,officers,()=>[]);
 l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[0,1]});
 return {l,seats,officers};
}
function approve(l,r){const a=r.chain[r.step];return l.review(r.id,a,true,l.actorFor(r.area,a));}
function drain(l,r){for(let i=0;i<12&&r.status==='待审核';i++){if(l.caseTiming(r).ready){approve(l,r);if(r.vetoes)break;}else l.advanceQuarter();}}
{
 // 封疆大吏委任：吏部→中书令→皇帝；郡级任用止步吏部+中书令。
 const x=setup(),l=x.l,cand=x.seats.unassigned[0];
 const r=l.request('appointment',P,{role:'都督',candidate:cand},l.proposalActor('appointment',P,{}));
 assert.equal(r.ok,true);assert.deepEqual(l.requests.at(-1).chain,['吏部','中书令','皇帝']);
 const k=l.request('appointment',K,{role:'郡丞',candidate:x.seats.unassigned[1]},l.proposalActor('appointment',K,{}));
 assert.equal(k.ok,true);assert.deepEqual(l.requests.at(-1).chain,['吏部','中书令']);
}
{
 // 大额补缺止于尚书令；小额止步原链。
 const x=setup(),l=x.l;
 
 const big=l.request('aid',P,{resource:'money',amount:l.threshold('户部','money'),purpose:'测试大额请拨'},l.proposalActor('aid',P,{}));
 assert.equal(big.ok,true);assert.deepEqual(l.requests.at(-1).chain,['户部','中书令','尚书令']);
 const small=l.request('aid',P,{resource:'grain',amount:1000,purpose:'测试小额请拨'},l.proposalActor('aid',P,{}));
 assert.equal(small.ok,true);assert.deepEqual(l.requests.at(-1).chain,['户部']);
}
{
 // 门下封驳：侍中高廉洁时驳回一次大额御批，违谏强推伤其忠诚。
 const x=setup(),l=x.l;
 l.books[P].risk=60;
 const shi=x.seats.court.find(s=>s.office==='侍中').actor;
 Object.assign(x.officers[shi].dims,{廉洁:90,悟性:80});
 const r=l.request('aid',P,{resource:'money',amount:l.threshold('户部','money'),category:'works',purpose:'封驳测试'},l.proposalActor('aid',P,{}));
 assert.equal(r.ok,true);const c=l.requests.at(-1);
 drain(l,c);
 assert.equal(c.status,'待审核');assert.equal(c.vetoes,1,'门下对大额风险案封驳一次');
 assert.ok(/门下封驳/.test(c.message));
 const before=l.relationships.loyalty(shi,x.seats.court.find(s=>s.office==='皇帝').actor);
 drain(l,c);
 assert.notEqual(c.status,'待审核','二次批红强行通过');
 assert.ok(l.relationships.loyalty(shi,x.seats.court.find(s=>s.office==='皇帝').actor)<before,'违谏强推降低门下主官忠诚');
}
{
 // 全国税负上限：户部拟→中书令审→生效，超限税案被拒。
 const x=setup(),l=x.l;
 const cap=l.request('taxCap',E,{value:1},l.proposalActor('taxCap',E,{}));
 assert.equal(cap.ok,true);const capCase=l.requests.at(-1);assert.deepEqual(capCase.chain,['中书令']);
 drain(l,capCase);assert.equal(capCase.status,'已完成');
 const bad=l.request('tax',K,{value:2},l.proposalActor('tax',K,{}));
 assert.equal(bad.ok,false);assert.ok(/税负上限/.test(bad.message));
 const ok=l.request('tax',K,{value:0},l.proposalActor('tax',K,{}));
 assert.equal(ok.ok,true);
}
{
 // 礼部礼制：经中书审结后，州主官对朝廷忠诚上升。
 const x=setup(),l=x.l;
 const r=l.request('rite',P,{},l.proposalActor('rite',P,{}));
 assert.equal(r.ok,true);const riteCase=l.requests.at(-1);assert.deepEqual(riteCase.chain,['中书令']);
 const chief=x.seats.provinces[P].州牧.actor,before=l.relationships.courtLoyalty(chief);
 drain(l,riteCase);
 assert.equal(riteCase.status,'已完成');
 assert.ok(l.relationships.courtLoyalty(chief)>before,'礼制提升州主官朝廷忠诚');
}
{
 // 兵部调兵：羽林卫（大军团跨州）链=兵部→尚书令→皇帝。
 const x=setup(),l=x.l;
 const r=l.request('move',E,{destination:'冀州/1'},l.proposalActor('move',E,{}));
 assert.equal(r.ok,true);assert.deepEqual(l.requests.at(-1).chain,['尚书令','皇帝']);

}
{
 // 守军本体不得调动；招募拆建出独立新军；调兵三级权限：州内直接/跨州尚书省/大军团皇帝。
 const x=setup(),l=x.l;
 const bad=l.request('move',E,{destination:'冀州/1',unit:'直隶/1'},l.proposalActor('move',E,{}));
 assert.equal(bad.ok,false);assert.ok(/守军本体/.test(bad.message));
 l.books[P].money=1000000;l.books[P].grain=1000000;
 assert.equal(l.request('recruit',P,{area:P,troops:2000},l.proposalActor('recruit',P,{})).ok,true);
 const u1=l.requests.at(-1);assert.equal(u1.status,'已完成','招募即刻办结');
 const k1=u1.unitKey,st=l.saveState();
 assert.equal(st.military.version,2);assert.equal(st.military.units[k1].mobile,true);
 const garrisonTroops=st.military.units[P].troops;
 const t1=l.request('move',E,{destination:'直隶/2',unit:k1},l.proposalActor('move',E,{}));
 assert.equal(t1.ok,true);const t1c=l.requests.at(-1);
 assert.deepEqual(t1c.chain,[]);assert.equal(t1c.status,'待生效','州内调兵兵部直接批');
 assert.equal(l.request('recruit',P,{area:P,troops:2000},l.proposalActor('recruit',P,{})).ok,true);
 const k2=l.requests.at(-1).unitKey;
 const t2=l.request('move',E,{destination:'冀州/1',unit:k2},l.proposalActor('move',E,{}));
 assert.equal(t2.ok,true);assert.deepEqual(l.requests.at(-1).chain,['尚书令']);
 assert.equal(l.request('recruit',P,{area:P,troops:6000},l.proposalActor('recruit',P,{})).ok,true);
 const k3=l.requests.at(-1).unitKey;
 const t3=l.request('move',E,{destination:'冀州/1',unit:k3},l.proposalActor('move',E,{}));
 assert.equal(t3.ok,true);assert.deepEqual(l.requests.at(-1).chain,['尚书令','皇帝']);
 assert.equal(l.saveState().military.units[P].troops,garrisonTroops,'守军本体人数不变');
 const s2=l.saveState(),l2=setup().l;
 assert.equal(l2.loadState(s2),true);
 assert.equal(l2.saveState().military.units[k3].troops,6000);
}

{
 // Splitting one grant into two installments must not bypass senior ministerial review.
 const {l}=setup();
 l.setAutonomy(false);
 const s=l.saveState(),cap=l.threshold('户部','money'),id=++s.seq;
 s.grants.push({id,year:1,area:P,parent:E,resource:'money',status:'待审核',amount:cap,paid:0,
  submittedTick:0,submittedQuarter:1,submittedYear:1,readyTick:1,tierByStep:[1],deadlineTick:3});
 assert(l.loadState(s));
 l.advanceQuarter();
 const h=l.actorFor(P,'户部'),before=l.books[P].money;
 assert(l.decideGrant(id,cap-1,h).ok);
 const result=l.decideGrant(id,1,h);
 assert(result.ok&&result.id);
 assert.equal(l.books[P].money,before+cap-1);
 const r=l.requests.find(x=>x.id===result.id);
 assert.deepEqual(r.chain,['户部','中书令','尚书令']);
 assert.equal(r.step,1);
 assert.equal(r.deadlineTick,3);
 assert(!l.decideGrant(id,1,h).ok);
 assert(l.loadState(l.saveState()));
 const bill=l.requests.find(x=>x.id===result.id);
 assert(approve(l,bill).ok&&approve(l,bill).ok);
 assert(!approve(l,bill).ok);

 assert.equal(l.books[P].money,before+cap);
 assert.equal(l.grants.find(g=>g.id===id).status,'已拨足');
}
{
 const {l}=setup();
 l.setAutonomy(false);
 const s=l.saveState();
 s.books[P].status='独立';s.books[K].tax=2;
 assert(l.loadState(s));
 assert(!l.recruitPlan(P,P,500).ok);
 assert(!l.recruitPlan(P,'潼关',500).ok);
 assert(!l.marchPlan(E,K).ok);
 const r=l.request('taxCap',E,{value:0},l.proposalActor('taxCap',E,{}));
 assert(r.ok);
 l.advanceQuarter();
 assert(approve(l,l.requests.find(x=>x.id===r.id)).ok);
 assert.equal(l.taxCap,0);
 assert.equal(l.books[K].tax,2);
 assert.equal(l.books['凉州/1'].tax,0);
}
{
 const {l}=setup(),payer=l.recruitPayer('潼关');
 assert.equal(payer,P);
 assert(!l.recruitPlan('冀州','潼关',500).ok);
 const before=l.books[P].money;
 const recruited=l.request('recruit',P,{area:'潼关',troops:500},l.proposalActor('recruit',P,{}));
 assert(recruited.ok);
 assert.equal(l.books[P].money,before-10000);
 const k=l.requests.at(-1).unitKey;
 assert.deepEqual(l.marchPlan(k,K).chain,[]);
 assert(l.loadState(l.saveState()));
 const bad=l.saveState();bad.military.units[k].troops=1000000;
 assert(!l.loadState(bad));
 assert.equal(l.militaryInfo(k).troops,500);
}
{
 const {l}=setup(),row=()=>l.reliefReport(P)[0].money;
 l.setAutonomy(false);
 const base=l.ministryBudget();
 for(const res of ['money','grain']){
  const cap=Math.ceil(l.books[E][res]/10);
  assert.equal(cap,base[res]);
  assert.equal(l.threshold('工部',res),cap);
  assert.deepEqual(l.aidChain(P,res,cap-1),['户部']);
  for(const [category,office] of [['military','兵部'],['works','工部']]){
   assert.deepEqual(l.aidChain(P,res,cap-1,category),[office,'户部']);
   assert.deepEqual(l.aidChain(K,res,cap,category),['州牧',office,'户部','中书令','尚书令','皇帝']);
  }
  assert.deepEqual(l.aidChain(P,res,cap),['户部','中书令','尚书令']);
 }
 const initial=row(),before=l.balanceTotal('money');
 const proposal=l.requestAid(K,'money',13456,'修渠',l.proposalActor('aid',K,{}));
 assert(proposal.ok);
 assert.equal(row().pending,13456);
 assert.equal(row().direct,13456);
 assert.equal(row().demand,initial.demand+13456);
 assert.equal(row().net,initial.net,'no second imperial subsidy');
 assert.equal(l.remittancePlan(P).resources.money.childNeed,row().demand);
 assert.equal(l.balanceTotal('money'),before);
 l.advanceQuarter();
 assert(l.review(proposal.id,'州牧',false,l.actorFor(K,'州牧')).ok);
 assert.deepEqual(row(),initial);
 assert(l.loadState(l.saveState()));
 assert.deepEqual(l.ministryBudget(),base);
}
{
 const {l}=setup();
 const s=l.saveState(),k='凉州/1',p='凉州';
 for(const a of [k,p]){
  s.books[a].money=0;s.current[a].money.opening=0;
 }
 s.books[k].arrears.money=40000;
 assert(l.loadState(s));
 l.refreshPetitions();
 const x=l.reliefReport(p)[0].money;
 assert(x.pending>0&&x.net>0);
 assert.equal(x.pending,x.demand,'overlapping automatic requests counted once');
 const original=l.grants.find(g=>g.area===p&&g.resource==='money'&&g.status==='待审核');
 assert.equal(original.amount,x.net);
 l.refreshPetitions();
 assert.deepEqual(l.reliefReport(p)[0].money,x);
 const snap=l.saveState();
 snap.books[k].status='独立';
 assert(l.loadState(snap));
 assert(l.reliefReport(p)[0].money.pending<x.pending);
}
{
 const {l}=setup();
 const s=l.saveState();
 for(const p of ['直隶','雍州','凉州']){
  s.books[p].money=0;s.current[p].money.opening=0;
  s.books[p].arrears.money=200000;
 }
 assert(l.loadState(s));
 l.setAutonomy(true);
 const initial=l.books[E].money;
 l.advanceQuarter();
 const committed=l.requests.filter(x=>x.grantId&&x.status==='待审核'&&x.data.resource==='money');
 const paid=l.grants.filter(g=>g.parent===E&&g.resource==='money'&&g.paid);
 assert(paid.length+committed.length>=2,'aid spread across provinces');
 assert(committed.reduce((n,r)=>n+r.data.amount,0)<=l.books[E].money);
 assert(l.books[E].money<=initial);
 assert(!l.requests.some(r=>r.reviews.some(x=>x.agency==='皇帝')));
}
{
 // County funds must reach the county even when the province itself has arrears.
 const {l}=setup(),p='凉州',k='凉州/1',s=l.saveState();
 s.autonomy=false;
 for(const a of [p,k]){
  s.books[a].money=0;s.current[a].money.opening=0;s.books[a].arrears.money=100000;
 }
 assert(l.loadState(s));l.refreshPetitions();l.advanceQuarter();
 const g=l.grants.find(g=>g.area===p&&g.resource==='money'&&g.status==='待审核');
 const total=l.balanceTotal('money');
 assert(l.decideGrant(g.id,18000,l.actorFor(E,'户部')).ok);
 const share=l.reliefReport(p)[0].money.earmarked;
 assert(share>0&&share<18000);
 assert.equal(l.books[k].money,0);
 assert.equal(l.balanceTotal('money'),total);
 assert(l.loadState(l.saveState()));
 assert.equal(l.reliefReport(p)[0].money.earmarked,share);
 l.setAutonomy(true);l.advanceQuarter();
 assert.equal(l.books[k].money,share);
 // A second, larger tranche now clears in this quarter without imperial review.
 const second=l.requests.find(r=>r.grantId&&r.area===p&&r.status==='已完成'&&r.data.resource==='money');
 assert(second&&second.paid>0&&!second.chain.includes('皇帝'));
 assert.equal(l.books[p].money,18000-share+second.paid);
 assert.equal(l.balanceTotal('money'),total);
 assert(l.reliefReport(p)[0].money.earmarked<=second.paid);
}
{
 const {l}=setup(),s=l.saveState(),start=l.forecast(K),soil=l.land(K).fertility;
 assert(l.capacity(E)>=1000000&&l.capacity(P)>=200000&&l.capacity(K)>=50000);
 for(const [area,prefix] of [[E,'imperial'],[P,'province'],[K,'county']]){
  for(const key of ['academy','register','seeds','instructors','granary']){
   const id=prefix+'_'+key;
   assert(l.quote(area,id)&&!l.eligible(area,id,[]));
   s.buildings[area][id]={level:1,operating:1,condition:100,missed:0,edges:[]};
  }
 }
 assert(l.loadState(s));
 assert.deepEqual(l.buffs(K).totals,{admin:6,yield:12,tax:6,drill:3,storage:15});
 assert.equal(l.buffs('直隶/2').totals.admin,4);
 assert.equal(l.buffs('豫州').totals.admin,2);
 assert.equal(l.capacity(E),1575000);
 assert.equal(l.militaryInfo(K).trainingBonus,3);
 assert(l.administration(K).value>start.admin.value);
 assert(l.forecast(K).taxEfficiency.money>start.taxEfficiency.money);
 assert(l.land(K).fertility>soil);
 const state=l.saveState();
 state.books[P].status='独立';
 state.buildings[P].province_academy.operating=.5;
 state.buildings[K].county_academy.condition=39;
 assert(l.loadState(state));
 assert.equal(l.buffs(K).totals.admin,1);
 assert.equal(l.buffs(K).totals.storage,10);
 assert.equal(l.buffs(K).groups.length,2);
}
{
 const {l}=setup();
 const d={to:P,amount:l.threshold('户部','grain')};
 assert(l.request('grain',E,d,l.proposalActor('grain',E,d)).ok);
 assert(!l.requests.at(-1).chain.includes('皇帝'));
 const s=l.saveState(),r=s.requests.at(-1);
 r.chain.push('皇帝');r.tierByStep.push(2);r.readyTick=r.submittedTick+2;r.step=r.chain.length-1;
 assert(l.loadState(s));
 assert.equal(l.requests.at(-1).chain[l.requests.at(-1).step],'尚书令');
 assert(l.loadState(l.saveState()));
}
{
 const {l}=setup(),d={building:'county_academy',edges:[]};
 l.setAutonomy(false);
 assert(l.request('build',K,d,l.proposalActor('build',K,d)).ok);
 drain(l,l.requests.at(-1));
 assert.equal(l.buffs(K).totals.admin,0);
 for(let t=0;t<12&&!l.buffs(K).totals.admin;t++)l.advanceQuarter();
 assert.equal(l.buffs(K).totals.admin,2);
 assert.equal(l.buffs(P).totals.admin,0);
 assert.equal(l.buffs('直隶/2').totals.admin,0);
}
console.log('V0.9 ministerial powers: 中书审议、尚书财权、门下封驳、税上限、礼制、调兵三级权限、招募拆建 OK');
