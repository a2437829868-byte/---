'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');require('../ui/career-v011.js');require('../ui/official-order-v012.js');
const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[]});return {l,s,o};}
const {l,s,o}=setup(),p='直隶',a='直隶/1',state=s.provinces[p],em=s.court.find(x=>x.office==='皇帝'),hr=s.court.find(x=>x.office==='吏部尚书');
const stateIds=['州牧','州别驾','都督','刺史'].map(x=>state[x].actor),countyIds=[s.commanderies[a].actor,s.staff[a].郡丞.actor,s.staff[a].都尉.actor];
const forecast=l.forecast(p),labels=['州牧署','别驾署','都督署','刺史署'],countyLabels=['太守署','郡丞署','都尉署'],budgets=labels.map(x=>forecast.offices[x]),countyBudgets=countyLabels.map(x=>l.forecast(a).offices[x]);
const comp=ids=>ids.map(id=>l.compensation(id).lines.find(x=>x.kind==='institution').annual);
assert(budgets.every(n=>n>0));assert(countyBudgets.every(n=>n>0));
const shares=comp(stateIds);assert.deepEqual(shares,[3600,2600,2600,3000]);
assert.deepEqual(comp(countyIds),[2000,1300,1400]);
const emperor=l.compensation(em.actor),minister=l.compensation(hr.actor);assert.equal(emperor.annual,10000);assert.equal(minister.lines.find(x=>x.kind==='institution').annual,4500);assert(minister.annual>minister.lines.find(x=>x.kind==='institution').annual);assert(emperor.lines[0].isPrincipal);
for(let i=0;i<stateIds.length;i++){const line=l.compensation(stateIds[i]).lines[0];assert.equal(line.appropriation,budgets[i]);assert.equal(line.distributed,budgets[i]-shares[i]);assert.equal(line.paid,0);assert.equal(line.receivedBudget,undefined);}
const past=l.saveState();past.people.find(x=>x.id===stateIds[0]).salaryLedger={[JSON.stringify([p,'州牧'])]:{area:p,office:'州牧',annual:32453,paid:111,arrears:0,receivedBudget:93169,paidToStaff:60716,retained:32453,lastYear:1}};
const z=setup();assert(z.l.loadState(past));assert.equal(z.l.compensation(stateIds[0]).paid,111);assert.equal(z.l.compensation(stateIds[0]).lines[0].receivedBudget,93169);assert.equal(z.l.compensation(stateIds[0]).lines[0].payrollScheme,undefined);
assert(z.l.selectPlayerActor(stateIds[0]).ok);assert.equal(z.l.personalTreasury(stateIds[0]).balance,0);assert.equal(z.l.personalTreasury(hr.actor),null);
assert(l.selectPlayerActor(stateIds[0]).ok);assert.equal(l.personalTreasury(stateIds[0]).balance,0);
const settled=l.settle();assert.equal(settled.moneyResidual,0);assert.equal(settled.grainResidual,0);assert.equal(settled.personalResidual,0);
const wallet=l.personalTreasury(stateIds[0]);assert.equal(wallet.balance,l.compensation(stateIds[0]).paid);assert.equal(wallet.entries.reduce((n,e)=>n+e.amount,0),wallet.balance);assert(wallet.entries.some(e=>e.category==='散阶俸'));
assert.equal(l.personalTreasury(hr.actor),null);assert(l.selectPlayerActor(em.actor).ok);assert.equal(l.personalTreasury(stateIds[0]),null);
const receiptsTotal=l.saveState().people.reduce((n,p)=>n+(p.personalCash?.balance||0),0);assert.equal(receiptsTotal,settled.personalIncome);

