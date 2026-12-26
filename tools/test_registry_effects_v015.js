
'use strict';
const assert=require('node:assert/strict');
const {registryEffectsV015}=require('../ui/office-registry-v014.js');
const powerRules={office:()=>22,rank:()=>9,noble:l=>({3:55,6:200}[l]),combineOffice:a=>a.reduce((s,n)=>s+n,0)};
const options={payRule:()=>({policy:'本署独立预算，先支付幕僚',share:.4,base:12000,min:9600,max:18000,grossBase:30000,grossMin:24000,grossMax:45000}),powerRules};
const office=registryEffectsV015({name:'州牧',grade:'从三品',level:'州',rights:['核拨预算']},'office',options);
assert.equal(office.pay.min,9600);assert.equal(office.pay.max,18000);assert.equal(office.pay.grossBase,30000);assert.equal(office.power,22);assert.equal(office.mode,'office');
const rank=registryEffectsV015({name:'银青光禄大夫',grade:'从三品',salary:1500},'rank',options);assert.equal(rank.pay.base,1500);assert.equal(rank.power,9);assert.equal(rank.mode,'personal');
const noble=registryEffectsV015({name:'乡侯',level:3,salary:1800},'noble',options);assert.equal(noble.pay.base,1800);assert.equal(noble.power,55);const king=registryEffectsV015({name:"王爵",level:6,salary:8000},"noble",options);assert.equal(king.pay.base,8000);assert.equal(king.power,200);
const pending=registryEffectsV015({name:'都督中外诸军事',grade:'正一品',reserved:true},'commission',options);assert.equal(pending.mode,'reserved');assert.equal(pending.power,null);assert.equal(pending.pay,null);
const lead=registryEffectsV015({name:'领州牧'},'commission',options);assert.equal(lead.mode,'attached');assert.equal(lead.power,0);
const dual=registryEffectsV015({name:'兼领'},'commission',options);assert.equal(dual.mode,'concurrent');assert.equal(dual.power,null);assert.match(dual.policy,/逐项累加/);
console.log('V0.15 registry effects: actual office budget, rank and noble rule salary/power, no invented reserved effects, concurrent rule passed.');
