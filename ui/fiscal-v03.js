/* V0.3 deterministic treasury primitives. Percentages explicitly use fractions at the tax/transfer boundary. */
const FISCAL_RULES=(()=>{
 const clamp=(x,a=0,b=100)=>Math.min(b,Math.max(a,Number.isFinite(x)?x:a));
 const int=x=>Math.floor(Math.max(0,x)+1e-9);
 function assessment({chief,finance,military}) {
  chief=Math.max(0,Number.isFinite(chief)?chief:0);finance=clamp(finance);military=clamp(military);
  return {chief,finance,military,value:Math.round(clamp(.5*chief+.25*finance+.25*military))};
 }
 function taxReceipt(land,policy,grainEfficiency,moneyEfficiency) {
  const levy=[.78,1,1.26][policy]??1,Q=land.cultivated*land.fertility*1.2,
   grainRate=.04*levy,moneyRate=.02*levy,headRate=.15*levy,
   assessedGrain=int(Q*grainRate),assessedCash=int(Q*moneyRate),assessedHead=int(land.population*headRate),
   grain=int(assessedGrain*clamp(grainEfficiency,0,1)),cash=int(assessedCash*clamp(moneyEfficiency,0,1)),head=int(assessedHead*clamp(moneyEfficiency,0,1));
  return {potential:int(Q),grainRate,moneyRate,headRate,assessedGrain,assessedCash,assessedHead,grain,cash,head,money:cash+head,
   grainLost:assessedGrain-grain,moneyLost:assessedCash+assessedHead-cash-head,grainEfficiency:Math.round(grainEfficiency*100),moneyEfficiency:Math.round(moneyEfficiency*100)};
 }
 function eligibleSurplus({income,expense,priorArrears,balance,reserve}) {
  return int(Math.min(Math.max(0,income-expense-priorArrears),Math.max(0,balance-reserve)));
 }
 function rateReceipt(surplus,rate){return int(int(surplus)*clamp(rate,0,.8));}
 function remittance(input) {return rateReceipt(eligibleSurplus(input),input.rate);}
 // Deterministic one-percentage-point weighted water-filling: child rate
 // changes are limited to ±15 points from the current value, always 0–80%.
 // Surplus-poor children contribute nothing; stronger fiscal capacity carries
 // more of the target. The result is a forecast, not a treasury transfer.
 function allocateRates({required,children}) {
  const target=int(required),input=children.map(c=>{
   const cur=Math.round(clamp(c.current,0,.8)*100),surplus=int(c.surplus),weight=clamp(c.weight??1,.5,1.5);
   return {...c,cur,surplus,weight,lo:Math.max(0,cur-15),hi:Math.min(80,cur+15)};
  }).sort((a,b)=>String(a.area).localeCompare(String(b.area),'zh-CN',{numeric:true}));
  const get=(x,base)=>x.surplus?Math.max(x.lo,Math.min(x.hi,Math.round(base*x.weight))):x.lo;
  const amounts=base=>input.map(c=>rateReceipt(c.surplus,get(c,base)/100));
  let low=0,high=160;
  while(low<high){const mid=Math.floor((low+high)/2);if(amounts(mid).reduce((a,b)=>a+b,0)>=target)high=mid;else low=mid+1;}
  const work=input.map(c=>({...c,rate:get(c,low)}));
  let total=work.reduce((n,c)=>n+rateReceipt(c.surplus,c.rate/100),0);
  // Remove unnecessary percentage-point steps without creating a deficit.
  for(const c of [...work].sort((a,b)=>a.weight-b.weight||String(a.area).localeCompare(String(b.area),'zh-CN'))){
   while(c.rate>c.lo){const lost=rateReceipt(c.surplus,c.rate/100)-rateReceipt(c.surplus,(c.rate-1)/100);if(total-lost<target)break;c.rate--;total-=lost;}
  }
  const rows=work.map(c=>({area:c.area,rate:c.rate/100,surplus:c.surplus,expected:rateReceipt(c.surplus,c.rate/100),lower:c.lo/100,upper:c.hi/100,weight:c.weight}));
  return {rows,required:target,eligibleTotal:input.reduce((n,c)=>n+c.surplus,0),expected:total,unfunded:Math.max(0,target-total),overfunded:Math.max(0,total-target)};
 }
 function discipline(b,shortage,mutiny,politicalStress=0) {
  shortage=clamp(shortage,0,1);
  b.crisisYears=shortage>=.25?(b.crisisYears||0)+1:0;
  b.risk=clamp((b.risk||0)+(shortage?Math.max(0,Math.ceil(18*shortage)+(mutiny?8:0)+Math.round(clamp(politicalStress,-4,5))):mutiny?8:-8));
  b.support=clamp((b.support??70)+(shortage?-(5+Math.ceil(10*shortage)):mutiny?-4:4));
  if(b.status==='独立')return b;
  b.status=b.crisisYears>=4&&b.support<35&&b.risk>=75?'独立':b.crisisYears>=3&&b.support<35&&b.risk>=55?'叛乱':b.crisisYears>=2?'地方不稳':shortage?'财政告急':'安定';
  return b;
 }
 return {assessment,taxReceipt,eligibleSurplus,rateReceipt,allocateRates,remittance,discipline};
})();
if(typeof module!=='undefined')module.exports=FISCAL_RULES;
