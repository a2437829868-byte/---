/* V0.4 character and autonomous decision views; no state is changed here. */
function v04Identity(p){
 const meta=[p.identity,p.era,p.originEra,p.dynasty,p.sourceType,p.historicalType,p.source].filter(x=>typeof x==='string'&&x);
 const desc=p.profile||p.bio||p.description||p.notes||'此人物从旧存档迁入，保留原身份。';
 return '<section class="v04-identity"><div class="v04-label">群英会 · 跨朝代架空任命</div><h3>'+esc(p.name)+'</h3><span>'+esc([...new Set(meta)].join(' · ')|| (p.historical?'历史人物':'旧档人物'))+'</span><p>'+esc(typeof desc==='string'?desc:'')+'</p><small>'+ (typeof p.reference==='string'&&/^https:\/\//.test(p.reference)?'<a href="'+esc(p.reference)+'" target="_blank" rel="noopener noreferrer">史籍参考</a> · ':'')+'六维均为游戏平衡设定，并非历史评价。</small></section>';
}
function v04Relations(p){
 const r=ledger.relationships;if(!r)return '';
 const superior=r.superiorOf(p.id),sid=typeof superior==='string'?superior:superior?.id;
 const court=A.court.find(s=>s.office==='皇帝')?.actor;
 return '<section class="v04-rel"><h3 class="v04-title">双向好感 · 人际关系</h3><div class="v04-legend"><span>对现任上级忠诚 <b>'+ (sid&&sid!==p.id?fmt(r.superiorLoyalty(p.id)):'—')+'</b></span><span>对朝廷忠诚 <b>'+(court!==p.id?fmt(r.courtLoyalty(p.id)):'—')+'</b></span></div><p class="caption">野心是人格倾向，忠诚是对具体对象的态度。甲对乙与乙对甲可以不同。提拔和审议会改变关系。</p><label>查找人物 <input id="v04-rel-search" placeholder="姓名、职位或编号"></label><div id="v04-rel-list"></div></section>';
}
function bindV04Person(p){
 const root=document.getElementById('v04-rel-list'),search=document.getElementById('v04-rel-search'),r=ledger.relationships;if(!root||!r)return;
 const render=()=>{const q=search.value.trim();const list=D.people.filter(v=>v.id!==p.id&&(!q||[v.name,v.id,v.office,v.area].filter(Boolean).join(' ').includes(q))).map(v=>({v,out:r.favor(p.id,v.id),inc:r.favor(v.id,p.id)}));
 list.sort((a,b)=>q?a.v.name.localeCompare(b.v.name,'zh-CN'):Math.max(Math.abs(b.out-50),Math.abs(b.inc-50))-Math.max(Math.abs(a.out-50),Math.abs(a.inc-50))||a.v.id.localeCompare(b.v.id));
 root.innerHTML='<table class="v04-rel-table"><thead><tr><th>人物</th><th>我 → 对方</th><th>对方 → 我</th></tr></thead><tbody>'+list.slice(0,q?50:12).map(({v,out,inc})=>'<tr><td><a href="#" data-person="'+esc(v.id)+'">'+esc(v.name)+'</a><small>'+esc(v.office||'候任')+'</small></td><td class="'+v04FavorClass(out)+'">'+fmt(out)+'</td><td class="'+v04FavorClass(inc)+'">'+fmt(inc)+'</td></tr>').join('')+'</tbody></table><small>显示 '+Math.min(list.length,q?50:12)+' / '+list.length+' 人，可搜索任何其他人物。</small>';};
 search.oninput=render;render();
}
function v04FavorClass(n){return n>=65?'gain':n<=35?'loss':'';}
function v04DecisionRow(d){
 const p=BY[d.actor],kind={army:'军务',build:'营造',tax:'税赋',appointment:'任用',audit:'监察',grant:'请拨',budget:'预算',review:'批复',retry:'复议',memorandum:'奏议（建议）'}[d.kind]||d.kind||'政务';
 let detail=typeof d.detail==='string'?d.detail:JSON.stringify(d.detail??'');
 const req=d.requestId?ledger.requests.find(r=>r.id===d.requestId):null;if(d.kind==='review'&&req&&typeof requestTitle==='function')detail='核准 '+requestTitle(req)+' #'+req.id;
 const result=typeof d.result==='string'?d.result:d.result?.message||d.result?.status||(d.result?.ok===false?'未通过':'已执行');
 return '<article class="v04-decision"><div><span class="v04-chip">'+esc(kind)+'</span><b>'+esc(detail)+'</b><small>第 '+d.year+' 年</small></div><p><a href="#" data-person="'+esc(d.actor)+'">'+esc(p?.name||d.actor)+'</a> · '+esc(d.office||p?.office||'')+' · '+esc(CM[d.area]?.name||d.area||'')+'</p><p class="v04-reason">'+esc(d.reason||'依据岗位权限处理')+'</p><small>'+esc(result)+(d.requestId?' · 案牍 #'+esc(d.requestId):'')+'</small></article>';
}
function v04PersonLog(p){
 const log=ledger.aiHistory().filter(d=>d.actor===p.id).slice(-8).reverse();
 return '<h3 class="v04-title">个人履职记录</h3>'+ (log.length?log.map(v04DecisionRow).join(''):'<div class="empty-state">此人尚未作出自主决策。结算年度后可查看实际处理的政务及理由。</div>');
}
function v04MemoList(a){
 const scope=ledger.scope(a);
 const memos=(ledger.memoranda?ledger.memoranda():[]).filter(m=>m.status==='new'&&(a==='帝国'?ledger.realm(m.area)==='帝国':scope==='州'?m.area===a||ledger.parent(m.area)===a:m.area===a));
 if(!memos.length)return '<h3 class="v04-title">奏议待办（0）</h3><div class="empty-state">暂无待办奏议。官员奏议会在此汇总，可一键转正式呈请。</div>';
 return '<h3 class="v04-title">奏议待办（'+memos.length+'）</h3><p class="caption">官员奏议汇总：可转为正式呈请（走法定审批），或不再提醒。置之不理过久会降低该官对上级忠诚。</p>'+memos.slice(0,20).map(m=>
  '<article class="v04-decision"><div><span class="v04-chip">奏议</span><b>'+esc(m.detail)+'</b><small>第 '+m.year+' 年</small></div>'+
  '<p><a href="#" data-person="'+esc(m.actor)+'">'+esc(m.name)+'</a> · '+esc(m.office||'')+' · '+esc(CM[m.area]?.name||m.area||'')+'</p>'+
  '<p class="v04-reason">'+esc(m.reason||'')+'</p>'+
  '<small>'+(m.suggest?'可转呈请：'+esc((({aid:'钱粮请拨'})[m.suggest.kind]||m.suggest.kind||'')+''):'仅建议，无具体呈请事项')+'</small>'+
  (m.suggest?' <button data-v04-memo-convert="'+esc(m.id)+'">转呈请</button>':'')+
  ' <button data-v04-memo-dismiss="'+esc(m.id)+'">不再提醒</button></article>').join('')+
  (memos.length>20?'<small>另有 '+(memos.length-20)+' 条未显示。</small>':'');
}
function v04GovernancePanel(a){
 const scope=ledger.scope(a),latest=ledger.year-1;
 const all=ledger.aiHistory().filter(d=>a==='帝国'?ledger.realm(d.area)==='帝国':scope==='州'?d.area===a||ledger.parent(d.area)===a:d.area===a);
 const authority=ledger.autonomyEnabled(),count=all.filter(d=>d.year===latest&&!d.advisory).length,advice=all.filter(d=>d.year===latest&&d.advisory).length;
 const pending=ledger.requests.filter(r=>r.status==='待审核'&&r.chain[r.step]==='皇帝');
 return '<section class="v04-ai"><div class="v04-ai-head"><div><div class="v04-label">人物系统 · 年度决策</div><h3>自主政务</h3><p>按本职、六维和关系作出真实政令。法定审批、钱粮和辖区限制不变。</p></div><button class="'+(authority?'primary':'')+'" id="v04-ai-toggle">'+(authority?'自主决策：开启':'自主决策：关闭')+'</button></div><div class="v04-legend"><span>上年度实际政务 <b>'+count+'</b></span><span>待皇帝亲批（天下） <b>'+pending.length+'</b></span></div><div class="note">结算前开展一次自主政务；玩家已明确处理的事项优先。不开启自主决策，仍可使用全部手动政令。</div>'+ (pending.length&&a==='帝国'?'<button data-tab="papers">前往皇帝待批案牍 ›</button>':'') + v04MemoList(a) +'<h3 class="v04-title">官员实际决策</h3><div class="v04-log-toolbar"><label>记录类型 <select id="v04-log-filter"><option value="action">实际政务</option><option value="advice">奏议建议（'+advice+'）</option><option value="all">全部记录</option></select></label><label>年份 <select id="v04-year-filter"><option value="'+latest+'">最近一年</option><option value="all">全部年份</option>'+[...new Set(all.map(d=>d.year))].filter(y=>y!==latest).sort((a,b)=>b-a).map(y=>'<option value="'+y+'">第 '+y+' 年</option>').join('')+'</select></label></div><div class="v04-log" id="v04-log">'+v04LogRows(all.filter(d=>d.year===latest&&!d.advisory))+'</div></section>';
}
function v04LogRows(rows){return rows.length?rows.slice(-100).reverse().map(v04DecisionRow).join(''):'<div class="empty-state">暂无此类记录。请结算一年或切换年份、类型。</div>';}
function bindV04Governance(root,a,act){
 const b=root.querySelector('#v04-ai-toggle');if(b)b.onclick=()=>act(()=>ledger.setAutonomy(!ledger.autonomyEnabled()));
 root.querySelectorAll('[data-v04-memo-convert]').forEach(btn=>btn.onclick=()=>act(()=>ledger.convertMemoranda(btn.dataset.v04MemoConvert)));
 root.querySelectorAll('[data-v04-memo-dismiss]').forEach(btn=>btn.onclick=()=>act(()=>ledger.dismissMemoranda(btn.dataset.v04MemoDismiss)));
 const filter=root.querySelector('#v04-log-filter'),year=root.querySelector('#v04-year-filter'),target=root.querySelector('#v04-log');
 if(filter&&year&&target){const draw=()=>{
  const scope=ledger.scope(a),rows=ledger.aiHistory().filter(d=>(a==='帝国'?ledger.realm(d.area)==='帝国':scope==='州'?d.area===a||ledger.parent(d.area)===a:d.area===a)&&(year.value==='all'||d.year===Number(year.value))&&(filter.value==='all'||(filter.value==='advice'?!!d.advisory:!d.advisory)));
  target.innerHTML=v04LogRows(rows);
 };filter.onchange=year.onchange=draw;}
}
function v04CandidateOptions(roleSelect,candidateSelect){
 if(!roleSelect||!candidateSelect)return;const [area,role]=roleSelect.value.split('|'),nominee=ledger.proposalActor('appointment',area,{}),r=ledger.relationships;
 const candidates=[...A.unassigned].sort((a,b)=>(r?.appointmentScore(b,nominee,role)??BY[b].admin)-(r?.appointmentScore(a,nominee,role)??BY[a].admin));
 const old=candidateSelect.value;candidateSelect.innerHTML=candidates.map(id=>{const p=BY[id],stats=PEOPLE_V04.stats(p),favor=r?r.favor(nominee,id):50;return '<option value="'+esc(id)+'">'+esc(p.name)+' · 行政 '+stats.行政+' 军事 '+stats.军事+' · 好感 '+favor+'</option>';}).join('');
 if(candidates.includes(old))candidateSelect.value=old;
}
