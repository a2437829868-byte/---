'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const POPULATION_RULES=require('../ui/population-v031.js');
const {rate,advance,components}=POPULATION_RULES;
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-12, x+' != '+y);
near(rate(50),.01);
near(components(60,{farm:2,water:2}).civilBonus,.0012);near(components(60,{farm:2,water:2}).buildingBonus,.00028);
near(rate(0),.004);near(rate(100),.016);
assert.ok(rate(75)>rate(50)&&rate(50)>rate(25),'civil principal quality affects annual growth');
assert.ok(rate(50,{farm:6})>rate(50,{farm:0}),'operating farmland helps');
assert.ok(rate(50,{water:8})>rate(50,{water:0}),'operating irrigation helps');
assert.ok(rate(50,{market:12})>rate(50,{market:0}),'operating market helps');
assert.ok(rate(50,{farm:18})>rate(50,{farm:6}),'active effective building value matters');
near(rate(100,{farm:18,water:20,market:30}),.02);
near(rate(1000,{farm:1e9,water:1e9,market:1e9}),.02);
near(rate(-1000,{farm:-1,water:Infinity,market:NaN}),.004);
assert.deepEqual(advance(600000,.01),{next:606000,delta:6000});
assert.deepEqual(advance(101,.01),{next:102,delta:1});
assert.deepEqual(advance(0,.02),{next:0,delta:0});
assert.deepEqual(advance(Number.MAX_SAFE_INTEGER,.02),{next:Number.MAX_SAFE_INTEGER,delta:0});
assert.throws(()=>advance(-1,.01),RangeError);
assert.throws(()=>advance(100,NaN),RangeError);
assert.throws(()=>advance(100,.03),RangeError);
const rows={
 '直隶/1':{population:50000,areaKm2:1100,arableCap:10000,cultivated:5000,fertility:1.2,grainPotential:7200,source:'历史地理 <参考>',terrain:'河谷',growthRate:0.0115,annualGrowth:575,lastGrowth:450,growthCivilQuality:60,growthBenefits:{farm:2,water:2,market:0}},
 '直隶/2':{population:150000,areaKm2:2000,arableCap:20000,cultivated:7000,fertility:1.1,grainPotential:9800,source:'台塬',terrain:'山地',growthRate:0.0095,annualGrowth:1425,lastGrowth:1500,growthCivilQuality:40,growthBenefits:{farm:3,water:2,market:5}}
};
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=n=>Number(n??0).toLocaleString('zh-CN',{maximumFractionDigits:2});
const ledger={scope:a=>a==='帝国'?'帝国':a.includes('/')?'郡':'州',plans:{直隶:{keys:Object.keys(rows)}},land:a=>rows[a]};
const context={ledger,POPULATION_RULES,CM:{'直隶/1':{name:'京兆郡',geography:'渭河平原'},'直隶/2':{name:'长陵郡',geography:'台塬'}},fmt,esc,heading:(a,b)=>'<h3>'+esc(a)+'</h3><span>'+esc(b)+'</span>',console};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../ui/panels-v03.js'),'utf8'),context);
const county=context.landPanel('直隶/1');
for(const x of ['50,000','人口年增长率','1.15%','575','450','民政官素质','建筑效益','1.00%','+0.12 个百分点','+0.03%'])assert.ok(county.includes(x),'county missing '+x);
const state=context.landPanel('直隶');
for(const x of ['200,000','人口年增长率','1.00%','2,000','1,950','1.15%','0.95%'])assert.ok(state.includes(x),'aggregate missing '+x);
assert.ok(state.includes('data-v03-land="直隶/1"'),'county drilldown unchanged');
console.log('V0.3.1 population rate, safe integer settlement, weighted regional growth, and land panels OK');

if(process.argv[2]){
 const css=['../ui/governance.css','../ui/panels-v03.css'].map(x=>fs.readFileSync(path.join(__dirname,x),'utf8')).join('\n');
 fs.writeFileSync(process.argv[2],'<html lang="zh-CN"><meta charset="utf-8"><style>'+css+'</style><body style="margin:0;background:#f8f0dc"><div class="gov" style="height:auto;width:100%;max-width:720px;margin:auto"><div class="gov-content" style="padding:16px 20px">'+county+state+'</div></div></body></html>');
}