const receipts=stateIds.map(id=>l.compensation(id).lines.find(x=>x.area===p&&x.kind==='institution'));for(let i=0;i<receipts.length;i++){const v=receipts[i];assert.equal(v.receivedBudget,v.retained+v.paidToStaff);assert.equal(v.paid+v.arrears,shares[i]);assert.equal(v.payrollScheme,'institution-fixed-v5');}
const statement=l.statementAt(p,1);for(let i=0;i<labels.length;i++)assert.equal(statement.money.expense[labels[i]+'经费'],receipts[i].receivedBudget);
assert.equal(receipts[0].receivedBudget,budgets[0]);assert.equal(receipts[1].receivedBudget,budgets[1]);
const post=Object.values(s.posts)[0],postLine=l.compensation(post.actor).lines.find(x=>x.area===post.area);assert(postLine.appropriation>0);assert.equal(postLine.annual,OFFICIAL_ORDER_V012.officeNetSalary(post.office));
const rr=l.officialPayRule('州牧');assert.equal(rr.share,null);assert.equal(rr.min,3600);assert.equal(rr.max,3600);assert(rr.grossMin<rr.grossMax);const catalog=OFFICIAL_ORDER_V012.rankCatalog();assert.equal(catalog.length,36);assert.equal(catalog[0].salary,3600);assert.equal(catalog.at(-1).salary,100);
const l2=setup(),p2='豫州',gov=l2.s.provinces[p2].州牧.actor,king=l2.s.court.find(x=>x.office==='皇帝').actor;
assert(l2.l.grantNoble(gov,3,king).ok);
const rank=l2.l.compensation(gov).lines.find(x=>x.office==='散阶俸'),title=l2.l.compensation(gov).lines.find(x=>x.office==='爵禄');
assert.equal(rank.payer,p2);assert.equal(title.payer,p2);assert.equal(title.annual,1800);
assert.equal(l2.l.forecast(p2).offices.爵禄,1800);assert.equal(l2.l.forecast('帝国').offices.爵禄,undefined);
l2.l.books[p2].status='独立';
const ss=l2.l.saveState();const k2='豫州/1';const countyFormer=ss.seats.commanderies[k2].actor;
ss.seats.commanderies[k2].actor=gov;ss.seats.commanderies[k2].name=l2.o[gov].name;ss.people.find(x=>x.id===countyFormer).office=null;ss.people.find(x=>x.id===countyFormer).area=null;ss.seats.unassigned.push(countyFormer);
assert(l2.l.loadState(ss));const multiple=l2.l.compensation(gov);assert.equal(multiple.lines.filter(x=>x.office==='散阶俸'&&x.active).length,1);assert.equal(multiple.lines.filter(x=>x.office==='爵禄'&&x.active).length,1);assert.equal(multiple.lines.filter(x=>x.kind==='institution').length,2);assert.equal(multiple.lines.find(x=>x.office==='爵禄').payer,p2);
const second=l2.l.settle();assert.equal(second.moneyResidual,0);assert.equal(second.grainResidual,0);assert.equal(second.personalResidual,0);
const m=l2.l.compensation(gov);const n=m.lines.find(x=>x.office==='爵禄');assert.equal(n.paid+n.arrears,1800);assert.equal(n.area,p2);assert.equal(l2.l.statementAt(p2,1).money.expense['爵禄经费'],n.paid);
const retired=l2.l.compensation(countyFormer).lines.find(x=>x.office==='散阶俸'&&x.active);assert(retired);assert(retired.payer&&retired.payer!=='帝国');
const copySave=l2.l.saveState(),newWorld=setup();assert(newWorld.l.loadState(copySave));assert.deepEqual(newWorld.l.compensation(gov),m);assert(newWorld.l.selectPlayerActor(gov).ok);assert.equal(newWorld.l.personalTreasury(gov).balance,m.paid);
// Historical arrears are credited only when the public treasury actually pays.
const old=setup(),oid=old.s.commanderies[a].actor,legacy=old.l.saveState(),person=legacy.people.find(x=>x.id===oid);
person.salaryLedger={[JSON.stringify([a,'太守'])]:{area:a,office:'太守',annual:2000,paid:111,arrears:99,lastYear:1}};
legacy.books[a].arrears.money=119;legacy.books[a].officeStaffArrears=20;
assert(old.l.loadState(legacy));assert(old.l.selectPlayerActor(oid).ok);assert.equal(old.l.personalTreasury(oid).balance,0);
const res=old.l.settle();assert.equal(res.personalResidual,0);const oldWallet=old.l.personalTreasury(oid);
assert.equal(oldWallet.entries.filter(x=>x.kind==='补发欠俸').reduce((n,x)=>n+x.amount,0),99);
assert.equal(oldWallet.balance,old.l.compensation(oid).paid-111);assert.equal(old.l.books[a].officeStaffArrears,0);
const oldAgain=old.l.saveState();const o2=setup();assert(o2.l.loadState(oldAgain));assert.deepEqual(o2.l.personalTreasury(oid),oldWallet);
console.log('state separate budgets',budgets,'personal shares',shares,'actual receipts',receipts.map(x=>x.retained));
console.log('Independent institutions including imperial and frontier; officer net salaries, historical records and actual finance conservation OK');
