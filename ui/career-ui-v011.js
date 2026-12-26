/* V0.11: scoped career, appointments and noble dossiers. */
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
const r11SeatLabel=t=>(['全国','帝国'].includes(t.area)?'朝廷':nameOf(t.area))+' · '+t.office;
const r11CurrentSeat=t=>{const s=r11Actor();return t.office===s.office&&t.area===roleAccess.areaOf(s);};
const r11Grade=o=>D.catalog.find(c=>c.name===o)?.grade||'';
function r11VisibleSeats(id,self=false){
 return r11Seats(id).filter(t=>self||roleEmperor()||roleAccess.list().some(raw=>raw.actor===id&&raw.office===t.office&&roleAccess.areaOf(raw)===t.area&&roleAccess.canSeeSeat(raw)));
}
function r11CareerCard(p,self=false){
 if(!p||!r11CanSee(p.id))return '';
 const profile=r11Profile(p.id),seats=r11VisibleSeats(p.id,self),comp=ledger.compensation?.(p.id),noble=ledger.nobleCatalog?.find(x=>Number(x.level)===Number(p.nobleLevel??0)),
 conclusion=(self||roleEmperor()||seats.length===r11Seats(p.id).length)?ledger.conclusion?.(p.id):seats.map(t=>r11SeatLabel(t)).join('、');
 const allVisible=self||roleEmperor()||seats.length===r11Seats(p.id).length, payVisible=self||roleEmperor(),metric=(label,val,subtitle)=>'<div class="r11-metric"><small>'+r11E(label)+'</small><b>'+r11N(val)+'</b><span>'+r11E(subtitle)+'</span></div>';
 const rank=allVisible?profile?.power:null;
 const posts=seats.length?seats.map(t=>'<article class="r11-office"><div><b>'+r11E(t.office)+'</b><small>'+r11E(r11SeatLabel(t))+(r11Grade(t.office)?' · '+r11E(r11Grade(t.office)):'')+'</small></div>'+(self?(r11CurrentSeat(t)?'<span class="r11-pill">当前执职</span>':'<button type="button" data-r11-seat="'+r11E(t.area)+'" data-r11-office="'+r11E(t.office)+'">切换执职</button>'):'')+'</article>').join(''):'<p class="r11-empty">目前没有权限范围内的实任官职。</p>';
 const records=Array.isArray(profile?.records)?profile.records:[],rec=(rec)=>{const reviewers=(rec.reviewers||[]).filter(x=>self||roleEmperor()||r11CanSee(x.actor)),reviewerText=reviewers.map(x=>r11Name(x.actor)+(x.source?'（'+x.source+'）':'')+(x.score!=null?' '+r11N(x.score)+'分':' · 待核定')).join('、');return '<article class="r11-record"><div><b>'+r11E((rec.year!=null?'第'+rec.year+'年':'')+' '+(rec.office||rec.role||'考成'))+'</b><small>'+r11E(rec.area||'')+' '+r11E(rec.status||'')+'</small></div><strong>'+r11N(rec.score??rec.recommended)+'</strong><p>'+r11E(rec.detail||rec.reason||rec.summary||'')+'</p>'+(reviewerText?'<small>考官：'+r11E(reviewerText)+'</small>':'')+(rec.metrics?.length?'<details class="r11-full"><summary>考成依据</summary>'+rec.metrics.map(m=>'<div class="r11-metric-line"><b>'+r11E(m.name)+'</b><span>'+r11N(m.value)+'</span><small>'+r11E(m.detail||'')+'</small></div>').join('')+'</details>':'')+'</article>';};
 const visibleRecords=records.filter(r=>self||roleEmperor()||r.area&&roleAccess.managed(r.area)&&(r.reviewers?.some(x=>x.actor===ledger.playerActor)||roleAccess.canRead(r.area,'people')||roleAccess.canRead(r.area,'audit')));
 return '<section class="r11-card" id="r11-career"><header><div><small>仕籍 · 实授与封爵</small><h3>'+r11E(conclusion||'未授官职')+'</h3></div><span class="r11-power"><small>权势</small><strong>'+r11N(rank)+'</strong></span></header><div class="r11-inner"><div class="r11-metrics">'+metric('从官年资',allVisible?profile?.tenureYears:null,'年')+metric('关系网络',allVisible?profile?.network:null,'人脉')+metric('考成',allVisible?profile?.performance:null,'履职')+metric('实职权势',allVisible?profile?.officeBonus:null,'职务')+metric('爵位权势',profile?.titleBonus,'封爵')+'</div><h4>所领官职 <small>'+seats.length+' 席</small></h4>'+posts+'<h4>爵位与俸禄</h4><div class="r11-noble"><b>'+r11E(noble?.name||'无已知爵位')+'</b>'+(payVisible?'<span>年俸 '+r11N(comp?.annual)+' 贯</span>':'')+'</div>'+(payVisible&&comp?'<div class="r11-pay"><span>累计实领 <b>'+r11N(comp.paid)+' 贯</b></span><span>累计欠俸 <b>'+r11N(comp.arrears)+' 贯</b></span></div>':'')+(payVisible&&comp?.lines?.length?'<details><summary>展开各职、爵位俸禄明细</summary>'+comp.lines.map(line=>'<div class="r11-payline"><span>'+r11E(line.area)+' '+r11E(line.office)+'</span><b>'+r11N(line.annual)+' 贯 / 年</b><small>实领 '+r11N(line.paid)+' · 欠 '+r11N(line.arrears)+'</small></div>').join('')+'</details>':'')+'<h4>历年考成</h4>'+(visibleRecords.length?'<div class="r11-records">'+visibleRecords.slice(-12).reverse().map(rec).join('')+'</div>':'<p class="r11-empty">暂无权限内考成记录；考成将随年度结算更新。</p>')+'</div></section>';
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
function r11CareerWorkstation(s,a){
 if(!s||s.actor!==ledger.playerActor||!ledger.career)return '';
 const cards=[],ids=D.people.map(p=>p.id),available=r11CandidateOptions(A.unassigned||[],s.actor);
 const targets=r11ReviewTargets(s);
 if(targets.length)cards.push(r11Form('review','年度考成 · 本职审核',r11Select('record','待考成官员',targets.map(x=>[x.r.id,r11Name(x.id)+' · '+x.r.office+' · 建议 '+r11N(x.r.recommended)]))+'<label>核定分数<input name="score" type="number" min="0" max="100" required placeholder="0–100"></label>','考成按实绩，由法定考官核定；不能任意改动分数。'));
 if(s.office==='皇帝'&&ledger.grantNoble&&ledger.nobleCatalog?.length){
  cards.push(r11Form('noble','皇帝 · 封爵',r11Select('candidate','封授人物',r11CandidateOptions(ids,s.actor))+r11Select('level','爵位',ledger.nobleCatalog.map(n=>[n.level,n.name+(n.salary!=null?' · 年俸 '+r11N(n.salary)+' 贯':'')])),'仅皇帝可封爵。实际增加爵位权势及法定俸禄。'));
 }
 const appointment=r11Proposals('appointment',s).filter(t=>!a||a==='帝国'||a===t.area||ledger.parent(t.area)===a);
 const concurrent=r11CandidateOptions(ids.filter(id=>r11Seats(id).length&&r11Profile(id)?.power>=80),s.actor);
 if(appointment.length){
  const slots=appointment.map(t=>[JSON.stringify([t.area,t.office]),r11SeatLabel(t)+' · 现任 '+r11Name(t.actor)]);
  // Existing role nomination forms retain normal appointments. Advanced form explicitly requests transfer or concurrency.
  const held=r11CandidateOptions(ids.filter(id=>r11Seats(id).length),s.actor);
  if(held.length)cards.push(r11Form('appointment','升调与兼领',r11Select('target','拟任职位',slots)+r11Select('mode','任用方式',[['transfer','调任（解除原职）'],['concurrent','兼领（保留原职）']])+r11Select('candidate','实任候选人',held)+r11Select('replacement','调任时原缺接任人',available,false)+r11Reason,'兼领须权势达到门槛并经法定审批；调任须妥善补原缺。实际是否可任由吏部及法定机关核准。'));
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
