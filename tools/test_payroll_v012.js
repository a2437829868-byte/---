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
const comp=ids=>ids.map(id=>l.compensation(id).annual),self=n=>n-Math.floor(n*.6);
assert(budgets.every(n=>n>0));assert(countyBudgets.every(n=>n>0));
const shares=comp(stateIds);assert.deepEqual(shares,budgets.map(self));
assert.deepEqual(comp(countyIds),countyBudgets.map(self));
const emperor=l.compensation(em.actor),minister=l.compensation(hr.actor);assert.equal(emperor.annual,self(l.forecast('帝国').offices.皇帝署));assert.equal(minister.annual,self(l.forecast('帝国').offices.吏部尚书署));assert(emperor.lines[0].isPrincipal);
for(let i=0;i<stateIds.length;i++){const line=l.compensation(stateIds[i]).lines[0];assert.equal(line.appropriation,budgets[i]);assert.equal(line.distributed,Math.floor(budgets[i]*.6));assert.equal(line.paid,0);assert.equal(line.receivedBudget,undefined);}
const past=l.saveState();past.people.find(x=>x.id===stateIds[0]).salaryLedger={[JSON.stringify([p,'州牧'])]:{area:p,office:'州牧',annual:32453,paid:111,arrears:0,receivedBudget:93169,paidToStaff:60716,retained:32453,lastYear:1}};
const z=setup();assert(z.l.loadState(past));assert.equal(z.l.compensation(stateIds[0]).paid,111);assert.equal(z.l.compensation(stateIds[0]).lines[0].receivedBudget,93169);assert.equal(z.l.compensation(stateIds[0]).lines[0].payrollScheme,undefined);
const settled=l.settle();assert.equal(settled.moneyResidual,0);assert.equal(settled.grainResidual,0);
const receipts=stateIds.map(id=>l.compensation(id).lines.find(x=>x.area===p));for(let i=0;i<receipts.length;i++){const v=receipts[i];assert.equal(v.receivedBudget,v.retained+v.paidToStaff);assert.equal(v.paid+v.arrears,shares[i]);assert.equal(v.payrollScheme,'institution-v3');}
const statement=l.statementAt(p,1);for(let i=0;i<labels.length;i++)assert.equal(statement.money.expense[labels[i]+'经费'],receipts[i].receivedBudget);
assert.equal(receipts[0].receivedBudget,budgets[0]);assert.equal(receipts[1].receivedBudget,budgets[1]);
const post=Object.values(s.posts)[0],postLine=l.compensation(post.actor).lines.find(x=>x.area===post.area);assert(postLine.appropriation>0);assert.equal(postLine.annual,self(postLine.appropriation));
console.log('state separate budgets',budgets,'personal shares',shares,'actual receipts',receipts.map(x=>x.retained));
console.log('Independent institutions including imperial and frontier; officer net salaries, historical records and actual finance conservation OK');
