/* V0.12: personal rank, substantive appointments, court redistribution and six-year rotations. */
const r11E=v=>esc(v??'');
const r11N=v=>typeof v==='number'&&Number.isFinite(v)?fmt(v):'—';
const r11Fail=message=>({ok:false,message});
const r11Name=id=>BY[id]?.name||'未详';
const r11CanSee=id=>!!id&&roleAccess.canSeePerson(id);
const r11CanCandidate=id=>r11CanSee(id)||!!BY[id]&&(A.unassigned||[]).includes(id)&&['皇帝','州牧','太守','吏部尚书','刺史'].includes(r11Actor().office);
const r11Seats=id=>ledger.officeSeats?.(id)||[];
const r11Profile=id=>ledger.career?.profile?.(id);
const r11Actor=()=>roleCurrent();
const r11Options=rows=>rows.map(([v,n])=>'<option value="'+r11E(v)+'">'+r11E(n)+'</option>').join('');
const r11Select=(name,label,rows,required=true)=>'<label>'+r11E(label)+'<select name="'+r11E(name)+'"'+(required?' required':'')+'>'+(required?'<option value="" selected disabled>请选择</option>':'<option value="">不指定</option>')+r11Options(rows)+'</select></label>';
const r11SeatLabel=t=>(!t.area?'未明付款辖区':['全国','帝国'].includes(t.area)?'朝廷':nameOf(t.area))+' · '+t.office;
const r11CurrentSeat=t=>{const s=r11Actor();return t.office===s.office&&t.area===roleAccess.areaOf(s);};
const r11Grade=o=>D.catalog.find(c=>c.name===o)?.grade||'';
const r12Style=id=>ledger.officialStyle?.(id)||null;
const r12Text=(v,fallback='—')=>typeof v==='string'&&v?v:typeof v==='number'?String(v):v?.name||v?.title||fallback;
const r12SeatStyle=t=>r12Style(t.actor)?.appointments?.find(x=>x.office===t.office&&x.area===t.area);
function r12OfficeTitle(t){const title=r12SeatStyle(t)?.title;if(title)return title.replace(/^(兼领|兼任|领)/,'');if(['全国','帝国'].includes(t.area)||!t.area)return t.office||'未任';const area=nameOf(t.area);return t.office==='州牧'?String(area).replace(/州$/,'')+'州牧':t.office==='太守'?String(area).replace(/郡$/,'')+'太守':area+' · '+t.office;}
const r12Money=v=>typeof v==='number'&&Number.isFinite(v)?r11N(v)+' 贯':'—';
function r11VisibleSeats(id,self=false){
 return r11Seats(id).filter(t=>self||roleEmperor()||roleAccess.list().some(raw=>raw.actor===id&&raw.office===t.office&&roleAccess.areaOf(raw)===t.area&&roleAccess.canSeeSeat(raw)));
}
function r11CareerCard(p,self=false){
 if(!p||!r11CanSee(p.id))return '';
 const profile=r11Profile(p.id),seats=r11VisibleSeats(p.id,self),style=r12Style(p.id),comp=ledger.compensation?.(p.id),noble=ledger.nobleCatalog?.find(x=>Number(x.level)===Number(p.nobleLevel??0)),
 conclusion=(self||roleEmperor()||seats.length===r11Seats(p.id).length)?ledger.conclusion?.(p.id):seats.map(t=>r12OfficeTitle(t)).join('、');
 const allVisible=self||roleEmperor()||seats.length===r11Seats(p.id).length, payVisible=self||roleEmperor(),metric=(label,val,subtitle)=>'<div class="r11-metric"><small>'+r11E(label)+'</small><b>'+r11N(val)+'</b><span>'+r11E(subtitle)+'</span></div>';
 const rank=allVisible?profile?.power:null;
 const posts=seats.length?seats.map(t=>{const st=r12SeatStyle(t),grade=st?.grade||r11Grade(t.office),title=(st?.title?.startsWith('兼领')?st.title:r12OfficeTitle(t)),weight=typeof CAREER_POWER_V015!=='undefined'&&typeof CAREER_POWER_V015.office==='function'?CAREER_POWER_V015.office(t.office,grade,t.level):null;return '<article class="r11-office"><div><b>'+r11E(title)+'</b><small>'+r11E(r11SeatLabel(t))+(grade?' · 职品 '+r11E(grade):'')+'</small></div>'+(Number.isFinite(weight)?'<span class="r17-seat-weight" title="每个实职的权势完整累加">+'+r11N(weight)+'<small>权势</small></span>':'')+(self?(r11CurrentSeat(t)?'<span class="r11-pill">当前执职</span>':'<button type="button" data-r11-seat="'+r11E(t.area)+'" data-r11-office="'+r11E(t.office)+'">切换执职</button>'):'')+'</article>';}).join(''):'<p class="r11-empty">目前没有权限范围内的实任官职。</p>';
 const rankText=r12Text(style?.rank,allVisible?'尚无散阶':'未公开'),gradeText=r12Text(style?.grade,'—'),nobleText=r12Text(style?.noble,noble?.name||'无爵');
 const classification='<div class="r11-office"><div><small>个人本官 · 散阶</small><b>'+r11E(allVisible?rankText:'未公开')+'</b></div><span class="r11-pill">'+r11E(allVisible?gradeText:'未公开')+'</span></div><div class="r11-office"><div><small>封爵 · 与差遣分列</small><b>'+r11E(nobleText)+'</b></div><span class="r11-pill">爵位</span></div>';
 const pay=payVisible&&comp?'<h4>官署与个人俸给</h4><div class="r11-pay"><span>个人预估岁俸 <b>'+r12Money(comp.annual)+'</b></span><span>累计实领 <b>'+r12Money(comp.paid)+'</b></span><span>累计欠俸 <b>'+r12Money(comp.arrears)+'</b></span></div>'+(comp.lines?.length?'<details><summary>展开各自署衙拨付、幕僚小吏开支与个人余俸</summary>'+comp.lines.map(line=>{
 const entitlement=['散阶俸','爵禄'].includes(line.office);
 const current=line.active===false?'<small>历史付款记录，不再计入本年预估。</small>':entitlement?'<small>'+r11E(line.office==='散阶俸'?(line.rankName||'散阶'):(line.nobleName||'爵位'))+' · 法定年俸 '+r12Money(line.nominal??line.annual)+' · '+(line.unfunded?'付款辖区未明，本年暂不列支':'由'+r11E(line.payer==='帝国'?'国库':nameOf(line.payer))+'独立列支，一人每年一次')+'</small>':'<small>本署预计总拨 '+r12Money(line.appropriation)+' · 本署抽象幕僚小吏开支 '+r12Money(line.distributed)+' · 本人法定职俸 '+r12Money(line.statutory??line.annual)+'</small><small>本署经费独立，先付幕僚小吏；不分给其他有名官员。</small>';
 const last=line.receivedBudget==null?'':entitlement?'<small>第'+r11N(line.lastYear)+'年实领 '+r12Money(line.receivedBudget)+'</small>':line.payrollScheme!=='institution-fixed-v5'?'<small>历史旧制实领（不按新比例追溯） '+r12Money(line.retained??line.receivedBudget)+'</small>':'<small>第'+r11N(line.lastYear)+'年本署实拨 '+r12Money(line.receivedBudget)+' · 本署幕僚小吏实付 '+r12Money(line.paidToStaff)+' · 本人实留 '+r12Money(line.retained)+'</small>';
 const details=current+last;
 return '<div class="r11-payline"><span>'+r11E(r11SeatLabel(line))+'</span><b>个人 '+r12Money(line.annual)+' / 年</b><small>累计实领 '+r12Money(line.paid)+' · 欠俸 '+r12Money(line.arrears)+'</small>'+details+'</div>';
 }).join('')+'</details>':''):'';
 const vault=self&&ledger.personalTreasury?.(p.id),vaultBox=vault?'<section id="r16-personal-treasury"><h4>个人金库 · 仅本人可见</h4><div class="r11-pay"><span>当前实际余额 <b>'+r12Money(vault.balance)+'</b></span><span>本年第'+r11N(vault.year)+'年实收 <b>'+r12Money(vault.income)+'</b></span><span>最近入账年度 <b>'+(vault.lastIncomeYear?'第'+r11N(vault.lastIncomeYear)+'年 · '+r12Money(vault.lastYearIncome):'暂无')+'</b></span></div><p class="r11-empty">只记录财政实际发给本人的钱款；预估岁俸和欠俸不计入余额，旧档历史收入不追补为金库。</p>'+ (vault.entries?.length?'<details><summary>最近入账记录（最多12笔）</summary>'+vault.entries.slice(-12).reverse().map(e=>'<div class="r11-payline"><span>'+r11E('第'+e.year+'年 · '+(e.payer==='帝国'?'国库':nameOf(e.payer))+' · '+e.category+' · '+e.kind)+'</span><b>+'+r12Money(e.amount)+'</b></div>').join('')+'</details>':'')+'</section>':'';
 const records=Array.isArray(profile?.records)?profile.records:[],rec=(rec)=>{const reviewers=(rec.reviewers||[]).filter(x=>self||roleEmperor()||r11CanSee(x.actor)),reviewerText=reviewers.map(x=>r11Name(x.actor)+(x.source?'（'+x.source+'）':'')+(x.score!=null?' '+r11N(x.score)+'分':' · 待核定')).join('、');return '<article class="r11-record"><div><b>'+r11E((rec.periodStart!=null?'第'+rec.periodStart+'–'+rec.periodEnd+'年':rec.year!=null?'第'+rec.year+'年（旧制）':'')+' '+(rec.office||rec.role||'考成'))+'</b><small>'+r11E(rec.area||'')+' '+r11E(rec.status||'')+'</small></div><strong>'+r11N(rec.score??rec.recommended)+'</strong><p>'+r11E(rec.detail||rec.reason||rec.summary||'')+'</p>'+(reviewerText?'<small>考官：'+r11E(reviewerText)+'</small>':'')+(rec.metrics?.length?'<details class="r11-full"><summary>考成依据</summary>'+rec.metrics.map(m=>'<div class="r11-metric-line"><b>'+r11E(m.name)+'</b><span>'+r11N(m.value)+'</span><small>'+r11E(m.detail||'')+'</small></div>').join('')+'</details>':'')+'</article>';};
 const visibleRecords=records.filter(r=>self||roleEmperor()||r.area&&roleAccess.managed(r.area)&&(r.reviewers?.some(x=>x.actor===ledger.playerActor)||roleAccess.canRead(r.area,'people')||roleAccess.canRead(r.area,'audit')));
 return '<section class="r11-card" id="r11-career"><header><div><small>仕籍 · 实授与封爵</small><h3>'+r11E(conclusion||'未授官职')+'</h3></div><span class="r11-power"><small>累积权势</small><strong>'+r11N(rank)+'</strong></span></header><div class="r11-inner"><div class="r11-metrics">'+metric('从官年资',allVisible?profile?.tenureYears:null,'年')+metric('关系网络',allVisible?profile?.network:null,'人脉')+metric('考成',allVisible?profile?.performance:null,'最近考课')+metric('考课累积',allVisible?profile?.assessmentBalance:null,'历次加减')+metric('实职权势',allVisible?profile?.officeBonus:null,'各职全额累加')+metric('个人权势',allVisible?profile?.personalPower:null,'不含实职')+metric('散阶权势',allVisible?profile?.rankBonus:null,'本官')+metric('爵位权势',profile?.titleBonus,'封爵')+'</div><div class="r17-career-columns"><div class="r17-career-posts"><h4>职爵与本官</h4>'+classification+'<h4>实际差遣 <small>'+seats.length+' 席 · 权势全额累加</small></h4>' +posts+'</div><div class="r17-career-finance">'+vaultBox+pay+'</div></div><h4>三年考课</h4>'+(visibleRecords.length?'<div class="r11-records">'+visibleRecords.slice(-12).reverse().map(rec).join('')+'</div>':'<p class="r11-empty">暂无权限内考课记录；每三年考课、每六年由吏部铨调。</p>')+'</div></section>';
}
function r11CandidateOptions(ids,exclude=''){
 return ids.filter(id=>id!==exclude&&r11CanCandidate(id)).map(id=>{const p=r11Profile(id),s=r11VisibleSeats(id);return [id,r11Name(id)+(s.length?' · '+s.map(t=>t.office).join('、'):' · 在野')+(p?.power!=null?' · 权势 '+r11N(p.power):'')];}).sort((a,b)=>(r11Profile(b[0])?.power??0)-(r11Profile(a[0])?.power??0));
}
function r11ExaminerSeat(s,r){const isState=ledger.scope(r.area)==='州',isCounty=ledger.scope(r.area)==='郡';if(isState)return r.office==='州牧'?s.office==='吏部尚书':s.office==='州牧'&&s.area===r.area;if(isCounty)return r.office==='太守'?s.office==='州牧'&&ledger.parent(r.area)===s.area:s.office==='太守'&&s.area===r.area;if(['全国','帝国'].includes(r.area))return ['中书令','侍中','门下侍中','尚书令','尚书左仆射','尚书右仆射'].includes(r.office)?s.office==='皇帝':['中书令','侍中','门下侍中','尚书令'].includes(s.office);return s.office==='兵部尚书';}
function r11ReviewTargets(s){
 if(!ledger.career?.reviewAssessment)return [];
 return D.people.filter(p=>p.id!==s.actor&&r11CanSee(p.id)).flatMap(p=>(r11Profile(p.id)?.records||[]).filter(r=>r11ExaminerSeat(s,r)&&r.status==='待考定'&&r.reviewers?.some(x=>x.actor===s.actor&&x.score===null)&&Number.isFinite(r.recommended)).map(r=>({id:p.id,r})));
}
function r11Proposals(kind,s){
 const list=roleAccess.list().filter(t=>t.actor!==s.actor&&t.area&&r11CanSee(t.actor));
 return list.filter(t=>roleAccess.canPropose(kind,t.area,{role:t.office},s)).filter((t,i,a)=>a.findIndex(x=>x.area===t.area&&x.office===t.office)===i);
}
const r11Form=(kind,heading,fields,help)=>'<form class="r11-form" data-r11-form="'+kind+'"><h4>'+r11E(heading)+'</h4><div class="r11-form-grid">'+fields+'</div><small>'+r11E(help)+'</small><button type="submit">呈办</button></form>';
const r11Reason='<label class="r11-full">呈办根由<textarea name="reason" rows="2" maxlength="300" placeholder="说明考量"></textarea></label>';
function r12RotationDesk(s){
 if(typeof ledger.rotationPlan!=='function')return '';
 const plan=ledger.rotationPlan()||{},central=['吏部尚书','皇帝'].includes(s.office),rows=central?(plan.rows||[]).filter(r=>!r.actor||r11CanSee(r.actor)):[],pending=rows.filter(r=>['待吏部','待御批'].includes(r.status));
 const recs=(plan.recommendations||[]).filter(r=>central||r.actor===s.actor);if(!central&&!recs.length)return '';
 const actionAllowed=r=>s.office==='皇帝'?r.status==='待御批':r.status==='待吏部';
 const item=r=>'<article class="r11-record"><div><b>'+r11E(r11Name(r.actor))+' · '+r11E(r12OfficeTitle({actor:r.actor,area:r.area,office:r.office}))+'</b><small>'+r11E(r.kind||'铨调')+' · '+r11E(r.status||'尚未呈办')+'</small></div><strong>'+r11N(r.score)+'</strong><p>权势 '+r11N(r.power)+(r.targetArea&&r.targetOffice?' · 建议 '+r11E(r12OfficeTitle({area:r.targetArea,office:r.targetOffice})): '')+(r.replacement&&r11CanCandidate(r.replacement)?' · 接任 '+r11E(r11Name(r.replacement)):'')+'</p><p>'+r11E(r.reason||'')+'</p>'+(actionAllowed(r)&&typeof ledger.decideRotation==='function'&&pending.includes(r)?'<div class="r11-full"><button type="button" data-r12-rotation="'+r11E(r.id)+'" data-r12-approve="yes">准予</button> <button type="button" data-r12-rotation="'+r11E(r.id)+'" data-r12-approve="no">驳回</button></div>':'')+'</article>';
 return '<section class="r11-form"><h4>六年铨调 · '+(s.office==='皇帝'?'御批':s.office==='吏部尚书'?'吏部':'本职荐举')+'</h4><p class="r11-empty">每三年一考课，每六年综合选任；以实绩、官资、关系与权势为依据。'+(plan.cycle!=null?'当前铨期 '+r11E(plan.cycle)+'。':'')+'</p>'+(rows.length?rows.map(item).join('') :'<p class="r11-empty">尚无本期铨调案。</p>')+(recs.length?'<h4>具名荐举登记</h4>'+recs.slice(-40).reverse().map(r=>'<div class="r11-record"><b>'+r11E(r.id+' · '+r11Name(r.data.candidate))+'</b><small>'+r11E(nameOf(r.area)+' '+r.data.role+' · '+r.status)+'</small><p>'+r11E(r.reason||'待六年吏部铨选')+'</p></div>').join(''):'')+'</section>';
}
function r11CareerWorkstation(s,a){
 if(!s||s.actor!==ledger.playerActor||!ledger.career)return '';
 const cards=[],rotation=r12RotationDesk(s);if(rotation)cards.push(rotation);const ids=D.people.map(p=>p.id),available=r11CandidateOptions(A.unassigned||[],s.actor);
 const targets=r11ReviewTargets(s);
 if(targets.length)cards.push(r11Form('review','三年考课 · 本职审核',r11Select('record','待考成官员',targets.map(x=>[x.r.id,r11Name(x.id)+' · '+x.r.office+' · 建议 '+r11N(x.r.recommended)]))+'<label>核定分数<input name="score" type="number" min="0" max="100" required placeholder="0–100"></label>','三年一考，按实绩由法定考官核定；六年一铨。'));
 if(s.office==='皇帝'&&ledger.grantNoble&&ledger.nobleCatalog?.length){
  cards.push(r11Form('noble','皇帝 · 封爵',r11Select('candidate','封授人物',r11CandidateOptions(ids,s.actor))+r11Select('level','爵位',ledger.nobleCatalog.map(n=>[n.level,n.name+(n.salary!=null?' · 爵禄 '+r11N(n.salary)+' 贯':'')])),'仅皇帝可封爵。实际增加爵位权势及法定俸禄，由主要任职所在地财政独立列支。'));
 }
 const appointment=r11Proposals('appointment',s).filter(t=>!a||a==='帝国'||a===t.area||ledger.parent(t.area)===a);
 if(appointment.length){
  const slots=appointment.map(t=>[JSON.stringify([t.area,t.office]),r11SeatLabel(t)+' · 现任 '+r11Name(t.actor)]);
  // Local officers nominate; final authority remains with the authorized appointment chain.
  const held=r11CandidateOptions(ids.filter(id=>r11Seats(id).length),s.actor);
  if(held.length)cards.push(r11Form('appointment','举荐实任候选',r11Select('target','拟任职位',slots)+r11Select('mode','任用方式',[['transfer','建议擢调'],['concurrent','建议兼领']])+r11Select('candidate','实任候选人',held)+r11Select('replacement','调任时原缺接任人',available,false)+r11Reason,'仅提交举荐意见；兼领须累积总权势至少150、同一政权、最多三实职；每一实职权势全额累加；兼领及擢调由吏部审核，按官资、考课与实际权势综合衡量，不属于举荐人直接任命。'));
 }
 if(ledger.career.canImpeach&&s.office==='刺史'){
  const all=roleAccess.list().filter(t=>t.area&&roleAccess.managed(t.area,s)&&t.actor!==s.actor&&roleAccess.managed(t.area));
  const eligible=all.filter(t=>ledger.career.canImpeach(t.area,t.office,s.actor)?.ok);
  if(eligible.length)cards.push(r11Form('impeach','监察 · 正式弹劾',r11Select('target','拟弹劾官员',eligible.map(t=>[JSON.stringify([t.area,t.office]),r11SeatLabel(t)+' · '+r11Name(t.actor)]))+r11Select('replacement','拟接任人',available,false)+r11Reason,'仅对达到考成失职门槛者呈递正式弹章，须经法定审理。州牧适用更严格的门槛。'));
  else cards.push('<div class="r11-empty">监察：职权范围内暂无达到正式弹劾条件的官员。</div>');
 }
 return cards.length?'<section class="r11-card r11-work" id="r11-workstation"><header><div><small>仕途 · 法定权限</small><h3>考课与铨叙</h3></div></header><div class="r11-inner">'+cards.join('')+'</div></section>':'';
}
function r11BindCareer(root,act){
 const actor=ledger.playerActor,initial=r11Actor(),same=()=>ledger.playerActor===actor&&initial.office===r11Actor().office&&initial.area===r11Actor().area;
 const run=fn=>act(()=>{if(!same())return r11Fail('当前扮演身份已改变，请重新打开官署。');const v=fn();if(v===true)return {ok:true,message:'已切换当前执职。'};if(v===false)return r11Fail('无法切换到此职。');return v?.reason&&!v.message?{...v,message:v.reason}:v;});
 root.querySelectorAll('[data-r12-rotation]').forEach(b=>b.onclick=()=>run(()=>{const s=r11Actor(),r=ledger.rotationPlan?.()?.rows?.find(x=>String(x.id)===b.dataset.r12Rotation);if(!r||!['吏部尚书','皇帝'].includes(s.office)||!ledger.decideRotation)return r11Fail('无此铨调权限或案件已失效。');if(s.office==='皇帝'?r.status!=='待御批':r.status!=='待吏部')return r11Fail('非本职铨调案件。');return ledger.decideRotation(r.id,b.dataset.r12Approve==='yes',actor);}));
 root.querySelectorAll('[data-r11-seat]').forEach(b=>b.onclick=()=>run(()=>ledger.selectPlayerSeat?.(b.dataset.r11Seat,b.dataset.r11Office)??false));
 root.querySelectorAll('[data-r11-form]').forEach(f=>f.onsubmit=e=>{
  e.preventDefault();const v=Object.fromEntries(new FormData(f));run(()=>{
   const s=r11Actor(),kind=f.dataset.r11Form;
   if(v.candidate&&!r11CanCandidate(v.candidate))return r11Fail('无权查阅此候选人物。');
   if(kind==='noble')return s.office==='皇帝'&&ledger.grantNoble?ledger.grantNoble(v.candidate,Number(v.level),actor):r11Fail('仅皇帝可封爵。');
   if(kind==='review')return r11ReviewTargets(s).some(x=>String(x.r.id)===v.record)?ledger.career.reviewAssessment(r11ReviewTargets(s).find(x=>String(x.r.id)===v.record).r.id,Number(v.score),actor):r11Fail('非本人待考成官员。');
   const [a,role]=JSON.parse(v.target||'[]');if(!a||!role)return r11Fail('请选择官职。');
   const data={role,replacement:v.replacement||undefined};
   if(v.replacement&&!r11CanCandidate(v.replacement))return r11Fail('无权查阅接任人物。');
   if(kind==='impeach')return s.office==='刺史'&&roleAccess.managed(a,s)&&ledger.career?.canImpeach(a,role,actor)?.ok?ledger.request('impeachment',a,data,actor,v.reason):r11Fail('本职不具备该弹劾权限或考成未达门槛。');
   if(kind==='appointment'){
    if(!roleAccess.canPropose('appointment',a,data,s))return r11Fail('无此荐任职权。');
    return ledger.request('appointment',a,{...data,candidate:v.candidate,concurrent:v.mode==='concurrent'},actor,v.reason);
   }
   return r11Fail('未知仕途操作。');
  });
 });
}
