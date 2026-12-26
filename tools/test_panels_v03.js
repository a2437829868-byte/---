'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'..');
const calls=[];
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=n=>Number(n??0).toLocaleString('zh-CN',{maximumFractionDigits:2});
const CM={'直隶/1':{name:'京兆郡',geography:'渭河平原'},'直隶/2':{name:'长陵郡',geography:'台塬'}};
const W={provinces:[{name:'直隶'}]};
const A={posts:{},court:[{office:'户部尚书',actor:'H'},{office:'兵部尚书',actor:'B'}],provinces:{直隶:{州牧:{actor:'P'},都督:{actor:'D'}}},staff:{'直隶/1':{都尉:{actor:'M'}},'直隶/2':{都尉:{actor:'N'}}}};
const books={'帝国':{money:300000,grain:160000,army:1},直隶:{money:40000,grain:30000,army:1},'直隶/1':{money:20000,grain:7000,army:2}};
const ledger={realm:()=> '帝国',parent:a=>a==='帝国'?null:a.includes('/')?'直隶':'帝国',requests:[],scope:a=>a==='帝国'?'帝国':a.includes('/')?'郡':'州',prov:a=>a.split('/')[0],plans:{直隶:{keys:Object.keys(CM)}},books,
 fiscal:a=>({area:a,year:2,forecast:{money:{income:{'田赋':1000,'人头税':500},expense:{'官署':300,'军饷':400,'工程实付':150},totalIncome:1500,totalExpense:850,balance:650},grain:{income:{'田赋':400},expense:{'军粮':500},totalIncome:400,totalExpense:500,balance:-100}},last:{year:1,money:{opening:200,income:{'实收田赋':800},expense:{'实付军饷':100},totalIncome:800,totalExpense:100,closing:900,unpaid:0,arrears:0},grain:{opening:100,income:{},expense:{'军粮':100},totalIncome:0,totalExpense:100,closing:0,unpaid:40,arrears:40}},rate:{money:.3,grain:.4},childRate:{money:.2,grain:.25},taxEfficiency:{money:78,grain:81},taxAssessment:{assessedCash:1200,assessedHead:600,moneyLost:300,grainLost:100},status:'财政告急',admin:{value:75,chief:82,finance:70,military:68},arrears:{money:12,grain:40},grants:[{id:8,area:'直隶/1',parent:'直隶',resource:'money',amount:500,paid:100,status:'待审核',year:2}],consolidated:{money:{income:{'税费':1200},expense:{'行政':500},balance:700},grain:{income:{'田赋':300},expense:{'粮耗':200},balance:100}}}),
 land:a=>({population:10000,areaKm2:1100,arableCap:10000,cultivated:5000,fertility:1.2,grainPotential:7200,source:'历史地理 <参考>',terrain:'河谷'}),
 militaryInfo:a=>({name:a==='帝国'?'羽林卫':'京兆郡守军',kind:a==='帝国'?'机动':'守军',troops:3000,horses:300,training:66,experience:0,fullPayRate:82,receivedRate:60,combat:2180,mutiny:true,location:'直隶/1',pending:null,commander:{name:'卫青',actor:'B'},expectedPay:1000,expectedGrain:900,receivedPay:600,leakage:132,paid:732,mode:2}),
 setRemit:(...args)=>(calls.push(['rate',...args]),{ok:true}),decideGrant:(...args)=>(calls.push(['grant',...args]),{ok:true}),setArmy:(...args)=>(calls.push(['army',...args]),{ok:true}),request:(...args)=>(calls.push(['move',...args]),{ok:true}),proposalActor:()=> 'B'};
