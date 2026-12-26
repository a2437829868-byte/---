
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');
global.PEOPLE_V04=require('../ui/people-v04.js');
require('../ui/career-v011.js');require('../ui/official-order-v012.js');
const {makeTreasury}=require('../ui/treasury.js');
function setup(){const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);const s=d.appointments,o=Object.fromEntries(d.people.map(p=>[p.id,p]));const l=makeTreasury(d.world,d.commanderies,s,o,()=>[]);l.setGeography({connected:()=>true,hasTrade:()=>true,arable:()=>true,water:()=>true,route:()=>[]});return {l,s,o,d};}
const {l,s,o,d}=setup(),k=Object.keys(d.commanderies).find(x=>d.commanderies[x].name==='陈留郡'),g=s.provinces['豫州'].州牧.actor,c=s.commanderies[k].actor,staff=s.staff[k].郡丞.actor,em=s.court.find(x=>x.office==='皇帝').actor,li=s.court.find(x=>x.office==='吏部尚书').actor;
assert(l.conclusion(c).includes('陈留太守'));assert(!l.conclusion(c).includes('领陈留'));assert(l.conclusion(g).includes('领豫州牧'));assert.equal(l.officialStyle(c).grade,'正五品');
const chief=l.compensation(c),other=l.compensation(staff);assert(chief.lines[0].appropriation>chief.lines[0].annual);assert.equal(chief.lines[0].appropriation-chief.lines[0].distributed,chief.lines[0].annual);assert(other.annual>500);
const nominated=s.unassigned[0],request=l.request('appointment','豫州',{role:'州牧',candidate:nominated},em);assert(request.ok,request.message);assert.equal(request.status,'候铨');assert.equal(s.provinces['豫州'].州牧.actor,g);
assert.equal(l.rotationPlan().cycle,0);
for(let y=1;y<=6;y++){const result=l.settle();assert.equal(result.moneyResidual,0);assert.equal(result.grainResidual,0);assert.equal(result.personalResidual,0);assert.equal(result.personalOpening+result.personalIncome,result.personalClosing);const records=l.career.save().records;assert(records.every(r=>r.year%3===0));if(y<3)assert.equal(records.length,0);if(y===3)assert(records.length>0);if(y<6)assert.equal(l.rotationPlan().cycle,0);}
const r=l.rotationPlan();assert.equal(r.cycle,6);assert(r.rows.length>0);console.log('rotation rows',r.rows.length,r.rows.map(x=>x.kind).reduce((a,x)=>(a[x]=(a[x]||0)+1,a),{}));
const cc=l.compensation(c);assert(cc.lines.some(x=>x.receivedBudget>=x.retained&&x.receivedBudget===x.paidToStaff+x.retained));
const normal=r.rows.find(x=>x.kind==='平调'&&!x.requiresEmperor);assert(normal);assert(!l.decideRotation(normal.id,true,em).ok);assert(l.decideRotation(normal.id,true,li).ok);assert.equal(l.rotationPlan().rows.find(x=>x.id===normal.id).status,'已执行');
const z=setup();assert(z.l.loadState(l.saveState()));assert.equal(z.l.rotationPlan().cycle,6);assert.deepEqual(z.l.rotationPlan(),l.rotationPlan());
// Separate deterministic fixture for a documented statewide promotion/demotion proposal.
const f=setup(),save=l.saveState(),src='豫州/1',srcActor=save.seats.commanderies[src].actor,gov=save.seats.provinces['豫州'].州牧.actor;
save.rotationState.rows.push({id:'R6-gate-test',cycle:6,area:src,office:'太守',actor:srcActor,score:95,power:200,kind:'升迁与贬谪',targetArea:'豫州',targetOffice:'州牧',replacement:gov,requiresEmperor:true,status:'待吏部',reason:'测试夹具：已定考分触发升贬',basis:[]});
assert(f.l.loadState(save));assert(!f.l.decideRotation('R6-gate-test',true,em).ok);
assert(f.l.decideRotation('R6-gate-test',true,li).ok);assert.equal(f.s.provinces['豫州'].州牧.actor,gov);
assert(!f.l.decideRotation('R6-gate-test',true,em).ok);f.l.advanceQuarter();
assert(f.l.decideRotation('R6-gate-test',true,em).ok);assert.equal(f.s.provinces['豫州'].州牧.actor,srcActor);
assert.equal(f.s.commanderies[src].actor,gov);assert.equal(f.l.officialStyle(srcActor).grade,'从三品');assert.equal(f.l.officialStyle(gov).grade,'正五品');
console.log('V0.12 actual six years, real salary, role style, nomination deferral, lawful movement, persistence, imperial gate and money/grain conservation passed');

for(let y=7;y<=10;y++){const result=z.l.settle();assert.equal(result.moneyResidual,0);assert.equal(result.grainResidual,0);assert.equal(result.personalResidual,0);assert.equal(result.personalOpening+result.personalIncome,result.personalClosing);const totals=z.l.saveState().people.reduce((n,p)=>n+(p.personalCash?.balance||0),0);assert.equal(totals,result.personalClosing);}
console.log('Full ten-year public and private conservation with substantive rank payroll passed');
