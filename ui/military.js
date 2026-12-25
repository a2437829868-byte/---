
/* V0.3 fictional military administration. Only the court's 羽林卫 is mobile.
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
 function seat(area){
  if(area===EMPIRE)return seats.court?.find(x=>x.office==='兵部尚书')||seats.court?.find(x=>x.office==='皇帝');
  if(seats.provinces?.[area])return seats.provinces[area].都督||seats.provinces[area].护州中郎将;
  return seats.staff?.[area]?.都尉||seats.posts?.[area];
 }
 function militaryQuality(area){
  const p=officers[seat(area)?.actor],base=clamp(num(p?.admin,50),0,100);
  const dim=k=>clamp(num(p?.dims?.[k],base),0,100);
  // Military judgment and discipline measured from existing character stats.
  return p?.stats?.军事!==undefined?clamp(Math.round(p.stats.军事),0,100):Math.round(.45*dim('意志')+.30*dim('洞察')+.25*dim('思辨'));
 }
 const fullPay=area=>{const p=officers[seat(area)?.actor],q=militaryQuality(area);return Math.round(20+.80*(p?.stats?.廉洁!==undefined?.40*q+.60*clamp(p.stats.廉洁,0,100):q));};
 function makeUnit(area,kind,name,troops,horses,training,location){
  const n=integer(troops)?troops:0,h=integer(horses)?horses:0;
  units[area]={
   area,kind,name,mobile:kind==='mobile',troops:n,horses:h,training,experience:0,
   receivedRate:fullPay(area),fundedRate:100,grainRate:100,receivedPay:0,leakage:0,unpaid:0,
   hasSettlement:false,lowPayYears:0,recoveryYears:0,mutiny:false,location,pending:null
  };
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
  return Math.round(u.troops*skill*experience*pay*grain*(u.mutiny?.15:1));
 }
 function forecast(area,mode=1,adminEfficiency=100,trainingBonus=0){
  if(!has(units,area))return null;const u=units[area];
  const p=seat(area),quality=militaryQuality(area),fullPayRate=fullPay(area);
  // No payment has yet occurred at initial opening. Display expected receipt
  // rather than inventing a historical receipt; hasSettlement distinguishes it.
  const view={...u,receivedRate:u.hasSettlement?u.receivedRate:fullPayRate,
   commander:p?.actor||null,commanderName:officers[p?.actor]?.name||p?.name||'',militaryQuality:quality,
   fullPayRate,adminEfficiency:percent(num(adminEfficiency,100)),trainingBonus:Math.max(0,num(trainingBonus)),
   ...costs(area,mode)};
  view.combat=combat(view);
  view.readiness=Math.round(.55*view.training+.20*view.experience+.15*view.receivedRate+.10*view.grainRate);
  if(view.mutiny)view.readiness=Math.round(view.readiness*.25);
  return view;
 }
 function settle(area,{paid,grainPaid,mode=1,adminEfficiency=100,trainingBonus=0}={}){
  const u=units[area],f=forecast(area,mode,adminEfficiency,trainingBonus);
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
  return {...forecast(area,mode,adminEfficiency,trainingBonus),paid,grainPaid,receivedPay,leakage};
 }
 function authorized(actor){
  return typeof actor==='string'&&seats.court?.some(s=>['皇帝','兵部尚书'].includes(s.office)&&s.actor===actor);
 }
 function validDestination(a){return typeof a==='string'&&has(seats.staff,a)&&has(seats.commanderies,a);}
 function requestMove(destination,actor,route){
  const u=units[EMPIRE];
  if(!authorized(actor))return {ok:false,reason:'仅天子或兵部尚书可调动羽林卫'};
  if(u.mutiny)return {ok:false,reason:'羽林卫哗变，不能执行调令'};
  if(!validDestination(destination)||destination===u.location||u.pending)return {ok:false,reason:'目的地无效或已有调令'};
  if(typeof route==='function'){
   const path=route(u.location,destination);
   if(!Array.isArray(path)||path.length<2)return {ok:false,reason:'道路不通'};
  }
  u.pending=destination;
  return {ok:true,from:u.location,to:destination};
 }
 function cancelMove(actor){
  const u=units[EMPIRE];
  if(!authorized(actor)||!u.pending)return {ok:false,reason:'未获授权或无待行调令'};
  u.pending=null;return {ok:true};
 }
 function advanceMove({route,routeCost,canPay,pay}={}){
  const u=units[EMPIRE],from=u.location,to=u.pending;
  if(!to)return {ok:true,moved:false,reason:'无待行调令',from,to};
  const fail=reason=>({ok:false,moved:false,reason,from,to});
  if(u.mutiny)return fail('羽林卫哗变');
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
 function saveState(){return {version:1,units:copy(units)};}
 function loadState(s){
  if(!s||s.version!==1||!s.units||Object.keys(s.units).length!==Object.keys(units).length)return false;
  for(const [area,old] of Object.entries(units)){
   const u=s.units[area];
   if(!u||u.area!==area||u.kind!==old.kind||u.mobile!==old.mobile||u.name!==old.name
      ||!integer(u.troops)||!integer(u.horses)||u.troops!==old.troops||u.horses!==old.horses
      ||['training','experience','receivedRate','fundedRate','grainRate'].some(k=>!Number.isFinite(u[k])||u[k]<0||u[k]>100)
      ||['receivedPay','leakage','unpaid','lowPayYears','recoveryYears'].some(k=>!integer(u[k]))
      ||typeof u.mutiny!=='boolean'||typeof u.hasSettlement!=='boolean')return false;
   if(area===EMPIRE){
    if(!validDestination(u.location)||u.pending!==null&&(!validDestination(u.pending)||u.pending===u.location))return false;
   } else if(u.location!==old.location||u.pending!==null)return false;
  }
  for(const [area,u] of Object.entries(s.units))for(const k of Object.keys(units[area]))units[area][k]=copy(u[k]);
  return true;
 }
 return {units,militaryQuality,forecast,settle,requestMove,cancelMove,advanceMove,saveState,loadState};
}
if(typeof module!=='undefined')module.exports={makeMilitary};
