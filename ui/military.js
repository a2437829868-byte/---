
/* The imperial guard and new field units are mobile. Garrisons remain at home.
 * Actual campaign/combat does not exist yet: experience never accrues here.
 * Finance owns payments; this module measures how much of the allotted pay
 * actually reaches the soldiers. All resource debits stay in the treasury.
 */
function makeMilitary(seats,officers,opts={}){
 const EMPIRE='帝国', capital=opts.capital||'直隶/1';
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const num=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
 const percent=n=>Math.round(clamp(n,0,100)*100)/100;
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const has=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
 const copy=x=>JSON.parse(JSON.stringify(x));
 const units={};
 const flagSchema=typeof ARMY_FLAGS_V027!=='undefined'?ARMY_FLAGS_V027:typeof require==='function'?require('./flag-v027.js').ARMY_FLAGS_V027:null;
 function seat(area){
  if(area===EMPIRE||area.includes('·募'))return seats.court?.find(x=>x.office==='兵部尚书')||seats.court?.find(x=>x.office==='皇帝');
  if(seats.provinces?.[area])return seats.provinces[area].都督||seats.provinces[area].护州中郎将;
  return seats.staff?.[area]?.都尉||seats.posts?.[area];
 }
 function militaryQuality(area){
  const p=officers[seat(area)?.actor],base=Math.max(0,num(p?.admin,50));
  const dim=k=>Math.max(0,num(p?.dims?.[k],base));
  // Military judgment and discipline measured from existing character stats.
  const gear=typeof EQUIPMENT_V027!=='undefined'&&p?num(EQUIPMENT_V027.modifiers(p).military):0;
  return Math.max(0,Math.round((p?.stats?.军事!==undefined?p.stats.军事+(typeof TRAITS_V018!=='undefined'?TRAITS_V018.modifiers(p).military:0):.45*dim('意志')+.30*dim('洞察')+.25*dim('思辨'))+gear));
 }
 const fullPay=area=>{const p=officers[seat(area)?.actor],q=militaryQuality(area);return Math.round(clamp(20+.80*(p?.stats?.廉洁!==undefined?.40*q+.60*Math.max(0,p.stats.廉洁+(typeof TRAITS_V018!=='undefined'?TRAITS_V018.modifiers(p).integrity:0)):q),0,100));};
 function makeUnit(area,kind,name,troops,horses,training,location){
  const n=integer(troops)?troops:0,h=integer(horses)?horses:0;
  units[area]={
   area,kind,name,mobile:kind!=='garrison',troops:n,horses:h,training,experience:0,
   receivedRate:fullPay(area),fundedRate:100,grainRate:100,receivedPay:0,leakage:0,unpaid:0,
   hasSettlement:false,lowPayYears:0,recoveryYears:0,mutiny:false,location,pending:null
  };
  if(units[area].mobile&&flagSchema)units[area].flag=flagSchema.defaultFlag(area);
 }
 for(const area of Object.keys(seats.provinces||{})){
  const s=seat(area)||{};makeUnit(area,'garrison',area+'守军',s.troops,s.horses,55,area);
 }
 for(const area of Object.keys(seats.staff||{})){
  const s=seat(area)||{};makeUnit(area,'garrison','郡守军',s.troops,s.horses,50,area);
 }
 for(const area of Object.keys(seats.posts||{})){
  const s=seat(area)||{};makeUnit(area,'garrison',area+'守军',s.troops,s.horses,50,area);
 }
 makeUnit(EMPIRE,'mobile','长安羽林卫',opts.imperialTroops??3000,opts.imperialHorses??450,60,capital);

 function costs(area,mode){
  const u=units[area];
  // A garrison's soldiers are entitled to their basic annual salary even if
  // the magistrate suspends drill. Exercise affects extra ration use, not pay.
  const state=!!seats.provinces?.[area];
  const expectedSalary=u.troops*(state?12:16),expectedHorsePay=u.horses*(state?4:9);
  const expectedPay=expectedSalary+expectedHorsePay;
  const expectedGrain=Math.round((u.troops*12+u.horses*(state?16:20))*([1,1,1.10][mode]??1));
  return {expectedPay,expectedGrain,expectedSalary,expectedHorsePay};
 }
 function combat(u){
  const skill=.35+.65*u.training/100,experience=1+.50*u.experience/100;
  const pay=.40+.60*u.receivedRate/100,grain=.40+.60*u.grainRate/100;
  return Math.round(u.troops*skill*experience*pay*grain*(u.mutiny?.15:1)*(1+(u.fortificationBonus||0)/100)*(1+(u.equipmentBonus||0)/100));
 }
 function forecast(area,mode=1,adminEfficiency=100,trainingBonus=0,fortificationBonus=0){
  if(!has(units,area))return null;const u=units[area];
  const p=seat(area),quality=militaryQuality(area),fullPayRate=fullPay(area);
  const gear=typeof opts.equipmentBonus==='function'?opts.equipmentBonus(area,u)||{}:{};
  // No payment has yet occurred at initial opening. Display expected receipt
  // rather than inventing a historical receipt; hasSettlement distinguishes it.
  const view={...u,receivedRate:u.hasSettlement?u.receivedRate:fullPayRate,
   commander:p?.actor||null,commanderName:officers[p?.actor]?.name||p?.name||'',militaryQuality:quality,
   fullPayRate,adminEfficiency:percent(num(adminEfficiency,100)),trainingBonus:Math.max(0,num(trainingBonus)),fortificationBonus:u.kind==='garrison'?clamp(num(fortificationBonus),0,100):0,
   equipmentBonus:clamp(num(gear.combatBonus),0,100),equipmentCoverage:copy(gear.coverage||{}),equipment:copy(Array.isArray(gear.equipment)?gear.equipment:[]),
   ...costs(area,mode)};
  view.combat=combat(view);
  view.readiness=Math.round(.55*view.training+.20*view.experience+.15*view.receivedRate+.10*view.grainRate);
  if(view.mutiny)view.readiness=Math.round(view.readiness*.25);
  return view;
 }
 function settle(area,{paid,grainPaid,mode=1,adminEfficiency=100,trainingBonus=0,fortificationBonus=0}={}){
  const u=units[area],f=forecast(area,mode,adminEfficiency,trainingBonus,fortificationBonus);
  if(!f||!has(units,area))return null;
  if(!integer(paid)||paid>f.expectedPay||!integer(grainPaid)||grainPaid>f.expectedGrain)
   throw new RangeError('军费结算必须为非负整数且不得超出本年实需');
  const receivedPay=Math.floor(paid*f.fullPayRate/100),leakage=paid-receivedPay;
  const receivedRate=f.expectedPay?percent(receivedPay/f.expectedPay*100):100;
  const fundedRate=f.expectedPay?percent(paid/f.expectedPay*100):100;
  const grainRate=f.expectedGrain?percent(grainPaid/f.expectedGrain*100):100;
  const lowPayYears=receivedRate<55?u.lowPayYears+1:0;
  const recoveryYears=receivedRate>=80&&grainRate>=80?u.recoveryYears+1:0;
  const mutiny=(u.mutiny&&recoveryYears<2)||lowPayYears>=2;
  // Routine/intensive drills depend on administrative efficiency, military
  // quality, received pay and grain actually issued. Lack of pay degrades
  // drill discipline; it never grants experience. Mutinous troops cannot drill.
  const commanded=([0,4,10][mode]??4)+(mode===2?f.trainingBonus:0);
  const drill=mutiny?0:commanded*f.adminEfficiency/100*(.5+.5*f.militaryQuality/100)*Math.min(receivedRate,grainRate)/100;
  const deterioration=(mode===0?3:0)+(receivedRate<70?(70-receivedRate)*.10:0)+(grainRate<75?(75-grainRate)*.12:0)+(mutiny?5:0);
  Object.assign(u,{training:percent(u.training+drill-deterioration),receivedPay,leakage,receivedRate,fundedRate,
   grainRate,unpaid:f.expectedPay-paid,hasSettlement:true,lowPayYears,recoveryYears,mutiny});
  // Return actual ledger split, never surplus or fictional receipts.
  return {...forecast(area,mode,adminEfficiency,trainingBonus,fortificationBonus),paid,grainPaid,receivedPay,leakage};
 }
 function authorized(actor){
  return typeof actor==='string'&&seats.court?.some(s=>['皇帝','兵部尚书'].includes(s.office)&&s.actor===actor);
 }
 function canSetFlag(key,actor){return !!flagSchema&&has(units,key)&&units[key].mobile===true&&!units[key].mutiny&&authorized(actor);}
 function setFlag(key,flag,actor){
  if(!canSetFlag(key,actor))return {ok:false,reason:'仅实任统兵官可更定未哗变机动军的军旗',message:'无权更定该军的军旗'};
  if(!flagSchema.valid(flag))return {ok:false,reason:'军旗配式无效',message:'军旗配式无效'};
  units[key].flag=flagSchema.safe(flag,key);return {ok:true,flag:copy(units[key].flag),message:'军旗已更定'};
 }
 function validDestination(a){return typeof a==='string'&&(has(seats.staff,a)||has(seats.provinces,a)||has(seats.posts,a));}
 function requestMove(destination,actor,route,unitKey){
  const u=units[unitKey||EMPIRE];
  if(!u)return {ok:false,reason:'部队不存在'};
  if(!authorized(actor))return {ok:false,reason:'仅天子或兵部尚书可调动机动军'};
  if(u.mutiny)return {ok:false,reason:'该军哗变，不能执行调令'};
  if(!u.mobile)return {ok:false,reason:'守军本体不得调动，须先招募拆建为独立军'};
  if(!validDestination(destination)||destination===u.location||u.pending)return {ok:false,reason:'目的地无效或已有调令'};
  if(typeof route==='function'){
   const path=route(u.location,destination);
   if(!Array.isArray(path)||path.length<2)return {ok:false,reason:'道路不通'};
  }
  u.pending=destination;
  return {ok:true,from:u.location,to:destination};
 }
 function cancelMove(actor,unitKey){
  const u=units[unitKey||EMPIRE];
  if(!u)return {ok:false,reason:'部队不存在'};
  if(!authorized(actor)||!u.pending)return {ok:false,reason:'未获授权或无待行调令'};
  u.pending=null;return {ok:true};
 }
 function advanceMove({unit,route,routeCost,canPay,pay}={}){
  const u=units[unit||EMPIRE],from=u?.location,to=u?.pending;
  if(!u)return {ok:false,moved:false,reason:'部队不存在'};
  if(!to)return {ok:true,moved:false,reason:'无待行调令',from,to};
  const fail=reason=>({ok:false,moved:false,reason,from,to});
  if(u.mutiny)return fail('该军哗变');
  if(typeof route!=='function'||typeof routeCost!=='function'||typeof canPay!=='function'||typeof pay!=='function')return fail('调令接口不完整');
  const path=route(from,to);
  if(!Array.isArray(path)||path.length<2)return fail('道路阻断，调令顺延');
  const distance=routeCost(path);
  if(!Number.isFinite(distance)||distance<0)return fail('路线无效');
  const money=Math.ceil(u.troops*2+distance*10),grain=u.troops*2;
  if(!integer(money)||!integer(grain)||!canPay(money,grain))return fail('国库钱粮不足，调令顺延');
  // Caller performs an atomic debit in the common fiscal ledger. Never modify
  // location if payment failed. Exactly one route per approved order.
  if(pay(money,grain)!==true)return fail('调运拨付未完成，调令顺延');
  u.location=to;u.pending=null;
  return {ok:true,moved:true,from,to,money,grain,path:copy(path)};
 }
 let recruitSeq=0;
 function recruit(area,troops,actor){
  // 守军本体固定；招募产生独立可移动新军（军事系统后续完善）
  if(!authorized(actor))return {ok:false,reason:'仅天子或兵部尚书可招募'};
  const base=units[area];
  if(!base||base.kind!=='garrison')return {ok:false,reason:'仅州郡关渡守军驻地可招募'};
  const n=integer(troops)?troops:0;
  if(n<500||n>20000)return {ok:false,reason:'单次招募须在 500 至 20000 之间'};
  const key=area+'·募'+(++recruitSeq);
  makeUnit(key,'recruit','新募第'+recruitSeq+'军',n,Math.round(n*.15),40,area);
  return {ok:true,key,troops:n,location:area};
 }
 function saveState(){return {version:2,recruitSeq,units:copy(units)};}
 function unitValid(u,base){
  if(!u||!integer(u.troops)||!integer(u.horses)
      ||['training','experience','receivedRate','fundedRate','grainRate'].some(k=>!Number.isFinite(u[k])||u[k]<0||u[k]>100)
      ||['receivedPay','leakage','unpaid','lowPayYears','recoveryYears'].some(k=>!integer(u[k]))
      ||typeof u.mutiny!=='boolean'||typeof u.hasSettlement!=='boolean')return false;
  if(base&&u.kind!==base.kind)return false;
  if(has(u,'flag')&&(!u.mobile||!flagSchema||!flagSchema.valid(u.flag)))return false;
  return true;
 }
 function loadState(s){
  if(!s||![1,2].includes(s.version)||!s.units)return false;
  const baseKeys=new Set(Object.keys(units).filter(k=>units[k].kind!=='recruit'));
  const saved=new Set(Object.keys(s.units)),numbers=new Set();
  let highest=0;
  for(const k of baseKeys)if(!saved.has(k))return false;
  for(const [area,u] of Object.entries(s.units)){
   if(!u)return false;
   const base=baseKeys.has(area)?units[area]:null;
   if(base){
    if(u.area!==area||u.kind!==base.kind||u.mobile!==base.mobile||u.name!==base.name
       ||u.troops!==base.troops||u.horses!==base.horses)return false;
    if(area===EMPIRE){
     if(!validDestination(u.location)||u.pending!==null&&(!validDestination(u.pending)||u.pending===u.location))return false;
    } else if(u.location!==base.location||u.pending!==null)return false;
   }else{
    const [origin,serial,...extra]=area.split('·募'),number=Number(serial);
    if(s.version!==2||extra.length||!baseKeys.has(origin)||origin===EMPIRE||
       !integer(number)||number<1||String(number)!==serial||numbers.has(number)||
       u.area!==area||u.kind!=='recruit'||u.mobile!==true||u.troops<500||u.troops>20000||
       u.horses!==Math.round(u.troops*.15)||!validDestination(u.location)||
       u.pending!==null&&(!validDestination(u.pending)||u.pending===u.location))return false;
    numbers.add(number);highest=Math.max(highest,number);
   }
   if(!unitValid(u,base))return false;
  }
  const fields=['area','kind','name','mobile','troops','horses','training','experience','receivedRate','fundedRate','grainRate','receivedPay','leakage','unpaid','hasSettlement','lowPayYears','recoveryYears','mutiny','location','pending','flag'];
  for(const k of Object.keys(units))if(!saved.has(k))delete units[k];
  for(const [area,u] of Object.entries(s.units)){
   const clean={};for(const f of fields)if(Object.prototype.hasOwnProperty.call(u,f))clean[f]=copy(u[f]);
   if(clean.kind==='recruit')clean.name='新募第'+area.split('·募')[1]+'军';
   // Pre-V0.27 saves have no banner field: choose deterministic original colors.
   if(clean.mobile&&flagSchema&&!has(clean,'flag'))clean.flag=flagSchema.defaultFlag(area);
   units[area]=clean;
  }
  recruitSeq=Math.max(highest,s.version===2&&integer(s.recruitSeq)?s.recruitSeq:0);
  return true;
 }
 return {units,militaryQuality,forecast,settle,requestMove,cancelMove,advanceMove,recruit,canSetFlag,setFlag,saveState,loadState};
}
if(typeof module!=='undefined')module.exports={makeMilitary};
