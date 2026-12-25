
'use strict';
const assert = require('node:assert/strict');
const {makeMilitary} = require('../ui/military.js');
const seats={
 court:[{office:'皇帝',actor:'emp'},{office:'兵部尚书',actor:'min'}],
 provinces:{凉州:{都督:{actor:'high',troops:1200,horses:200}}},
 staff:{'凉州/1':{都尉:{actor:'low',troops:1000,horses:100}},'直隶/1':{都尉:{actor:'high',troops:800,horses:100}}},
 commanderies:{'凉州/1':{actor:'chief'},'直隶/1':{actor:'chief'}},
 posts:{'潼关':{office:'关将',actor:'high',troops:500,horses:50}}
};
const official=(n)=>({dims:{意志:n,洞察:n,思辨:n},admin:n});
const officers={emp:official(80),min:official(85),high:official(90),low:official(30),chief:official(60)};
function fresh(){return makeMilitary(structuredClone(seats),officers);}
{
 const m=fresh();
 assert.equal(Object.keys(m.units).length,5);
 assert.equal(m.units['凉州/1'].troops,1000);
 assert.equal(m.units['凉州/1'].mobile,false);
 assert.equal(m.units['凉州'].mobile,false);
 assert.equal(m.units['帝国'].mobile,true);
 assert.equal(m.units['帝国'].location,'直隶/1');
 assert.equal(m.units['潼关'].mobile,false);
 assert.equal(m.units['潼关'].troops,500);
}
{
 const m=fresh(), poor=m.forecast('凉州/1',1,100,0), rich=m.forecast('凉州',1,100,0);
 assert.ok(poor.fullPayRate<rich.fullPayRate);
 assert.equal(poor.expectedPay,16900);
 assert.equal(rich.expectedPay,15200);
 assert.equal(poor.expectedGrain,14000);
 assert.equal(poor.experience,0);
 assert.equal(poor.hasSettlement,false);
 const s=m.settle('凉州/1',{paid:8450,grainPaid:14000,mode:1,adminEfficiency:100,trainingBonus:0});
 assert.equal(s.receivedPay,Math.floor(8450*poor.fullPayRate/100));
 assert.equal(s.leakage+s.receivedPay,8450);
 assert.equal(s.unpaid,16900-8450);
 assert.equal(s.receivedRate,Math.round(s.receivedPay/16900*10000)/100);
 assert.equal(m.forecast('凉州/1').hasSettlement,true);
 assert.ok(m.forecast('凉州/1').combat<poor.combat);
}
{
 const m=fresh(), initial=m.forecast('凉州');
 for(let i=0;i<3;i++){
  const f=m.forecast('凉州',2,100,4);
  m.settle('凉州',{paid:f.expectedPay,grainPaid:f.expectedGrain,mode:2,adminEfficiency:100,trainingBonus:4});
 }
 assert.ok(m.forecast('凉州').training>initial.training);
 assert.equal(m.forecast('凉州').experience,0);
 const m2=fresh(),f=m2.forecast('凉州',2,30,4);
 m2.settle('凉州',{paid:f.expectedPay,grainPaid:f.expectedGrain,mode:2,adminEfficiency:30,trainingBonus:4});
 assert.ok(m2.forecast('凉州').training<m.forecast('凉州').training);
}
{
 const m=fresh();
 for(let i=0;i<2;i++){const f=m.forecast('凉州/1');m.settle('凉州/1',{paid:f.expectedPay,grainPaid:f.expectedGrain,mode:1,adminEfficiency:100});}
 assert.equal(m.forecast('凉州/1').mutiny,true);
 assert.equal(m.forecast('凉州/1').lowPayYears,2);
}
{
 const s=structuredClone(seats),m=makeMilitary(s,officers);
 const old=m.forecast('凉州/1').fullPayRate;
 s.staff['凉州/1'].都尉.actor='high';
 assert.ok(m.forecast('凉州/1').fullPayRate>old);
 assert.equal(m.forecast('凉州/1').troops,1000);
}
{
 const m=fresh();
 assert.equal(m.requestMove('凉州/1','chief').ok,false);
 assert.equal(m.requestMove('不存在的郡','emp').ok,false);
 assert.equal(m.requestMove('凉州/1','emp',()=>[]).ok,false);
 assert.equal(m.requestMove('凉州/1','min',()=>[0,1]).ok,true);
 assert.equal(m.units['帝国'].pending,'凉州/1');
 assert.equal(m.advanceMove({route:()=>[0,1],routeCost:()=>50,canPay:()=>false,pay:()=>{throw Error('never');}}).moved,false);
 assert.equal(m.units['帝国'].location,'直隶/1');
 assert.equal(m.units['帝国'].pending,'凉州/1');
 assert.equal(m.advanceMove({route:()=>[],routeCost:()=>{throw Error('never');},canPay:()=>true,pay:()=>true}).moved,false);
 let charged=null;
 const moved=m.advanceMove({route:()=>[0,1],routeCost:()=>50,canPay:()=>true,pay:(money,grain)=>{charged=[money,grain];return true;}});
 assert.ok(moved.moved && charged[0]>0 && charged[1]>0);
 assert.equal(m.units['帝国'].location,'凉州/1');
 assert.equal(m.units['帝国'].pending,null);
 assert.equal(m.units['凉州'].location,'凉州');
 assert.equal(m.units['凉州/1'].location,'凉州/1');
 assert.equal(m.units['帝国'].experience,0);
 assert.equal(m.advanceMove({route:()=>[0,1],routeCost:()=>50,canPay:()=>true,pay:()=>{throw Error('never');}}).moved,false);
 const restored=fresh(); assert.equal(restored.loadState(m.saveState()),true);
 assert.deepEqual(restored.saveState(),m.saveState());
 const corrupt=m.saveState(); corrupt.units['凉州'].location='凉州/1';assert.equal(restored.loadState(corrupt),false);
}
console.log('V0.3 military: metrics, pay, corruption, drill, mutiny, fixed garrisons, legal mobilization and save verified.');


