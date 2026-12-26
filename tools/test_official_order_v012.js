
'use strict';
const assert=require('node:assert/strict');
const {OFFICIAL_ORDER_V012:O}=require('../ui/official-order-v012.js');
assert.equal(O.seatTitle({office:'太守',area:'豫州/2',level:'郡'},()=> '陈留郡'),'陈留太守');
assert.equal(O.seatTitle({office:'州牧',area:'豫州',level:'州'},x=>x),'豫州牧');
assert.equal(O.seatTitle({office:'州别驾',area:'豫州',level:'州'},x=>x),'豫州别驾');
assert.equal(O.gradeOf('太守'),'正五品');
assert.equal(O.rank('太守').name,'朝议大夫');
assert.equal(O.rank('都尉').track,'武');
const p=O.distribute({太守署:6000,郡丞署:5000,都尉署:3000},'太守署',10000);
assert.equal(p.total,14000);assert.equal(p.funded,10000);assert.equal(p.staff,8000);assert.equal(p.retained,2000);assert.equal(Object.values(p.lines).reduce((a,b)=>a+b,0),10000);
const q=O.distribute({太守署:6000,郡丞署:5000,都尉署:3000},'太守署',4000);
assert.equal(q.staff,4000);assert.equal(q.retained,0);assert.equal(q.lines.郡丞署,2500);assert.equal(q.lines.都尉署,1500);
const own=O.institutionDistribute(32453,32453,3600);
assert.equal(own.total,32453);assert.equal(own.staff,28853);assert.equal(own.personalDue,3600);assert.equal(own.retained,3600);
const scarce=O.institutionDistribute(32453,9000,3600);
assert.equal(scarce.funded,9000);assert.equal(scarce.staff,9000);assert.equal(scarce.retained,0);assert.equal(scarce.staffArrears,19853);assert.equal(scarce.personalArrears,3600);
const part=O.institutionDistribute(32453,30000,3600);assert.equal(part.staff,28853);assert.equal(part.retained,1147);assert.equal(part.staffArrears,0);assert.equal(part.personalArrears,2453);
assert(O.officeNetSalary('中书令')>O.officeNetSalary('州牧'));assert(O.officeNetSalary('户部尚书')>O.officeNetSalary('州牧'));
const rows=O.plan(6,[
 {actor:'good',area:'郡A',office:'太守',score:86,power:190},
 {actor:'poor',area:'州A',office:'州牧',score:30,power:45},
 {actor:'m1',area:'郡B',office:'郡丞',score:67,power:100},
 {actor:'m2',area:'郡C',office:'郡丞',score:64,power:91},
 {actor:'bad',area:'郡D',office:'都尉',score:25,power:15},
 {actor:'soldier',area:'郡E',office:'都尉',score:80,power:150}
]);
assert(rows.some(r=>r.kind==='升迁与贬谪'&&r.actor==='good'&&r.replacement==='poor'&&r.requiresEmperor));
assert(rows.some(r=>r.kind==='平调'&&r.actor==='m1'&&r.replacement==='m2'&&!r.requiresEmperor));
assert.equal(new Set(rows.flatMap(r=>[r.actor,r.replacement])).size,rows.length*2);
assert.equal(O.plan(5,[]).length,0);
console.log('V0.12 rank format, grade, earmarked distribution, scarce budget, six-year swaps and imperial gate passed');
