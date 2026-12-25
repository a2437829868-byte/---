/* V0.3 deterministic treasury primitives. Percentages explicitly use fractions at the tax/transfer boundary. */
const FISCAL_RULES=(()=>{
 const clamp=(x,a=0,b=100)=>Math.min(b,Math.max(a,Number.isFinite(x)?x:a));
 const int=x=>Math.floor(Math.max(0,x)+1e-9);
 function assessment({chief,finance,military}) {
  chief=clamp(chief);finance=clamp(finance);military=clamp(military);
  return {chief,finance,military,value:Math.round(.5*chief+.25*finance+.25*military)};
 }
 function taxReceipt(land,policy,grainEfficiency,moneyEfficiency) {
  const levy=[.78,1,1.26][policy]??1,Q=land.cultivated*land.fertility*1.2,
   grainRate=.04*levy,moneyRate=.02*levy,headRate=.15*levy,
   assessedGrain=int(Q*grainRate),assessedCash=int(Q*moneyRate),assessedHead=int(land.population*headRate),
   grain=int(assessedGrain*clamp(grainEfficiency,0,1)),cash=int(assessedCash*clamp(moneyEfficiency,0,1)),head=int(assessedHead*clamp(moneyEfficiency,0,1));
  return {potential:int(Q),grainRate,moneyRate,headRate,assessedGrain,assessedCash,assessedHead,grain,cash,head,money:cash+head,
   grainLost:assessedGrain-grain,moneyLost:assessedCash+assessedHead-cash-head,grainEfficiency:Math.round(grainEfficiency*100),moneyEfficiency:Math.round(moneyEfficiency*100)};
 }
 function remittance({income,expense,priorArrears,balance,reserve,rate}) {
  return int(Math.min(Math.max(0,income-expense-priorArrears),Math.max(0,balance-reserve))*clamp(rate,0,.8));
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
 return {assessment,taxReceipt,remittance,discipline};
})();
if(typeof module!=='undefined')module.exports=FISCAL_RULES;
