
/* V0.4 deterministic annual civil-service decision layer.
 * Decisions only call the existing treasury authority APIs. No direct taxes,
 * cash, troops, construction progress, approvals or relationships are edited.
 * Emperor commands and independent political decisions stay with the player.
 */
const OFFICER_AI_V04=(()=>{
 const EMPIRE='帝国';
 const clamp=(x,lo=0,hi=100)=>Math.max(lo,Math.min(hi,Number.isFinite(x)?x:lo));
 const scalar=(v,fallback=50)=>Number.isFinite(v)?v:fallback;
 const sum=x=>Object.values(x||{}).reduce((a,b)=>a+scalar(b,0),0);
 const idSort=(a,b)=>String(a).localeCompare(String(b),'zh-CN',{numeric:true});
 const pending=r=>['待审核','待资金','待生效','执行中'].includes(r.status);
 const openGrant=r=>['待审核','待款','部分拨付'].includes(r.status);
 function traits(person={}){
  const d={...(person?.dims||{}),...(person?.attributes||{}),...(person?.stats||{})}, admin=Math.max(0,scalar(d.行政,scalar(person?.admin,50)));
  const at=(k,fallback)=>Math.max(0,scalar(d[k],scalar(person?.[k],fallback)));
  return {
   军事:at('军事',.45*at('意志',admin)+.30*at('洞察',admin)+.25*at('思辨',admin)),
   行政:at('行政',admin),野心:at('野心',50),
   廉洁:at('廉洁',50),悟性:at('悟性',admin),外交:at('外交',.5*at('思辨',admin)+.5*at('记忆',admin))
  };
 }
 function run(ctx={}){
  const {year,seats,officers,state}=ctx,api=ctx.api||ctx;
  if(!Number.isSafeInteger(year)||year<1||!seats||!officers||!state||typeof state!=='object'||!api.books||!api.requests||!api.grants)return [];
  const tick=Number.isSafeInteger(ctx.tick)?ctx.tick:4*(year-1),quarter=Number.isInteger(ctx.quarter)?ctx.quarter:1;
  const reviewOnly=ctx.reviewOnly===true;
  const reviewedAlready=Number.isInteger(state.lastReviewTick)&&state.lastReviewTick>=tick;
  if(reviewOnly){
   if(Number.isInteger(state.lastReviewTick)&&state.lastReviewTick>=tick)return [];
  }else{
   if(Number.isFinite(state.lastYear)&&state.lastYear>=year)return [];
   state.lastYear=year;
  }
  // A full phase includes review work for this tick; the next review phase
  // may only occur after a real quarterly advance.
  state.lastReviewTick=tick;state.history??=[];
  if(!Array.isArray(state.history))state.history=[];
  const rows=[], fc=new Map(), spent={}, counters={};
  const countyKeys=[...(ctx.areaKeys||Object.keys(seats.commanderies||{}))].sort(idSort);
  const provinces=[...(ctx.provinceNames||Object.keys(seats.provinces||{}))].sort(idSort);
  const books=api.books, lock=ctx.locks||ctx.actionLocks;
  const isLocked=(kind,area)=>{
   if(typeof lock==='function')return !!lock(kind,area);
   const key=kind+':'+area;
   return lock instanceof Set?lock.has(key):Array.isArray(lock)?lock.includes(key):!!lock?.[key];
  };
  const per=(actor,category)=>actor+':'+category;
  const count=(actor,category)=>counters[per(actor,category)]||0;
  const increment=(actor,category)=>{const key=per(actor,category);counters[key]=(counters[key]||0)+1;};
  const person=actor=>officers[actor]||{};
  // Six dimensions and personality are immutable during one AI decision pass;
  // annual learning happens after the pass. Rebuild the cache on each invocation.
  const attrs=new Map();
  function attr(actor){if(attrs.has(actor))return attrs.get(actor);const base=traits(person(actor));let effective=base;if(actor&&officers[actor])try{const m=traitModule?.modifiers?.(person(actor))||{},e=globalThis.EQUIPMENT_V027?.modifiers(person(actor))||{};effective={...base,军事:Math.max(0,base.军事+scalar(m.military,0)+scalar(e.military,0)),行政:Math.max(0,base.行政+scalar(m.administration,0)+scalar(e.administration,0)),廉洁:Math.max(0,base.廉洁+scalar(m.integrity,0)+scalar(e.integrity,0)),外交:Math.max(0,base.外交+scalar(m.diplomacy,0)+scalar(e.diplomacy,0))};}catch(_){}attrs.set(actor,effective);return effective;}
  // V0.18 personalities steer legal decisions; never grant authority.
  const traitModule=ctx.traitModule||globalThis.TRAITS_V018;
  const traitNames=['忠信','徇私','廉正','贪婪','勤勉','懈怠','果敢','谨慎','善交','孤介'];
  const dispositionCache=new Map();
  function disposition(actor){
   if(dispositionCache.has(actor))return dispositionCache.get(actor);
   const has=n=>{try{return !!actor&&!!officers[actor]&&typeof traitModule?.has==='function'&&traitModule.has(person(actor),n)?1:0;}catch(_){return 0;}};
   const d={diligence:has('勤勉')-has('懈怠'),courage:has('果敢')-has('谨慎'),integrity:has('廉正')-has('贪婪'),
    patronage:has('徇私')-has('廉正'),loyalty:has('忠信')-has('徇私'),social:has('善交')-has('孤介'),names:traitNames.filter(has)};
   dispositionCache.set(actor,d);return d;
  }
  const traitNote=actor=>{const names=disposition(actor).names;return names.length?'；性情：'+names.join('、'):'';};
  const court=office=>seats.court?.find(x=>x.office===office)?.actor;
  const leader=a=>a===EMPIRE?court('皇帝'):seats.provinces?.[a]?.州牧?.actor||seats.commanderies?.[a]?.actor;
  const officeOf=actor=>person(actor).office||seats.court?.find(x=>x.actor===actor)?.office||'官员';
  const emperor=court('皇帝');
  const automated=actor=>!!actor&&actor!==ctx.playerActor&&(actor!==emperor||!!ctx.playerActor);
  const sameRealm=(a,b)=>api.realm(a)!=null&&api.realm(a)===api.realm(b);
  const actualParent=a=>api.parent(a);
  const own=(p,k)=>actualParent(k)===p&&sameRealm(p,k);
  const children=p=>(api.subordinates(p)||[]).filter(k=>own(p,k)).sort(idSort);
  function relationship(a,b){
   if(!a||!b||typeof ctx.relation!=='function')return 0;
   try{const v=ctx.relation(a,b);return clamp(scalar(typeof v==='object'?v?.score??v?.value:v,0),-100,100);}catch(_){return 0;}
  }
  function loyal(a,b){
   if(typeof ctx.loyalty!=='function'||!a||!b)return 50;
   try{return clamp(scalar(ctx.loyalty(a,b),50));}catch(_){return 50;}
  }
  function courtLoyal(a){
   if(typeof ctx.courtLoyalty==='function')try{return clamp(scalar(ctx.courtLoyalty(a),50));}catch(_){}
   return loyal(a,emperor);
  }
  function forecast(a){if(!fc.has(a))fc.set(a,api.forecast(a));return fc.get(a);}
  function invalidate(a){
   fc.delete(a);if(seats.provinces?.[a])for(const child of children(a))fc.delete(child);const p=actualParent(a);if(p)fc.delete(p);
   fc.delete(EMPIRE);
  }
  function due(a,res){
   const f=forecast(a), b=books[a];
   return scalar(res==='money'?f.essentialCash:f.essentialGrain,0)+scalar(b?.arrears?.[res],0)+(res==='money'?scalar(f.maintenance,0):0);
  }
  function annualIncome(a,res){
   const f=forecast(a);return scalar(f?.statement?.[res]?.totalIncome,res==='money'?scalar(f.revenue,0):scalar(f.food,0)+scalar(f.farm,0));
  }
  function reserve(a,res){
   const f=forecast(a), essential=scalar(res==='money'?f.essentialCash:f.essentialGrain,0), need=due(a,res);
   // Cash on hand must cover the projected remaining commitments, never
   // consume essential funding or the emergency quarter-year buffer.
   return Math.max(Math.ceil(essential*.25),Math.ceil(need-annualIncome(a,res)+essential*.20),0);
  }
  function available(a,res){return Math.max(0,Math.floor(scalar(books[a]?.[res],0)-reserve(a,res)));}
  function attempt(kind,area,actor,office,detail,reason,fn,requestId){
   if(!automated(actor))return null;
   let result;
   try{result=fn();}catch(e){result={ok:false,message:String(e.message||e)};}
   if(!result||typeof result!=='object')result={ok:result===true};
   const row={year,quarter,tick,actor,name:person(actor).name||actor,office:office||officeOf(actor),area,kind,detail,reason:reason+traitNote(actor),ok:result.ok===true,advisory:false,executed:result.ok===true,result:{...result}};
   if(requestId!==undefined||result.id!==undefined)row.requestId=requestId??result.id;
   if(row.ok&&row.requestId!=null&&typeof reason==='string'&&kind!=='review'){const filing=api.requests.find(r=>r.id===row.requestId&&r.actor===actor&&r.kind===kind);if(filing&&!filing.filingReason)filing.filingReason=row.reason;}
   rows.push(row);
   if(row.ok){invalidate(area);increment(actor,kind);}
   return row;
  }
  const canAct=(kind,a,actor)=>automated(actor)&&actor!==emperor&&!isLocked(kind,a);
  const hasRequest=(a,kind)=>api.requests.some(r=>r.area===a&&r.kind===kind&&(pending(r)||r.year===year));
  const activeBuild=a=>api.orders?.some(o=>o.area===a&&o.status==='施工中')||false;

  let provincialNeeds;
  function liveGrantGap(a,res){
   if(provincialNeeds?.[a])return provincialNeeds[a][res];
   const f=forecast(a),b=books[a],essential=scalar(res==='money'?f.essentialCash:f.essentialGrain,0);
   const local=essential+scalar(b?.arrears?.[res],0);
   const sub=seats.provinces?.[a]?children(a).reduce((n,k)=>n+liveGrantGap(k,res),0):0;
   return Math.max(0,Math.ceil(local+sub-scalar(b?.[res],0)-annualIncome(a,res)));
  }
  // Treasury ministers and local governors allocate only existing approved
  // jurisdictional shortages; no speculative revenue or cross-realm transfer.
  function releaseApprovedAid(){
   if(!api.retry||!api.aidPreview)return;
   for(const r of api.requests){
    if(['armyFormation','armyMandate','armyDisband','armyMarch','armyBattle'].includes(r.kind)&&r.status==='待资金'&&!isLocked('review',r.id)&&!isLocked(r.kind,r.area)&&r.realm===api.realm(r.area)&&r.step===r.chain.length&&automated(r.actor)){
     if(api.armyCanFund?.(r))attempt(r.kind,r.area,r.actor,officeOf(r.actor),'重提已批军案 #'+r.id,'现有法定授权、库存和钱粮已通过到账复核',()=>api.retry(r.id,r.actor),r.id);continue;
    }
    if(r.kind==='build'&&r.quote?.funding&&r.status==='待资金'&&!isLocked('review',r.id)&&!isLocked('build',r.area)&&r.realm===api.realm(r.area)&&r.step===r.chain.length&&automated(r.actor)){
     if(api.validateBuildFunding?.(r))attempt('build',r.area,r.actor,officeOf(r.actor),'重提名胜款项 #'+r.id,'原专项款项来源均重新达到必需储备要求',()=>api.retry(r.id,r.actor),r.id);continue;
    }
    if(r.kind!=='aid'||r.status!=='待资金'||isLocked('review',r.id)||isLocked('aid',r.area)||
       r.realm!==api.realm(r.area)||!r.chain.length||r.step!==r.chain.length)continue;
    const {resource,amount}=r.data;
    if(!api.aidPreview(r.area,resource,amount).canPay)continue;
    const actor=api.actorFor(r.area,api.realm(r.area)===EMPIRE?'户部':'州牧');
    if(!actor||actor===emperor)continue;
    attempt('grant',r.area,actor,officeOf(actor),'兑付已核准请拨 #'+r.id,
      '复核储备、仓容与通路后拨付 '+amount+(resource==='money'?' 贯':' 石'),
      ()=>api.retry(r.id,r.actor),r.id);
   }
  }
  function approveGrants(){
   const cap=a=>a===EMPIRE?12:5;
   for(const a of [EMPIRE,...provinces]){
    const actor=a===EMPIRE?court('户部尚书'):leader(a),t=attr(actor),d=disposition(actor);
    if(!actor||actor===emperor)continue;
    const grants=api.grants.filter(g=>g.parent===a&&openGrant(g)&&(!api.caseTiming||api.caseTiming(g).ready)&&own(a,g.area)&&!isLocked('grant',g.id)&&!isLocked('budget',a));
    const severity=g=>{
     const b=books[g.area], f=forecast(g.area), essential=Math.max(1,g.resource==='money'?f.essentialCash:f.essentialGrain);
     return Math.min(180,100*(g.amount-g.paid)/essential)+scalar(b.risk,0)*.35+(100-scalar(b.support,70))*.15
       +(.10*t.外交+8*d.patronage+4*d.social)*relationship(actor,leader(g.area))/100+d.integrity*Math.min(15,100*(g.amount-g.paid)/essential*.1);
    };
    grants.sort((x,y)=>severity(y)-severity(x)||x.id-y.id);
    // Apportion the finite pool across eligible claims. A forwarded case
    // ties up planning capacity without debiting the treasury before approval.
    const pools={};
    if(a===EMPIRE)for(const res of ['money','grain']){
     const committed=api.requests.filter(r=>r.kind==='aid'&&r.realm===EMPIRE&&r.status==='待审核'&&
       r.data.resource===res&&r.grantId).reduce((n,r)=>n+r.data.amount,0);
     const pool=Math.max(0,available(a,res)-committed);
     const claims=grants.filter(g=>g.resource===res&&!api.requests.some(r=>r.area===g.area&&r.kind==='aid'&&r.data.resource===res&&pending(r)));
     const total=claims.reduce((n,g)=>n+Math.min(g.amount-g.paid,liveGrantGap(g.area,res),
       res==='grain'&&api.capacity?Math.max(0,api.capacity(g.area)-books[g.area].grain):Infinity),0);
     pools[res]={left:pool,share:Math.min(1,pool/Math.max(1,total))};
    }
    for(const g of grants){
     if(count(actor,'grant')>=cap(a)||!openGrant(g))break;
     if(api.requests.some(r=>r.kind==='aid'&&r.area===g.area&&r.data.resource===g.resource&&pending(r)))continue;
     const remaining=Math.min(g.amount-g.paid,liveGrantGap(g.area,g.resource));if(remaining<=0)continue;
     const room=g.resource==='grain'&&typeof api.capacity==='function'?Math.max(0,api.capacity(g.area)-books[g.area].grain):Infinity;
     // Competent, honest governors handle larger fractions promptly; weak
     // governments may process only a portion of an identical real petition.
     const fraction=clamp(((t.行政+t.廉洁>=135)?1:Math.max(.45,.55+.003*t.行政+.0015*t.廉洁))+.07*d.diligence+.04*d.integrity,.45,1);
     const pool=pools[g.resource],need=Math.min(remaining,room);
     const earmarked=a===EMPIRE?0:api.countyShare?.(a,g.resource)||0;
     const amount=Math.floor(Math.min(need*fraction,Math.max(earmarked,available(a,g.resource)),
       pool?Math.min(pool.left,need*pool.share):Infinity));
     if(amount<=0||(!earmarked&&amount<Math.min(remaining,50)))continue;
     const r=attempt('grant',g.area,actor,a===EMPIRE?'户部尚书':'州牧',
      '实拨'+(g.resource==='money'?'钱':'粮')+' '+amount,
      '辖区请拨尚缺 '+remaining+(earmarked?'，含辖郡待转份额 '+earmarked:'，先保留本级应支与应急储备')+'；行政 '+t.行政.toFixed(0)+'、廉洁 '+t.廉洁.toFixed(0),
      ()=>api.decideGrant(g.id,amount,actor),g.id);
     if(r?.ok){if(pool)pool.left-=amount;if(r.result.id){r.detail='大额请拨转呈 #'+r.result.id;r.requestId=r.result.id;}invalidate(a);invalidate(g.area);}
    }
   }
  }

  function train(a){
   const actor=a===EMPIRE?court('兵部尚书'):seats.provinces?.[a]?.都督?.actor||seats.provinces?.[a]?.护州中郎将?.actor||seats.staff?.[a]?.都尉?.actor;
   if(!canAct('army',a,actor))return;
   const u=api.militaryInfo(a), b=books[a],f=forecast(a),t=attr(actor),d=disposition(actor);
   if(!u||u.mutiny||!u.troops)return;
   const cashCoverage=(b.money+annualIncome(a,'money'))/Math.max(1,due(a,'money'));
   const grainCoverage=(b.grain+annualIncome(a,'grain'))/Math.max(1,due(a,'grain'));
   const short=cashCoverage<1||grainCoverage<1||u.receivedRate<55||scalar(b.arrears?.money,0)>0||scalar(b.arrears?.grain,0)>0;
   let mode=1,reason='保持守备，不作擅自调动';
   if(short){mode=0;reason='军需/领饷不足，先保基本给养，暂缓高消耗强训';}
   else if(t.军事+.15*t.野心+10*d.courage+8*d.diligence>=72&&u.training<88&&cashCoverage>=1.10&&grainCoverage>=1.22){mode=2;reason='钱粮充足、操练仍有提升空间，军事 '+t.军事.toFixed(0)+'，加强操练';}
   if(mode!==b.army)attempt('army',a,actor,a===EMPIRE?'兵部尚书':seats.provinces?.[a]?'都督':'都尉',
    ['减操守备','常规操练','加强操练'][mode],reason,()=>api.setArmy(a,mode,actor));
  }

  // Inspectors judge observable collection leakage, pay impairment and
  // arrears. High probity makes illicit favoritism less influential.
  function inspect(p){
   const actor=seats.provinces[p]?.刺史?.actor,t=attr(actor),d=disposition(actor);
   if(!canAct('audit',p,actor)||api.plans[p]?.audit||t.廉洁+8*d.integrity<40&&t.悟性+6*d.diligence<55)return;
   const candidates=[p,...children(p)].map(a=>{
    const f=forecast(a),u=api.militaryInfo(a),b=books[a],avgTax=f.taxEfficiency?100-(f.taxEfficiency.money+f.taxEfficiency.grain)/2:0;
    const leakage=100-scalar(u?.fullPayRate,100),arrear=Math.min(40,scalar(b.arrears?.money,0)/Math.max(1,f.essentialCash)*30);
    const affinity=relationship(actor,leader(a));
    return {area:a,score:.65*avgTax+.45*leakage+arrear+.20*scalar(b.risk,0)-Math.max(0,(1-t.廉洁/100)*.16+.12*d.patronage)*Math.max(0,affinity),
     tax:avgTax,pay:leakage};
   }).sort((a,b)=>b.score-a.score||idSort(a.area,b.area));
   const worst=candidates[0];if(!worst||worst.score<14-(t.悟性-50)*.08-4*d.integrity-3*d.diligence)return;
   const target=worst.area===p?'州府':worst.area;
   attempt('audit',p,actor,'刺史','稽核 '+target,
    '征收/军饷异常与欠款评分 '+worst.score.toFixed(1)+'；税收损耗 '+worst.tax.toFixed(0)+'%，名义军饷漏发风险 '+worst.pay.toFixed(0)+'%；廉洁 '+t.廉洁.toFixed(0),
    ()=>api.audit(p,target,actor));
   invalidate(worst.area);
  }

  function tax(a){
   if(isLocked('tax',a)||hasRequest(a,'tax'))return false;
   const b=books[a],actor=api.proposalActor('tax',a,{}),t=attr(actor),d=disposition(actor);
   if(!canAct('tax',a,actor))return false;
   const f=forecast(a),support=scalar(b.support,70),risk=scalar(b.risk,0),fiscalStress=f.unpaid||f.hungry||f.cash<0||f.grain<0;
   const room=b.money+annualIncome(a,'money')>=due(a,'money')*.95&&b.grain+annualIncome(a,'grain')>=due(a,'grain')*.95;
   let next=b.tax,reason='';
   if(b.tax>0&&(support<46+5*d.integrity+4*d.loyalty-3*d.courage||risk>=55-4*d.integrity-4*d.loyalty)&&(room||support<30||t.廉洁+8*d.integrity>=80)){
    next=b.tax-1;reason='民心 '+support+'、风险 '+risk+'，提议缓征养民；行政 '+t.行政.toFixed(0);
   }else if(b.tax<2&&fiscalStress&&support>=Math.max(58,72-(t.野心-50)*.2+4*d.integrity+5*d.loyalty-4*d.courage)&&risk<45&&t.行政+6*d.diligence>=57){
    next=b.tax+1;reason='财政支出压力且民心仍稳，提议增赋补缺；行政 '+t.行政.toFixed(0)+'、野心 '+t.野心.toFixed(0);
   }
   if(next===b.tax)return false;
   const r=attempt('tax',a,actor,'郡丞','呈请税赋：'+['减赋','常赋','加赋'][next],reason,
     ()=>api.request('tax',a,{value:next},actor));
   return !!r?.ok;
  }

  function build(a){
   if(isLocked('build',a)||hasRequest(a,'build')||activeBuild(a))return;
   const f=forecast(a),b=books[a],u=api.militaryInfo(a),scope=api.scope?.(a)||(a===EMPIRE?'帝国':seats.provinces?.[a]?'州':'郡');
   if(!f||f.unpaid||f.hungry||scalar(b.financeHealth,100)<72||sum(b.arrears)>0)return;
   const ids=scope==='郡'?['county_farm','county_water','county_market','county_granary','county_drill']:
    scope==='州'?['province_granary','province_market','province_works','province_camp','province_farm']:
    ['imperial_granary','imperial_transport','imperial_works'];
   const prefix={郡:'county',州:'province',帝国:'imperial'}[scope];
   ids.push(...['academy','seeds','register','instructors','office','armory'].map(k=>prefix+'_'+k));
   if(typeof EQUIPMENT_V027!=='undefined')ids.push(prefix+'_workshop');
   if(scope==='帝国')ids.push('imperial_camp');
   if(scope==='州')ids.push('province_water','province_transport');
   if(scope==='郡')ids.push('county_camp','county_wall');
   if(typeof BUILDINGS!=='undefined')ids.push(...BUILDINGS.filter(b=>b.special&&b.enabled&&buildingAvailable(b,a)).map(b=>b.id));
   const l=scope==='郡'?api.land(a):null, ratio=typeof api.capacity==='function'?b.grain/Math.max(1,api.capacity(a)):0;
   const candidates=[];
   for(const id of ids){
    const q=api.quote(a,id),actor=api.proposalActor('build',a,{building:id}),t=attr(actor),d=disposition(actor);
    if(!q||!canAct('build',a,actor)||api.eligible(a,id,[]))continue;
    const def=typeof BUILDING_BY!=='undefined'?BUILDING_BY[id]:null,martial=def?def.category==='军事':['county_drill','province_camp','province_farm'].includes(id)||id.endsWith('_instructors');
    const funding=q.funding,localOut=funding?(scope==='帝国'?funding.central:funding.local):q.cost;
    if((martial?t.军事:t.行政)+6*d.diligence<55||funding?.unfunded||localOut>available(a,'money')||localOut>Math.max(0,b.money)*.60)continue;
    const old=api.getBuilding(a,id).level,addedMaintenance=Math.max(0,q.upkeep-(typeof buildingUpkeep==='function'?buildingUpkeep(BUILDING_BY[id],old):0));
    const extraOffice=id.endsWith('_office')?Math.max(0,scalar(f.civil,0)*.05):0;
    const affordableRecurring=Math.max(Math.max(0,b.money-localOut)/5,def?.special?Math.max(0,scalar(f.cash,0))*.20:0);
    if((addedMaintenance+extraOffice)>affordableRecurring)continue;
    let score=0;
    if(id.endsWith('_workshop'))score=38+Math.max(0,75-scalar(u.training,50))*.35+Math.max(0,t.军事-50)*.15;
    if(id.endsWith('_academy'))score=30+Math.max(0,85-scalar(f.admin?.value,60))*.6;
    if(id.endsWith('_office'))score=32+Math.max(0,85-scalar(f.admin?.value,60))*.8;
    if(id==='province_water'||id==='specialty_dujiangyan'||id==='specialty_zhengguo')score=l?30+25*clamp(l.cultivated/Math.max(1,l.arableCap),0,1):30;
    if(id.endsWith('_camp')||id.endsWith('_armory'))score=b.army===2?25+Math.max(0,85-scalar(u.training,50))*.45:8;
    if(id==='county_wall'||id==='specialty_greatwall')score=28+Math.max(0,85-scalar(u.training,50))*.35;
    if(id==='specialty_canal'||id==='province_transport')score=ratio>.65?45:24;
    if(id.endsWith('_register'))score=31+clamp(scalar(f.tax?.moneyLost,0)/Math.max(1,scalar(f.tax?.money,0)),0,1)*40;
    if(id.endsWith('_seeds'))score=ratio<.25?44:26;
    if(id.endsWith('_instructors'))score=b.army===2?30+Math.max(0,85-scalar(u.training,50))*.45:10;
    if(id==='county_farm')score=25+35*clamp((l.arableCap-l.cultivated)/Math.max(1,l.arableCap),0,1)+15*clamp((l.fertility-.6),0,1);
    if(id==='county_water')score=30+25*clamp(l.cultivated/Math.max(1,l.arableCap),0,1);
    if(id==='county_market')score=25+scalar(f.tax?.moneyLost,0)/Math.max(1,scalar(f.tax?.money,0))*40;
    if(id.includes('granary'))score=ratio>.7?56:ratio>.4?32:16;
    if(id==='county_drill'||id==='province_camp')score=16+Math.max(0,85-scalar(u.training,50))*.45+t.军事*.15;
    if(id==='province_farm')score=b.army===0?40:20;
    if(id==='province_market'||id==='province_works'||id==='imperial_transport'||id==='imperial_works')score=30;
    if(def?.special){
     // Regional wonders compete on actual benefit and the real local share,
     // not the entire multi-government construction cost.
     const reach=typeof api.wonderBeneficiaries==='function'?api.wonderBeneficiaries(a,id,q.level).length:1;
     const kind=def.wonderPrimary;
     score=(scope==='帝国'?70:kind==='yield'?64+12*clamp(l.cultivated/Math.max(1,l.arableCap),0,1):kind==='study'?65+Math.max(0,t.悟性-50)*.10:kind==='tax'?64+Math.max(0,100-scalar(f.taxEfficiency?.money,80))*.22:kind==='defense'||kind==='drill'?58+Math.max(0,90-scalar(u.training,50))*.30:63)+Math.min(12,Math.max(0,reach-1)*3)-7*(q.level-1);
     if(funding&&scope!=='帝国')score-=Math.min(9,(funding.province+funding.central)/Math.max(1,q.cost)*9);
    }
    score+=(t.悟性-50)*.18+(martial?t.军事:t.行政)*.18+(t.野心-50)*.08-localOut/Math.max(1,available(a,'money'))*22+6*d.diligence+3*d.integrity+(martial?6:2)*d.courage;
    candidates.push({id,actor,score,q,martial,localOut});
   }
   candidates.sort((x,y)=>y.score-x.score||idSort(x.id,y.id));
   const best=candidates[0];if(!best||best.score<36)return;
   const role=scope===EMPIRE?(best.martial?'兵部尚书':'工部尚书'):scope==='州'?best.martial?'都督':'州别驾':best.martial?'都尉':'郡丞';
   const r=attempt('build',a,best.actor,role,'呈请营造 '+(typeof BUILDING_BY!=='undefined'?BUILDING_BY[best.id]?.name||best.id:best.id)+'（'+best.q.level+'级）',
    '既有必需开支和应急储备保留；可支 '+available(a,'money')+'，工程 '+best.q.cost+(best.q.funding?'；核算出资 '+best.q.funding.sources.map(x=>x.area+' '+x.amount+'贯').join('、'):'')+'；评估 '+best.score.toFixed(1),
    ()=>api.request('build',a,{building:best.id,edges:[]},best.actor));
   if(r?.ok)spent[a]=(spent[a]||0)+best.localOut;
  }
  // 礼部安抚州主官：对朝廷忠诚偏低的州行礼制教化（真实政令，走审批链）
  function rites(){
   const actor=court('礼部尚书');
   if(!actor||actor===emperor||isLocked('rite',EMPIRE))return;
   const t=attr(actor),d=disposition(actor);
   if(t.行政+5*d.diligence<40&&t.外交+8*d.social<60)return;
   for(const p of provinces){
    if(api.realm(p)!==EMPIRE)continue;
    const chief=leader(p);
    if(!chief||chief===emperor)continue;
    const cl=courtLoyal(chief);
    if(cl>=clamp(70+5*d.loyalty+4*d.social,60,80)||hasRequest(p,'rite'))continue;
    attempt('rite',p,actor,'礼部尚书','礼制教化 '+p,
     '州主官对朝廷忠诚 '+cl.toFixed(0)+'，行礼安其心；外交 '+t.外交.toFixed(0)+'、行政 '+t.行政.toFixed(0),
     ()=>api.request('rite',p,{},actor));
   }
  }
  function roleGrade(actor,role){
   const t=attr(actor),d=disposition(actor);
   if(['都督','护州中郎将','都尉'].includes(role))return .70*t.军事+.30*t.廉洁;
   if(role==='刺史')return .65*t.廉洁+.25*t.悟性+.10*t.行政;
   if(role==='太守')return .55*t.行政+.25*t.外交+.20*t.廉洁;
   return .60*t.行政+.25*t.廉洁+.15*t.悟性;
  }
  function nomination(govArea,controlled){
   const gov=leader(govArea),t=attr(gov),d=disposition(gov);
   if(!gov||gov===emperor||isLocked('appointment',govArea)||t.行政+6*d.diligence<50)return;
   const seatsOpen=(seats.unassigned||[]).filter(id=>officers[id]&&!officers[id].office&&!api.requests.some(r=>r.kind==='appointment'&&pending(r)&&r.data.candidate===id)).sort(idSort);
   if(!seatsOpen.length)return;
   const options=[],candidatePowers=new Map();
   // Only this nomination's read-only candidate ranking uses a power cache.
   // Next nomination recomputes after review/relationship changes, so the
   // cache cannot change political outcomes.
   const candidatePower=id=>{if(!candidatePowers.has(id))candidatePowers.set(id,typeof ctx.power==='function'?scalar(ctx.power(id),0):0);return candidatePowers.get(id);};
   for(const a of controlled){
    if(isLocked('appointment',a)||hasRequest(a,'appointment'))continue;
    const roles=seats.provinces[a]?['州别驾','都督','刺史']:['太守','郡丞','都尉'];
    for(const role of roles){
     if(a===govArea&&!seats.provinces[a]&&role==='太守')continue;
     const old=seats.provinces[a]?.[role]?.actor||(role==='太守'?seats.commanderies[a]?.actor:seats.staff[a]?.[role]?.actor);
     if(!old||old===gov)continue;
     const previous=roleGrade(old,role);
     if(previous>57)continue;
     for(const cand of seatsOpen){
      const base=roleGrade(cand,role),gain=base-previous;
      if(gain<17)continue;
      const bias=relationship(gov,cand)*Math.max(.005,.02+.0007*(100-t.廉洁)+.00025*t.野心+.16*d.patronage+.04*d.social)
       +(loyal(cand,gov)-50)*(.025+.00065*t.野心);
            const alignment=api.realm(govArea)===EMPIRE?courtLoyal(gov):0;
      // A court-loyal governor favours comparably capable loyal nominees;
      // an ambitious, disloyal or independent governor prefers dependable
      // local subordinates. Neither preference bypasses qualifications.
      const allegiance=alignment>=60?(courtLoyal(cand)-50)*.13*alignment/100:
       (loyal(cand,gov)-courtLoyal(cand))*.08*(1-alignment/100)*t.野心/100;
      const careerPower=candidatePower(cand),incumbentPower=candidatePower(old);
      const careerBias=typeof ctx.power==='function'?(careerPower-incumbentPower)*.18:0;
      const score=gain*(seats.provinces[a]?1.18:1)*(1+.15*d.integrity)+bias+allegiance+(courtLoyal(cand)-50)*.20*d.loyalty+careerBias;
      options.push({a,role,old,cand,previous,base,gain,score,careerPower});
     }
    }
   }
   options.sort((a,b)=>b.score-a.score||idSort(a.a,b.a)||idSort(a.role,b.role)||idSort(a.cand,b.cand));
   const best=options[0];if(!best)return;
   const actor=api.proposalActor('appointment',best.a,{role:best.role,candidate:best.cand});
   if(actor!==gov)return;
   attempt('appointment',best.a,gov,seats.provinces[govArea]?'州牧':'太守',
    '荐任 '+best.role+'：'+(person(best.cand).name||best.cand),
    '现任匹配 '+best.previous.toFixed(1)+'，候选 '+best.base.toFixed(1)+'；行政 '+t.行政.toFixed(0)+'、廉洁 '+t.廉洁.toFixed(0)+'、野心 '+t.野心.toFixed(0)+'、朝廷忠诚 '+courtLoyal(gov).toFixed(0)+(typeof ctx.power==='function'?'；候选权势 '+best.careerPower.toFixed(0):''),
    ()=>api.request('appointment',best.a,{role:best.role,candidate:best.cand},gov));
  }

  // Review valid submissions within the existing chain. Do not act as the
  // emperor, issue moves, or bypass explicit player review locks.
  function reviewBudget(r,agency){
   if(['armyFormation','armyMandate','armyDisband','armyMarch','armyBattle'].includes(r.kind))return typeof api.armyCanFund==='function'&&api.armyCanFund(r);
   if(r.kind==='build'){
    const q=r.quote||api.quote(r.area,r.data.building);
    if(!q||!Number.isFinite(q.cost))return false;
    if(r.step<r.chain.length-1)return true;
    if(q.funding)return typeof api.validateBuildFunding==='function'&&api.validateBuildFunding(r);
    if(q.cost<=available(r.area,'money'))return true;
    if(q.cost<=books[r.area].money)return false; // would consume essential reserve
    if(!r.chain.includes('户部')||api.realm(r.area)!==EMPIRE)return false;
    const missing=q.cost-books[r.area].money;
    return agency==='户部'?missing<=available(EMPIRE,'money')&&reserve(r.area,'money')===0:missing<=available(EMPIRE,'money')&&reserve(r.area,'money')===0;
   }
   if(r.kind==='remit')return true;
   if(r.kind==='aid'){
    if(r.step<r.chain.length-1)return true;
    return typeof api.aidPreview==='function'&&api.aidPreview(r.area,r.data.resource,r.data.amount).canPay;
   }
   if(r.kind==='grain'){
    const target=r.data.to, amount=r.data.amount;
    return own(r.area,target)&&Number.isSafeInteger(amount)&&amount>0&&amount<=available(r.area,'grain')
      &&(typeof api.capacity!=='function'||books[target].grain+amount<=api.capacity(target));
   }
   return ['tax','appointment','impeachment','taxCap','rite','move'].includes(r.kind);
  }
  // Traits choose the order of legal ready documents; scope, chain and
  // fiscal safeguards remain unchanged.
  function reviewPriority(r){
   const agency=r.chain?.[r.step],actor=api.actorFor(r.area,agency),d=disposition(actor);
   if(!d.names.length)return 0;
   const critical=r.kind==='aid'||r.kind==='grain';
   return (critical?10*d.integrity+6*d.diligence:0)+(r.kind==='build'?4*d.courage+3*d.diligence:0)+d.patronage*relationship(actor,r.data?.candidate||r.actor)*.18+
    (r.kind==='appointment'?d.loyalty*(courtLoyal(r.data?.candidate)-50)*.15+d.integrity*roleGrade(r.data?.candidate,r.data?.role)*.12:0);
  }
  function reviewAll(){
   for(let pass=0;pass<6;pass++){
    let acted=false;
    const open=api.requests.filter(r=>r.status==='待审核'&&!isLocked('review',r.id)).map(r=>({r,priority:reviewPriority(r)})).sort((a,b)=>b.priority-a.priority||a.r.id-b.r.id).map(x=>x.r);
    for(const r of open){
     const agency=r.chain[r.step];if(!agency||agency==='皇帝'&&!ctx.playerActor||(r.realm??EMPIRE)!==api.realm(r.area)||api.caseTiming&&!api.caseTiming(r).ready)continue;
     const actor=api.actorFor(r.area,agency);
     if(!automated(actor)||isLocked('review',r.id)||count(actor,'review')>=(api.caseTiming?(agency==='州牧'||agency==='太守'?40:180):(agency==='州牧'||agency==='太守'?6:14)))continue;
     if(!reviewBudget(r,agency))continue;
     const t=attr(actor),role=agency==='州牧'||agency==='太守'?agency:officeOf(actor);
     // 明显不称职的候选人虽可呈议，仍须实质审核。仅对吏部审查任职能力
     // 作此判断，其他程序及必要钱粮审核不因个性任意阻断。
     const d=disposition(actor),nominee=r.data?.candidate;
     const merit=r.kind==='appointment'&&officers[nominee]?roleGrade(nominee,r.data?.role):null;
     const reject=agency==='吏部'&&merit!==null&&merit<35&&d.integrity>0&&d.patronage<=0;
     const row=attempt('review',r.area,actor,role,(reject?'驳回 ':'核准 ')+r.kind+' #'+r.id,
      (reject?'候选岗位匹配仅 '+merit.toFixed(1)+'，廉正审查不准明显不胜任之荐举':'本机关审核、符合当前辖域，钱粮留足')+'；行政 '+t.行政.toFixed(0)+'、廉洁 '+t.廉洁.toFixed(0),
      ()=>api.review(r.id,agency,!reject,actor),r.id);
     if(row?.ok){acted=true;invalidate(r.area);}
    }
    if(!acted)break;
   }
  }


 function remittanceProposal(plan){
  if(!plan||!plan.changed||plan.busy||!plan.valid||!plan.children?.length||typeof api.requestRemit!=='function')return;
  const a=plan.parent,actor=api.proposalActor('remit',a,{});if(!canAct('remit',a,actor))return;
  if(api.requests.some(r=>r.kind==='remit'&&r.area===a&&r.year===year&&r.source==='官员自主'))return;
  const m=plan.resources.money,g=plan.resources.grain,d=disposition(actor);
  // Recalculating rates is discretionary when old rates already cover projected needs.
  if(d.diligence<0&&m.expectedCurrent>=m.required&&g.expectedCurrent>=g.required)return;
  attempt('remit',a,actor,a===EMPIRE?'户部尚书':'州牧','呈请分辖上解率（'+plan.children.length+'辖）',
   '保障本级年度经费、旧欠与四分之一必需储备；钱需 '+m.required+'、现率预计 '+m.expectedCurrent+'、拟率预计 '+m.expectedProposed+'、仍缺 '+m.unfunded+
   '；粮需 '+g.required+'、拟率预计 '+g.expectedProposed+'；预留上级目标 '+m.upperProvision+'贯/'+g.upperProvision+'石；预测非实拨',
   ()=>api.requestRemit(a,plan.rates,actor));
 }
 function annualProvinceRemit(){
  if(typeof api.remittancePlans!=='function')return;
  for(const plan of api.remittancePlans(provinces))remittanceProposal(plan);
 }
 function annualCourtRemit(){
  // Review state proposals first; the central batch uses approved next-year
  // county rates, not hypothetical unapproved receipts.
  if(typeof api.remittancePlan!=='function'||quarter<2||state.lastYear!==year)return;
  if(quarter<3&&api.requests.some(r=>r.kind==='remit'&&r.area!==EMPIRE&&r.year===year&&r.status==='待审核'&&api.realm(r.area)===EMPIRE))return;
  remittanceProposal(api.remittancePlan(EMPIRE));
 }
 function memoranda(){
  const advice=(actor,office,area,detail,reason,suggest)=>{
   if(!canAct('memorandum',area,actor)||!books[area]||count(actor,'memorandum'))return;
   const prev=state.memoranda?.find(m=>m.status==='new'&&m.actor===actor&&m.area===area&&m.detail===detail);
   if(prev){prev.reason=reason;prev.suggest=suggest||null;return;}
   const t=attr(actor),d=disposition(actor),head=area===EMPIRE?emperor:leader(area);if(d.diligence<0&&d.social<1&&!suggest&&area!==EMPIRE&&scalar(books[area]?.risk,0)<45)return;
   const r=attempt('memorandum',area,actor,office,'奏议· '+detail,
    reason+'；悟性 '+t.悟性.toFixed(0)+'，外交 '+t.外交.toFixed(0)+'，对上级忠诚 '+loyal(actor,head).toFixed(0),
    ()=>({ok:true,advisory:true,status:'仅奏议·未执行'}));
   if(r){r.advisory=true;r.executed=false;
    state.memoSeq=(state.memoSeq||0)+1;
    if(!Array.isArray(state.memoranda))state.memoranda=[];
    state.memoranda.push({id:'M'+state.memoSeq,tick,year,quarter,actor,name:person(actor).name||actor,
     office:office||officeOf(actor),area,detail,reason,status:'new',suggest:suggest||null});
    if(state.memoranda.length>200){
     const closed=state.memoranda.findIndex(m=>m.status!=='new');
     state.memoranda.splice(closed<0?200:closed,1);
    }
   }
  };
  const loyalCounties=countyKeys.filter(k=>api.realm(k)===EMPIRE),loyalProvinces=provinces.filter(k=>api.realm(k)===EMPIRE);
  const courtAreas=[...loyalProvinces,...loyalCounties];
  const crisis=courtAreas.filter(a=>['财政告急','地方不稳','叛乱'].includes(books[a].status)||books[a].risk>=45);
  const lowSupport=[...loyalCounties].sort((a,b)=>books[a].support-books[b].support||idSort(a,b))[0];
  const pendingDocs=api.requests.filter(r=>r.realm===EMPIRE&&pending(r));
  const higher=pendingDocs.filter(r=>r.chain?.[r.step]==='皇帝');
  const pendingGrant=api.grants.filter(g=>openGrant(g)&&api.realm(g.area)===EMPIRE&&own(g.parent,g.area));
  const grantMoney=pendingGrant.filter(r=>r.resource==='money').reduce((n,g)=>n+g.amount-g.paid,0);
  const grantGrain=pendingGrant.filter(r=>r.resource==='grain').reduce((n,g)=>n+g.amount-g.paid,0);
  const projects=(api.orders||[]).filter(o=>api.realm(o.area)===EMPIRE&&o.status==='施工中');
  const pop=loyalCounties.reduce((n,k)=>n+scalar(forecast(k).pop,0),0);
  const armyAreas=courtAreas.filter(a=>api.militaryInfo(a)?.mutiny);
  const army=api.militaryInfo(EMPIRE);
  const losses=[...loyalCounties].sort((a,b)=>scalar(forecast(b).tax?.moneyLost,0)-scalar(forecast(a).tax?.moneyLost,0)||idSort(a,b));
  const worstLoss=losses[0];
  const nominations=pendingDocs.filter(r=>r.kind==='appointment').length;
  const fiscalForecast=forecast(EMPIRE);
  const descriptions={
   '中书令':['汇整政务要案','辖区财政/秩序异常 '+crisis.length+' 处，现有待行或待审文案 '+pendingDocs.length+' 件；建议先理危急政务'],
   '侍中':['覆核政令程序','待天子裁定 '+higher.length+' 件，所有未结文案 '+pendingDocs.length+' 件；建议逐件核验权限'],
   '尚书令':['核阅百司执行','辖内未结公文 '+pendingDocs.length+'、施工 '+projects.length+' 项；异常辖区 '+crisis.length+' 处'],
   '吏部尚书':['核阅铨选案','现有待任命 '+nominations+' 件，尚待天子裁定 '+higher.length+' 件；不能代皇帝裁定'],
   '户部尚书':['核阅国库请拨','国库实有 '+books[EMPIRE].money+' 贯、'+books[EMPIRE].grain+' 石，未足请拨 '+pendingGrant.length+' 件'],
   '礼部尚书':['察民情与礼教','朝廷辖区当前登记人口 '+pop+'，民情异常辖区 '+crisis.length+' 处；宜先解决民生后议文教'],
   '兵部尚书':['查阅军政状态','羽林卫 '+(army?.troops||0)+' 人，操练 '+scalar(army?.training,0).toFixed(1)+'，辖内已哗变驻军 '+armyAreas.length+' 处'],
   '刑部尚书':['奏陈秩序风险','辖区叛乱 '+crisis.filter(a=>books[a].status==='叛乱').length+' 处、军队哗变 '+armyAreas.length+' 处；仅作风险记录，不擅定罪'],
   '工部尚书':['审视工程储备','在建 '+projects.length+' 项，已预留应按历年进度核销；未批工程不得耗库'],
  };
  for(const s of seats.court||[]){
   const t=descriptions[s.office];if(t&&!rows.some(r=>r.actor===s.actor&&r.ok&&!r.advisory))advice(s.actor,s.office,EMPIRE,t[0],t[1]);
  }
  // The county chief can report concrete shortages when no separate county
  // petition/appropriation authority is exposed. Do not create fictitious decisions.
  for(const a of [...provinces,...countyKeys]){
   const b=books[a],f=forecast(a),actor=leader(a);
   if(rows.some(r=>r.actor===actor&&r.ok)||!(f.unpaid||f.hungry||b.risk>=35))continue;
   const gm=liveGrantGap(a,'money'),gg=liveGrantGap(a,'grain');
   const suggest=actualParent(a)&&(gm>0||gg>0)?{kind:'aid',area:a,data:{resource:gm>=gg?'money':'grain',
    amount:Math.max(1,Math.max(gm,gg)),purpose:'奏议转呈·本辖钱粮缺口'}}:null;
   advice(actor,seats.provinces[a]?'州牧':'太守',a,'察本辖钱粮',
    '库钱 '+b.money+' 贯、库粮 '+b.grain+' 石；预计本级必需 '+f.essentialCash+' 贯、'+f.essentialGrain+' 石，风险 '+b.risk+'；建议先呈请拨款、保必要经费',
    suggest);
  }
  const defaultOwners={'萧关':'雍州','大散关':'直隶','武关':'直隶','潼关':'直隶','剑门关':'益州','井陉关':'冀州','雁门关':'并州','玉门关':'凉州','夔门':'益州','榆关':'幽州','蒲津渡':'直隶','风陵渡':'直隶','孟津渡':'豫州','白马津':'兖州','沙市渡':'荆州','城陵矶渡':'荆州','采石渡':'扬州','瓜洲渡':'扬州'};
  const ownerFn=ctx.postOwner||api.postOwner,infoFn=ctx.postInfo||api.postInfo||ctx.postMilitaryInfo||api.postMilitaryInfo;
  for(const [name,s] of Object.entries(seats.posts||{}).sort(([a],[b])=>idSort(a,b))){
   const a=typeof ownerFn==='function'?ownerFn(name):defaultOwners[name];if(!books[a])continue;
   const u=typeof infoFn==='function'?infoFn(name):null;
   const status=u?'，操练 '+scalar(u.training,0).toFixed(1)+'、实领 '+scalar(u.receivedRate,0).toFixed(1)+'%'+(u.mutiny?'（已哗变）':''):'';
   advice(s.actor,s.office||'守备官',a,'驻地报告 '+name,
    '编制实录 '+scalar(s.troops,0)+' 兵、'+scalar(s.horses,0)+' 马'+status+'；无擅自封锁或离防命令');
  }
 }

  // A private relationship action never enters the public AI decision trace.
  // The interaction engine owns reachability, one active sway, and history.
  // Do at most twelve deterministic attempts per year across the entire realm.
  function annualContacts(){
   const interaction=ctx.interaction;
   if(!interaction||typeof interaction.act!=='function'||typeof interaction.contacts!=='function'||typeof interaction.profile!=='function')return;
   const eligible=Object.keys(officers).filter(id=>{
    const p=person(id),d=disposition(id);
    return p.office&&id!==emperor&&canAct('interaction',p.area||EMPIRE,id)&&(d.social>0||d.patronage>0)&&attr(id).外交>=45;
   }).map(id=>({id,score:attr(id).外交+10*disposition(id).social+8*Math.max(0,disposition(id).patronage)}))
     .sort((a,b)=>b.score-a.score||idSort(a.id,b.id));
   let attempts=0;
   for(const {id} of eligible){
    if(attempts>=12)break;
    try{
     const profile=interaction.profile(id);if(!profile||profile.sway||profile.logs?.some(l=>l.actor===id&&l.year===year&&['gift','bribe','sway','slander','impeach'].includes(l.kind)))continue;
     const targets=(interaction.contacts(id)||[]).filter(c=>c.id&&c.id!==id&&c.id!==ctx.playerActor&&relationship(id,c.id)<80&&relationship(c.id,id)<80&&relationship(id,c.id)>-45)
      .map(c=>({id:c.id,score:relationship(id,c.id)*.40+relationship(c.id,id)*.20+(50-loyal(c.id,id))*.20}))
      .sort((a,b)=>b.score-a.score||idSort(a.id,b.id));
     if(!targets.length)continue;
     attempts++;interaction.act(id,targets[0].id,'sway',{});
    }catch(_){/* private action unavailable; leave legitimate public governance running */}
   }
  }


  // V0.29 deterministic virtual-army policy. Query actual ledger quotes before
  // every filing; never mutate an army, its stores, or an approval directly.
  function annualArmyDecisions(){
   if(!api.armyFormationPlan||!api.armyMandate||typeof api.armyFormationPlan!=='function')return;
   const R=globalThis.ARMY_RULES_V029;if(!R||!globalThis.BATTLE_V029)return;
   if(state.lastArmyAITick===tick)return;state.lastArmyAITick=tick;
   const openKinds=new Set(['armyFormation','armyMandate','armyDisband','armyMarch','armyBattle']);
   const hasOpen=(a,unit=null)=>api.requests.some(r=>openKinds.has(r.kind)&&pending(r)&&(unit?r.data?.unit===unit:r.area===a));
   const view=(a,id)=>{
    // Treasury supplies an internal, actor-scoped read only during inAI; legacy
    // standalone tests without a player can use the public views.
    if(typeof api.armyAIView==='function')return api.armyAIView(a,id);
    if(ctx.playerActor)return null;
    return {units:api.armiesForArea?.(a)||[],sources:api.armyFormationSources?.(a)||[],recruitAreas:api.armyRecruitAreas?.(a)||[],candidates:api.armyCommanderCandidates?.(a)||[]};
   };
   const funded=(a,q)=>q?.ok===true&&!(q.funding?.unfunded?.money||q.funding?.unfunded?.grain||q.supply?.unfunded)&&(a===EMPIRE||!q.funding?.central?.money&&!q.funding?.central?.grain);
   const localEnough=(a,q)=>funded(a,q)&&scalar(q.money,0)<=available(a,'money')&&(q.supply||scalar(q.grain,0)<=available(a,'grain'));
   const unitId=u=>u.unit||u.id||u.area;
   const existing=(v,a)=>v?.units?.filter(u=>u.mobile&&(u.owner||u.area)===a)||[];
   const list=x=>typeof x==='function'?x()||[]:x||[];
   const pick=(actor,rows,except=null)=>[...list(rows)].filter(c=>c.id&&c.id!==ctx.playerActor&&c.id!==actor&&c.id!==except&&automated(c.id)).map(c=>{
    const t=attr(c.id),d=disposition(actor),favor=relationship(actor,c.id);
    // Deliberate personality influence, not permission.
    return {...c,score:t.军事*.60+t.行政*.15+t.外交*.10+courtLoyal(c.id)*.12+favor*(d.patronage>0?.25:.08)+d.loyalty*courtLoyal(c.id)*.04};
   }).sort((a,b)=>b.score-a.score||idSort(a.id,b.id))[0];
   let successful=0;
   const owners=[EMPIRE,...provinces],rank=new Map(owners.map((a,i)=>[a,(i+owners.length-tick%owners.length)%owners.length]));
   const queue=owners.slice().sort((a,b)=>scalar(books[b]?.money,0)+scalar(books[b]?.grain,0)-scalar(books[a]?.money,0)-scalar(books[a]?.grain,0)||rank.get(a)-rank.get(b));

   // V0.30 campaign authority is decided by the real game ledger: local
   // small cases may be the province's responsibility; larger cases are
   // central. A legal task, not independent battle/movement petitions, owns
   // the response and the quarterly map progression.
   const campaignReady=typeof api.armyCampaignTargets==='function'&&typeof api.armyCampaignPlan==='function'&&typeof api.requestArmyCampaign==='function';
   const activeCampaigns=campaignReady&&typeof api.armyCampaigns==='function'?api.armyCampaigns()||[]:[];
   const activeMember=new Set(activeCampaigns.filter(c=>!['已完成','已取消','已驳回','撤销','失败'].includes(c.status)).flatMap(c=>(c.members||[]).map(m=>typeof m==='string'?m:m.unit||m.id||m.area).filter(Boolean)));
   if(campaignReady){
    const candidates=[];
    // Candidate eligibility and actual task size are core authority, not
    // assumptions inferred by the planner from potentially hidden data.
    for(const a of owners){
     const actor=a===EMPIRE?court('兵部尚书'):seats.provinces[a]?.都督?.actor;
     if(!canAct('armyBattle',a,actor))continue;
     for(const target of api.armyCampaignTargets(actor)||[]){
      if(!target?.id||target.kind!==(a===EMPIRE?'central':'local'))continue;
      candidates.push({a,actor,target});
     }
    }
    // One new unique campaign per quarter across the simulated realm; its
    // current members and target are reserved by the core until completion.
    candidates.sort((x,y)=>(x.target.kind===y.target.kind?0:x.target.kind==='local'?-1:1)||idSort(x.target.region||x.target.id,y.target.region||y.target.id)||idSort(x.actor,y.actor));
    const seen=new Set();
    for(const {a,actor,target} of candidates){
     const key=target.region||target.id;if(seen.has(key))continue;seen.add(key);
     const q=api.armyCampaignPlan(target.id,actor);
     if(!q?.ok||q.kind!==target.kind||q.funding?.unfunded?.money||q.funding?.unfunded?.grain||q.supply?.unfunded)continue;
     const row=attempt('armyBattle',a,actor,officeOf(actor),'呈请统一平叛游戏任务','法定'+(target.kind==='local'?'本州都督主责、兵部授权':'中央主责')+'，只由一个游戏任务管理目标；实际成员、行进和结算由核心维护',()=>api.requestArmyCampaign(target.id,actor));
     if(row?.ok){successful++;break;}
    }
   }

   for(const a of queue){
    if(successful>=4)break;
    const actor=a===EMPIRE?court('兵部尚书'):seats.provinces[a]?.都督?.actor;
    if(!automated(actor)||!books[a]||hasOpen(a))continue;
    const v=view(a,actor);if(!v)continue;
    const t=attr(actor),d=disposition(actor),loy=courtLoyal(actor),units=existing(v,a);
    // One discretionary filing per jurisdiction per quarter. Existing requests
    // and the legal approval chain take precedence over all new proposals.
    if(hasOpen(a))continue;
    const fields=units.filter(u=>!u.standing&&unitId(u)!==EMPIRE);
    const sorted=fields.slice().sort((x,y)=>idSort(unitId(x),unitId(y)));
    let result=null;
    // Retain a currently useful lawful commission; expired, low-readiness or
    // unaffordable fictional units are eligible for return, never free upkeep.
    for(const u of sorted){
     const k=unitId(u),m=u.mandate||api.armyMandate(k);
     if(!m||activeMember.has(k)||u.faction||u.mutiny||hasOpen(a,k))continue;
     const old=m.commander;if(old===ctx.playerActor)continue;const needRenew=!m.active||Number.isFinite(m.remaining)&&m.remaining<=2;
     if(!needRenew)continue;
     const safe=available(a,'money')>Math.max(500,scalar(u.expectedPay,0)*.25)&&available(a,'grain')>Math.max(200,scalar(u.expectedGrain,0)*.25);
     const useful=scalar(u.troops,0)>=R.minUnitSize&&scalar(u.readiness,scalar(u.training,50))>=30;
     if((!safe||!useful)&&canAct('armyDisband',a,actor)&&typeof api.armyDisbandPlan==='function'){
      const q=api.armyDisbandPlan(k,actor);if(q?.ok){result=attempt('armyDisband',a,actor,officeOf(actor),'呈请归建 '+u.name,'真实经费紧缺或编制不足，先保现有公共支出',()=>api.requestArmyDisband(k,actor));break;}
     }
     if(canAct('armyMandate',a,actor)&&typeof api.armyMandatePlan==='function'&&safe&&useful){
      const c=old!==ctx.playerActor&&old&&automated(old)?{id:old}:pick(actor,v.candidates);
      if(!c)continue;
      const q=api.armyMandatePlan(k,c.id,actor);if(q?.ok){result=attempt('armyMandate',a,actor,officeOf(actor),'呈请续授 '+u.name,'正式任期即将届满；具备真实资金及兵员，依法呈请续任',()=>api.requestArmyMandate(k,c.id,actor));break;}
     }
    }
    if(result){if(result.ok)successful++;continue;}
    // The NPC general is a separate actor from the military office. Only the
    // legal game mandate may file movement or an abstract conflict report.
    if(!campaignReady&&!globalThis.TACTICS_V030)for(const u of units){
     const k=unitId(u),m=u.mandate||api.armyMandate(k),general=m?.commander;
     if(!m?.active||!automated(general)||general===ctx.playerActor||(m.ministryMobilizationAllowed===false&&general===court('兵部尚书'))||u.mutiny||u.faction||hasOpen(a,k))continue;
     const s=attr(general),gd=disposition(general);
     // Never ask for discretionary action every quarter: a valid recent
     // military filing on this same unit suppresses further requests.
     if(api.requests.some(r=>r.data?.unit===k&&openKinds.has(r.kind)&&r.actor===general&&tick-scalar(r.submittedTick??r.createdTick??r.tick,4*((r.year||year)-1))<4))continue;
     const targets=typeof api.armyAITargets==='function'?api.armyAITargets(k,general)||[]:ctx.playerActor?[]:api.armyBattleTargets?.(k)||[];
     if(targets.length&&canAct('armyBattle',a,general)&&typeof api.armyBattlePlan==='function'&&scalar(u.readiness,50)>=45&&s.军事+gd.courage*8>=55){
      const chosen=[...targets].sort((x,y)=>idSort(x.id,y.id))[0];
      const q=api.armyBattlePlan(k,chosen.id,general);
      if(localEnough(a,q)){result=attempt('armyBattle',a,general,officeOf(general),'呈请处理敌对游戏军案','存在已标记敌对政权，军籍具有效授权且经费可支付；实际结果由游戏结算',()=>api.requestArmyBattle(k,chosen.id,general));break;}
     }
     if(canAct('armyMarch',a,general)&&typeof api.armyMarchPlan==='function'&&m.home&&u.location!==m.home&&(!targets.length||scalar(u.receivedRate,100)<70)&&s.行政+gd.diligence*7>=40){
      const q=api.armyMarchPlan(k,m.home,general);if(localEnough(a,q)){result=attempt('armyMarch',a,general,officeOf(general),'呈请回本军籍驻地','无当前可处理敌对案或饷供趋紧，依法呈请归驻',()=>api.requestArmyMarch(k,m.home,general));break;}
     }
    }
    if(result){if(result.ok)successful++;continue;}
    // A small new independent command is a discretionary investment, not
    // annual universal conscription. Only one non-standing field army per
    // jurisdiction and one new proposal per year; prioritize actual fisc.
    if(fields.length||!canAct('armyFormation',a,actor)||api.requests.some(r=>r.area===a&&r.kind==='armyFormation'&&r.year===year))continue;
    const willingness=t.军事*.55+t.行政*.25+t.外交*.10+t.野心*.10+8*d.courage+5*d.diligence+3*d.loyalty-(100-loy)*.08;
    if(willingness<63||books[a].status==='叛乱'||scalar(books[a].financeHealth,100)<65||available(a,'money')<15000||available(a,'grain')<8000)continue;
    const cand=pick(actor,v.candidates);if(!cand)continue;
    let spec=null;
    const target=R.minUnitSize;
    if(a!==EMPIRE){
     const src=[...list(v.sources)].filter(s=>s.available>=target&&s.troops>=target).sort((x,y)=>y.available-x.available||idSort(x.unit,y.unit))[0];
     if(src)spec={name:a+'·新编军',commander:cand.id,sources:[{unit:src.unit||src.id,troops:target}],recruits:0,composition:{militia:target}};
    }
    if(!spec){
     const r=[...list(v.recruitAreas)].filter(x=>x.available>=target).sort((x,y)=>y.available-x.available||idSort(x.id,y.id))[0];
     if(r)spec={name:a+'·新编军',commander:cand.id,sources:[],recruitArea:r.area||r.id,recruits:target,composition:{militia:target}};
    }
    if(!spec)continue;
    // Prefer a game formation already supported by actual weapon stock; if
    // unavailable, retain ordinary baseline militia rather than fabricate.
    const stock=list(v.stock);if(stock.length&&typeof globalThis.BATTLE_V029!=='undefined'){
     const gear=globalThis.BATTLE_V029.gameGear||{};
     const have={};for(const x of stock){const k=gear[x.templateId];if(k)have[k]=(have[k]||0)+x.quantity;}
     const types=Object.values(globalThis.BATTLE_V029.types||{}).filter(f=>f.id!=='militia'&&f.id!=='imperial'&&Object.keys(f.requires||{}).length&&Object.entries(f.requires||{}).every(([k,n])=>k!=='horses'&&(have[k]||0)>=n*target));
     if(types.length&&t.军事>=65){const aptitude=api.tacticsCatalog?.mainByActor?.[cand.id]?.aptitude,groups=globalThis.TACTICS_V030?.typeClasses||{};const room=x=>(aptitude?.values?.[groups[x.id]]??60)-3*x.maintenance;const candidate=types.sort((x,y)=>room(y)-room(x)||x.maintenance-y.maintenance||idSort(x.id,y.id))[0];spec.composition={[candidate.id]:target};}
    }
    let q=api.armyFormationPlan(a,spec,actor);
    if(!localEnough(a,q)&&Object.keys(spec.composition).join()!=='militia'){spec.composition={militia:target};q=api.armyFormationPlan(a,spec,actor);}
    if(localEnough(a,q)){
     const r=attempt('armyFormation',a,actor,officeOf(actor),'呈请编建 '+spec.name,'依据现职、军事行政、外交、性情与实库储备，采用法定小编制；兵种由实际库存报价核验',()=>api.requestArmyFormation(a,spec,actor));
     if(r?.ok)successful++;
    }
   }
  }

  // Critical appropriations take precedence over discretionary construction.
  // Existing applications are reviewed before new suggestions.
  if(!reviewedAlready){
   releaseApprovedAid();
   provincialNeeds=api.refreshPetitions?.();
   approveGrants();reviewAll();
  }
  if(!reviewOnly){
   for(const p of provinces)inspect(p);
   if(typeof ctx.canImpeach==='function')for(const p of provinces){
    const actor=seats.provinces[p]?.刺史?.actor;if(!canAct('impeachment',p,actor))continue;
    const dispositionInspector=disposition(actor);if(dispositionInspector.diligence<0&&dispositionInspector.integrity<0)continue;
    const targets=[...['州牧','州别驾','都督'].map(role=>({a:p,role})),...children(p).flatMap(a=>['太守','郡丞','都尉'].map(role=>({a,role})))].filter(t=>!hasRequest(t.a,'impeachment')).map(t=>({...t,...ctx.canImpeach(t.a,t.role,actor)})).filter(t=>t.ok).sort((a,b)=>a.power-b.power||b.streak-a.streak);
    if(targets.length){const t=targets[0];attempt('impeachment',t.a,actor,'刺史','弹劾 '+t.role,'连续失职 '+t.streak+' 考次（三年一考），权势 '+t.power+'，达到法定弹劾门槛',()=>api.request('impeachment',t.a,{role:t.role},actor));}
   }
   for(const a of [EMPIRE,...provinces,...countyKeys])train(a);
   for(const a of countyKeys)if(!tax(a))build(a);
   for(const a of [EMPIRE,...provinces])build(a);
   if(!ctx.rotationManaged||year%6===0)for(const p of provinces)nomination(p,[p,...children(p)]);
  rites();
   for(const k of countyKeys)if(actualParent(k)===null&&api.realm(k)===k)nomination(k,[k]);
   annualProvinceRemit();if(!reviewedAlready)reviewAll();memoranda();annualContacts();
  }
  annualArmyDecisions();annualCourtRemit();state.history.push(...rows);
  // Bounded serialized trace, not a new financial entry. Full proposal
  // and payment history still lives in the established treasury books.
  if(state.history.length>12000){const remove=state.history.length-12000;state.history.splice(0,remove);state.historyDropped=(state.historyDropped||0)+remove;}
  return rows;
 }
 return {run,traits};
})();
function runOfficerAI(ctx){return OFFICER_AI_V04.run(ctx);}
if(typeof module!=='undefined')module.exports={run:runOfficerAI,runOfficerAI,traits:OFFICER_AI_V04.traits};
