'use strict';
const assert=require('node:assert/strict');
global.BY={a:{name:'张居正',office:'中书令'},b:{name:'孙绰'},c:{name:'王浚'}};
global.BUILDING_BY={granary:{name:'常平仓'}};
global.nameOf=a=>({'并州/1':'广平郡'}[a]||a);
global.roleAccess={canRead:()=>false};  // reading a case does not authorize unrelated live intelligence.
global.ledger={
 books:{'并州/1':{tax:2}},taxCap:2,caseTiming:r=>({readyTick:1,deadlineTick:3}),
 aiHistory:()=>[{actor:'a',kind:'appointment',requestId:2,ok:true,reason:'另一不同案件'},{actor:'c',kind:'appointment',requestId:1,ok:true,reason:'另一人'},{actor:'a',kind:'appointment',requestId:1,ok:true,name:'张居正',office:'中书令',detail:'荐任刺史',reason:'现任匹配 40，候选 80；行政 76'}],
 orders:[]
};
const {r10CaseTitle,r10MemoTitle,r10CaseReaderHtml}=require('../ui/case-reader-v010.js');
const baseline={id:1,actor:'a',area:'并州/1',status:'待审核',chain:['吏部','中书令','皇帝'],step:1,submittedTick:0,reviews:[{agency:'吏部',actor:'c',approve:true,tick:1}]};
const cases=[
 ['appointment',{candidate:'b',role:'刺史'},/孙绰/],
 ['tax',{value:0},/轻徭/],
 ['taxCap',{value:1},/常赋/],
 ['build',{building:'granary'},/常平仓/],
 ['aid',{resource:'money',amount:2000,purpose:'&lt;紧急赈济<script>'},/2,000 贯/],
 ['remit',{rates:[{area:'并州/1',money:.4,grain:.3}],plan:{children:[{area:'并州/1',current:{money:.3,grain:.2}}],resources:{money:{expectedProposed:2000,unfunded:50},grain:{expectedProposed:300,unfunded:8}}}},/分辖上解/],
 ['move',{unit:'帝国',destination:'并州/1'},/羽林卫/],
 ['recruit',{area:'并州/1',troops:500},/500 人/],
 ['grain',{to:'直隶',amount:1000},/调粮至直隶/],
 ['rite',{},/礼制教化/]
];
for(const [kind,data,expected] of cases){
 const c={...baseline,kind,data};const title=r10CaseTitle(c),html=r10CaseReaderHtml(c);
 assert.match(title,expected);assert(!/\b(null|undefined|NaN)\b/.test(title),title);assert(!/\b(null|undefined|NaN)\b/.test(html),html);
 assert.match(html,/根由与呈报内容/);assert.match(html,/吏部/);assert.match(html,/中书令/);assert.match(html,/王浚/);assert.match(html,/第 1 年 · 夏季/);assert.match(html,/第 1 年 · 冬季/);
 if(kind==='appointment'){assert.match(html,/现任匹配 40，候选 80/);assert(!html.includes('另一不同案件'));assert(!html.includes('另一人'));}
 if(kind==='tax')assert(!html.includes('查阅时现行税负'),html);
 if(kind==='aid')assert(!html.includes('<script>'),html);
 if(kind==='remit')assert.match(html,/30% → 40%/);
}
const persisted={...baseline,kind:'appointment',data:{candidate:'b',role:'刺史'},filingReason:'永久保存原根由'};
assert.match(r10CaseReaderHtml(persisted),/永久保存原根由/);
assert(!r10CaseReaderHtml(persisted).includes('现任匹配 40'));
assert.match(r10CaseReaderHtml({...persisted,id:3,filingReason:undefined}),/并未保存推荐者的具体用人理由/);
const grant={id:33,area:'并州/1',parent:'并州',resource:'grain',amount:5000,paid:3000,status:'部分拨付',submittedTick:0};assert.match(r10CaseTitle(grant,'grant'),/财政缺口请拨粮食/);assert.match(r10CaseReaderHtml(grant,'grant'),/2,000 石/);
const memo={id:'M1',actor:'a',office:'中书令',name:'张居正',area:'并州/1',status:'new',tick:0,detail:'查账',reason:'民心低于 40',suggest:{kind:'aid',area:'并州/1',data:{amount:999,resource:'money'}}};
assert.equal(r10MemoTitle(memo),'查账');assert.match(r10CaseReaderHtml(memo,'memo'),/奏议是建议/);assert.match(r10CaseReaderHtml(memo,'memo'),/民心低于 40/);
assert.match(r10CaseTitle({kind:'other',area:'甲'},'request'),/other/);assert(!/\b(null|undefined)\b/.test(r10CaseReaderHtml({kind:null,data:{},area:null},'request')));
console.log('Petition reader: ten kinds, matched original AI reason, persisted original reason, no invented legacy rationale, grants, memoranda, timeline, escaping and permission scope passed.');