let seat={office:'都尉',actor:'M',area:'直隶/1'};
const roleAccess={canRead:(a,d)=>d==='military'&&(seat.office==='兵部尚书'||a===seat.area)};
ledger.mobileArmies=()=>[{...ledger.militaryInfo('帝国'),area:'帝国',mobile:true,kind:'mobile',order:null}];
ledger.recruitPayer=a=>a;ledger.marchPlan=()=>({ok:true,chain:[],money:100,grain:10});ledger.forecast=a=>({troops:ledger.militaryInfo(a).troops});
const ctx={ledger,W,CM,A,BY:{},fmt,esc,roleAccess,roleCurrent:()=>seat,rolePrimary:s=>s.area,r21Tip:(title,text)=>' data-v021-tip-title="'+esc(title)+'" data-v021-tip="'+esc(text)+'"',nameOf:a=>CM[a]?.name||a,heading:(a,b)=>'<h3>'+esc(a)+'</h3><span>'+esc(b)+'</span>',kpi:()=>'',balance:x=>fmt(x),opts:()=>'',badge:esc,console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'ui','remit-v06.js'),'utf8'),ctx);vm.runInContext(fs.readFileSync(path.join(root,'ui','panels-v03.js'),'utf8'),ctx);for(const name of ['flag-v027.js','military-ui-v0273.js'])vm.runInContext(fs.readFileSync(path.join(root,'ui',name),'utf8'),ctx);
const fiscal=ctx.fiscalPanel('直隶');
for(const value of ['田赋','人头税','军饷','工程实付','650','-100','财政告急','实收田赋','上解','合并','折钱田赋及人头税实收率','78%','81%','钱税未征解']) assert(fiscal.includes(value),'fiscal missing '+value);
assert(!ctx.fiscalPanel('直隶/1').includes('data-v06-submit-rates'), 'county may not set upper-level remit');assert(ctx.v06AidPanel('直隶',ledger.fiscal('直隶')).includes('代行准拨'));
const land=ctx.landPanel('直隶/1');
for(const val of ['1,100','10,000','5,000','1.20','7,200','&lt;参考&gt;']) assert(land.includes(val), 'land missing '+val);
vm.runInContext(fs.readFileSync(path.join(root,'ui','council-v07.js'),'utf8'),ctx);
const mil=ctx.militaryPanel('直隶/1');
for(const val of ['3,000','66','82','60','2180','哗变','战争','守军','贪污']) assert(mil.replaceAll(',','').includes(val.replaceAll(',','')),'military missing '+val);
assert(!mil.includes('data-v03-move'), 'garrison must not move');
assert(mil.includes('data-v273-unit="直隶/1"')&&mil.includes('v273-unit-metrics')&&mil.includes('v273-gear'));
assert(ctx.militaryPanel('帝国').includes('非本职军务查阅范围'));
seat={office:'兵部尚书',actor:'B',area:'帝国'};const imperial=ctx.militaryPanel('帝国');assert(imperial.includes('data-v03-move')&&imperial.includes('data-v273-unit="帝国"')&&imperial.includes('机动军'));
assert(imperial.includes('data-v273-fold')&&imperial.includes('兵械')&&imperial.includes('护甲'));
const buttons={};
for(const attr of ['[data-v03-grant]','[data-v03-army]','[data-v03-move]']) buttons[attr]={dataset:{v03Grant:'8',v03Army:'2'}};
const controls={'[data-v03-money-rate]':{value:'20'},'[data-v03-grain-rate]':{value:'25'},'[data-v03-grant-input="8"]':{value:'200'},'[data-v03-destination]':{value:'直隶/2'}};
const fake={querySelectorAll:s=> buttons[s]?[buttons[s]]:[],querySelector:s=>controls[s]||null};
ctx.bindV03Panel(fake,'直隶',fn=>fn());
buttons['[data-v03-grant]'].onclick();
buttons['[data-v03-army]'].onclick();
assert.deepEqual(calls.slice(0,2),[['grant',8,200,'P'],['army','直隶',2,'D']]);
ctx.bindV03Panel(fake,'帝国',fn=>fn());buttons['[data-v03-move]'].onclick();
assert.equal(calls.at(-1)[0],'move');assert.equal(calls.at(-1)[2],'帝国');assert.equal(calls.at(-1)[3].destination,'直隶/2');
console.log('V0.3 fiscal, land, military panels and handlers OK');

if(process.argv[2]) { const html='<html><meta charset="utf-8"><style>'+fs.readFileSync(path.join(root,'ui','governance.css'),'utf8')+fs.readFileSync(path.join(root,'ui','panels-v03.css'),'utf8')+'</style><body style="margin:0;background:#f8f0dc"><div class="gov" style="height:auto;width:100%;max-width:720px;margin:auto"><div class="gov-content" style="padding:16px 20px">'+ctx.fiscalPanel('直隶/1')+ctx.landPanel('直隶/1')+ctx.militaryPanel('帝国')+'</div></div></body></html>';fs.writeFileSync(process.argv[2],html) }
