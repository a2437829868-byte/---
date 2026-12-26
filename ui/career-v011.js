(function(root){
'use strict';
const clamp=(x,l=0,h=100)=>Math.max(l,Math.min(h,x)), num=(x)=>Number.isFinite(x)?x:null, avg=xs=>xs.length?xs.reduce((s,x)=>s+x,0)/xs.length:null;
const copy=x=>JSON.parse(JSON.stringify(x)), percent=x=>num(x)===null?null:clamp(x);
// A seat is substantive authority; a personal rank is prestige only. Keep the published component values and actual power calculation on the same pure formula.
const order=()=>root.OFFICIAL_ORDER_V012||(typeof module!=='undefined'&&typeof require==='function'?require('./official-order-v012.js').OFFICIAL_ORDER_V012:null);
const gradeOrder=['正一品','从一品','正二品','从二品','正三品','从三品','正四品','从四品','正五品','从五品','正六品','从六品','正七品','从七品','正八品','从八品','正九品','从九品'];
const gradeIndex=grade=>gradeOrder.indexOf(grade);
// V0.17 substantive authority is deliberately not a disguised grade scale.
// Same-grade seats may command very different parts of the empire.
const substantivePower=Object.freeze({'皇帝':300,'中书令':180,'侍中':180,'门下侍中':180,'尚书令':180,'吏部尚书':120,'户部尚书':120,'礼部尚书':120,'兵部尚书':120,'刑部尚书':120,'工部尚书':120,'州牧':65,'刺史':52,'州别驾':45,'别驾':45,'都督':45,'太守':25,'都尉':16,'郡丞':14,'关将':7,'渡将':6,'渡尉':6});
const CAREER_POWER_V015={
 office(office,grade,level){return Object.hasOwn(substantivePower,office)?substantivePower[office]:0;},
 rank(grade){const i=gradeIndex(grade);return i<0?0:Math.round((18-i)*.75);},
 noble(level){return clamp(Math.floor(Number(level)||0),0,5)*4;},
 // Every distinct occupied substantive seat contributes its full authority.
 combineOffice(bonuses){return (Array.isArray(bonuses)?bonuses:[]).filter(n=>Number.isFinite(n)&&n>0).reduce((sum,n)=>sum+n,0);}
};
function makeCareerV011(o){
 const {seats,officers,relationships,realm,parent,scope,prov,books,plans,orders=[],requests=[],grants=[]}=o;
 let tenure={},records=[],samples=[],legacyCredit={},lastYear=0;
 const court=()=>Array.isArray(seats.court)?seats.court:[];
 const imperial=()=>'帝国';
 const list=()=>{
  const out=court().map(s=>({area:imperial(),office:s.office,actor:s.actor,rank:s.rank}));
  for(const [a,v] of Object.entries(seats.provinces||{}))for(const [office,s] of Object.entries(v))if(s?.actor)out.push({area:a,office:s.office||office,actor:s.actor,rank:s.rank});
  for(const [a,v] of Object.entries(seats.commanderies||{})){
   if(v?.actor)out.push({area:a,office:v.office||'太守',actor:v.actor,rank:v.rank});
   else for(const [office,s] of Object.entries(v||{}))if(s?.actor)out.push({area:a,office:s.office||office,actor:s.actor,rank:s.rank});
  }
  for(const [a,v] of Object.entries(seats.staff||{}))for(const [office,s] of Object.entries(v||{}))if(s?.actor)out.push({area:a,office:s.office||office,actor:s.actor,rank:s.rank});
  for(const [a,v] of Object.entries(seats.posts||{})){
   if(v?.actor)out.push({area:a,office:v.office||'关将',actor:v.actor,rank:v.rank});
   else for(const [office,s] of Object.entries(v||{}))if(s?.actor)out.push({area:a,office:s.office||office,actor:s.actor,rank:s.rank});
  }
  const seen=new Set();return out.filter(s=>s.actor&&!seen.has(s.area+'|'+s.office)&&(seen.add(s.area+'|'+s.office),true));
 };
 const seatAt=(a,r)=>list().find(s=>s.area===a&&s.office===r), courtActor=r=>court().find(s=>s.office===r)?.actor;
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
 function seatBonus(s){return CAREER_POWER_V015.office(s.office,order()?.gradeOf(s.office)??s.rank,scope(s.area));}
 function profile(id){
  const slots=list().filter(s=>s.actor===id),all=records.filter(r=>r.actor===id),finals=all.filter(r=>r.score!==null&&!r.legacy);
  const recent=finals.length?Math.max(...finals.map(r=>r.year)):0;
  const previous=all.filter(r=>r.legacy&&r.score!==null);const legacyYear=previous.length?Math.max(...previous.map(r=>r.year)):0;
  const performance=avg(finals.filter(r=>r.year===recent).map(r=>r.score))??avg(previous.filter(r=>r.year===legacyYear).map(r=>r.score))??50;
  const years=tenure[id]||0,network=Math.round(avg(slots.map(networkSeat))??50),officeBonus=CAREER_POWER_V015.combineOffice(slots.map(seatBonus)),rankBonus=CAREER_POWER_V015.rank(officers[id]?.officialRank?.grade),titleBonus=CAREER_POWER_V015.noble(officers[id]?.nobleLevel);
  let poorStreak=0;
  for(let y=recent;y>0;y-=3){const a=finals.filter(r=>r.year===y);if(!a.length||avg(a.map(r=>r.score))>=45)break;poorStreak++;}
  const cycles=[...new Set(finals.map(r=>r.year))];const assessmentBalance=(legacyCredit[id]||0)+cycles.reduce((sum,y)=>sum+(avg(finals.filter(r=>r.year===y).map(r=>r.score))-60)*.5,0);
  const residual=years*4+network*.5+rankBonus+titleBonus+assessmentBalance;
  const personalPower=Math.max(0,Math.round(residual));
  const value=Math.max(0,Math.round(residual+officeBonus));
  return {power:value,personalPower,tenureYears:years,network,performance,officeBonus,rankBonus,titleBonus,assessmentBalance,poorStreak,records:copy(all)};
 }
 const power=id=>profile(id).power;
 const archived=(a,y,ctx)=>{const v=ctx.archives?.[a];return Array.isArray(v)?v.find(r=>r.year===y):v?.year===y?v:null;};
 const metric=(out,name,value,weight,detail)=>{out.push({name,value:num(value)===null?null:Math.round(clamp(value)),weight,detail});};
 function remittance(a,y,ctx,out){
  if(!parent(a))return;
  const rec=archived(a,y,ctx);
  for(const r of ['money','grain']){
   const expected=typeof ctx.expectedRemit==='function'?ctx.expectedRemit(a,y,r):ctx.expectedRemit?.[a]?.[r];
   const actual=rec?.[r]?.expense?.['上解上级']??(rec?.[r]?0:null);
   let label=r==='money'?'钱':'粮';
   // Zero lawful obligation is absence of a remittance-performance sample, rather than automatic success/failure.
   metric(out,label+'上解完成率',num(expected)!==null&&expected>0&&num(actual)!==null?actual/expected*100:null,3,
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
   metric(out,'钱粮保障',rec&&f?avg(['money','grain'].map(k=>{const d=k==='money'?f.essentialCash:f.essentialGrain;return num(d)!==null&&d>0?clamp(100*(1-(rec[k]?.unpaid||0)/d)):null;}).filter(v=>v!==null)):null,1,'本年基本经费实际欠付');
   metric(out,'财政健康',num(b?.financeHealth),1,'结算后财政健康');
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
  return {metrics:out,recommended,local};
 }
 function finalize(r){
  if(r.recommended===null){r.score=null;r.status='资料不足';return;}
  if(r.reviewers.some(x=>x.score===null)){r.score=null;r.status='待考定';return;}
  r.score=r.reviewers.length?Math.round(avg(r.reviewers.map(x=>x.score))):null;r.status=r.score===null?'无在任考定机关':'已考定';
 }
 function assessAnnual(year,ctx={}){
  if(!Number.isInteger(year)||year<=lastYear)return [];
  const slots=list(),created=[];
  for(const id of uniq(slots.map(s=>s.actor)).filter(id=>!ctx.tenureActors||ctx.tenureActors.includes(id)))tenure[id]=(tenure[id]||0)+1;
  for(const s of slots){
   if(s.office==='皇帝')continue;
   const ev=ctx.eligibleSeats&&!ctx.eligibleSeats.includes([s.area,s.office,s.actor].join('|'))?{recommended:null,metrics:[{name:'在任完整年度',value:null,weight:0,detail:'本年转任或旧档缺少在任起点，不以他人实绩考定。'}]}:evaluate(s,year,ctx);
   samples.push({year,area:s.area,office:s.office,actor:s.actor,recommended:ev.recommended,metrics:ev.metrics});
  }
  lastYear=year;
  if(year%3!==0)return [];
  for(const r of records)if(r.status==='待考定'){for(const v of r.reviewers)if(v.score===null){v.score=r.recommended;v.source='届期按案核定';}finalize(r);}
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
   const reviewers=appraiser(s).map(actor=>({actor,score:ctx.playerActor===actor?null:recommended,source:ctx.playerActor===actor?'待核定':'按案核定'}));
   const r={id:[year,s.area,s.office,s.actor].join('|'),year,periodStart:start,periodEnd:year,sampleYears:valid.map(x=>x.year),area:s.area,office:s.office,actor:s.actor,recommended,score:null,status:'',reviewers,metrics};
   finalize(r);records.push(r);created.push(r);
  }
  samples=[];return copy(created);
 }
 function reviewAssessment(id,score,actor){
  const r=records.find(x=>x.id===id),v=r?.reviewers.find(x=>x.actor===actor);
  if(!r||r.status!=='待考定'||!v||v.score!==null)return {ok:false,message:'无待核定的本人考成'};
  if(!Number.isInteger(score)||Math.abs(score-r.recommended)>10||score<0||score>100)return {ok:false,message:'核定分须在拟定分上下十分以内'};
  const live=seatAt(r.area,r.office);if(!live||!appraiser(live).includes(actor)||live.actor!==r.actor)return {ok:false,message:'原任与现任考定职权不符'};
  v.score=score;v.source='亲自核定';finalize(r);return {ok:true,message:'考成核定已记入',record:copy(r)};
 }
 function canImpeach(area,role,actor){
  const p=province(area),ins=seatAt(p,'刺史'),s=seatAt(area,role);
  if(!s||!ins||ins.actor!==actor||s.actor===actor||!same(p,area)||!['州牧','太守','州别驾','别驾','都督','郡丞','都尉'].includes(role))return {ok:false,reason:'不在刺史可监察职权内'};
  const rs=records.filter(r=>r.area===area&&r.office===role&&r.actor===s.actor&&r.score!==null&&!r.legacy).sort((a,b)=>b.year-a.year);
  const extreme=role==='州牧',limit=extreme?25:45,required=extreme?3:2;
  let streak=0;for(let i=0;i<rs.length;i++){if(rs[i].year!==Math.floor(lastYear/3)*3-i*3||rs[i].score>=limit)break;streak++;}
  const pwr=profile(s.actor),threshold=extreme?15:32,eligible=streak>=required&&pwr.personalPower<=threshold;
  return {ok:eligible,reason:eligible?'连续失职且个人权势降至弹劾门槛':'尚未达到连续失职和个人权势门槛',streak,power:pwr.power,personalPower:pwr.personalPower,threshold};
 }
 function rotationEligible(area,office,year=lastYear){return Number.isInteger(year)&&year>0&&year%6===0&&office!=='皇帝'&&!!seatAt(area,office)?.actor;}
 function rotationScore(actor){return profile(actor).personalPower;}
 function save(){return copy({version:2,lastYear,tenure,records,samples,legacyCredit});}
 function load(data){if(data==null){tenure={};records=[];samples=[];legacyCredit={};lastYear=0;return true;}if(![1,2].includes(data.version)||!Number.isInteger(data.lastYear)||data.lastYear<0||!Array.isArray(data.records)||!data.tenure||typeof data.tenure!=='object')return false;
  if(Object.values(data.tenure).some(x=>!Number.isInteger(x)||x<0)||data.records.some(r=>!r||!Number.isInteger(r.year)||typeof r.id!=='string'||!Array.isArray(r.metrics)||!Array.isArray(r.reviewers)||!(r.score===null||(Number.isInteger(r.score)&&r.score>=0&&r.score<=100))))return false;
  if(data.version===2&&(!Array.isArray(data.samples)||!data.legacyCredit||Object.values(data.legacyCredit).some(v=>!Number.isFinite(v))||data.samples.some(s=>!s||!Number.isInteger(s.year)||!Array.isArray(s.metrics))))return false;
  ({tenure,records,lastYear}=copy(data));samples=copy(data.samples||[]);legacyCredit=copy(data.legacyCredit||{});
  if(data.version===1){for(const r of records){r.legacy=true;if(r.status==='待考定'){for(const v of r.reviewers)if(v.score===null){v.score=r.recommended;v.source='旧制按案核定';}finalize(r);}}
   for(const id of uniq(records.map(r=>r.actor))){const rows=records.filter(r=>r.actor===id&&r.score!==null);const y=rows.length?Math.max(...rows.map(r=>r.year)):0;const prior=avg(rows.filter(r=>r.year===y).map(r=>r.score));if(prior!==null)legacyCredit[id]=(prior-60)*.5;}
  }
  return true;}
 return {power,profile,appraiser,assessAnnual,reviewAssessment,canImpeach,rotationEligible,rotationScore,save,load};
}
root.makeCareerV011=makeCareerV011;root.CAREER_POWER_V015=CAREER_POWER_V015;if(typeof module!=='undefined')module.exports={makeCareerV011,CAREER_POWER_V015};
})(typeof globalThis==='undefined'?this:globalThis);