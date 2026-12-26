'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const file=path.join(__dirname,'..','ui','court-desk-v05.js');
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const cases=[
{id:20,area:'直隶/1',chain:['州牧','吏部','皇帝'],step:2,status:'待审核',kind:'appointment',actor:'A',data:{candidate:'P',role:'太守'},year:1,quarter:2,source:'官员自主',message:'请圣裁'},
{id:21,area:'直隶/1',chain:['州牧','户部'],step:1,status:'待审核',kind:'tax',actor:'A',data:{value:1},year:1,quarter:2},
{id:22,area:'直隶/1',chain:['州牧','工部'],step:0,status:'待审核',kind:'build',actor:'A',data:{building:'county_farm'},year:1,quarter:1},
{id:23,area:'直隶/1',chain:['州牧','吏部','皇帝'],step:3,status:'已完成',kind:'appointment',actor:'A',data:{candidate:'P',role:'太守'},year:1,quarter:2},
{id:24,area:'直隶/2',chain:['州牧','皇帝'],step:1,status:'待审核',kind:'appointment',actor:'A',data:{candidate:'P',role:'太守'},year:1,quarter:2},
{id:25,area:'帝国',chain:['皇帝'],step:1,status:'执行中',kind:'build',actor:'A',data:{building:'county_farm'},year:1,quarter:2},
{id:26,area:'直隶/1',chain:['州牧','户部'],step:2,status:'待资金',kind:'build',actor:'A',data:{building:'county_farm'},year:1,quarter:2}
];
const ctx={console,esc,fmt:x=>String(x),nameOf:x=>({'直隶/1':'京兆郡','直隶/2':'长陵郡'}[x]||x),requestTitle:r=>r.kind,CM:{'直隶/1':{name:'京兆郡'},'直隶/2':{name:'长陵郡'}},BY:{A:{name:'某官员'},P:{name:'周子'}},badge:esc,ledger:{year:1,quarter:2,requests:cases,scope:a=>a==='帝国'?a:a.includes('/')?'郡':'州',prov:a=>a.split('/')[0],realm:a=>a==='直隶/2'?'直隶/2':'帝国',actorFor:()=> 'actor',journal:[],grants:[]}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
assert.equal(ctx.caseDeskCounts('帝国').emperor,1);
assert.equal(ctx.caseDeskCounts('帝国').ministries,1);
assert.equal(ctx.caseDeskCounts('帝国').local,1);
assert.equal(ctx.caseDeskCounts('帝国').history,1);
const initial=ctx.caseDeskPanel('帝国');
assert(initial.includes('皇帝待批'));assert(initial.includes('#20'));assert(!initial.includes('#21'));assert(!initial.includes('#22'));assert(initial.includes('data-v05-review-open="20"'));assert(!initial.includes('data-v05-review-open="21"'));
const ministry=ctx.caseDeskPanel('帝国',{group:'ministries'});
assert(ministry.includes('#21'));assert(!ministry.includes('#20'));
const local=ctx.caseDeskPanel('直隶',{group:'local'});
assert(local.includes('#22'));assert(!local.includes('#24'));
const history=ctx.caseDeskPanel('帝国',{group:'history'});
assert(history.includes('#23'));assert(!history.includes('data-review="23"'));
assert(ctx.caseDeskPanel('帝国',{group:'progress'}).includes('#25'));
assert(ctx.caseDeskPanel('帝国',{group:'progress'}).includes('#26'));
assert(!ctx.caseDeskPanel('帝国',{group:'emperor',query:'陌生词'}).includes('#20'));
assert(ctx.caseDeskPanel('帝国',{group:'emperor',query:'京兆郡'}).includes('#20'));
console.log('V0.5 emperor desk grouping, jurisdiction, search, progress and manual emperor controls OK');