{
 // Integration smoke test against the repository's genuine opening roster.
 const roster=require('../data/appointments.json'),peopleRaw=require('../data/people.json');
 const people=Array.isArray(peopleRaw)?Object.fromEntries(peopleRaw.map(p=>[p.id,p])):peopleRaw;
 const m=makeMilitary(roster,people), stats=Object.values(m.units);
 assert.equal(stats.length,13+143+18+1);
 assert.equal(stats.filter(u=>u.mobile).length,1);
 let soldiers=0,money=0,grain=0,received=0,leakage=0;
 for(const u of stats){
  const f=m.forecast(u.area,1,80,0); soldiers+=f.troops;money+=f.expectedPay;grain+=f.expectedGrain;
  const s=m.settle(u.area,{paid:f.expectedPay,grainPaid:f.expectedGrain,mode:1,adminEfficiency:80});
  received+=s.receivedPay;leakage+=s.leakage;
  assert.equal(s.experience,0);
  assert.ok(s.fullPayRate>=20&&s.fullPayRate<=100);
  assert.ok(s.troops>=0&&Number.isSafeInteger(s.combat));
 }
 assert.equal(received+leakage,money);
 console.log('opening roster',stats.length,'units',soldiers,'soldiers',money,'pay',grain,'grain',received,'received',leakage,'leakage');
}
{
 const s=structuredClone(seats),m=makeMilitary(s,officers);
 const poor=m.forecast('凉州/1');
 assert.throws(()=>m.settle('凉州/1',{paid:poor.expectedPay+1,grainPaid:poor.expectedGrain}),RangeError);
 for(let i=0;i<2;i++)m.settle('凉州/1',{paid:poor.expectedPay,grainPaid:poor.expectedGrain});
 assert.equal(m.forecast('凉州/1').mutiny,true);
 s.staff['凉州/1'].都尉.actor='high';
 for(let i=0;i<2;i++){
  const f=m.forecast('凉州/1');m.settle('凉州/1',{paid:f.expectedPay,grainPaid:f.expectedGrain});
 }
 assert.equal(m.forecast('凉州/1').mutiny,false);
 assert.equal(m.forecast('凉州/1').experience,0);
}

{
 const m=fresh();
 assert.equal(m.forecast('toString'),null);
 assert.equal(m.requestMove('constructor','emp').ok,false);
 const copy=m.saveState(); copy.units['凉州'].unexpected='unrecognized';
 assert.equal(m.loadState(copy),true);
 assert.equal(Object.hasOwn(m.units['凉州'],'unexpected'),false);
}
