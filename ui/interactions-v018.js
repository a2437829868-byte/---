/* V0.18 · 官员私下往来、拉拢与依法弹劾。纯规则模块；资金只由宿主账本过账，不另造钱。 */
function makeInteractionsV018({
 officers,relationships,year=()=>1,tick=()=>0,canReach=()=>false,transfer=()=>false,
 minister=()=>null,canImpeachTarget=()=>false,traits=null,evidence=()=>[],canAfford=()=>true,balance=null
}={}){

 const kinds=['gift','bribe','sway','slander','impeach'],statuses=['待审','成立','驳回','撤销'];
 const fresh=()=>({version:1,logSeq:0,caseSeq:0,lastAdvanceTick:-1,logs:[],sways:[],cases:[]});
 let state=fresh();
 const copy=x=>JSON.parse(JSON.stringify(x)),positive=n=>Number.isSafeInteger(n)&&n>0,nonnegative=n=>Number.isSafeInteger(n)&&n>=0;
 const now=()=>tick(),fiscal=t=>Math.floor(t/4)+1,yr=()=>Number.isSafeInteger(year())&&year()>0?year():fiscal(now());
 const known=id=>typeof id==='string'&&!!id&&!!officers&&Object.hasOwn(officers,id)&&!!officers[id],pair=(a,b)=>known(a)&&known(b)&&a!==b;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const ok=(message,extra={})=>({ok:true,message,...extra}),fail=message=>({ok:false,message});
 const clean=(s,max=160)=>typeof s==='string'?s.trim().slice(0,max):'';
 function score(id,keys,fallback=50){
  const p=officers?.[id];if(!p)return fallback;
  let supplied={};try{supplied=typeof traits==='function'?(traits(p)||{}):{};}catch(_){}
  const bag={...p,...p.dims,...p.stats,...p.attributes,...supplied};
  for(const k of keys){const v=bag[k];if(Number.isFinite(v))return clamp(v,0,100);}
  return fallback;
 }
 const integrity=id=>score(id,['廉洁','integrity','honesty','probity']);
 const diplomacy=id=>score(id,['外交','diplomacy','social']);
 const administration=id=>score(id,['行政','administration','admin']);
 const favor=(a,b)=>Number(relationships?.favor?.(a,b)??50);
 const adjust=(field,a,b,d)=>{if(!pair(a,b)||!Number.isFinite(d)||!d)return;const fn=field==='favor'?'adjustFavor':'adjustLoyalty';relationships?.[fn]?.(a,b,d);};
 function reachable(a,b){try{return pair(a,b)&&canReach(a,b)===true;}catch(_){return false;}}
 function legal(a,b){try{return pair(a,b)&&canImpeachTarget(a,b)===true;}catch(_){return false;}}
 function log(actor,target,kind,detail,extra={},at=now()){
  const row={id:++state.logSeq,tick:at,year:fiscal(at),actor,target,kind,detail,...extra};
  state.logs.push(row);return row;
 }
 function blocked(a,b,kind,t){
  const rows=state.logs;
  if(kind==='gift'||kind==='bribe')return rows.some(r=>r.actor===a&&r.target===b&&['gift','bribe'].includes(r.kind)&&r.tick===t);
  if(kind==='slander')return rows.some(r=>r.actor===a&&r.kind==='slander'&&(r.tick===t||r.target===b&&t-r.tick<2));
  if(kind==='sway')return rows.some(r=>r.actor===a&&r.kind==='sway'&&r.phase==='start'&&r.tick===t);
  if(kind==='impeach')return state.cases.some(r=>r.actor===a&&(r.filedTick===t||r.target===b&&(r.status==='待审'||t-r.filedTick<4)));
  return false;
 }
 const gain=n=>clamp(Math.round(2+Math.log2(n+1)*.8),2,10);
 function payment(a,b,amount,kind){
  try{return transfer(a,b,amount,kind)===true;}catch(_){return false;}
 }
 function visibleEvidence(actor,target){
  const used=new Set(state.cases.filter(c=>c.target===target&&['待审','成立'].includes(c.status)).flatMap(c=>c.evidence.map(e=>e.key)));
  const found=new Map();
  const add=(x,source)=>{
   if(!x||typeof x.key!=='string'||!x.key.trim()||x.key.length>200||used.has(x.key)||found.has(x.key)||!Number.isFinite(x.weight)||x.weight<=0)return;
   const detail=clean(x.detail||x.label,200);if(!detail)return;
   found.set(x.key,{key:x.key,detail,weight:clamp(Math.round(x.weight),1,100),source,...(nonnegative(x.tick)?{tick:x.tick}:{})});
  };
  for(const r of state.logs){
   // The petitioner must have been a participant in the real recorded act:
   // knowing a distant stranger's private affair is not automatic evidence.
   if(r.actor===actor&&r.target===target&&r.kind==='bribe'&&r.accepted===true)
    add({key:'interaction:'+r.id,detail:'具名私下往来：被弹劾人收受本人贿金 '+r.amount+' 贯。',weight:70,tick:r.tick},'interaction');
   else if(r.actor===target&&r.target===actor&&r.kind==='bribe')
    add({key:'interaction:'+r.id,detail:'具名私下往来：被弹劾人曾向本人行贿 '+r.amount+' 贯（'+(r.accepted?'已收受':'已拒绝')+'）。',weight:60,tick:r.tick},'interaction');
   else if(r.actor===target&&r.target===actor&&r.kind==='slander')
    add({key:'interaction:'+r.id,detail:'被弹劾人曾直接诋毁本人，有具名往来记录。',weight:35,tick:r.tick},'interaction');
  }
  let extra=[];try{extra=evidence(actor,target);}catch(_){}
  if(Array.isArray(extra))for(const e of extra)add(e,'record');
  return [...found.values()].sort((a,b)=>b.weight-a.weight||a.key.localeCompare(b.key)).slice(0,8);
 }
 function act(actor,target,kind,options={}){
  const t=now();if(!nonnegative(t)||!kinds.includes(kind)||!pair(actor,target))return fail('人物或互动类型无效');
  if(!reachable(actor,target))return fail('当前人物无法接触此人');
  if(blocked(actor,target,kind,t))return fail(kind==='impeach'?'近期已呈递同类案件，或本季已弹劾他人':'本季已进行此类往来，请勿重复');
  const o=options&&typeof options==='object'?options:{};
  if(kind==='gift'||kind==='bribe'){
   const n=o.amount;if(!positive(n))return fail('金额必须为正整数贯');
   try{if(typeof canAfford==='function'&&canAfford(actor,n)!==true||typeof balance==='function'&&!(balance(actor)>=n))return fail('个人私金不足，无法提出此金额');}
   catch(_){return fail('无法核实个人私金余额');}
   if(kind==='gift'){
    if(!payment(actor,target,n,kind))return fail('个人私金不足，礼金未转移');
    const d=gain(n);adjust('favor',target,actor,d);adjust('favor',actor,target,1);
    const row=log(actor,target,kind,'赠送私金 '+n+' 贯；收礼人对赠礼人好感 +'+d,{amount:n,accepted:true,delta:d});
    return ok(row.detail,{accepted:true,amount:n,id:row.id,delta:d});
   }
   // Deterministic acceptance: integrity is the main resistance, not
   // an arbitrary coin flip. Money can improve the temptation but never buy approval.
   const temptation=20+Math.min(40,4*Math.log2(n+1))+.18*favor(target,actor)+.2*diplomacy(actor)-.85*integrity(target);
   const accepted=integrity(target)<85&&temptation>=35;
   if(!accepted){
    adjust('favor',target,actor,-3);adjust('loyalty',target,actor,-5);
    const row=log(actor,target,kind,'试图行贿 '+n+' 贯；对方拒绝，未发生转账，对方信任降低',{amount:n,accepted:false,delta:-3});
    return ok(row.detail,{accepted:false,amount:0,id:row.id,delta:-3});
   }
   if(!payment(actor,target,n,kind))return fail('个人私金不足，贿金未转移');
   const d=Math.min(14,gain(n)+4);adjust('favor',target,actor,d);adjust('loyalty',target,actor,2);adjust('favor',actor,target,1);
   const row=log(actor,target,kind,'私下行贿 '+n+' 贯；对方收受，留下实际资金往来记录，不等于取得公权或承诺核准',{amount:n,accepted:true,delta:d});
   return ok(row.detail,{accepted:true,amount:n,id:row.id,delta:d});
  }
  if(kind==='sway'){
   if(state.sways.some(s=>s.actor===actor))return fail('一人同时只能拉拢一名人物，请先结束当前拉拢');
   const s={actor,target,startedTick:t,lastTick:t,endTick:t+4,remaining:4};
   state.sways.push(s);log(actor,target,'sway','开始拉拢，计划持续四个季度',{phase:'start'});
   return ok('已开始拉拢，之后每季度推进；同一人只可维持一项拉拢',{sway:copy(s)});
  }
  if(kind==='slander'){
   adjust('favor',target,actor,-8);adjust('loyalty',target,actor,-5);adjust('favor',actor,target,-3);
   let audience=null;try{const sup=relationships?.superiorOf?.(target);if(sup!==actor&&sup!==target&&reachable(actor,sup)&&reachable(sup,target))audience=sup;}catch(_){}
   // A reachable superior may heed a credible speaker, but cannot change a
   // distant invisible official merely by pushing a global opinion modifier.
   const believed=!!audience&&.5*diplomacy(actor)+.3*integrity(actor)+.2*favor(audience,actor)>=65;
   if(audience){if(believed)adjust('favor',audience,target,-4);else adjust('favor',audience,actor,-3);}
   const row=log(actor,target,kind,believed?'公开诋毁，直属上级采信传言；被诋毁人对本人好感及信任降低':'诋毁对方；被诋毁人对本人好感及信任降低，未形成采信记录',{delta:-8,...(audience?{audience,believed}:{})});
   return ok(row.detail,{id:row.id,believed,delta:-8});
  }
  if(kind==='impeach'){
   const head=minister();if(!known(head))return fail('吏部尚书空缺，暂不能受理弹劾');
   if(head===actor||head===target)return fail('现任吏部尚书为当事人，须回避，暂不能受理本案');
   if(!legal(actor,target))return fail('现职或辖权不允许弹劾此人');
   const reason=clean(o.reason);if(!reason)return fail('弹劾须填写具体缘由');
   const proof=visibleEvidence(actor,target),r={id:++state.caseSeq,actor,target,reason,evidence:proof,status:'待审',filedTick:t,readyTick:t+1,deadlineTick:t+3,filedYear:yr()};
   state.cases.push(r);log(actor,target,kind,'呈吏部弹劾 #'+r.id+(proof.length?'；附已记录证据 '+proof.length+' 项':'；附陈述，未有已记录客观证据'),{caseId:r.id});
   return ok('已呈吏部，最早下一季度审理；仅经查证成立者计入考课',{id:r.id,caseId:r.id,case:copy(r)});
  }
  return fail('未知互动');
 }
 function stopSway(actor){
  const s=state.sways.find(x=>x.actor===actor);if(!s)return fail('没有正在拉拢的人物');
  state.sways=state.sways.filter(x=>x!==s);log(s.actor,s.target,'sway','主动中止拉拢',{phase:'stopped'});return ok('已停止拉拢');
 }
 function decide(actor,r,approve,at=now(),npc=false){
  if(!r||r.status!=='待审')return fail('无待审案件');
  if(actor!==minister()||!known(actor))return fail('仅现任吏部尚书有权审理');
  if(actor===r.actor||actor===r.target)return fail('当事人必须回避');
  if(at<r.readyTick)return fail('案卷仍在传递，最早下一季度审理');
  if(at>r.deadlineTick)return fail('审理期限已届满');
  if(!legal(r.actor,r.target)){
   r.status='撤销';r.decidedTick=at;r.decidedYear=fiscal(at);r.reviewer=actor;r.decisionReason='原当事人职权或辖域已变更，本案撤销';return ok(r.decisionReason,{case:copy(r)});
  }
  const used=new Set(state.cases.filter(c=>c!==r&&c.target===r.target&&c.status==='成立').flatMap(c=>c.evidence.map(e=>e.key)));
  const proof=r.evidence.filter(e=>!used.has(e.key));
  if(approve&&!proof.length)return fail('无独立、未使用的可核查证据，不能判定弹劾成立');
  r.status=approve?'成立':'驳回';r.decidedTick=at;r.decidedYear=fiscal(at);r.reviewer=actor;r.reviewSource=npc?'官员自主':'玩家';
  r.decisionReason=approve?'依据 '+proof.length+' 项有记录且未重复使用的证据，弹劾成立，计入被弹劾人本年度考课。':proof.length?'吏部复核后不予成立；本案不扣考课。':'未提交可核查的客观证据，驳回；本案不扣考课。';
  if(approve){adjust('favor',r.target,r.actor,-6);adjust('loyalty',r.target,r.actor,-3);adjust('favor',actor,r.actor,2);}
  else{adjust('favor',r.target,r.actor,-3);if(!proof.length){adjust('favor',actor,r.actor,-3);adjust('loyalty',actor,r.actor,-2);}}
  log(r.actor,r.target,'impeach','吏部裁决 #'+r.id+'：'+r.status,{caseId:r.id,phase:'review',reviewer:actor},at);
  return ok(r.decisionReason,{id:r.id,case:copy(r),status:r.status});
 }
 function review(actor,caseId,approve){
  if(typeof approve!=='boolean')return fail('必须明确核准或驳回');
  return decide(actor,state.cases.find(r=>r.id===Number(caseId)),approve);
 }
 function advance(at,playerActor=null,autonomy=true){
  if(!nonnegative(at)||at<=state.lastAdvanceTick)return [];
  const events=[];
  for(const s of [...state.sways]){
   for(let q=s.lastTick+1;q<=Math.min(at,s.endTick);q++){
    if(!reachable(s.actor,s.target)){
     log(s.actor,s.target,'sway','接触条件已失效，结束拉拢',{phase:'stopped'},q);
     state.sways=state.sways.filter(x=>x!==s);break;
    }
    const d=clamp(2+Math.floor(diplomacy(s.actor)/40),2,4);adjust('favor',s.target,s.actor,d);
    s.lastTick=q;s.remaining=Math.max(0,s.endTick-q);
    events.push(copy(log(s.actor,s.target,'sway','季度拉拢推进：对方好感 +'+d,{phase:'progress',delta:d},q)));
    if(!s.remaining){state.sways=state.sways.filter(x=>x!==s);break;}
   }
  }
  for(const r of state.cases.filter(c=>c.status==='待审')){
   if(at>r.deadlineTick){r.status='撤销';r.decidedTick=at;r.decidedYear=fiscal(at);r.decisionReason='审理期限届满，未裁决的案卷终止；不扣考课';events.push(copy(r));continue;}
   if(!autonomy||at<r.readyTick)continue;
   const head=minister();if(!known(head)||head===playerActor||head===r.actor||head===r.target)continue;
   // Objective evidence is a hard prerequisite. The official's integrity,
   // skill and directional favors change the bar for weak documented cases.
   const strength=Math.min(100,r.evidence.reduce((n,e)=>n+e.weight,0));
   const bias=(favor(head,r.target)-favor(head,r.actor))*.16;
   const threshold=clamp(43+(integrity(head)-50)*.16-(administration(head)-50)*.08+bias,25,70);
   const out=decide(head,r,r.evidence.length>0&&strength>=threshold,at,true);
   if(!out.ok&&out.message.includes('证据'))events.push(decide(head,r,false,at,true));else events.push(out);
  }
  state.lastAdvanceTick=at;return events;
 }
 function profile(actor){
  if(!known(actor))return {sway:null,logs:[],cases:[],pendingImpeachments:0,ministerInbox:[]};
  const isMinister=actor===minister(),cases=state.cases.filter(c=>c.actor===actor||c.target===actor||c.reviewer===actor||isMinister);
  const inbox=isMinister?cases.filter(c=>c.status==='待审'):[];
  return copy({sway:state.sways.find(s=>s.actor===actor)||null,
   logs:state.logs.filter(r=>r.actor===actor||r.target===actor||r.audience===actor||r.reviewer===actor).slice(-120),
   cases,pendingImpeachments:cases.filter(c=>c.status==='待审').length,ministerInbox:inbox});
 }
 // One fiscal year's upheld decisions only: assessment aggregates years itself.
 function penalty(actor,y){return Math.min(20,5*state.cases.filter(c=>c.target===actor&&c.status==='成立'&&c.decidedYear===y).length);}
 function validate(data){
  if(data==null)return true;
  if(!data||data.version!==1||!nonnegative(data.logSeq)||!nonnegative(data.caseSeq)||!Number.isSafeInteger(data.lastAdvanceTick)||data.lastAdvanceTick< -1||
   !Array.isArray(data.logs)||!Array.isArray(data.sways)||!Array.isArray(data.cases))return false;
  if(data.logs.some(x=>!x||typeof x!=='object')||data.cases.some(x=>!x||typeof x!=='object')||data.sways.some(x=>!x||typeof x!=='object'))return false;
  const intset=(rows)=>new Set(rows.map(x=>x.id)).size===rows.length;
  if(!intset(data.logs)||!intset(data.cases)||new Set(data.sways.map(s=>s?.actor)).size!==data.sways.length)return false;
  if(data.logs.some(r=>!r||!positive(r.id)||r.id>data.logSeq||!pair(r.actor,r.target)||!nonnegative(r.tick)||r.year!==fiscal(r.tick)||!kinds.includes(r.kind)||typeof r.detail!=='string'||
   (['gift','bribe'].includes(r.kind)&&(!positive(r.amount)||typeof r.accepted!=='boolean'))||
   (r.audience!=null&&!known(r.audience))||(r.reviewer!=null&&!known(r.reviewer))))return false;
  if(data.sways.some(s=>!s||!pair(s.actor,s.target)||!nonnegative(s.startedTick)||!nonnegative(s.lastTick)||s.lastTick<s.startedTick||s.endTick!==s.startedTick+4||
   s.lastTick>=s.endTick||s.remaining!==s.endTick-s.lastTick))return false;
  const used=new Set(),caseIds=new Set(data.cases.map(c=>c.id)),logsById=new Map(data.logs.map(r=>[r.id,r]));
  for(const c of data.cases){
   if(!c||!positive(c.id)||c.id>data.caseSeq||!pair(c.actor,c.target)||!statuses.includes(c.status)||typeof c.reason!=='string'||!clean(c.reason)||c.reason.length>160||
    !nonnegative(c.filedTick)||c.readyTick!==c.filedTick+1||c.deadlineTick!==c.filedTick+3||c.filedYear!==fiscal(c.filedTick)||!Array.isArray(c.evidence)||c.evidence.length>8||
    new Set(c.evidence.map(e=>e?.key)).size!==c.evidence.length)return false;
   for(const e of c.evidence){
    if(!e||typeof e.key!=='string'||!e.key.trim()||e.key.length>200||typeof e.detail!=='string'||!clean(e.detail)||!positive(e.weight)||e.weight>100||!['interaction','record'].includes(e.source))return false;
    if(e.source==='interaction'){
     const lid=Number(e.key.split(':')[1]),r=logsById.get(lid);
     if(e.key!=='interaction:'+lid||!r||r.tick>c.filedTick||
       !(r.actor===c.actor&&r.target===c.target&&r.kind==='bribe'&&r.accepted===true||
         r.actor===c.target&&r.target===c.actor&&['bribe','slander'].includes(r.kind)))return false;
    }
    if(['待审','成立'].includes(c.status)){const k=c.target+'/'+e.key;if(used.has(k))return false;used.add(k);}
   }
   if(c.status!=='待审'&&(!nonnegative(c.decidedTick)||c.decidedTick<c.readyTick||c.decidedYear!==fiscal(c.decidedTick)))return false;
   if(['成立','驳回'].includes(c.status)&&(!known(c.reviewer)||c.reviewer===c.actor||c.reviewer===c.target||c.decidedTick>c.deadlineTick))return false;
   if(c.status==='成立'&&!c.evidence.length)return false;
  }
  if(data.logs.some(r=>r.caseId!=null&&!caseIds.has(r.caseId)))return false;
  // Validate reconstructed cooldown history, not just mutable counters.
  const payments=new Set(),slanders=new Set(),swayStarts=new Set(),filed=new Set(),pairFiled=new Map(),slanderPair=new Map();
  for(const r of [...data.logs].sort((a,b)=>a.tick-b.tick||a.id-b.id)){
   if(['gift','bribe'].includes(r.kind)){const k=r.actor+'/'+r.target+'/'+r.tick;if(payments.has(k))return false;payments.add(k);}
   if(r.kind==='sway'&&r.phase==='start'){const k=r.actor+'/'+r.tick;if(swayStarts.has(k))return false;swayStarts.add(k);}
   if(r.kind==='slander'){const k=r.actor+'/'+r.tick,p=r.actor+'/'+r.target;if(slanders.has(k)||(slanderPair.has(p)&&r.tick-slanderPair.get(p)<2))return false;slanders.add(k);slanderPair.set(p,r.tick);}
  }
  for(const r of [...data.cases].sort((a,b)=>a.filedTick-b.filedTick||a.id-b.id)){
   const k=r.actor+'/'+r.filedTick,p=r.actor+'/'+r.target;if(filed.has(k)||(pairFiled.has(p)&&r.filedTick-pairFiled.get(p)<4))return false;filed.add(k);pairFiled.set(p,r.filedTick);
  }
  return true;
 }
 function load(data){if(!validate(data))return false;state=data==null?fresh():copy(data);return true;}
 return {act,review,advance,profile,penalty,stopSway,save:()=>copy(state),validate,load};
}
if(typeof module!=='undefined')module.exports={makeInteractionsV018};
