
'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
const {makeTreasury}=require('../ui/treasury.js');
const E='帝国',P='直隶',K='直隶/1',L='直隶/2';
function setup(){const d=structuredClone(LITE_DATA),a=d.appointments,people=Object.fromEntries(d.people.map(p=>[p.id,p]));const l=makeTreasury(d.world,d.commanderies,a,people,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[0,1]});return {l,a,people};}
function setCash(l,a,money){const s=l.saveState(),diff=money-s.books[a].money;s.books[a].money=money;s.current[a].money.opening+=diff;assert.equal(l.loadState(s),true);}
function approve(l,r){const agency=r.chain[r.step];return l.review(r.id,agency,true,l.actorFor(r.area,agency));}
function remit(x,parent,rows){const actor=x.l.proposalActor('remit',parent,{rates:rows}),p=x.l.requestRemit(parent,rows,actor);assert.equal(p.ok,true,JSON.stringify(p));return x.l.requests.find(r=>r.id===p.id);}
function aid(x,area,amount,resource='money'){const actor=x.l.proposalActor('aid',area,{}),p=x.l.requestAid(area,resource,amount,'验收：水利修缮',actor);assert.equal(p.ok,true,JSON.stringify(p));return x.l.requests.find(r=>r.id===p.id);}
{
 const r=FISCAL_RULES.allocateRates({required:500,children:[{area:'高',surplus:1500,current:.3,weight:1.2},{area:'低',surplus:500,current:.3,weight:.8},{area:'无',surplus:0,current:.3,weight:1}]});
 assert.ok(r.expected>=500);assert.equal(r.unfunded,0);assert.equal(r.rows.find(x=>x.area==='无').expected,0);
 assert.ok(r.rows.every(x=>x.rate>=.15&&x.rate<=.45));
 const impossible=FISCAL_RULES.allocateRates({required:10000,children:[{area:'高',surplus:100,current:.7}]});
 assert.equal(impossible.expected,80);assert.equal(impossible.unfunded,9920);
}
{
 const {l}=setup(),p=l.remittancePlan(P),e=l.remittancePlan(E);
 assert.ok(p.children.length>1);assert.equal(e.children.length,13);
 for(const group of [p,e])for(const res of ['money','grain']){
  const v=group.resources[res];assert.ok(v.required>=0&&v.eligibleTotal>=0&&v.unfunded>=0);
  assert.equal(v.expectedProposed,group.children.reduce((n,c)=>n+c.expectedProposed[res],0));
  for(const c of group.children)assert.equal(c.expectedProposed[res],FISCAL_RULES.rateReceipt(c.surplus[res],c.proposed[res]));
 }
 assert.ok(p.resources.money.upperProvision>=0);assert.ok(p.resources.money.upperContribution>=0);
 const draft=p.rates.map(r=>({...r}));draft[0]={...draft[0],money:.31};const preview=l.remittancePlan(P,draft);
 assert.equal(preview.children[0].proposed.money,.31);assert.equal(l.fiscal(draft[0].area).rate.money,.30);
}
{
 const x=setup(),l=x.l,rows=[{area:K,money:.40,grain:.30},{area:L,money:.20,grain:.25}];
 assert.equal(l.requestRemit(P,rows,l.proposalActor('remit',E,{})).ok,false);
 assert.equal(l.requestRemit(P,[{area:K,money:.8,grain:.3}],l.proposalActor('remit',P,{})).ok,false);
 const r=remit(x,P,rows);assert.deepEqual(r.chain,['户部','中书令']);assert.equal(l.requestRemit(P,rows,r.actor).ok,false);
 assert.equal(l.fiscal(K).rate.money,.30);assert.equal(approve(l,r).ok,false);
 l.advanceQuarter();assert.equal(approve(l,r).ok,true);assert.equal(approve(l,r).ok,true);assert.equal(r.status,'待生效');
 assert.equal(l.fiscal(K).rate.money,.30);assert.equal(l.fiscal(K).pendingRate.money,.40);
 const result=l.settle();assert.equal(result.moneyResidual,0);assert.equal(result.grainResidual,0);
 assert.equal(l.fiscal(K).rate.money,.40);assert.equal(l.fiscal(L).rate.money,.20);assert.equal(l.fiscal(L).rate.grain,.25);assert.equal(l.fiscal(K).pendingRate,null);
 assert.equal(r.status,'已完成');
}
{
 const x=setup(),l=x.l,rows=l.remittancePlan(E).children.map((r,i)=>({area:r.area,money:i===0?.5:r.current.money,grain:r.current.grain}));
 const r=remit(x,E,rows);assert.deepEqual(r.chain,['皇帝']);assert.equal(approve(l,r).ok,false);l.advanceQuarter();assert.equal(approve(l,r).ok,true);assert.equal(l.fiscal(rows[0].area).rate.money,.4);assert.equal(l.fiscal(rows[0].area).pendingRate.money,.5);
 const saved=l.saveState();assert.equal(saved.version,6);const y=setup().l;assert.equal(y.loadState(saved),true);assert.deepEqual(y.saveState().rates,saved.rates);assert.equal(y.fiscal(rows[0].area).pendingRate.money,.5);
}
{
 const x=setup(),l=x.l;setCash(l,E,10000000);const a=aid(x,K,10000);
 assert.deepEqual(a.chain,['州牧','户部']);assert.equal(approve(l,a).ok,false);
 const c0=l.books[E].money,p0=l.books[P].money,k0=l.books[K].money,total=l.balanceTotal('money');
 l.advanceQuarter();assert.equal(approve(l,a).ok,true);assert.equal(approve(l,a).ok,false);l.advanceQuarter();assert.equal(approve(l,a).ok,true);
 assert.equal(a.status,'已完成');assert.equal(a.paid,10000);assert.deepEqual(a.paymentPath,[E,P,K]);
 assert.equal(l.books[E].money,c0-10000);assert.equal(l.books[P].money,p0);assert.equal(l.books[K].money,k0+10000);assert.equal(l.balanceTotal('money'),total);assert.equal(l.retry(a.id,a.actor).ok,false);
 const annual=l.settle();assert.equal(annual.moneyResidual,0);
}
{
 const x=setup(),l=x.l;setCash(l,E,0);const a=aid(x,P,1000);
 l.advanceQuarter();assert.equal(approve(l,a).ok,true);assert.equal(a.status,'待资金');assert.equal(a.paid||0,0);const total=l.balanceTotal('money');
 assert.equal(l.retry(a.id,a.actor).status,'待资金');assert.equal(l.balanceTotal('money'),total);
}
{
 const x=setup(),l=x.l;l.books[P].status='独立';setCash(l,P,10000000);
 const a=aid(x,K,10000),u=remit(x,P,[{area:K,money:.4,grain:.3}]);
 assert.deepEqual(a.chain,['州牧']);assert.deepEqual(u.chain,['州牧']);
 assert.equal(l.requestAid(P,'money',1000,'无外援',l.proposalActor('aid',P,{})).ok,false);
 const c0=l.books[E].money,p0=l.books[P].money,k0=l.books[K].money;l.advanceQuarter();assert.equal(approve(l,a).ok,true);assert.equal(approve(l,u).ok,true);
 assert.deepEqual(a.paymentPath,[P,K]);assert.equal(l.books[E].money,c0);assert.equal(l.books[P].money,p0-10000);assert.equal(l.books[K].money,k0+10000);
 assert.equal(l.fiscal(P).rate,null);
}
{
 const x=setup(),s=x.l.saveState();s.version=5;s.rates=Object.fromEntries([E,...Object.keys(x.a.provinces)].map(a=>[a,{money:a===E?.45:.35,grain:a===E?.45:.35}]));s.pendingRates={[P]:{money:.20,grain:.25}};
 const y=setup().l;assert.equal(y.loadState(s),true);assert.equal(y.fiscal(K).rate.money,.35);assert.equal(y.fiscal(L).rate.money,.35);assert.equal(y.fiscal(P).rate.money,.45);assert.equal(y.fiscal(K).pendingRate.money,.20);
}
console.log('V0.6 differential remittance algorithm, real quarterly approval, next-year activation, fiscal aid transit, conservation, independence and V5 migration verified.');

{
 const x=setup(),l=x.l,p='豫州',plan=l.remittancePlan(p),resource=plan.resources.money;
 assert.ok(resource.upperProvision>0&&resource.upperContribution>0,'rich state retains explicit onward financing provision');
 const k=plan.children.find(row=>row.surplus.money===0)?.area||plan.children[0].area;
 const s=l.saveState();s.current[k].money.opening-=s.books[k].money;s.books[k].money=0;s.books[k].arrears.money=2000000;assert.equal(l.loadState(s),true);
 const projected=l.remittancePlan(E).children.find(row=>row.area===p);
 assert.equal(projected.surplus.money,0,'subordinate essential arrears reserve before state remittance');
 const annual=l.settle();assert.equal(annual.moneyResidual,0);
 const outgoing=l.journal.filter(j=>j.year===1&&j.from===p&&j.to===E&&j.detail==='盈余上解'&&j.resource==='money').reduce((n,j)=>n+j.amount,0);
 assert.equal(outgoing,0,'actual state aid reserve protects child arrears before upward levy');
}
