
/* The imperial guard and new field units are mobile. Garrisons remain at home.
 * Actual campaign/combat does not exist yet: experience never accrues here.
 * Finance owns payments; this module measures how much of the allotted pay
 * actually reaches the soldiers. All resource debits stay in the treasury.
 */
const ARMY_RULES_V029=Object.freeze({mandateQuarters:8,provinceDraftShare:.30,provinceUnitCap:10000,imperialUnitCap:30000,minUnitSize:500,recruitMoneyEach:20,recruitGrainEach:8,formationMoneyEach:2,formationGrainEach:2,provinceApproval:'兵部',crossApproval:Object.freeze(['兵部','中书令','侍中','尚书令'])});
if(typeof globalThis!=='undefined')globalThis.ARMY_RULES_V029=ARMY_RULES_V029;
function makeMilitary(seats,officers,opts={}){
 const EMPIRE='帝国', capital=opts.capital||'直隶/1',reform=opts.commandReform===true;
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const num=(n,fallback=0)=>Number.isFinite(n)?n:fallback;
 const percent=n=>Math.round(clamp(n,0,100)*100)/100;
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const has=(o,k)=>!!o&&Object.prototype.hasOwnProperty.call(o,k);
 const copy=x=>JSON.parse(JSON.stringify(x));
 const units={};
 const flagSchema=typeof ARMY_FLAGS_V027!=='undefined'?ARMY_FLAGS_V027:typeof require==='function'?require('./flag-v027.js').ARMY_FLAGS_V027:null;
 function seat(area){
  const u=units[area];if(u?.kind==='field'||u?.kind==='recruit'&&u.commander)return {actor:u.commander,name:officers[u.commander]?.name};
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
  if(reform&&units[area].mobile){units[area].ministryMobilizationAllowed=true;units[area].grainCargo=0;}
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
 const baseUnits=copy(units),baseTotals=Object.values(baseUnits).reduce((a,u)=>({troops:a.troops+u.troops,horses:a.horses+u.horses}),{troops:0,horses:0});
 let fieldSeq=0,accounting={recruited:0,recruitedHorses:0,lost:0,lostHorses:0};
 if(reform)units[EMPIRE].owner=EMPIRE,units[EMPIRE].home=capital,units[EMPIRE].status='常备',units[EMPIRE].standing=true;
 function ownerOf(id){const u=units[id];return u?.mobile?(u.owner||EMPIRE):id;}
 function commandActive(id,tick=opts.tick?.()??0){
  const u=units[id];if(!u||u.troops<=0||u.mutiny||u.faction||u.status==='降伏'||u.status==='覆没')return false;
  if(!u.mobile||u.standing||!reform)return true;
  return !!u.mandate&&tick>=u.mandate.startTick&&tick<u.mandate.expiresTick&&(!u.authorizationRealm||!opts.realm||u.authorizationRealm===opts.realm(u.owner));
 }
 function commanderOf(id){return seat(id)?.actor||null;}
 function totaled(){const n=Object.values(units).reduce((a,u)=>({troops:a.troops+u.troops,horses:a.horses+u.horses}),{troops:0,horses:0});return {...n,expectedTroops:baseTotals.troops+accounting.recruited-accounting.lost,expectedHorses:baseTotals.horses+accounting.recruitedHorses-accounting.lostHorses};}
 function conserved(){const t=totaled();return t.troops===t.expectedTroops&&t.horses===t.expectedHorses;}
 function createField(plan,tick){
  if(!reform||!plan||!integer(tick)||!officers[plan.commander]||!integer(plan.recruits)||!integer(plan.recruitHorses)||!Array.isArray(plan.sourceRows)||!validDestination(plan.home)||!(plan.owner===EMPIRE||seats.provinces[plan.owner]))return {ok:false,reason:'编军参数无效'};
  const unique=new Set(),origin=[];let troops=plan.recruits,horses=plan.recruitHorses,training=plan.recruits*40,experience=0;
  for(const src of plan.sourceRows){const u=units[src.unit];if(!u||u.mobile||u.mutiny||unique.has(src.unit)||!integer(src.troops)||!src.troops||src.troops>u.troops||!integer(src.horses)||src.horses>u.horses||src.horses!==Math.floor(u.horses*src.troops/Math.max(1,u.troops)))return {ok:false,reason:'抽调源军或兵员已变化'};
   unique.add(src.unit);troops+=src.troops;horses+=src.horses;training+=src.troops*u.training;experience+=src.troops*u.experience;origin.push({unit:src.unit,troops:src.troops,horses:src.horses,recruited:false});}
  if(plan.recruits){if(!units[plan.recruitArea]||units[plan.recruitArea].mobile)return {ok:false,reason:'新募归建地点无效'};origin.push({unit:plan.recruitArea,troops:plan.recruits,horses:plan.recruitHorses,recruited:true});}
  if(troops!==plan.troops||horses!==plan.horses||troops<ARMY_RULES_V029.minUnitSize||troops>(plan.owner===EMPIRE?ARMY_RULES_V029.imperialUnitCap:ARMY_RULES_V029.provinceUnitCap))return {ok:false,reason:'编军规模无效'};
  const id=plan.owner+'·军'+(++fieldSeq);
  for(const src of plan.sourceRows){const u=units[src.unit];u.troops-=src.troops;u.horses-=src.horses;u.composition={militia:u.troops};}
  makeUnit(id,'field',plan.name,troops,horses,percent(training/troops),plan.home);
  Object.assign(units[id],{owner:plan.owner,home:plan.home,commander:plan.commander,mandate:{startTick:tick,expiresTick:tick+ARMY_RULES_V029.mandateQuarters},origin,experience:percent(experience/troops),status:'奉命',faction:null,authorizationRealm:plan.realm,composition:{militia:troops}});
  accounting.recruited+=plan.recruits;accounting.recruitedHorses+=plan.recruitHorses;
  if(!conserved())throw Error('编军兵员或军马不守恒');
  return {ok:true,key:id,troops,horses};
 }
 function renew(id,actor,tick){const u=units[id];if(!reform||!u?.mobile||u.standing||u.faction||!officers[actor]||!integer(tick)||!u.troops)return false;u.commander=actor;u.mandate={startTick:tick,expiresTick:tick+ARMY_RULES_V029.mandateQuarters};u.authorizationRealm=opts.realm?.(u.owner);u.status='奉命';return true;}
 function expire(tick){if(!reform)return;for(const u of Object.values(units))if(u.mobile&&!u.standing&&!u.faction&&u.troops>0&&u.mandate&&(tick>=u.mandate.expiresTick||u.authorizationRealm&&opts.realm&&u.authorizationRealm!==opts.realm(u.owner))){u.status=tick>=u.mandate.expiresTick?'授权已满':'政权已变，原授权失效';u.pending=null;}}
 function disband(id,targets){
  const u=units[id];if(!reform||!u?.mobile||u.standing||!Array.isArray(targets))return {ok:false,reason:'该军不可归建'};
  let n=0,h=0;const combined={};for(const r of targets){const v=units[r.unit];if(!v||v.mobile||!integer(r.troops)||!integer(r.horses))return {ok:false,reason:'归建辖地无效'};n+=r.troops;h+=r.horses;const x=combined[r.unit]??={troops:0,horses:0};x.troops+=r.troops;x.horses+=r.horses;}
  if(n!==u.troops||h!==u.horses)return {ok:false,reason:'归建兵员或军马不守恒'};
  for(const [key,r] of Object.entries(combined)){const v=units[key],total=v.troops+r.troops;if(total){v.training=percent((v.training*v.troops+u.training*r.troops)/total);v.experience=percent((v.experience*v.troops+u.experience*r.troops)/total);}v.troops=total;v.horses+=r.horses;v.composition={militia:total};}
  delete units[id];if(!conserved())throw Error('归建兵员或军马不守恒');return {ok:true,troops:n,horses:h};
 }
 function apportioned(total,rows,field){const sum=rows.reduce((n,r)=>n+r[field],0);if(!sum)return rows.map(()=>0);let remain=total;const out=rows.map(r=>{const n=Math.min(r[field],Math.floor(total*r[field]/sum));remain-=n;return n;});for(let i=0;remain>0&&i<rows.length;i++){const n=Math.min(remain,rows[i][field]-out[i]);out[i]+=n;remain-=n;}if(remain)throw Error('伤亡归属分摊错误');return out;}
 function applyBattleSide(id,result){
  const u=units[id];if(!reform||!u||!result||u.troops!==result.before||u.horses!==result.horsesBefore||!integer(result.after)||result.after>u.troops||!integer(result.horsesAfter)||result.horsesAfter>u.horses||!Number.isFinite(result.experience)||result.experience<0||result.experience>100)return false;
  accounting.lost+=u.troops-result.after;accounting.lostHorses+=u.horses-result.horsesAfter;
  if(u.origin){const n=apportioned(result.after,u.origin,'troops'),h=apportioned(result.horsesAfter,u.origin,'horses');u.origin=u.origin.map((r,i)=>({...r,troops:n[i],horses:h[i]})).filter(r=>r.troops||r.horses);}
  u.troops=result.after;u.horses=result.horsesAfter;u.experience=result.experience;u.composition=copy(result.composition||{militia:u.troops});if(u.mobile&&!u.troops){u.status='覆没';u.pending=null;u.mandate=null;}
  if(!conserved())throw Error('战报兵员或军马不守恒');return true;
 }
 function markRebel(actor,ids){const out=[];for(const id of ids||[]){const u=units[id];if(u?.mobile&&!u.standing&&u.commander===actor&&commandActive(id)){u.faction='叛军:'+actor;u.status='叛军';u.mandate=null;u.pending=null;out.push(id);}}return out;}
 function moveField(id,destination,royal=false){const u=units[id];if(!reform||!u?.mobile||!validDestination(destination)||!(commandActive(id)||royal&&!u.faction&&!u.mutiny&&u.troops>0))return false;u.location=destination;u.pending=null;if(reform)u.lastMoveTick=opts.tick?.()??0;return true;}
 function setComposition(id,comp){const u=units[id];if(!u||!comp||typeof comp!=='object'||Object.values(comp).some(n=>!integer(n))||Object.values(comp).reduce((n,v)=>n+v,0)!==u.troops)return false;u.composition=copy(comp);return true;}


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
 function canSetFlag(key,actor){const u=units[key];return !!flagSchema&&!!u?.mobile&&!u.mutiny&&(reform&&u.kind==='field'?u.commander===actor&&commandActive(key):authorized(actor));}
 function setFlag(key,flag,actor){
  if(!canSetFlag(key,actor))return {ok:false,reason:'仅实任统兵官可更定未哗变机动军的军旗',message:'无权更定该军的军旗'};
  if(!flagSchema.valid(flag))return {ok:false,reason:'军旗配式无效',message:'军旗配式无效'};
  units[key].flag=flagSchema.safe(flag,key);return {ok:true,flag:copy(units[key].flag),message:'军旗已更定'};
 }
 function validDestination(a){return typeof a==='string'&&(a==='长安'||has(seats.staff,a)||has(seats.provinces,a)||has(seats.posts,a));}
 function requestMove(destination,actor,route,unitKey){
  if(reform&&unitKey&&units[unitKey]?.kind==='field')return {ok:false,reason:'改革后编军须走正式军令'};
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
  if(reform)return {ok:false,reason:'请通过有权成军奏案，不允许旧招募旁路'};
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
 function saveState(){return reform?{version:3,recruitSeq,fieldSeq,accounting:copy(accounting),units:copy(units)}:{version:2,recruitSeq,units:copy(units)};}
 function unitValid(u,base){
  if(!u||!integer(u.troops)||!integer(u.horses)
      ||['training','experience','receivedRate','fundedRate','grainRate'].some(k=>!Number.isFinite(u[k])||u[k]<0||u[k]>100)
      ||['receivedPay','leakage','unpaid','lowPayYears','recoveryYears'].some(k=>!integer(u[k]))
      ||typeof u.mutiny!=='boolean'||typeof u.hasSettlement!=='boolean')return false;
  if(base&&u.kind!==base.kind)return false;
  if(has(u,'flag')&&(!u.mobile||!flagSchema||!flagSchema.valid(u.flag)))return false;
  return true;
 }
 function loadState(s,tick=0){
  if(!s||![1,2,3].includes(s.version)||!s.units||s.version===3&&!reform)return false;
  const modern=s.version===3,baseKeys=new Set(Object.keys(baseUnits)),saved=new Set(Object.keys(s.units)),numbers=new Set(),fieldNumbers=new Set();let highest=0,fieldHighest=0;
  const staged={};
  for(const k of baseKeys)if(!saved.has(k))return false;
  for(const [area,u] of Object.entries(s.units)){
   if(!u)return false;const base=baseKeys.has(area)?baseUnits[area]:null;
   if(base){
    if(u.area!==area||u.kind!==base.kind||u.mobile!==base.mobile||u.name!==base.name||!modern&&(u.troops!==base.troops||u.horses!==base.horses))return false;
    if(area===EMPIRE){if(!validDestination(u.location)||u.pending!==null&&(!validDestination(u.pending)||u.pending===u.location))return false;}
    else if(u.location!==base.location||u.pending!==null)return false;
   }else if(u.kind==='field'){
    if(!modern||!u.mobile||u.area!==area||!officers[u.commander]||!(u.owner===EMPIRE||seats.provinces?.[u.owner])||!validDestination(u.home)||!validDestination(u.location)||u.pending!==null||typeof u.name!=='string'||!u.name.length||u.name.length>24)return false;
    const prefix=u.owner+'·军',serial=area.startsWith(prefix)?Number(area.slice(prefix.length)):0;if(!integer(serial)||serial<1||String(serial)!==area.slice(prefix.length)||fieldNumbers.has(serial))return false;fieldNumbers.add(serial);fieldHighest=Math.max(fieldHighest,serial);
    if(!Array.isArray(u.origin)||u.origin.some(r=>!r||!baseKeys.has(r.unit)||r.unit===EMPIRE||!integer(r.troops)||!integer(r.horses)||typeof r.recruited!=='boolean')||u.origin.reduce((n,r)=>n+r.troops,0)!==u.troops||u.origin.reduce((n,r)=>n+r.horses,0)!==u.horses)return false;
    if(u.mandate!==null&&(!u.mandate||!integer(u.mandate.startTick)||!integer(u.mandate.expiresTick)||u.mandate.expiresTick!==u.mandate.startTick+ARMY_RULES_V029.mandateQuarters||u.mandate.startTick>tick))return false;
    if(u.faction&&u.faction!=='叛军:'+u.commander||u.faction&&u.mandate!==null)return false;
    if(u.troops>(u.owner===EMPIRE?ARMY_RULES_V029.imperialUnitCap:ARMY_RULES_V029.provinceUnitCap))return false;
   }else{
    const [origin,serial,...extra]=area.split('·募'),number=Number(serial);
    if(s.version===1||extra.length||!baseKeys.has(origin)||origin===EMPIRE||!integer(number)||number<1||String(number)!==serial||numbers.has(number)||u.area!==area||u.kind!=='recruit'||u.mobile!==true||!modern&&(u.troops<500||u.troops>20000||u.horses!==Math.round(u.troops*.15))||!validDestination(u.location)||u.pending!==null&&(!validDestination(u.pending)||u.pending===u.location))return false;
    numbers.add(number);highest=Math.max(highest,number);
   }
   if(!unitValid(u,base)||has(u,'lastMoveTick')&&(!integer(u.lastMoveTick)||u.lastMoveTick>tick)||has(u,'grainCargo')&&(!u.mobile||!integer(u.grainCargo))||has(u,'ministryMobilizationAllowed')&&(!u.mobile||typeof u.ministryMobilizationAllowed!=='boolean'))return false;
   if(u.composition!==undefined&&(!u.composition||typeof u.composition!=='object'||Array.isArray(u.composition)||Object.values(u.composition).some(n=>!integer(n))||Object.values(u.composition).reduce((n,v)=>n+v,0)!==u.troops))return false;
   const fields=['area','kind','name','mobile','troops','horses','training','experience','receivedRate','fundedRate','grainRate','receivedPay','leakage','unpaid','hasSettlement','lowPayYears','recoveryYears','mutiny','location','pending','flag','owner','home','standing','commander','mandate','origin','status','faction','composition','authorizationRealm','ministryMobilizationAllowed','grainCargo','lastMoveTick'];
   const clean={};for(const f of fields)if(has(u,f))clean[f]=copy(u[f]);
   if(clean.kind==='recruit'){
    clean.name='新募第'+area.split('·募')[1]+'军';
    if(reform){clean.owner=EMPIRE;clean.home=clean.home||area.split('·募')[0];clean.commander=clean.commander||seats.court?.find(t=>t.office==='兵部尚书')?.actor;clean.origin=clean.origin||[{unit:area.split('·募')[0],troops:clean.troops,horses:clean.horses,recruited:true}];clean.mandate=has(clean,'mandate')?clean.mandate:{startTick:tick,expiresTick:tick+8};clean.status=clean.status||'奉命';}
   }
   if(reform&&area===EMPIRE){clean.owner=EMPIRE;clean.home=capital;clean.standing=true;clean.status='常备';}
   if(clean.mobile&&reform){clean.grainCargo=clean.grainCargo??0;clean.ministryMobilizationAllowed=clean.ministryMobilizationAllowed??true;}
   if(clean.mobile&&flagSchema&&!has(clean,'flag'))clean.flag=flagSchema.defaultFlag(area);
   staged[area]=clean;
  }
  let a={recruited:0,recruitedHorses:0,lost:0,lostHorses:0};
  if(modern){if(!s.accounting||!Object.keys(a).every(k=>integer(s.accounting[k])))return false;a=copy(s.accounting);const total=Object.values(staged).reduce((n,u)=>({troops:n.troops+u.troops,horses:n.horses+u.horses}),{troops:0,horses:0});if(total.troops!==baseTotals.troops+a.recruited-a.lost||total.horses!==baseTotals.horses+a.recruitedHorses-a.lostHorses)return false;}
  else if(reform)for(const u of Object.values(staged).filter(x=>x.kind==='recruit')){a.recruited+=u.troops;a.recruitedHorses+=u.horses;}
  for(const k of Object.keys(units))delete units[k];Object.assign(units,staged);accounting=a;
  recruitSeq=Math.max(highest,s.version>=2&&integer(s.recruitSeq)?s.recruitSeq:0);fieldSeq=Math.max(fieldHighest,modern&&integer(s.fieldSeq)?s.fieldSeq:0);return true;
 }
 return {units,militaryQuality,forecast,settle,requestMove,cancelMove,advanceMove,recruit,canSetFlag,setFlag,saveState,loadState,createField,renew,expire,disband,applyBattleSide,markRebel,moveField,setComposition,ownerOf,commanderOf,commandActive,totaled,conserved};
}
if(typeof module!=='undefined')module.exports={makeMilitary,ARMY_RULES_V029};
