/* V0.3.1 registered population growth. The treasury owns population state;
 * this pure module calculates the annual rate and whole-person change.
 * Building values must be effective operating benefits, not nominal tiers.
 */
const POPULATION_RULES=(()=>{
 const BASE=.01,MIN=.004,MAX=.02;
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 const effective=x=>typeof x==='number'&&Number.isFinite(x)?Math.max(0,x):0;
 function components(civilQuality,benefits={}){
  const quality=clamp(typeof civilQuality==='number'&&Number.isFinite(civilQuality)?civilQuality:50,0,100);
  benefits=benefits||{};
  const civilBonus=(quality-50)*.00012;
  const buildingBonus=Math.min(.004,(effective(benefits.farm)+effective(benefits.water)+effective(benefits.market))*.00007);
  return {base:BASE,civilBonus,buildingBonus,value:clamp(BASE+civilBonus+buildingBonus,MIN,MAX)};
 }
 function rate(civilQuality,benefits={}){return components(civilQuality,benefits).value;}
 function advance(pop,growthRate){
  if(!Number.isSafeInteger(pop)||pop<0||typeof growthRate!=='number'||!Number.isFinite(growthRate)||growthRate<0||growthRate>MAX)
   throw new RangeError('人口必须为非负整数，年增长率须在0–2%之间');
  const next=Math.min(Number.MAX_SAFE_INTEGER,pop+Math.round(pop*growthRate));
  return {next,delta:next-pop};
 }
 return {BASE,MIN,MAX,components,rate,advance};
})();
if(typeof module!=='undefined')module.exports=POPULATION_RULES;
