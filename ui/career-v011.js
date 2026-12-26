(function(root){
'use strict';
const clamp=(x,l=0,h=100)=>Math.max(l,Math.min(h,x)), num=(x)=>Number.isFinite(x)?x:null, avg=xs=>xs.length?xs.reduce((s,x)=>s+x,0)/xs.length:null;
const copy=x=>JSON.parse(JSON.stringify(x)), percent=x=>num(x)===null?null:clamp(x);
// A seat is substantive authority; a personal rank is prestige only. Keep the published component values and actual power calculation on the same pure formula.
const order=()=>root.OFFICIAL_ORDER_V012||(typeof module!=='undefined'&&typeof require==='function'?require('./official-order-v012.js').OFFICIAL_ORDER_V012:null);
const commandModel=()=>root.COMMAND_PRESTIGE_V029||(typeof module!=='undefined'&&typeof require==='function'?require('./command-prestige-v029.js').COMMAND_PRESTIGE_V029:null);
const gradeOrder=['正一品','从一品','正二品','从二品','正三品','从三品','正四品','从四品','正五品','从五品','正六品','从六品','正七品','从七品','正八品','从八品','正九品','从九品'];
const gradeIndex=grade=>gradeOrder.indexOf(grade);
// V0.17 substantive authority is deliberately not a disguised grade scale.
// Same-grade seats may command very different parts of the empire.
const substantivePower=Object.freeze({'皇帝':1000,'中书令':180,'侍中':180,'门下侍中':180,'尚书令':180,'吏部尚书':120,'户部尚书':120,'礼部尚书':120,'兵部尚书':120,'刑部尚书':120,'工部尚书':120,'州牧':65,'刺史':52,'州别驾':45,'别驾':45,'都督':45,'太守':25,'都尉':16,'郡丞':14,'关将':7,'渡将':6,'渡尉':6});
const CAREER_POWER_V015={
 office(office,grade,level){return Object.hasOwn(substantivePower,office)?substantivePower[office]:0;},
 rank(grade){const i=gradeIndex(grade);return i<0?0:Math.round((18-i)*.75);},
 // V0.23: preserve existing爵等 ids; each higher dignity contributes more prestige.
 noble(level){const power=[0,15,30,55,85,130,200],n=Number(level);return Number.isInteger(n)&&n>=0&&n<power.length?power[n]:0;},
 // Every distinct occupied substantive seat contributes its full authority.
 combineOffice(bonuses){return (Array.isArray(bonuses)?bonuses:[]).filter(n=>Number.isFinite(n)&&n>0).reduce((sum,n)=>sum+n,0);}
};
function makeCareerV011(o){
 const {seats,officers,relationships,realm,parent,scope,prov,books,plans,orders=[],requests=[],grants=[]}=o;
 let tenure={},records=[],samples=[],legacyCredit={},penalties={},lastYear=0,battlePrestigeRecords=[];
 const battleByActor=new Map(),battleKeys=new Set();
 const battleKey=(actor,eventId)=>JSON.stringify([actor,eventId]);
 function indexBattle(r){battleKeys.add(battleKey(r.actor,r.eventId));battleByActor.set(r.actor,(battleByActor.get(r.actor)||0)+r.points);}
 function rebuildBattleIndex(){battleKeys.clear();battleByActor.clear();for(const r of battlePrestigeRecords)indexBattle(r);}
 function validBattle(r){return !!r&&Object.hasOwn(officers,r.actor)&&typeof r.eventId==='string'&&r.eventId.length>0&&r.eventId.length<=256&&Number.isSafeInteger(r.points)&&r.points>0;}
 // Internal event hook only: a future combat adjudicator may call it once per actor and real battle.
 function recordBattlePrestige(r){if(!validBattle(r)||battleKeys.has(battleKey(r.actor,r.eventId)))return {ok:false,message:'战功事件无效或已记入'};const record={actor:r.actor,eventId:r.eventId,points:r.points};battlePrestigeRecords.push(record);indexBattle(record);return {ok:true,battlePrestige:battleByActor.get(r.actor)};}
 const court=()=>Array.isArray(seats.court)?seats.court:[];
 const imperial=()=>'帝国';
 // Traverse authoritative seat objects on every public query; filter before
 // allocating wrappers. Mutations and seat swaps are visible immediately.
 const list=(actor=null)=>{
  const out=[],seen=new Set();
  function emit(area,office,s){
   if(!s?.actor)return;const key=area+'|'+office;
   if(seen.has(key))return;seen.add(key);
   if(actor===null||s.actor===actor)out.push({area,office,actor:s.actor,rank:s.rank});
  }
  for(const s of court())emit(imperial(),s.office,s);
  for(const [a,v] of Object.entries(seats.provinces||{}))for(const [office,s] of Object.entries(v))emit(a,s?.office||office,s);
  for(const [a,v] of Object.entries(seats.commanderies||{})){
   if(v?.actor)emit(a,v.office||'太守',v);
   else for(const [office,s] of Object.entries(v||{}))emit(a,s?.office||office,s);
  }
  for(const [a,v] of Object.entries(seats.staff||{}))for(const [office,s] of Object.entries(v||{}))emit(a,s?.office||office,s);
  for(const [a,v] of Object.entries(seats.posts||{})){
   if(v?.actor)emit(a,v.office||'关将',v);
   else for(const [office,s] of Object.entries(v||{}))emit(a,s?.office||office,s);
  }
  return out;
 };
 // Appraisers need one seat in a known jurisdiction, not an empire-sized list.
 function seatAt(a,r){
  const match=(s,office)=>s?.actor&&office===r?{area:a,office,actor:s.actor,rank:s.rank}:null;
  if(a===imperial())for(const s of court()){const x=match(s,s.office);if(x)return x;}
  for(const container of [seats.provinces?.[a],seats.commanderies?.[a],seats.staff?.[a],seats.posts?.[a]]){
   if(!container)continue;
   if(container.actor){const x=match(container,container.office||(container===seats.posts?.[a]?'关将':'太守'));if(x)return x;}
   else for(const [office,s] of Object.entries(container)){const x=match(s,s?.office||office);if(x)return x;}
  }
  return null;
 }
 const courtActor=r=>court().find(s=>s.office===r)?.actor;
 const recordsByActor=new Map();
 function indexRecord(r){if(!recordsByActor.has(r.actor))recordsByActor.set(r.actor,[]);recordsByActor.get(r.actor).push(r);}
 function rebuildRecordIndex(){recordsByActor.clear();for(const r of records)indexRecord(r);}
 const actorRecords=id=>recordsByActor.get(id)||[];
 const province=a=>scope(a)==='州'?a:prov(a);
 const central=s=>s.area===imperial()||scope(s.area)==='帝国';
 const same=(a,b)=>realm(a)!=null&&realm(a)===realm(b);
 const uniq=x=>[...new Set(x.filter(Boolean))];
 function appraiser(s){
  if(!s||s.office==='皇帝')return [];
  if(['关将','渡将','渡尉'].includes(s.office))return uniq([courtActor('兵部尚书')]).filter(x=>x!==s.actor);
  if(central(s)){
   if(['中书令','门下侍中','尚书令','侍中','尚书左仆射','尚书右仆射'].includes(s.office))return uniq([courtActor('皇帝')]);
   return uniq(['中书令','侍中','门下侍中','尚书令'].map(courtActor)).filter(x=>x!==s.actor).slice(0,3);
  }
  const a=s.area,p=province(a);let ids=[];
  if(scope(a)==='州')ids=s.office==='州牧'?(parent(a)?[courtActor('吏部尚书')]:[]):[seatAt(a,'州牧')?.actor];
  else if(s.office==='太守')ids=p&&parent(a)===p&&same(a,p)?[seatAt(p,'州牧')?.actor]:[];
  else ids=[seatAt(a,'太守')?.actor];
  return uniq(ids).filter(x=>x!==s.actor);
 }
 const relation=(a,b)=>a&&b&&a!==b?num(relationships?.favor(a,b)):null;
 function networkSeat(s){
  let peers=[],superior=[];
  if(central(s)){peers=court().filter(t=>t.actor!==s.actor).map(t=>t.actor);superior=appraiser(s);}
  else {const p=province(s.area);if(scope(s.area)==='州'){
    if(parent(s.area))peers=court().filter(t=>t.office!=='皇帝').map(t=>t.actor);
    superior=s.office==='州牧'?(parent(s.area)?[courtActor('皇帝')]:[]):[seatAt(s.area,'州牧')?.actor];
   }else{if(p&&same(p,s.area))peers=[seatAt(p,'州牧')?.actor];superior=appraiser(s);}
  }
  const x=avg(uniq(peers).map(a=>relation(a,s.actor)).filter(v=>v!==null)),y=avg(uniq(superior).map(a=>relation(a,s.actor)).filter(v=>v!==null));
  let w=scope(s.area)==='郡'?.75:.6;
  return x===null?(y??50):y===null?x:x*w+y*(1-w);
 }
 function seatBonus(s){return CAREER_POWER_V015.office(s.office);}
 function profileData(id,includeHistory){
  const slots=list(id),all=actorRecords(id),cycles=new Map();let recent=0,legacyYear=0,legacySum=0,legacyCount=0;
  for(const r of all){
   if(r.score===null)continue;
   if(r.legacy){if(r.year>legacyYear){legacyYear=r.year;legacySum=0;legacyCount=0;}if(r.year===legacyYear){legacySum+=r.score;legacyCount++;}continue;}
   let cycle=cycles.get(r.year);if(!cycle){cycle={sum:0,count:0};cycles.set(r.year,cycle);}
   cycle.sum+=r.score;cycle.count++;if(r.year>recent)recent=r.year;
  }
  const latest=cycles.get(recent),performance=latest?latest.sum/latest.count:legacyCount?legacySum/legacyCount:50;
  const years=tenure[id]||0,network=Math.round(avg(slots.map(networkSeat))??50),officeBonus=CAREER_POWER_V015.combineOffice(slots.map(seatBonus)),rankBonus=CAREER_POWER_V015.rank(officers[id]?.officialRank?.grade),titleBonus=CAREER_POWER_V015.noble(officers[id]?.nobleLevel);
  let poorStreak=0;
  for(let y=recent;y>0;y-=3){const a=cycles.get(y);if(!a||a.sum/a.count>=45)break;poorStreak++;}
  let balance=0;for(const x of cycles.values())balance+=(x.sum/x.count-60)*.5;
  const assessmentBalance=(legacyCredit[id]||0)+balance,battlePrestige=battleByActor.get(id)||0,residual=years*4+network*.5+rankBonus+titleBonus+assessmentBalance+battlePrestige;
  const supplied=typeof o.commandUnits==='function'?o.commandUnits():[],rows=Array.isArray(supplied)?supplied:[],command=commandModel()?.commanding(rows,id)||{troops:0,bonus:0,units:[]};
  const commandBonus=command.bonus,commandTroops=command.troops,commandUnits=command.units;
  const personalPower=Math.max(0,Math.round(residual)),value=Math.max(0,Math.round(residual+officeBonus+commandBonus));
  if(!includeHistory)return {power:value,personalPower,tenureYears:years,network,performance,officeBonus,rankBonus,titleBonus,assessmentBalance,battlePrestige,commandBonus,commandTroops,commandUnits,poorStreak};
  const impeachments=Object.values(penalties[id]||{}).sort((a,b)=>a.year-b.year);
  const detailById=new Map(),commandIds=new Set(commandUnits);for(const u of rows)if(u&&commandIds.has(u.id)&&!detailById.has(u.id))detailById.set(u.id,{id:u.id,area:u.area,owner:u.owner||u.area,troops:u.troops,mobile:!!u.mobile});
  const commandUnitDetails=commandUnits.map(id=>detailById.get(id)).filter(Boolean);
  return {actor:id,power:value,personalPower,tenureYears:years,network,performance,officeBonus,rankBonus,titleBonus,assessmentBalance,battlePrestige,commandBonus,commandTroops,commandUnits,commandUnitDetails,poorStreak,impeachmentPenalty:impeachments.reduce((n,x)=>n+x.points,0),impeachments:copy(impeachments),records:copy(all)};
 }
 const profile=id=>profileData(id,true),power=id=>profileData(id,false).power;
 const archived=(a,y,ctx)=>{const v=ctx.archives?.[a];return Array.isArray(v)?v.find(r=>r.year===y):v?.year===y?v:null;};
 const metric=(out,name,value,weight,detail)=>{out.push({name,value:num(value)===null?null:Math.round(clamp(value)),weight,detail});};
 function remittance(a,y,ctx,out){
  if(!parent(a))return;
  const rec=archived(a,y,ctx);
  for(const r of ['money','grain']){
   const expected=typeof ctx.expectedRemit==='function'?ctx.expectedRemit(a,y,r):ctx.expectedRemit?.[a]?.[r];
   const expense=rec?.[r]?.expense;const actual=expense&&typeof expense==='object'?(expense['上解上级']??0):null;
   let label=r==='money'?'钱':'粮';
   // Zero lawful obligation is absence of a remittance-performance sample, rather than automatic success/failure.
   metric(out,label+'上解完成率',num(expected)!==null&&expected>0&&num(actual)!==null?actual/expected*100:null,1,
    (actual===null?'未有账册':'实解 '+actual)+' / '+(num(expected)!==null?'依法预计 '+expected:'未得预计'));
  }
 }
 function buildEvidence(s,y,ctx,out,areas){
  const owner=x=>x.actor??requests.find(r=>r.id===x.id)?.actor;
  const completed=orders.filter(x=>areas.includes(x.area)&&x.status==='已完成'&&x.activationYear===y+1&&owner(x)===s.actor);
  const earned=completed.length?Math.min(100,65+completed.length*10):null;
  metric(out,'工程完工',earned,1,completed.length+' 项可归属完工，未完工程不虚构功绩');
 }
 function evaluate(s,y,ctx){
  const a=s.area,out=[],rec=archived(a,y,ctx),f=ctx.forecasts?.[a],b=books[a],r=s.office;
  const children=Object.keys(books).filter(k=>parent(k)===a),local=scope(a)==='州'||scope(a)==='郡';
  if(['州牧','太守','皇帝'].includes(r)){
   remittance(a,y,ctx,out);
   metric(out,'钱粮保障',rec&&f?avg(['money','grain'].map(k=>{const d=k==='money'?f.essentialCash:f.essentialGrain;return num(d)!==null&&d>0&&num(rec[k]?.unpaid)!==null?clamp(100*(1-rec[k].unpaid/d)):null;}).filter(v=>v!==null)):null,2,'本年基本经费实际欠付');
   metric(out,'财政健康',rec?num(b?.financeHealth):null,2,'结算后财政健康');
  } else if(['州别驾','别驾','郡丞'].includes(r)){
   const samples=(['州别驾','别驾'].includes(r)?children:[a]).map(k=>archived(k,y,ctx)?.tax).filter(Boolean);
   metric(out,'实际征收效率',avg(samples.flatMap(t=>[percent(t.moneyEfficiency),percent(t.grainEfficiency)].filter(x=>x!==null))),3,'实物税与折钱税实际入账比率；州官取直属郡均值');
   buildEvidence(s,y,ctx,out,[a,...children]);
  } else if(['都督','都尉','关将','渡将','渡尉'].includes(r)){
   const after=ctx.afterMilitary?.[a],before=ctx.beforeMilitary?.[a];
   metric(out,'实际发饷率',percent(after?.receivedRate??after?.fullPayRate),3,'结算实际收到军饷');
   metric(out,'实际军粮保障',percent(after?.grainRate),2,'结算实际收到军粮');
   const d=num(after?.training)!==null&&num(before?.training)!==null?percent(after.training)-percent(before.training):null;
   metric(out,'年度操练增量',d!==null?clamp(50+d*4):null,2,d!==null?'前后操练变化 '+d.toFixed(1)+' 个百分点':'缺少前后操练快照');
   if(after?.mutiny)metric(out,'军队哗变',0,3,'年度军事结算发生哗变');
  } else if(r==='刺史'){
   const target=plans[a]?.audit;const rr=target&&archived(target,y,ctx)?.tax,prev=target&&archived(target,y-1,ctx)?.tax;
   const improvement=rr&&prev&&num(rr.moneyEfficiency)!==null&&num(prev.moneyEfficiency)!==null?percent(rr.moneyEfficiency)-percent(prev.moneyEfficiency):null;
   metric(out,'监察实际效益',improvement!==null?clamp(50+improvement*4):num(f?.savings)!==null&&f.savings>0?clamp(50+f.savings/100):null,3,improvement!==null?'同辖审计年度效率变动 '+improvement.toFixed(1)+' 个百分点':f?.savings>0?'州府账面核减预算 '+f.savings:'无可比审计结果');
  }else{
   const audited=requests.flatMap(q=>(q.reviews||[]).filter(v=>v.actor===s.actor&&(v.agency===r||v.agency===r.replace(/尚书$|侍郎$/,''))&&v.year===y).map(v=>({q,v})));
   const terminal=audited.filter(({q})=>['已完成','待生效','驳回','否决','撤销','逾期'].includes(q.status));
   const timely=terminal.filter(({q})=>!['逾期','撤销'].includes(q.status));
   metric(out,'本职有效案牍',terminal.length?100*timely.length/terminal.length:null,3,timely.length+'/'+terminal.length+' 件形成有效处理结果');
  }
  const valid=out.filter(x=>x.value!==null);const recommended=valid.length?Math.round(valid.reduce((n,x)=>n+x.value*x.weight,0)/valid.reduce((n,x)=>n+x.weight,0)):null;
  const contribution=['州牧','太守'].includes(r)&&parent(a)&&rec?Object.fromEntries(['money','grain'].map(k=>[k,rec[k]?.expense&&typeof rec[k].expense==='object'?num(rec[k].expense['上解上级']??0):null])):null;
  return {metrics:out,recommended,local,contribution};
 }
 // Peer groups are determined by the existing legal appraiser relationship and
 // office AND jurisdiction, not by a national sort of unrelated offices.
 function groupOf(r,reviewer){
  const local=scope(r.area),canonical=r.office==='别驾'?'州别驾':r.office;
  const jurisdiction=local==='州'?(canonical==='州牧'?(parent(r.area)||r.area):r.area):local==='郡'?(canonical==='太守'?(parent(r.area)||r.area):r.area):imperial();
  return [reviewer,canonical,jurisdiction].join('|');
 }
 function trait(p,name){const api=root.TRAITS_V018;return !!(api?.has?.(p,name)||p?.development?.personality?.includes(name));}
 function reviewerMethod(actor,favor){
  const p=officers[actor]||{};
  if(favor!==null&&trait(p,'徇私'))return '徇私倾向';
  if(trait(p,'忠信')||trait(p,'廉正'))return '忠信据实';
  if(favor!==null&&(trait(p,'贪求')||trait(p,'逐势')))return '徇私倾向';
  return root.TRAITS_V018?'据实考评':'据案核定';
 }
 // Competition rank for display; mean-percentile rank for tie-neutral scoring.
 function place(values,index){
  const x=values[index],n=values.length;if(n<2)return {rank:null,percentile:null};
  const greater=values.filter(y=>y>x).length,equal=values.filter(y=>y===x).length;
  return {rank:greater+1,percentile:100*(n-(greater+(equal+1)/2))/(n-1)};
 }
 const grade=x=>x===null?'资料不足':x>=85?'优等':x>=70?'上等':x>=55?'中等':'下等';
 function rankReviewers(created,playerActor){
  const groups=new Map();
  for(const r of created)for(const v of r.reviewers){
   const key=groupOf(r,v.actor);Object.assign(v,{cohortKey:key,objectiveRank:null,reviewerRank:null,cohortSize:0,grade:'资料不足',evidenceScore:r.evidenceScore,objectiveScore:null,suggested:null,favor:relation(v.actor,r.actor),method:'资料不足'});
   if(r.evidenceScore===null)continue;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push({r,v});
  }
  for(const group of groups.values()){
   const n=group.length;
   const objective=group.map(({r},i)=>{
    // Actual cash and grain contributions are an additional comparison only
    // when every member has real, complete same-period remittance data.
    const indexes=['money','grain'].map(k=>{
     const values=group.map(({r})=>r.contribution?.[k]);
     return n>1&&values.every(Number.isFinite)?place(values,i).percentile:null;
    }).filter(x=>x!==null);
    return Math.round(indexes.length?r.evidenceScore*.8+avg(indexes)*.2:r.evidenceScore);
   });
   const methods=group.map(({v})=>reviewerMethod(v.actor,v.favor));
   const subjective=group.map(({v},i)=>methods[i]==='徇私倾向'&&v.favor!==null?Math.round(objective[i]*.25+v.favor*.75):objective[i]);
   for(let i=0;i<n;i++){
    const {r,v}=group[i],op=place(objective,i),rp=place(subjective,i),method=methods[i];
    let suggested=r.evidenceScore;
    if(n>1){
     if(method==='徇私倾向'&&v.favor!==null)suggested=Math.round(r.evidenceScore*.25+v.favor*.55+rp.percentile*.2);
     else if(method==='忠信据实')suggested=Math.round(r.evidenceScore*.85+op.percentile*.15);
     else if(method==='据实考评')suggested=Math.round(r.evidenceScore*.9+op.percentile*.1);
    } // singleton always uses actual evidence, never invented peer ranking
    suggested=clamp(suggested);
    Object.assign(v,{cohortSize:n,objectiveRank:op.rank,reviewerRank:rp.rank,grade:grade(suggested),objectiveScore:objective[i],suggested,method:n<2?'单人据案':method});
    if(v.actor!==playerActor){v.score=suggested;v.source=n<2?'据案核定':method+'核定';}
   }
  }
  for(const r of created){r.recommended=r.evidenceScore===null?null:Math.round(avg(r.reviewers.map(v=>v.suggested).filter(x=>x!==null))??r.evidenceScore);finalize(r);}
 }
 function finalize(r){
  if(r.recommended===null){r.rawScore=null;r.score=null;r.grade='资料不足';r.status='资料不足';return;}
  if(r.reviewers.some(x=>x.score===null)){r.rawScore=null;r.score=null;r.grade='待考定';r.status='待考定';return;}
  r.rawScore=r.reviewers.length?Math.round(avg(r.reviewers.map(x=>x.score))):null;
  // Every office record of the same person/period carries the same deduction;
  // the personal assessment is the average of office grades, not their sum.
  // Consequently one penalty reduces the cycle's averaged grade once, never once per seat.
  r.score=r.rawScore===null?null:clamp(r.rawScore-(r.impeachmentPenalty||0));r.grade=r.score===null?'无在任考定机关':grade(r.score);r.status=r.score===null?'无在任考定机关':'已考定';
 }
 function assessAnnual(year,ctx={}){
  if(!Number.isInteger(year)||year<=lastYear)return [];
  const slots=list(),created=[];
  if(typeof ctx.impeachmentPenalty==='function')for(const id of Object.keys(officers)){const raw=ctx.impeachmentPenalty(id,year),points=typeof raw==='object'&&raw?raw.points:raw;if(Number.isFinite(points)&&points>0){penalties[id]??={};penalties[id][year]={year,points:Math.min(20,Math.round(points)),detail:typeof raw==='object'&&raw?String(raw.detail||'弹劾成立，核准扣分'):'弹劾成立，核准扣分'};}}
  for(const id of uniq(slots.map(s=>s.actor)).filter(id=>!ctx.tenureActors||ctx.tenureActors.includes(id)))tenure[id]=(tenure[id]||0)+1;
  for(const s of slots){
   if(s.office==='皇帝')continue;
   const ev=ctx.eligibleSeats&&!ctx.eligibleSeats.includes([s.area,s.office,s.actor].join('|'))?{recommended:null,metrics:[{name:'在任完整年度',value:null,weight:0,detail:'本年转任或旧档缺少在任起点，不以他人实绩考定。'}]}:evaluate(s,year,ctx);
   samples.push({year,area:s.area,office:s.office,actor:s.actor,recommended:ev.recommended,metrics:ev.metrics,contribution:ev.contribution||null});
  }
  lastYear=year;
  if(year%3!==0)return [];
  for(const r of records)if(r.status==='待考定'){for(const v of r.reviewers)if(v.score===null){v.score=v.suggested??r.recommended;v.source='届期按案核定';}finalize(r);}
  const start=year-2;
  for(const s of slots){
   if(s.office==='皇帝')continue;
   const hist=samples.filter(x=>x.year>=start&&x.year<=year&&x.area===s.area&&x.office===s.office&&x.actor===s.actor);
   const valid=hist.filter(x=>x.recommended!==null);
   const names=[...new Set(hist.flatMap(x=>x.metrics.map(m=>m.name)))];
   const metrics=names.map(name=>{
    const entries=hist.flatMap(x=>x.metrics.filter(m=>m.name===name).map(m=>({year:x.year,...m})));
    const value=avg(entries.filter(m=>m.value!==null).map(m=>m.value));
    return {name,value:value===null?null:Math.round(value),weight:entries[0]?.weight||0,detail:entries.map(m=>m.year+'年：'+m.detail).join('；')};
   });
   const complete=hist.length===3&&new Set(hist.map(x=>x.year)).size===3;
   const recommended=complete&&valid.length===3?Math.round(avg(valid.map(x=>x.recommended))):null;
   if(recommended===null)metrics.push({name:'考期资料完整度',value:null,weight:0,detail:'三年中有 '+valid.length+' 年可据；不以缺失资料定功过'});
   const reviewers=appraiser(s).map(actor=>({actor,score:null,source:ctx.playerActor===actor?'待核定':'待排行'}));
   const contribution=Object.fromEntries(['money','grain'].map(k=>[k,complete&&hist.every(x=>Number.isFinite(x.contribution?.[k]))?hist.reduce((n,x)=>n+x.contribution[k],0):null]));
   const deductions=Object.values(penalties[s.actor]||{}).filter(x=>x.year>=start&&x.year<=year);
   const impeachmentPenalty=deductions.reduce((n,x)=>n+x.points,0);
   if(impeachmentPenalty)metrics.push({name:'本期弹劾扣分',value:null,weight:0,detail:deductions.map(x=>x.year+'年：'+x.detail+'（扣'+x.points+'分）').join('；')+'；个人本期核定分统一扣除 '+impeachmentPenalty+' 分，兼职不重复累加'});
   const r={id:[year,s.area,s.office,s.actor].join('|'),year,periodStart:start,periodEnd:year,sampleYears:valid.map(x=>x.year),area:s.area,office:s.office,actor:s.actor,evidenceScore:recommended,recommended,score:null,status:'',reviewers,metrics,contribution,impeachmentPenalty};
   records.push(r);indexRecord(r);created.push(r);
  }
  rankReviewers(created,ctx.playerActor);samples=[];return copy(created);
 }
 function reviewAssessment(id,score,actor){
  const r=records.find(x=>x.id===id),v=r?.reviewers.find(x=>x.actor===actor);
  if(!r||r.status!=='待考定'||!v||v.score!==null)return {ok:false,message:'无待核定的本人考成'};
  if(!Number.isInteger(score)||Math.abs(score-(v.suggested??r.recommended))>10||score<0||score>100)return {ok:false,message:'核定分须在拟定分上下十分以内'};
  const live=seatAt(r.area,r.office);if(!live||!appraiser(live).includes(actor)||live.actor!==r.actor)return {ok:false,message:'原任与现任考定职权不符'};
  v.score=score;v.source='亲自核定';finalize(r);return {ok:true,message:'考成核定已记入',record:copy(r)};
 }
 function canImpeach(area,role,actor){
  const p=province(area),ins=seatAt(p,'刺史'),s=seatAt(area,role);
  if(!s||!ins||ins.actor!==actor||s.actor===actor||!same(p,area)||!['州牧','太守','州别驾','别驾','都督','郡丞','都尉'].includes(role))return {ok:false,reason:'不在刺史可监察职权内'};
  const rs=actorRecords(s.actor).filter(r=>r.area===area&&r.office===role&&r.score!==null&&!r.legacy).sort((a,b)=>b.year-a.year);
  const extreme=role==='州牧',limit=extreme?25:45,required=extreme?3:2;
  let streak=0;for(let i=0;i<rs.length;i++){if(rs[i].year!==Math.floor(lastYear/3)*3-i*3||rs[i].score>=limit)break;streak++;}
  const pwr=profileData(s.actor,false),threshold=extreme?15:32,eligible=streak>=required&&pwr.personalPower<=threshold;
  return {ok:eligible,reason:eligible?'连续失职且个人权势降至弹劾门槛':'尚未达到连续失职和个人权势门槛',streak,power:pwr.power,personalPower:pwr.personalPower,threshold};
 }
 function rotationEligible(area,office,year=lastYear){return Number.isInteger(year)&&year>0&&year%6===0&&office!=='皇帝'&&!!seatAt(area,office)?.actor;}
 function rotationScore(actor){return profileData(actor,false).personalPower;}
 function save(){return copy({version:4,lastYear,tenure,records,samples,legacyCredit,penalties,battlePrestigeRecords});}
 function load(data){if(data==null){tenure={};records=[];samples=[];legacyCredit={};penalties={};battlePrestigeRecords=[];lastYear=0;rebuildRecordIndex();rebuildBattleIndex();return true;}if(![1,2,3,4].includes(data.version)||!Number.isInteger(data.lastYear)||data.lastYear<0||!Array.isArray(data.records)||!data.tenure||typeof data.tenure!=='object')return false;
  if(Object.values(data.tenure).some(x=>!Number.isInteger(x)||x<0)||data.records.some(r=>!r||!Number.isInteger(r.year)||typeof r.id!=='string'||!Array.isArray(r.metrics)||!Array.isArray(r.reviewers)||!(r.score===null||(Number.isInteger(r.score)&&r.score>=0&&r.score<=100))))return false;
  if(data.version>=2&&(!Array.isArray(data.samples)||!data.legacyCredit||Object.values(data.legacyCredit).some(v=>!Number.isFinite(v))||data.samples.some(s=>!s||!Number.isInteger(s.year)||!Array.isArray(s.metrics))))return false;
  if(data.version>=3&&(!data.penalties||Object.values(data.penalties).some(row=>!row||Object.values(row).some(x=>!x||!Number.isInteger(x.year)||x.year<1||x.year>data.lastYear||!Number.isInteger(x.points)||x.points<1||x.points>20||typeof x.detail!=='string'))))return false;
  if(data.version===4&&(!Array.isArray(data.battlePrestigeRecords)||data.battlePrestigeRecords.some(r=>!validBattle(r))||new Set(data.battlePrestigeRecords.map(r=>battleKey(r.actor,r.eventId))).size!==data.battlePrestigeRecords.length))return false;
  battlePrestigeRecords=data.version===4?copy(data.battlePrestigeRecords):[];rebuildBattleIndex();
  ({tenure,records,lastYear}=copy(data));samples=copy(data.samples||[]);legacyCredit=copy(data.legacyCredit||{});penalties=copy(data.penalties||{});rebuildRecordIndex();
  if(data.version===1){for(const r of records){r.legacy=true;if(r.status==='待考定'){for(const v of r.reviewers)if(v.score===null){v.score=r.recommended;v.source='旧制按案核定';}finalize(r);}}
   for(const id of uniq(records.map(r=>r.actor))){const rows=records.filter(r=>r.actor===id&&r.score!==null);const y=rows.length?Math.max(...rows.map(r=>r.year)):0;const prior=avg(rows.filter(r=>r.year===y).map(r=>r.score));if(prior!==null)legacyCredit[id]=(prior-60)*.5;}
  }
  return true;}
 return {power,profile,appraiser,assessAnnual,reviewAssessment,canImpeach,rotationEligible,rotationScore,recordBattlePrestige,save,load};
}
root.makeCareerV011=makeCareerV011;root.CAREER_POWER_V015=CAREER_POWER_V015;if(typeof module!=='undefined')module.exports={makeCareerV011,CAREER_POWER_V015};
})(typeof globalThis==='undefined'?this:globalThis);