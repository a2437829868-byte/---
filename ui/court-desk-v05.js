/* V0.5: the throne's actionable inbox, subordinate agency watchlists, and a searchable archive. */
const V05_CASE_GROUPS=[['emperor','皇帝待批','御批'],['ministries','三省六部','部议'],['local','州郡审批','地方'],['progress','执行与候款','执行'],['history','已办档案','存档']];
const V05_MINISTRIES=['吏部','户部','礼部','兵部','刑部','工部','中书令','尚书令'];
const V05_CASE_PAGE=12;
const v05DeskStates=new Map();
function v05Quarter(){return [1,2,3,4].includes(Number(ledger.quarter))?Number(ledger.quarter):1;}
function v05Tick(){return Number.isInteger(ledger.tick)?ledger.tick:(ledger.year-1)*4+v05Quarter()-1;}
function v05Date(tick){if(!Number.isInteger(tick)||tick<0)return '—';return '第'+(Math.floor(tick/4)+1)+'年·'+(tick%4+1)+'季';}
function v05DateLabel(){return ledger.dateLabel||'第'+ledger.year+'年·第'+v05Quarter()+'季度';}
function v05CaseAgency(c){
 if(c.caseType==='grant')return c.parent==='帝国'?'户部':ledger.scope(c.parent)==='州'?'州牧':'太守';
 return c.chain?.[c.step]||'';
}
function v05CaseTitle(c){
 if(c.caseType==='grant')return '请拨'+(c.resource==='money'?'钱款':'粮食')+' · '+nameOf(c.area);
 return requestTitle(c);
}
function v05CaseSubmitted(c){return Number.isInteger(c.submittedTick)?c.submittedTick:(Math.max(1,Number(c.year)||1)-1)*4+Math.max(0,(Number(c.quarter)||1)-1);}
function v05CaseTiming(c){
 let t=null;if(typeof ledger.caseTiming==='function')t=ledger.caseTiming(c)||null;
 if(t)return t;
 return {ready:true,readyTick:v05CaseSubmitted(c),deadlineTick:undefined,remaining:undefined,age:Math.max(0,v05Tick()-v05CaseSubmitted(c)),overdue:false};
}
function v05CaseGroup(c){
 const active=c.caseType==='grant'?['待审核','部分拨付','待款'].includes(c.status):c.status==='待审核';
 if(active){
  if(v05CaseTiming(c).overdue)return 'history';
  const agency=v05CaseAgency(c);
  if(agency==='皇帝')return 'emperor';
  if(V05_MINISTRIES.includes(agency))return 'ministries';
  return 'local';
 }
 return ['待资金','待生效','执行中'].includes(c.status)?'progress':'history';
}
function v05ScopeCases(a){
 const sc=ledger.scope(a),realm=ledger.realm(a);
 const match=r=>ledger.realm(r.area)===realm&&(a==='帝国'||r.area===a||sc==='州'&&ledger.prov(r.area)===a||(r.caseType==='grant'&&r.parent===a));
 return [...ledger.requests.map(r=>({...r,caseType:'request'})),...(ledger.grants||[]).map(r=>({...r,caseType:'grant'}))].filter(match);
}
function caseDeskCounts(a){
 const counts={emperor:0,ministries:0,local:0,progress:0,history:0,emperorReady:0};
 for(const c of v05ScopeCases(a)){const group=v05CaseGroup(c);counts[group]++;if(group==='emperor'&&v05CaseTiming(c).ready)counts.emperorReady++;}
 return counts;
}
function v05DeskState(a){
 if(!v05DeskStates.has(a))v05DeskStates.set(a,{group:a==='帝国'?'emperor':'local',query:'',agency:'',readiness:'',page:0});
 return v05DeskStates.get(a);
}
function v05ResetDesk(a,group){
 v05DeskStates.set(a,{group:group||(a==='帝国'?'emperor':'local'),query:'',agency:'',readiness:'',page:0});
}
function v05SearchText(c){
 const candidates=c.data||{};
 return [c.id,"#"+c.id,c.kind,c.area,nameOf(c.area),c.parent,c.parent&&nameOf(c.parent),c.actor,BY[c.actor]?.name,candidates.candidate,BY[candidates.candidate]?.name,candidates.role,candidates.destination,candidates.to,candidates.building,candidates.purpose,...(candidates.rates||[]).map(x=>x.area),c.status,c.source,v05CaseTitle(c),v05CaseAgency(c),c.message,v05Date(v05CaseSubmitted(c))].filter(x=>x!==undefined&&x!==null).join(' ').toLowerCase();
}
function v05CaseNumber(c){return '#'+c.id;}
function v05Authorized(a,c){
 if(typeof roleAccess!=='undefined'&&ledger.playerActor)return c.caseType==='grant'?roleAccess.canGrant(c):roleAccess.canReview(c);
 const sc=ledger.scope(a),agency=v05CaseAgency(c);
 if(c.caseType==='grant')return c.parent===a;
 if(c.status!=='待审核')return false;
 return sc==='帝国'?ledger.realm(c.area)==='帝国'&&!['州牧','太守'].includes(agency):sc==='州'?agency==='州牧'&&ledger.prov(c.area)===a:agency==='太守'&&c.area===a;
}
function v05LocalJump(c){
 if(c.caseType==='grant')return c.parent;
 const agency=v05CaseAgency(c);
 if(agency==='州牧')return ledger.prov(c.area);
 if(agency==='太守')return c.area;
 return '帝国';
}
function v05TimingHtml(c,t,group){
 const submitted=v05Date(v05CaseSubmitted(c)),due=v05Date(t.deadlineTick);
 if(group==='history'||group==='progress')return '<div class="v05-case-time"><span>呈递 <b>'+submitted+'</b></span><span>时限 <b>'+due+'</b></span><span>当前 <b>'+esc(c.status)+'</b></span></div>';
 const arrived=t.ready?'已到案 · 可批':'在途 · '+v05Date(t.readyTick??t.nextTick)+'到案';
 return '<div class="v05-case-time"><span>呈递 <b>'+submitted+'</b></span><span class="'+(t.ready?'v05-can':'v05-wait')+'">时程 <b>'+esc(arrived)+'</b></span><span class="'+(t.remaining===0?'v05-urgent':'')+'">时限 <b>'+due+(Number.isInteger(t.remaining)?' · 余'+t.remaining+'季':'')+'</b></span></div>';
}
function v05CaseCard(a,c,group){
 const agency=v05CaseAgency(c),t=v05CaseTiming(c),active=['emperor','ministries','local'].includes(group),ready=active&&t.ready&&!t.overdue,authorized=v05Authorized(a,c),title=v05CaseTitle(c);
 const chips=c.caseType==='grant'?'<span class="v05-step current">'+esc(agency)+'</span>':'<div class="v05-chain">'+(c.chain||[]).map((v,i)=>'<span class="v05-step '+(i<c.step?'done':i===c.step&&c.status==='待审核'?'current':'')+'">'+esc(v)+(i<c.step?' ✓':'')+'</span>').join('<i>›</i>')+'</div>';
 const currentStatus=active?(t.ready?'已到案':'在途'):(t.overdue&&c.status==='待审核'?'逾期':c.status);
 let actions='';
 if(active&&authorized&&ready&&c.caseType==='request'){
  const label=(ledger.playerActor?'本职':'代行')+agency+' · 准';
  if(agency==='皇帝'){
   actions='<button class="primary" data-v05-review-open="'+c.id+'" data-agency="'+esc(agency)+'"> '+(c.vetoes?'复议封驳':'御批裁决')+' ›</button>';
  }else{
   actions='<button class="primary" data-review="'+c.id+'" data-agency="'+esc(agency)+'">'+esc(label)+'</button><button data-reject="'+c.id+'" data-agency="'+esc(agency)+'">驳回</button>';
  }
 }
 if(active&&authorized&&ready&&c.caseType==='grant'){
  const left=Math.max(0,Number(c.amount)-Number(c.paid)),b=ledger.books?.[a]?.[c.resource],cap=Math.max(0,Math.min(left,Number.isFinite(b)?b:left));
  actions='<label class="v05-grant-value">准拨 <input data-v05-grant-input="'+c.id+'" aria-label="准拨金额" type="number" min="1" max="'+left+'" step="1" value="'+cap+'"></label><button class="primary" data-v05-grant="'+c.id+'" '+(cap<=0?'disabled':'')+'>核拨</button><button data-v05-reject-grant="'+c.id+'">驳回</button>';
 }
 if(c.caseType==='grant'&&c.requestId)actions+='<button data-v05-forward="'+c.requestId+'">查阅转呈案 #'+c.requestId+' ›</button>';
 if(active&&!authorized){
  const target=v05LocalJump(c);
  if(target!==a)actions='<button data-v05-jump="'+esc(target)+'" data-v05-jump-group="'+esc(group)+'">前往'+esc(agency||'办理机关')+' ›</button>';
 }
 if(active&&!ready&&authorized)actions='<button disabled title="奏议仍在传递，须到案后才能审批">尚未到案</button>';
 if(c.caseType==='request'&&group==='progress'&&c.status==='待资金'&&(!ledger.playerActor||c.actor===ledger.playerActor))actions+='<button data-retry="'+c.id+'">补款后重试</button>';
 if(c.caseType==='request'&&['待审核','待资金','执行中'].includes(c.status)&&(!ledger.playerActor||c.actor===ledger.playerActor))actions+='<button class="quiet" data-cancel="'+c.id+'">撤销</button>';
 if(ledger.playerActor&&typeof roleOpenPetition==='function'){const type=c.caseType==='grant'?'grant':'request';actions='<button data-v05-open-document="'+esc(c.id)+'" data-case-type="'+type+'">阅奏专窗 ›</button>';}
 const elevated=active&&c.caseType==='grant'&&c.parent==='帝国'&&ledger.threshold&&c.amount>=ledger.threshold('户部',c.resource);
 const grantText=(elevated?'<p class="v05-message">本案累计核拨达到 '+fmt(ledger.threshold('户部',c.resource))+(c.resource==='money'?' 贯':' 石')+' 将转中书令、尚书令审议。</p>':'')+(c.caseType==='grant'?'<div class="v05-grant-summary">申请 '+fmt(c.amount)+' '+(c.resource==='money'?'贯':'石')+' · 已实拨 '+fmt(c.paid||0)+' · 未拨 '+fmt(Math.max(0,c.amount-(c.paid||0)))+'</div>':'');
 const reviews=c.reviews||[];
 const remitSummary=typeof v06CaseSummary==='function'?v06CaseSummary(c):'';
 const history=reviews.length?'<details class="v05-review-history"><summary>办理记录 '+reviews.length+' 条</summary>'+reviews.map(r=>'<p>'+esc(r.agency||'办理机关')+' · '+esc(BY[r.actor]?.name||r.actor||'')+' · '+esc(r.approve===true?'核准':r.approve===false?'驳回':r.result||r.action||r.status||'已办理')+' · '+v05Date(Number.isInteger(r.tick)?r.tick:(Math.max(1,Number(r.year)||1)-1)*4+Math.max(0,(r.quarter||1)-1))+'</p>').join('')+'</details>':'';
 return '<article class="v05-case-card '+(active&&ready?'ready':'')+(group==='emperor'?' emperor':'')+'" data-v05-case="'+c.id+'"><div class="v05-case-top"><small>'+v05CaseNumber(c)+'</small><strong>'+esc(title)+'</strong><span class="v05-state '+(active?(ready?'ready':'wait'):group==='history'?(c.status==='已完成'||c.status==='已拨足'?'done':'muted'):'wait')+'">'+esc(currentStatus)+'</span></div><div class="v05-case-origin"><button class="v05-text-button" data-v05-area="'+esc(c.area)+'">'+esc(nameOf(c.area))+'</button><span>'+esc(BY[c.actor]?.name||c.actor||'申报机关')+'</span><span>'+esc(c.source||'政务申报')+'</span></div>'+v05TimingHtml(c,t,group)+chips+grantText+remitSummary+(c.message?'<p class="v05-message">'+esc(c.message)+'</p>':'')+history+(actions?'<div class="v05-case-actions">'+actions+'</div>':'')+'</article>';
}
function caseDeskPanel(a,view){
 const state={...v05DeskState(a),...view},counts=caseDeskCounts(a),sc=ledger.scope(a),realm=ledger.realm(a);
 const scopeDesc=a==='帝国'?'朝廷辖区 · 依当前审批机关分类':nameOf(a)+' · 本级及直属案牍';
 let cases=v05ScopeCases(a).filter(c=>v05CaseGroup(c)===state.group);
 const agencies=[...new Set(cases.map(v05CaseAgency).filter(Boolean))].sort();
 const query=String(state.query||'').trim().toLowerCase();
 if(query)cases=cases.filter(c=>/^#\d+$/.test(query)?v05CaseNumber(c)===query:v05SearchText(c).includes(query));
 if(state.agency)cases=cases.filter(c=>v05CaseAgency(c)===state.agency);
 if(state.readiness==='ready')cases=cases.filter(c=>v05CaseTiming(c).ready);
 if(state.readiness==='waiting')cases=cases.filter(c=>!v05CaseTiming(c).ready);
 const active=['emperor','ministries','local'].includes(state.group);
 cases.sort((x,y)=>{
  if(!active)return Number(y.id)-Number(x.id);
  const a=v05CaseTiming(x),b=v05CaseTiming(y);
  return Number(b.ready)-Number(a.ready)||(a.deadlineTick??MAX_SAFE_INTEGER_V05)-(b.deadlineTick??MAX_SAFE_INTEGER_V05)||Number(y.id)-Number(x.id);
 });
 const count=cases.length,pages=Math.max(1,Math.ceil(count/V05_CASE_PAGE)),page=Math.max(0,Math.min(pages-1,Number(state.page)||0)),items=cases.slice(page*V05_CASE_PAGE,(page+1)*V05_CASE_PAGE);
 const option=(value,label,current)=>'<option value="'+esc(value)+'" '+(value===current?'selected':'')+'>'+esc(label)+'</option>';
 return '<section class="v05-desk"><div class="v05-desk-banner"><div class="v05-seal" aria-hidden="true">奏</div><div><span>'+esc(scopeDesc)+'</span><h3>奏议与案牍</h3><p>'+esc(v05DateLabel())+' · '+(a==='帝国'?'皇帝待批 '+counts.emperor+' 件，其中到案 '+counts.emperorReady+' 件':'各级审批在本政权内依法办理')+'</p></div>'+(a==='帝国'?'<span class="v05-banner-stamp">御前案簿</span>':'<button data-v05-central-desk>御前案牍 ›</button>')+'</div>'+
 '<p class="v05-desk-note">只呈现当前办理机关；官员自动审核不代替御批，传递中的案牍需到案后批阅。御批未决可继续推进时间，逾期的案牍不会自动获准。</p>'+
 '<div class="v05-groups" role="group" aria-label="案牍类别">'+V05_CASE_GROUPS.map(([key,label])=>'<button data-v05-group="'+key+'" aria-pressed="'+(state.group===key)+'" class="'+(state.group===key?'on':'')+' '+(key==='emperor'?'emperor':'')+'"><span>'+esc(label)+'</span><b>'+counts[key]+'</b></button>').join('')+'</div>'+
 '<div class="v05-case-filters"><label><span>搜索文书</span><input id="v05CaseQuery" data-v05-query type="search" value="'+esc(state.query||'')+'" placeholder="编号、地方、官员、事项"></label><label><span>办理机关</span><select data-v05-agency>'+option('','所有机关',state.agency)+agencies.map(x=>option(x,x,state.agency)).join('')+'</select></label>'+(active?'<label><span>到案状态</span><select data-v05-readiness>'+option('','全部',state.readiness)+option('ready','已到案',state.readiness)+option('waiting','传递中',state.readiness)+'</select></label>':'')+'</div>'+
 '<div class="v05-list-head"><b>'+count+' 件</b><span>'+(active?'已到案优先，其次按办理时限排序':'最近办理在前')+'</span><button data-v05-reset class="quiet" '+(!query&&!state.agency&&!state.readiness?'disabled':'')+'>清空筛选</button></div>'+
 (items.length?'<div class="v05-case-list">'+items.map(c=>v05CaseCard(a,c,state.group)).join('')+'</div>':'<div class="v05-case-empty"><div class="v05-empty-mark">简</div><b>'+(query||state.agency||state.readiness?'没有符合筛选条件的案牍':state.group==='emperor'?'御前暂无待批奏案':'本类案牍暂无记录')+'</b><p>'+(state.group==='emperor'&&!query?'六部和州郡的事务继续流转；需要御批的案牍到达后，会自动进入此栏。':'可切换其他类别、清空筛选或继续推进季度。')+'</p></div>')+
 '<div class="v05-pager"><button data-v05-page="'+(page-1)+'" '+(page===0?'disabled':'')+'>‹ 上一页</button><span>第 '+(page+1)+' / '+pages+' 页</span><button data-v05-page="'+(page+1)+'" '+(page>=pages-1?'disabled':'')+'>下一页 ›</button></div>'+
 '<details class="v05-transfer-history"><summary>近年拨款记录 · 最近12条</summary><div class="journal">'+(ledger.journal||[]).filter(x=>x.type==='调拨'&&(a==='帝国'||x.from===a||x.to===a)).slice(-12).reverse().map(j=>'<div><span>第'+j.year+'年 · '+esc(j.detail)+'</span><b>'+esc(nameOf(j.from))+' → '+esc(nameOf(j.to))+' '+fmt(j.amount)+(j.resource==='money'?'贯':'石')+'</b></div>').join('')+'</div></details></section>';
}
const MAX_SAFE_INTEGER_V05=Number.MAX_SAFE_INTEGER;

/* 御前批奏弹窗：完整案牍 + 门下封驳风险提示，玩家批红或驳回 */
function v05ImperialReviewModal(c){
 const t=v05CaseTiming(c);
 const veto=ledger.vetoRisk?.(c);
 const warning=c.vetoes?'已封驳一次 · '+(c.vetoReason||c.message)+'。再次批红将执行原议，侍中对皇帝及朝廷的忠诚各减 3。':veto?'本次批红将被门下封驳 · '+veto.reason+'。封驳后可再议或驳回。':'';
 const summary=v05CaseSummaryText(c);
 return '<dialog class="v05-imperial-modal" aria-labelledby="v07-modal-title">'
  +'<div class="v07-modal-head"><div class="v05-seal" aria-hidden="true">敕</div><div><h3 id="v07-modal-title">御前批奏</h3><p>'+v05CaseNumber(c)+' · '+esc(v05CaseTitle(c))+'</p></div></div>'
  +'<div class="v05-modal-body">'
  +'<div class="v05-modal-origin"><b>'+esc(nameOf(c.area))+'</b><span>呈报 '+esc(BY[c.actor]?.name||c.actor||'')+' · '+esc(c.source||'政务申报')+'</span></div>'
  +'<div class="v05-modal-chain">'+(c.chain||[]).map((v,i)=>'<span class="v05-step '+(i<c.step?'done':'current')+'">'+esc(v)+(i<c.step?' ✓':'')+'</span>').join('<i>›</i>')+'</div>'
  +'<div class="v05-modal-detail">'+summary+'</div>'
  +(warning?'<div class="v05-veto-warning">'+esc(warning)+'</div>':'')
  +'<p class="v05-modal-time">呈递 '+v05Date(v05CaseSubmitted(c))+' · 时限 '+v05Date(t.deadlineTick)+(Number.isInteger(t.remaining)?' · 余 '+t.remaining+' 季':'')+'</p>'
  +'</div>'
  +'<footer><button class="quiet" autofocus data-v05-modal-cancel>暂不裁决</button><button data-v05-review-reject>驳回</button><button class="primary" data-v05-review-approve>'+(c.vetoes?'违谏批红':'准 · 朱批')+'</button></footer>'
  +'</dialog>';
}
function v05CaseSummaryText(c){
 const d=c.data||{};
 if(c.kind==='appointment'){
  const p=BY[d.candidate],stats=p?.stats||{};
  return '任用 <b>'+esc(d.role)+'</b> · '+esc(p?.name||d.candidate||'')+'　'+esc(p?.home||'')+
   '<br>'+Object.entries(stats).map(([k,v])=>esc(k)+' '+esc(v)).join('　');
 }
 if(c.kind==='build')return '营造 <b>'+esc(BUILDING_BY[d.building]?.name||d.building)+'</b> · 第 '+esc(c.quote?.level||1)+' 阶 · 造价 '+fmt(c.quote?.cost||0)+' 贯';
 if(c.kind==='aid'){
  const p=ledger.aidPreview(c.area,d.resource,d.amount),unit=d.resource==='money'?'贯':'石';
  return '请拨 <b>'+fmt(d.amount)+'</b> '+unit+' · '+esc(d.purpose||'')+
   '<br>拨付路径　'+p.path.map(k=>esc(nameOf(k))).join(' → ')+'<br>可拨 '+fmt(p.available)+' '+unit+' · '+esc(p.reason);
 }
 if(c.kind==='remit')return v06CaseSummary(c);
 if(c.kind==='tax')return '税赋调整：'+(['减赋','常赋','加赋'][d.value]||d.value);
 if(c.kind==='taxCap')return '全国税负上限调整为 <b>'+(d.value)+'</b> 级';
 if(c.kind==='rite')return '礼制教化 <b>'+esc(nameOf(c.area))+'</b>（提升州主官对朝廷忠诚）';
 if(c.kind==='grain')return '调粮 <b>'+fmt(d.amount)+'</b> 石 → '+esc(nameOf(d.to));
 if(c.kind==='move'){
  const u=ledger.militaryInfo(d.unit||'帝国');
  return u?esc(u.name)+' · '+fmt(u.troops)+' 人 · '+esc(nameOf(u.location))+' → '+esc(nameOf(d.destination))+'<br>冬末查验道路与国库钱粮后移驻。':'原军已撤编';
 }
 if(c.kind==='recruit')return '招募 <b>'+fmt(d.troops)+'</b> 人（'+esc(nameOf(d.area))+'，拆建独立军）';
 return (c.message?'':'奏议事项')+esc(c.message||'');
}
function openEmperorDesk(group='emperor'){govNotice='';v05ResetDesk('帝国',group);showEmpire('papers');}
function refreshEmperorBadge(){
 const e=document.getElementById('emperorInboxCount');if(!e)return;
 const c=caseDeskCounts('帝国');e.textContent=String(c.emperor);e.classList.toggle('has-ready',c.emperorReady>0);
 e.title='御批 '+c.emperor+' 件，'+c.emperorReady+' 件已到案';
 const b=document.getElementById('emperorInbox');if(b)b.title=e.title;
}
function bindCaseDesk(root,a,act){
 if(!root.querySelector('.v05-desk'))return;
 const state=v05DeskState(a),each=(s,fn)=>root.querySelectorAll(s).forEach(b=>b.onclick=()=>fn(b));
 const refresh=()=>renderGov(a,'papers');
 each('[data-v05-group]',b=>{state.group=b.dataset.v05Group;state.page=0;state.agency='';state.readiness='';refresh();});
 each('[data-v05-page]',b=>{state.page=Number(b.dataset.v05Page);refresh();document.querySelector('.v05-groups')?.scrollIntoView({block:'nearest'});});
 each('[data-v05-reset]',()=>{Object.assign(state,{query:'',agency:'',readiness:'',page:0});refresh();});
 const q=root.querySelector('[data-v05-query]');
 if(q)q.oninput=()=>{const pos=q.selectionStart;state.query=q.value;state.page=0;refresh();const nw=document.querySelector('[data-v05-query]');if(nw){nw.focus();try{nw.setSelectionRange(pos,pos);}catch(e){}}};
 const ag=root.querySelector('[data-v05-agency]');if(ag)ag.onchange=()=>{state.agency=ag.value;state.page=0;refresh();};
 const r=root.querySelector('[data-v05-readiness]');if(r)r.onchange=()=>{state.readiness=r.value;state.page=0;refresh();};
 each('[data-v05-jump]',b=>{const target=b.dataset.v05Jump;v05ResetDesk(target,b.dataset.v05JumpGroup);target==='帝国'?showEmpire('papers'):CM[target]?showCommandery(target,'papers'):showProvince(target,'papers');});
 each('[data-v05-area]',b=>{const k=b.dataset.v05Area;k==='帝国'?showEmpire():CM[k]?showCommandery(k):showProvince(k);});
 each('[data-v05-forward]',b=>v06CaseJump(Number(b.dataset.v05Forward),a));
 each('[data-v05-central-desk]',()=>openEmperorDesk());
 each('[data-v05-open-document]',b=>roleOpenPetition(b.dataset.v05OpenDocument,b.dataset.caseType));
 const grantActor=()=>a==='帝国'?A.court.find(x=>x.office==='户部尚书')?.actor:A.provinces[a]?.州牧?.actor;
 each('[data-v05-grant]',b=>act(()=>{const id=Number(b.dataset.v05Grant),v=Number(root.querySelector('[data-v05-grant-input="'+id+'"]')?.value);if(!Number.isSafeInteger(v)||v<=0)return {ok:false,message:'请输入正整数拨款金额'};return ledger.decideGrant(id,v,grantActor());}));
 each('[data-v05-reject-grant]',b=>act(()=>ledger.decideGrant(Number(b.dataset.v05RejectGrant),0,grantActor())));
 // One native dialog per decision. No document listeners survive a redraw.
 each('[data-v05-review-open]',b=>{
  const id=Number(b.dataset.v05ReviewOpen),req=ledger.requests.find(r=>r.id===id);
  if(a!=='帝国'||!req||v05CaseAgency(req)!=='皇帝'||!v05CaseTiming(req).ready||document.querySelector('.v05-imperial-modal'))return;
  document.body.insertAdjacentHTML('beforeend',v05ImperialReviewModal(req));
  const dialog=document.querySelector('.v05-imperial-modal');
  dialog.onclose=()=>dialog.remove();
  dialog.onclick=e=>{
   if(e.target===dialog||e.target.closest('[data-v05-modal-cancel]')){dialog.close();return;}
   const choice=e.target.closest('[data-v05-review-approve],[data-v05-review-reject]');
   if(!choice||!dialog.open)return;
   const approve=choice.hasAttribute('data-v05-review-approve');
   dialog.close();dialog.remove();
   act(()=>{
    if(ledger.requests.find(r=>r.id===id)!==req)return {ok:false,message:'奏案已更新，请重新查阅'};
    const result=ledger.review(id,'皇帝',approve,ledger.actorFor(req.area,'皇帝'));
    if(!result.ok||result.vetoed)return result;
    return {...result,message:'#'+id+' '+(approve?'已批红':'已驳回')+' · '+(req.message||req.status)};
   });
  };
  dialog.showModal();
 });
}
function v05QuarterAction(){
 const before=v05DateLabel(),r=ledger.advanceQuarter();
 if(r?.ok===false)return r;
 const s=r.settlement,events=Array.isArray(r.decisions)?r.decisions.length:Number(r.decisions)||0;
 // Only the emperor receives aggregate empire statistics. Lower offices see the filtered report of the current office.
 if(typeof roleAccess!=='undefined'&&ledger.playerActor&&!roleAccess.isEmpire(roleAccess.get())){
  const q=typeof roleAccess.quarterSummary==='function'?roleAccess.quarterSummary(r):null;
  const n=q&&Array.isArray(q.decisions)?q.decisions.length:null;
  const local=n==null?'':('；本职可阅政务 '+n+' 项');
  const paid=q&&Number.isFinite(q.engineeringPaid)?('；职权范围内工程实付 '+fmt(q.engineeringPaid)+' 贯'):'';
  return {ok:true,message:(s?'年度结算已完成，现为 ':'已推进至 ')+v05DateLabel()+local+paid+'。请在本人官署及案牍查看所属政务。'};
 }
 return {ok:true,message:s?before+'年终结算已完成 · 现为 '+v05DateLabel()+'；人口变化 '+fmt(s.populationGrowth||0)+' 人，钱粮守恒差额 '+(s.moneyResidual||0)+' / '+(s.grainResidual||0)+'。':'已推进至 '+v05DateLabel()+' · 官员办理 '+events+' 项；本季实付工程 '+fmt(r.engineeringPaid||0)+' 贯；年度赋税、军俸在冬季结束后结算。'};
}
