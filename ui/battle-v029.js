/* V0.29: fictional strategy-game units and abstract dice-based encounter resolution.
 * All numbers are balancing points; not real-world performance or tactical advice.
 * Pure functions only; treasury/military own approvals, inventory and state mutations.
 */
(function(root){
'use strict';
const prior=typeof EQUIPMENT_V027!=='undefined'?EQUIPMENT_V027:typeof require==='function'?require('./equipment-v027.js').EQUIPMENT_V027:null;
const types=Object.freeze(Object.fromEntries([
 ['militia','乡勇',10,10,10,10,1,'valor',{},'基础编制；兼容旧档守军和羽林卫。'],
 ['armored','甲士',13,16,12,9,2,'guard',{armor:1},'消耗已有甲胄库存名额。'],
 ['spear','长戟兵',14,12,11,10,2,'guard',{blades:1},'消耗已配发的长兵库存名额。'],
 ['shield','盾卫',11,18,13,9,2,'guard',{shields:1},'消耗已配发盾卫军具库存名额。'],
 ['bow','弓手',16,10,11,10,3,'wit',{bows:1},'消耗已配发弓弩库存名额。'],
 ['crossbow','弩士',17,12,12,9,3,'wit',{crossbows:1},'消耗已配发弩士军具库存名额。'],
 ['cavalry','骑卒',18,11,13,18,4,'valor',{harness:1,horses:1},'须有现存军马及骑装名额。'],
 ['chariot','车士',17,15,12,12,5,'wit',{chariots:1,horses:1},'抽象高阶编制，须有车士军具和现存军马名额。'],
 ['elite','精锐',20,18,17,12,6,'valor',{elite:1,armor:1},'抽象高阶编制，须有精列兵械及护具库存名额。'],
 ['imperial','虎贲／羽林精锐',21,20,18,13,8,'valor',{imperial:1},'象征禁军仪制的架空精锐编制，须有羽卫精装库存名额。']
].map(([id,name,attack,defense,morale,mobility,maintenance,tag,requires,description])=>[id,Object.freeze({id,name,attack,defense,morale,mobility,maintenance,tag,requires:Object.freeze(requires),description})])));
const terrains=Object.freeze(Object.fromEntries([
 ['plain','平野',.12],['wood','林野',.16],['hill','丘陵',.14],['city','城境',.08],['river','河畔',.10]
].map(([id,name,variance])=>[id,Object.freeze({id,name,variance})])));
const gameGear=Object.freeze({army_blades:'blades',army_bows:'bows',army_armor:'armor',army_harness:'harness',army_elite:'elite',army_fine_armor:'armor',army_fine_harness:'harness',army_shields:'shields',army_crossbows:'crossbows',army_chariots:'chariots',army_imperial:'imperial'});
const requirementLabels=Object.freeze({blades:'长兵',bows:'弓弩',armor:'甲胄',harness:'骑装',elite:'精列兵械',shields:'盾卫军具',crossbows:'弩士军具',chariots:'车士军具',imperial:'羽卫精装',horses:'实有军马'});
const catalog=prior?.catalog||Object.freeze({});
const quality=Object.freeze(Object.fromEntries((prior?.qualities||[]).map(q=>[q.id,q.multiplier])));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),integer=n=>Number.isSafeInteger(n)&&n>=0,finite=(n,d)=>Number.isFinite(n)?n:d;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),pct=(n,d)=>clamp(finite(n,d),0,100),round=n=>Math.round(n*100)/100;
const fail=message=>({ok:false,message}),copy=x=>JSON.parse(JSON.stringify(x));
const capacities=(u)=>({weapon:u.troops,armor:u.troops,mount:u.horses});
const totals=()=>({blades:0,bows:0,armor:0,harness:0,elite:0,shields:0,crossbows:0,chariots:0,imperial:0,horses:0});
function normalizedRows(unit,rows){
 if(!Array.isArray(rows))return fail('装备必须来自已配发库存');
 const groups={weapon:0,armor:0,mount:0},pool=totals(),unique=new Map(),caps=capacities(unit);pool.horses=unit.horses;
 for(const r of rows){
  if(!r||!own(gameGear,r.templateId)||!own(quality,r.quality)||!integer(r.quantity)||r.quantity<1)return fail('存在无效的游戏装备库存');
  const t=catalog[r.templateId],g=gameGear[r.templateId];
  if(!t||t.purpose!=='army'||!own(groups,t.group))return fail('个人装备不能作为军队兵械');
  groups[t.group]+=r.quantity;pool[g]+=r.quantity;
  if(!integer(groups[t.group])||groups[t.group]>caps[t.group]||!integer(pool[g]))return fail('配发库存超出对应单位名额');
  const key=r.templateId+'|'+r.quality,old=unique.get(key)||{templateId:r.templateId,quality:r.quality,quantity:0};
  old.quantity+=r.quantity;unique.set(key,old);
 }
 return {ok:true,availability:pool,rows:[...unique.values()].sort((a,b)=> (a.templateId+'|'+a.quality).localeCompare(b.templateId+'|'+b.quality,'en'))};
}
function requirementsOf(comp){
 const req=totals();
 for(const [id,n] of Object.entries(comp))for(const [key,qty] of Object.entries(types[id].requires))req[key]+=qty*n;
 return req;
}
function formation(unit,composition=null,equipment=[]){
 if(!unit||!integer(unit.troops)||unit.troops>10000000||!integer(unit.horses??0)||unit.horses>10000000)return fail('部队规模无效');
 unit={...unit,horses:unit.horses??0};
 if(composition==null)composition=unit.composition??{militia:unit.troops};
 if(!composition||typeof composition!=='object'||Array.isArray(composition))return fail('兵种编制须为各类型人数');
 let n=0;const comp={};
 for(const [id,value] of Object.entries(composition)){
  if(!own(types,id)||!integer(value))return fail('未知兵种或无效编制人数');
  n+=value;if(value)comp[id]=value;
 }
 if(n!==unit.troops)return fail('兵种编制人数必须等于军队实有兵员');
 const stock=normalizedRows(unit,equipment);if(!stock.ok)return stock;
 const requirements=requirementsOf(comp);
 for(const [key,required] of Object.entries(requirements))if(required>stock.availability[key])return {...fail('现有实配库存不足：'+requirementLabels[key]),requirements,availability:stock.availability,composition:comp};
 return {ok:true,composition:comp,requirements,availability:stock.availability,equipment:stock.rows};
}
function summarize(unit,{composition,equipment=[],commander}={}){
 const f=formation(unit,composition,equipment);if(!f.ok)return f;
 const size=unit.troops;
 const stats={attack:0,defense:0,morale:0,mobility:0,maintenance:0},tags={valor:0,guard:0,wit:0};
 for(const [id,n] of Object.entries(f.composition)){
  const t=types[id];for(const k of Object.keys(stats))stats[k]+=t[k]*n;
  tags[t.tag]+=n;
 }
 const mean={};for(const k of ['attack','defense','morale','mobility'])mean[k]=round(stats[k]/Math.max(1,size));
 const training=pct(unit.training,50),experience=pct(unit.experience,0),morale=pct(unit.morale,70),pay=pct(unit.receivedRate,100),supply=pct(unit.grainRate,100);
 const leadership=pct(typeof commander==='number'?commander:commander?.military??commander?.stats?.军事??unit.militaryQuality,50);
 const averageQuality=f.equipment.reduce((n,r)=>n+(quality[r.quality]-1)*r.quantity,0)/Math.max(1,size);
 const gearBonus=round(clamp(averageQuality*5,0,20));
 const base=mean.attack*.34+mean.defense*.30+mean.morale*.23+mean.mobility*.13;
 // Game numbers only, deliberately gentle effects and capped balance modifiers.
 const rating=round(size*base/10*(.7+.006*training)*(.85+.003*experience)*(.75+.005*morale)*(.80+.004*leadership)*(.7+.0015*(pay+supply))*(1+gearBonus/100)*(unit.mutiny?0.65:1));
 return {...f,troops:size,horses:unit.horses||0,...mean,maintenance:stats.maintenance,rating,training,experience,leadership,moraleState:morale,gearBonus,tags};
}
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,2246822507);h^=h>>>13;return (h>>>0)/4294967296;}
// An arbitrary three-symbol game cycle; not a claim about historic weapons.
function counter(a,b){let n=0;const beat={valor:'wit',wit:'guard',guard:'valor'};
 for(const x of Object.keys(beat))for(const y of Object.keys(beat))n+=(beat[x]===y?1:beat[y]===x?-1:0)*a.tags[x]*b.tags[y];
 return clamp(n/Math.max(1,a.troops*b.troops)*.06,-.06,.06);
}
function survivors(comp,after){
 const before=Object.values(comp).reduce((a,b)=>a+b,0),out={},list=[];
 for(const [id,n] of Object.entries(comp)){
  const exact=before?n*after/before:0;out[id]=Math.floor(exact);list.push({id,left:exact-out[id]});
 }
 list.sort((a,b)=>b.left-a.left||a.id.localeCompare(b.id,'en'));
 let remaining=after-Object.values(out).reduce((a,b)=>a+b,0);
 for(const item of list){if(remaining<=0)break;out[item.id]++;remaining--;}
 return Object.fromEntries(Object.entries(out).filter(([,n])=>n>0));
}
function remainingGear(summary,composition,after,horsesAfter){
 const caps=capacities({troops:after,horses:horsesAfter}),req=requirementsOf(composition),kept={},rows=summary.equipment.map(r=>({...r})),byQuality=rows.slice().sort((a,b)=>quality[b.quality]-quality[a.quality]||a.templateId.localeCompare(b.templateId,'en'));
 const keep=(r,n)=>{if(n<=0)return;const k=r.templateId+'|'+r.quality;kept[k]=(kept[k]||0)+n;r.quantity-=n;caps[catalog[r.templateId].group]-=n;};
 // Allocate required game-formation inventory first so remaining composition is valid.
 for(const r of byQuality){const g=gameGear[r.templateId],n=Math.min(req[g],caps[catalog[r.templateId].group],r.quantity);keep(r,n);req[g]-=n;}
 for(const r of byQuality)keep(r,Math.min(r.quantity,caps[catalog[r.templateId].group]));
 return Object.entries(kept).map(([key,quantity])=>{const [templateId,q]=key.split('|');return {templateId,quality:q,quantity};}).sort((a,b)=>(a.templateId+'|'+a.quality).localeCompare(b.templateId+'|'+b.quality,'en'));
}
function sideResult(summary,rate,experienceGain,score){
 const before=summary.troops,losses=Math.min(before,Math.round(before*rate)),after=before-losses,composition=survivors(summary.composition,after);
 const horsesBefore=summary.horses,horseNeed=requirementsOf(composition).horses,horsesAfter=Math.min(horsesBefore,after,Math.max(horseNeed,Math.round(horsesBefore*after/before)));
 const equipment=remainingGear(summary,composition,after,horsesAfter);
 return {before,after,losses,experienceGain:round(Math.min(experienceGain,100-summary.experience)),experience:round(Math.min(100,summary.experience+experienceGain)),horsesBefore,horsesAfter,composition,equipment,score:round(score),summary:{...summary}};
}
function resolve({attacker,defender,seed='0',terrain='plain'}={}){
 if(!attacker?.unit||!defender?.unit||!own(terrains,terrain)||!['string','number'].includes(typeof seed)||String(seed).length>128)return fail('虚构战斗参数无效');
 const a=summarize(attacker.unit,attacker),b=summarize(defender.unit,defender);
 if(!a.ok||!b.ok)return fail(!a.ok?a.message:b.message);
 if(a.troops===0||b.troops===0)return fail('无实有兵员的单位不能进行游戏战斗');
 const gameKey=String(seed)+'|'+terrain,twist=counter(a,b),variance=terrains[terrain].variance;
 const aScore=a.rating*(1+twist)*(1-variance/2+variance*hash(gameKey+'|a'));
 const bScore=b.rating*(1-twist)*(1-variance/2+variance*hash(gameKey+'|b'));
 const contest=(aScore-bScore)/Math.max(1,aScore+bScore);
 const winner=Math.abs(contest)<.035?'draw':contest>0?'attacker':'defender';
 // Abstract game encounter attrition and XP, not real-world casualty predictions.
 const aRate=clamp(.12-contest*.09+hash(gameKey+'|al')*.04,.03,.25);
 const bRate=clamp(.12+contest*.09+hash(gameKey+'|bl')*.04,.03,.25);
 return {ok:true,winner,seed:String(seed),terrain,terrainName:terrains[terrain].name,terrainVariance:variance,message:winner==='attacker'?'进攻方胜':winner==='defender'?'防守方胜':'双方未分胜负',
  attacker:sideResult(a,aRate,winner==='attacker'?4:winner==='draw'?3:2,aScore),
  defender:sideResult(b,bRate,winner==='defender'?4:winner==='draw'?3:2,bScore)};
}
const BATTLE_V029=Object.freeze({types,terrains,catalog,gameGear,requirementLabels,formation,summarize,resolve,projectSide:sideResult});
root.BATTLE_V029=BATTLE_V029;
if(typeof module!=='undefined')module.exports={BATTLE_V029};
})(typeof window!=='undefined'?window:globalThis);
