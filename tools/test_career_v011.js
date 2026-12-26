'use strict';
const assert=require('node:assert/strict');
const {makeCareerV011,CAREER_POWER_V015}=require('../ui/career-v011.js');
const seats={court:[{office:'皇帝',actor:'em'},{office:'中书令',actor:'c1'},{office:'侍中',actor:'c2'},{office:'尚书令',actor:'c3'},{office:'吏部尚书',actor:'hr'},{office:'兵部尚书',actor:'war'}],
 provinces:{州:{州牧:{actor:'g'},州别驾:{actor:'v'},都督:{actor:'m'},刺史:{actor:'i'}}},
 commanderies:{'州/大郡':{actor:'l'},'州/小郡':{actor:'s'}},staff:{'州/大郡':{郡丞:{actor:'civil'},都尉:{actor:'mil'}}}};
seats.posts={'关':{office:'关将',actor:'gate'},'渡':{office:'渡将',actor:'ferry'}};
const officers=Object.fromEntries(['em','c1','c2','c3','hr','g','v','m','i','l','s','civil','mil','war','gate','ferry'].map(id=>[id,{}]));
const scope=a=>a==='帝国'?'帝国':a==='州'?'州':'郡';
const parent=a=>a==='帝国'?null:a==='州'?'帝国':'州';
const prov=a=>'州';
const books=Object.fromEntries(['帝国','州','州/大郡','州/小郡'].map(a=>[a,{financeHealth:20}]));
const plans={州:{audit:'州/大郡'}};
const archives={}; const forecasts={};const expectedRemit={};const requests=[];const orders=[];
for(const a of Object.keys(books)){archives[a]=[];forecasts[a]={essentialCash:100,essentialGrain:100};expectedRemit[a]={money:100,grain:100};}
expectedRemit['州/大郡']={money:1000,grain:1000};
function rec(year,a){let n=expectedRemit[a].money/10;return {year,money:{expense:{'上解上级':n},unpaid:100},grain:{expense:{'上解上级':n},unpaid:100},tax:{moneyEfficiency:80,grainEfficiency:80}};}
const engine=makeCareerV011({seats,officers,relationships:{favor:(a,b)=>a==='g'&&b==='l'?90:50},realm:()=> '帝国',parent,scope,prov,books,plans,orders,requests});
assert.deepEqual(engine.appraiser({area:'帝国',office:'吏部尚书',actor:'hr'}),['c1','c2','c3']);
assert.deepEqual(engine.appraiser({area:'州',office:'州牧',actor:'g'}),['hr']);
assert.deepEqual(engine.appraiser({area:'州/大郡',office:'郡丞',actor:'civil'}),['l']);
assert.deepEqual(engine.appraiser({area:'州',office:'州别驾',actor:'v'}),['g']);
assert.deepEqual(engine.appraiser({area:'关',office:'关将',actor:'gate'}),['war']);
assert.deepEqual(engine.appraiser({area:'渡',office:'渡将',actor:'ferry'}),['war']);
requests.push({status:'已完成',reviews:[{actor:'hr',agency:'吏部尚书',year:1}]});
for(let y=1;y<=9;y++){
 if(y===2||y===3)requests.push({status:'已完成',reviews:[{actor:'hr',agency:'吏部尚书',year:y}]});
 for(const a of Object.keys(books))archives[a].push(rec(y,a));
 const ctx={archives,forecasts,expectedRemit,playerActor:y===3?'c2':null,
 beforeMilitary:{州:{training:50},'州/大郡':{training:60}},
 afterMilitary:{州:{receivedRate:88,grainRate:90,training:65},'州/大郡':{receivedRate:1,grainRate:100,training:61}}};
 engine.assessAnnual(y,ctx);
 assert.equal(engine.assessAnnual(y,ctx).length,0);
 if(y%3!==0){assert.equal(engine.profile('hr').records.length,Math.floor(y/3));}
 if(y===3){
  const r=engine.profile('hr').records[0];
  assert.equal(r.status,'待考定');
  assert.equal(engine.reviewAssessment(r.id,80,'c2').ok,false);
  assert.equal(engine.reviewAssessment(r.id,90,'em').ok,false);
  assert.equal(engine.reviewAssessment(r.id,95,'c2').ok,true);
  assert.equal(engine.profile('hr').records[0].score,98);
 }
}
assert.equal(engine.profile('s').performance,engine.profile('l').performance);
assert.equal(engine.profile('l').tenureYears,9);
assert.ok(engine.profile('l').network>engine.profile('s').network);
assert.equal(engine.profile('mil').records[0].metrics[0].value,1);
assert.equal(engine.profile('v').records[0].metrics[0].value,80);
assert.equal(engine.profile('v').records[0].reviewers[0].actor,'g');
assert.equal(engine.canImpeach('州/小郡','太守','i').ok,true);
assert.equal(engine.profile('l').records.length,3);
assert.equal(engine.profile('l').records[0].periodStart,1);
assert.equal(engine.rotationEligible('州/大郡','太守',6),true);
assert.equal(engine.rotationEligible('州/大郡','太守',9),false);
assert.ok(engine.profile('v').power>100);
const governorImpeach=engine.canImpeach('州','州牧','i');
assert.equal(governorImpeach.ok,true);
assert.ok(governorImpeach.power>40);
assert.ok(governorImpeach.personalPower<=governorImpeach.threshold);
assert.equal(engine.rotationScore('g'),engine.profile('g').personalPower);
assert.ok(engine.rotationScore('g')<engine.profile('g').power);
assert.equal(engine.canImpeach('州','州牧','em').ok,false);
const power=engine.power('l');officers.l.nobleLevel=3;assert.ok(engine.power('l')>power);
const state=engine.save();engine.load(null);assert.equal(engine.profile('l').tenureYears,0);
assert.equal(engine.load(state),true);assert.deepEqual(engine.save(),state);
// V0.11 annual assessments migrate only once; they are historical, not three-year exams.
const old={version:1,lastYear:8,tenure:{l:8},records:state.records.filter(x=>x.actor==='l').map((r,i)=>({...r,id:'old'+i,year:i+6}))};
assert.equal(engine.load(old),true);
assert.equal(engine.profile('l').records.every(r=>r.legacy),true);
assert.equal(engine.profile('l').poorStreak,0);
const migrated=engine.save();const before=engine.power('l');
assert.equal(engine.load(migrated),true);assert.equal(engine.power('l'),before);
assert.equal(engine.canImpeach('州/大郡','太守','i').ok,false);
// Mid-cycle save preserves real annual evidence without emitting a premature record.
engine.load(null);
for(let y=1;y<=3;y++){
 const ctx={archives,forecasts,expectedRemit};
 const result=engine.assessAnnual(y,ctx);
 if(y<3){assert.equal(result.length,0);const mid=engine.save();assert.equal(mid.samples.some(s=>s.year===y),true);assert.equal(engine.load(mid),true);}
}
assert.equal(engine.profile('l').records.length,1);
assert.equal(engine.profile('l').records[0].sampleYears.length,3);
assert.equal(engine.profile('mil').records[0].status,'资料不足');
assert.equal(engine.profile('mil').records[0].score,null);
// Published catalog values are precisely the components actually applied to a person.
const model=CAREER_POWER_V015;
assert.equal(model.office('州牧','从三品','州'),65);
assert.equal(model.office('皇帝','不入品','帝国'),1000);
assert.ok(model.rank('正一品')>model.rank('从九品'));
assert.equal(model.rank('未定品'),0);
assert.equal(model.noble(0),0);
assert.equal(model.noble(5),130);
assert.equal(model.noble(6),200);
assert.equal(model.combineOffice([]),0);
assert.equal(model.combineOffice([18,25,8]),51);
assert.equal(engine.profile('g').officeBonus,model.office('州牧','从三品','州'));
const priorPower=engine.power('g');officers.g.officialRank={grade:'正二品',track:'文',name:'特进'};
assert.equal(engine.profile('g').rankBonus,model.rank('正二品'));
assert.equal(engine.power('g')-priorPower,model.rank('正二品'));
const rankOnly=engine.power('g');officers.g.nobleLevel=3;
assert.equal(engine.power('g')-rankOnly,model.noble(3));
assert.equal(engine.profile('g').titleBonus,model.noble(3));
const p0=engine.profile('g');seats.commanderies['州/小郡'].actor='g';
assert.equal(engine.profile('g').officeBonus,model.combineOffice([model.office('州牧','从三品','州'),model.office('太守','正五品','郡')]));
assert.equal(engine.profile('g').rankBonus,p0.rankBonus);
assert.equal(model.office('中书令','正二品','中央'),180);
assert.equal(model.office('尚书令','正二品','中央'),180);
assert.equal(model.office('工部尚书','正三品','中央'),120);
assert.equal(model.office('刺史','正四品','州'),52);
assert.equal(model.office('州别驾','从四品','州'),45);
assert.equal(model.office('都督','从四品','州'),45);
assert.equal(model.office('太守','正五品','郡'),25);
assert.equal(model.office('都尉','正六品','郡'),16);
assert.equal(model.office('郡丞','从六品','郡'),14);
assert.equal(model.office('关将','正七品','要津'),7);
assert.equal(model.office('渡将','正七品','要津'),6);
assert.equal(model.combineOffice([65,25,25,25]),140);
assert.equal(engine.profile('g').officeBonus,90);
console.log('V0.17 career tests passed');