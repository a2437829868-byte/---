/* V0.29 · Virtual command prestige and political risk.
 * Pure deterministic game simulation. Live troops affect current office authority,
 * never permanent achievements. No treasury, real-world actions, or combat tactics.
 */
(function(root){
'use strict';
const finite=(v,f=0)=>Number.isFinite(v)?v:f;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const validId=x=>typeof x==='string'&&x.length>0;
const validTroops=x=>Number.isSafeInteger(x)&&x>=0;
const compare=(a,b)=>String(a)<String(b)?-1:String(a)>String(b)?1:0;
const UNIT_SCALE=100;
const LIMITS=Object.freeze({powerRatio:.5,ambition:70,loyalty:35,maxChance:.35});
function commanding(rows,actor){
 const groups=new Map(),invalid=new Set();
 for(const r of Array.isArray(rows)?rows:[]){
  if(!r||!validId(r.id)||!validId(r.commander)||!validTroops(r.troops))continue;
  const current={commander:r.commander,troops:r.troops,active:r.active!==false&&!r.mutiny};
  const old=groups.get(r.id);
  // A conflicting duplicate is not evidence of any authority. Count neither.
  if(old&&(old.commander!==current.commander||old.troops!==current.troops||old.active!==current.active))invalid.add(r.id);
  else if(!old)groups.set(r.id,current);
 }
 let troops=0;const units=[];
 if(validId(actor))for(const [id,r] of groups)if(!invalid.has(id)&&r.active&&r.commander===actor&&r.troops>0){troops+=r.troops;units.push(id);}
 units.sort(compare);
 return {troops,bonus:Math.floor(troops/UNIT_SCALE),units};
}
function risk(input={}){
 const power=Math.max(0,finite(input.power)),emperorPower=Math.max(0,finite(input.emperorPower));
 const ambition=Math.max(0,finite(input.ambition)),loyalty=clamp(finite(input.loyalty,100),0,100);
 const ratio=emperorPower>0?power/emperorPower:0;
 const field=input.kind==='field',commandTroops=Math.max(0,finite(input.commandTroops));
 const reasons=[];
 if(!emperorPower||ratio<=LIMITS.powerRatio)reasons.push('权势未超过现任天子的半数');
 if(ambition<LIMITS.ambition)reasons.push('野心尚不足');
 if(loyalty>LIMITS.loyalty)reasons.push('对朝廷仍有忠诚');
 if(field&&!commandTroops)reasons.push('没有实际有效统兵权');
 if(reasons.length)return {eligible:false,chance:0,ratio,reasons};
 const traits=input.traits||{};
 // At barely qualifying conditions risk is uncommon; it rises smoothly
 // with growing authority, ambition and deteriorating court loyalty.
 let chance=.025+Math.max(0,ratio-.5)*.11+Math.max(0,ambition-70)*.0025+Math.max(0,35-loyalty)*.004;
 const traitMultiplier=clamp(1-clamp(finite(traits.loyalty),-30,30)*.025+(traits.bold?.18:0)-(traits.caution?.22:0),.30,1.95);
 chance=clamp(chance*traitMultiplier,.005,LIMITS.maxChance);
 return {eligible:true,chance:Math.round(chance*1000000)/1000000,ratio,reasons:['实权超过天子半数','野心高、朝廷忠诚低','性情修正已计入']};
}
// Stateless reproducible quarterly draws. The caller supplies the scenario seed
// and the actual game tick; replaying the same save makes the same decision.
function roll({seed='dynasty-v029',actor='',area='',tick=0,kind='territorial'}={}){
 const str=JSON.stringify([String(seed),String(actor),String(area),Number.isSafeInteger(tick)?tick:0,String(kind)]);
 let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
 return (h>>>0)/4294967296;
}
function evaluate({tick=0,seed='dynasty-v029',candidates=[]}={}){
 if(!Number.isSafeInteger(tick)||tick<0||!Array.isArray(candidates))return [];
 const pool=[];
 for(const c of candidates){
  if(!c||!validId(c.actor)||!validId(c.area)||c.area==='帝国'&&c.kind!=='field'||c.realm&&c.realm!=='帝国'||c.emperor===true||c.active===false)continue;
  const kind=c.kind==='field'?'field':'territorial',units=Array.isArray(c.units)?[...new Set(c.units.filter(validId))].sort(compare):[];
  if(kind==='field'&&!units.length)continue;
  const r=risk({...c,kind});if(r.eligible)pool.push({...c,kind,units,r});
 }
 // A real territorial office can cause at most one territorial event per
 // jurisdiction. Field commands remain their own faction, not the host land.
 // One person gets one opportunity per quarter, irrespective of concurrent offices.
 pool.sort((a,b)=>(a.kind===b.kind?0:a.kind==='territorial'?-1:1)||finite(b.power)-finite(a.power)||compare(a.actor,b.actor)||compare(a.area,b.area)||compare(a.units.join('|'),b.units.join('|')));
 const actors=new Set(),territories=new Set(),events=[];
 for(const c of pool){
  if(actors.has(c.actor)||c.kind==='territorial'&&territories.has(c.area))continue;
  actors.add(c.actor);if(c.kind==='territorial')territories.add(c.area);
  const n=roll({seed,actor:c.actor,area:c.area,tick,kind:c.kind});
  if(n<c.r.chance)events.push({actor:c.actor,area:c.area,kind:c.kind,units:c.units,chance:c.r.chance,roll:n,tick,ratio:c.r.ratio});
 }
 return events;
}
const COMMAND_PRESTIGE_V029=Object.freeze({unitScale:UNIT_SCALE,limits:LIMITS,commanding,risk,roll,evaluate});
root.COMMAND_PRESTIGE_V029=COMMAND_PRESTIGE_V029;
if(typeof module!=='undefined'&&module.exports)module.exports={COMMAND_PRESTIGE_V029};
})(typeof globalThis!=='undefined'?globalThis:this);
