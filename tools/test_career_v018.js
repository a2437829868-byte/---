'use strict';
const assert=require('node:assert/strict');
const {makeCareerV011}=require('../ui/career-v011.js');
const seats={court:[{office:'皇帝',actor:'em'},{office:'吏部尚书',actor:'hr'}],provinces:{甲州:{州牧:{actor:'ga'}},乙州:{州牧:{actor:'gb'}}},commanderies:{'甲州/强':{actor:'a'},'甲州/弱':{actor:'b'},'甲州/并':{actor:'tie'},'甲州/缺':{actor:'missing'},'乙州/强':{actor:'c'},'乙州/弱':{actor:'d'}},staff:{}};
const ids=['em','hr','ga','gb','a','b','tie','missing','c','d'];
const officers=Object.fromEntries(ids.map(id=>[id,{}]));
global.TRAITS_V018={has:(p,t)=>p.testTraits?.includes(t)};
officers.ga.testTraits=['忠信'];officers.gb.testTraits=['徇私'];
const areas=['帝国','甲州','乙州',...Object.keys(seats.commanderies)],scope=a=>a==='帝国'?'帝国':a.includes('/')?'郡':'州',prov=a=>a.split('/')[0],parent=a=>a==='帝国'?null:scope(a)==='州'?'帝国':prov(a);
const books=Object.fromEntries(areas.map(a=>[a,{financeHealth:a.endsWith('缺')?undefined:a.endsWith('弱')?35:90}]));
const favor=(a,b)=>a==='ga'&&b==='b'||a==='gb'&&b==='d'?95:a==='ga'&&['a','tie'].includes(b)||a==='gb'&&b==='c'?5:50;
function context(y,playerActor=null){
 const archives={},forecasts={},expectedRemit={};
 for(const a of areas){forecasts[a]={essentialCash:100,essentialGrain:100};expectedRemit[a]={money:100,grain:100};if(a.endsWith('缺'))continue;const v=a.endsWith('弱')?20:95;archives[a]=[{year:y,money:{expense:{'上解上级':v},unpaid:100-v},grain:{expense:{'上解上级':v},unpaid:100-v}}];}
 return {archives,forecasts,expectedRemit,playerActor,impeachmentPenalty:(id,year)=>id==='a'&&year===2?{points:12,detail:'弹劾核准 #123'}:0};
}
const engine=makeCareerV011({seats,officers,relationships:{favor},realm:()=> '帝国',parent,scope,prov,books,plans:{}});
for(let y=1;y<=3;y++)engine.assessAnnual(y,context(y, y===3?'gb':null));
const r=id=>engine.profile(id).records[0],v=id=>r(id).reviewers[0];
assert(r('a').evidenceScore>r('b').evidenceScore);
assert(v('a').objectiveRank===v('tie').objectiveRank);
assert.equal(v('a').cohortSize,3);assert.equal(v('c').cohortSize,2);
assert(v('a').suggested>v('b').suggested);
assert(v('d').suggested>v('c').suggested);
assert(v('d').reviewerRank<v('c').reviewerRank);
assert.equal(r('missing').score,null);assert.equal(v('missing').cohortSize,0);
assert.equal(r('missing').evidenceScore,null);
assert.equal(r('a').impeachmentPenalty,12);assert.equal(r('a').rawScore-r('a').score,12);assert.equal(engine.profile('a').impeachmentPenalty,12);
assert(engine.profile('a').impeachments.some(x=>x.detail.includes('#123')));
assert.equal(r('d').score,null);assert(!engine.reviewAssessment(r('d').id,v('d').suggested,'ga').ok);
assert(engine.reviewAssessment(r('d').id,v('d').suggested,'gb').ok);
assert.equal(r('d').score,v('d').suggested);
const saved=engine.save();assert(engine.load(saved));assert.equal(engine.profile('a').impeachmentPenalty,12);
assert(engine.assessAnnual(3,context(3)).length===0);assert.equal(engine.profile('a').impeachmentPenalty,12);
for(let y=4;y<=6;y++)engine.assessAnnual(y,context(y));
assert.equal(engine.profile('d').records[0].reviewers[0].source,'亲自核定');
assert.equal(engine.profile('a').impeachmentPenalty,12);
// A province's larger actual remittance contributes to objective rank even
// when both governors meet the identical statutory proportion.
const contributionEngine=makeCareerV011({seats,officers,relationships:{favor},realm:()=> '帝国',parent,scope,prov,books,plans:{}});
for(let year=1;year<=3;year++){
 const ctx=context(year);for(const k of ['money','grain']){ctx.expectedRemit['甲州'][k]=1000;ctx.archives['甲州'][0][k].expense['上解上级']=950;}
 ctx.impeachmentPenalty=()=>0;contributionEngine.assessAnnual(year,ctx);
}
const ga=contributionEngine.profile('ga').records[0],gb=contributionEngine.profile('gb').records[0];
assert.equal(ga.evidenceScore,gb.evidenceScore);
assert(ga.reviewers[0].objectiveRank<gb.reviewers[0].objectiveRank);
assert(ga.reviewers[0].objectiveScore>gb.reviewers[0].objectiveScore);
assert.equal(ga.reviewers[0].cohortSize,2);
// No archive means health value alone may not fabricate an assessment.
const missingEngine=makeCareerV011({seats,officers,relationships:{favor},realm:()=> '帝国',parent,scope,prov,books,plans:{}});
for(let y=1;y<=3;y++)missingEngine.assessAnnual(y,{archives:{},forecasts:{},expectedRemit:{}});
assert.equal(missingEngine.profile('ga').records[0].score,null);
console.log('V0.18 peer rank, tie, personality reversal, no fabricated assessment, manual review, jurisdiction, impeachment and persistence passed');
