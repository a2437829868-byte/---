
const assert=require('node:assert/strict');
const {assessment,taxReceipt,remittance,discipline}=require('../ui/fiscal-v03.js');
const a=assessment({chief:80,finance:100,military:100});assert.equal(a.value,90);
assert.ok(assessment({chief:80,finance:40,military:30}).value<a.value);
const t=taxReceipt({cultivated:1000,fertility:1,population:1000},1,.8,.8);
assert.equal(t.potential,1200);assert.equal(t.assessedGrain,48);
assert.equal(t.grain,38);assert.equal(t.grainLost,10);
assert.equal(t.money,139);assert.equal(t.moneyLost,35);
assert.equal(remittance({income:1000,expense:600,priorArrears:100,balance:800,reserve:200,rate:.3}),90);
assert.equal(remittance({income:1000,expense:1200,priorArrears:0,balance:800,reserve:200,rate:.3}),0);
assert.equal(remittance({income:1000,expense:0,priorArrears:0,balance:500,reserve:300,rate:.3}),60);
let b={support:70,crisisYears:0,risk:0,status:'安定'};
for(let i=0;i<5;i++)discipline(b,.65,true);
assert.equal(b.status,'独立');assert.ok(b.support<35);
console.log('Fiscal primitives: tax, assessment, remit, crisis OK');
