/* Han-style governance panels: one stable window, tabs, explicit approvals and live projections. */
const SAVE_KEY='dynasty-lite-han-v010-role';
let govArea='直隶',govTab='summary',govNotice='',savedNote='自动存档';
function money(v){return fmt(v)+' 贯'}
function grain(v){return fmt(v)+' 石'}
function signed(v){return (v>0?'+':'')+fmt(v)}
function balance(v){return '<b class="'+(v<0?'loss':'gain')+'">'+signed(v)+'</b>'}
function nameOf(a){return CM[a]?.name||a}
// Compact repeated archive labels for browser storage; exports retain ordinary JSON ledgers.
function packArchive(s){
 const dict=[],lookup=new Map(),idx=k=>{if(!lookup.has(k)){lookup.set(k,dict.length);dict.push(k);}return lookup.get(k);};
 const entries=x=>Object.entries(x||{}).map(([k,v])=>[idx(k),v]);
 const side=x=>[x.opening||0,x.closing||0,x.unpaid||0,x.arrears||0,entries(x.income),entries(x.expense)];
 const encode=x=>Object.entries(x||{}).map(([a,hs])=>[a,hs.filter(Boolean).map(h=>[h.year,side(h.money),side(h.grain),h.tax?entries(h.tax):null])]);
 const own=encode(s.archives),group=encode(s.groupArchives);
 s.archivePacked={dict,own,group};delete s.archives;delete s.groupArchives;return s;
}
function unpackArchive(s){
 if(!s.archivePacked)return s;const {dict,own,group}=s.archivePacked;
 const obj=x=>Object.fromEntries(x.map(([i,v])=>[dict[i],v])),sum=x=>Object.values(x).reduce((n,v)=>n+v,0);
 const side=x=>{const income=obj(x[4]),expense=obj(x[5]),totalIncome=sum(income),totalExpense=sum(expense);return {opening:x[0],closing:x[1],unpaid:x[2],arrears:x[3],income,expense,totalIncome,totalExpense,balance:totalIncome-totalExpense};};
 const decode=x=>Object.fromEntries(x.map(([a,hs])=>[a,hs.map(h=>({year:h[0],money:side(h[1]),grain:side(h[2]),...(h[3]?{tax:obj(h[3])}:{})}))]));
 s.archives=decode(own);s.groupArchives=decode(group);delete s.archivePacked;return s;
}
let autoSaveQueue=Promise.resolve(),autoSaveSerial=0,restoredStamp=0,lastSaveStamp=0;
function saveStatus(note,serial){
 if(serial!==autoSaveSerial)return;savedNote=note;const el=document.querySelector('.finish small');if(el)el.textContent=note+' · 冬季结束核算年度收支';
}
function saveGame(){
 const serial=++autoSaveSerial;let raw,localOk=false;
 try{const s=ledger.saveState();s.journal=s.journal.slice(-6000);s.__saveStamp=lastSaveStamp=Math.max(Date.now(),lastSaveStamp+1);raw=JSON.stringify(packArchive(s));}
 catch(e){saveStatus('序列化失败，请导出存档',serial);return;}
 try{localStorage.setItem(SAVE_KEY,raw);localOk=true;saveStatus('已保存',serial);}catch(e){saveStatus('正在保存到大容量数据库…',serial);}
 autoSaveQueue=autoSaveQueue.catch(()=>{}).then(async()=>{
  try{await GAME_SAVE_STORE.setItem(SAVE_KEY,raw);saveStatus(localOk?'已保存':'已保存（大容量档）',serial);}
  catch(e){saveStatus(localOk?'已保存':'浏览器存储不可用，请导出 JSON',serial);}
 });
 return autoSaveQueue;
}
function restoreGame(){
 try{const raw=localStorage.getItem(SAVE_KEY)||localStorage.getItem('dynasty-lite-han-v06')||localStorage.getItem('dynasty-lite-han-v05')||localStorage.getItem('dynasty-lite-han-v04')||localStorage.getItem('dynasty-lite-han-v03')||localStorage.getItem('dynasty-lite-han-v02');if(raw){const s=JSON.parse(raw);if(ledger.loadState(unpackArchive(s))){restoredStamp=s.__saveStamp||0;lastSaveStamp=restoredStamp;savedNote='已恢复存档';}}}catch(e){savedNote='正在检查大容量存档';}
}
async function restoreDatabaseAuto(){
 const serial=autoSaveSerial;
 try{const raw=await GAME_SAVE_STORE.getItem(SAVE_KEY);if(!raw||serial!==autoSaveSerial)return;
  const p=JSON.parse(raw);if(!p.__saveStamp||p.__saveStamp<=restoredStamp)return;const old=ledger.saveState();
  if(!ledger.loadState(unpackArchive(p))){ledger.loadState(old);return;}
  restoredStamp=p.__saveStamp;lastSaveStamp=restoredStamp;savedNote='已恢复大容量存档';
  renderStats();renderPeople();renderCourt();paintRoads();if(showRoads)traceRoute();else render();
  if(!document.getElementById('info').hidden){if(document.getElementById('detailTitle').textContent==='设置 · 存档与重开')showSettings();else if(document.querySelector('.gov-tabs'))renderGov(govArea,govTab);}
 }catch(e){if(savedNote==='正在检查大容量存档')savedNote='未能恢复存档';}
}
function exportGame(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(ledger.saveState(),null,2)],{type:'application/json'}));a.download='庙堂与江湖-V0.10-第'+ledger.year+'年-'+v05Quarter()+'季.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500);
}
function yearText(){return '帝国纪年 · '+v05DateLabel()}
const v05DirectoryState={query:'',filter:'',sort:'province'};
function directory(){
 const rows=W.provinces.map((p,i)=>{
  const r=ledger.total(p.name),b=ledger.books[p.name],state=ledger.realm(p.name)!=='帝国'?'独立':b.status||'安定',chief=A.provinces[p.name].州牧.name;
  const risk=Number(b.risk||0),pending=caseDeskCounts(p.name).local;
  const cashCls=r.cash>=0?'v05-num-ok':'v05-num-bad';
  const grainCls=r.grain>=0?'v05-num-ok':'v05-num-bad';
  const stCls=state==='安定'?'':(state==='独立'?'v05-st-ind':'v05-st-bad');
  const badge=pending?'<span class="v05-badge">'+pending+'</span>':'';
  return '<tr class="click" data-name="'+p.name+'" data-v05-row data-index="'+i+'" data-v05-cash="'+r.cash+'" data-v05-risk="'+risk+'" data-v05-status="'+esc(state)+'" data-v05-search="'+esc(p.name+' '+chief+' '+state)+'"><td><button>'+p.name+'</button><small class="v05-dir-status '+stCls+'">'+esc(state)+'</small></td><td class="v05-num">'+ledger.subordinates(p.name).length+'</td><td>'+esc(chief)+'</td><td class="v05-num v05-money">'+fmt(b.money)+'</td><td class="v05-num '+cashCls+'">'+signed(r.cash)+'</td><td class="v05-num '+grainCls+'">'+signed(r.grain)+'</td><td class="v05-num">'+fmt(r.troops)+'</td><td class="v05-dir-quick-cell"><div class="v05-dir-quick"><button data-v05-dir-tab="fiscal">钱粮</button><button data-v05-dir-tab="military">军务</button><button data-v05-dir-tab="ai">官务</button><button data-v05-dir-tab="papers">案牍'+badge+'</button></div></td></tr>';
 }).join('');
 $('regions').innerHTML='<div class="dir-head"><div><span>'+yearText()+'</span><h3>十三州 · 天下形势</h3><p>总钱库 '+money(ledger.balanceTotal('money'))+'　总粮 '+grain(ledger.balanceTotal('grain'))+'</p></div><button id="dirEmpire">帝国总览 ›</button></div><div class="v05-directory-toolbar"><label>查找州府 <input type="search" id="v05DirQuery" placeholder="州名、主官、状态" value="'+esc(v05DirectoryState.query)+'"></label><label>状态 <select id="v05DirFilter">'+opts([['','全部'],['attention','异常或告急'],['independent','独立政权']],v05DirectoryState.filter)+'</select></label><label>排序 <select id="v05DirSort">'+opts([['province','舆图顺序'],['cash','钱余最低'],['risk','风险最高']],v05DirectoryState.sort)+'</select></label><span id="v05DirCount"></span></div><div class="v05-directory-rows"><table><thead><tr><th>州府</th><th class="v05-num">郡</th><th>州牧</th><th class="v05-num">州库·贯</th><th class="v05-num">预计钱余·贯</th><th class="v05-num">粮余·石</th><th class="v05-num">兵力</th><th>快捷管理</th></tr></thead><tbody id="v05DirRows">'+rows+'</tbody></table></div><div class="dir-foot"><small>冬季结束核算岁赋、俸饷 · '+savedNote+'</small><button id="dirSettle" class="primary">推进一季度 ›</button></div>';
 const update=()=>{
  const q=$('v05DirQuery').value.trim();Object.assign(v05DirectoryState,{query:q,filter:$('v05DirFilter').value,sort:$('v05DirSort').value});
  const rs=[...$('v05DirRows').querySelectorAll('[data-v05-row]')];
  rs.sort((a,b)=>v05DirectoryState.sort==='cash'?Number(a.dataset.v05Cash)-Number(b.dataset.v05Cash):v05DirectoryState.sort==='risk'?Number(b.dataset.v05Risk)-Number(a.dataset.v05Risk):Number(a.dataset.index)-Number(b.dataset.index));
  let n=0;for(const row of rs){const st=row.dataset.v05Status,ok=(!q||row.dataset.v05Search.includes(q))&&(!v05DirectoryState.filter||v05DirectoryState.filter==='independent'&&st==='独立'||v05DirectoryState.filter==='attention'&&st!=='安定');row.hidden=!ok;if(ok)n++;$('v05DirRows').append(row);}
  $('v05DirCount').textContent='显示 '+n+' / 13 州';
 };
 $('v05DirQuery').oninput=$('v05DirFilter').onchange=$('v05DirSort').onchange=update;update();
 $('dirEmpire').onclick=()=>showEmpire();$('dirSettle').onclick=()=>{try{const r=v05QuarterAction();govNotice=r?.message||'';refreshAfterStateChange();directory();}catch(e){govNotice=e.message;showEmpire();}};
}
function officerCards(list){
 return '<div class="official-grid">'+list.map(([a,duty,dim])=>{
  const p=BY[a.actor],grade=D.catalog.find(x=>x.name===a.office)?.grade||'',v=p?PEOPLE_V04.effectiveStats(p)[dim||'行政']:a.admin;
  return '<div class="official-card"><div class="official-mark">'+a.office.slice(-2)+'</div><div class="official-body"><div class="official-role">'+a.office+' <span>'+grade+'</span></div><div class="official-name">'+personLink(a)+'</div><small>'+duty+'</small><div class="ability'+(v>100?' r24-stat-over':'')+'"><span>'+(dim||'行政')+'</span><i><em style="width:'+Math.min(100,v)+'%"></em></i><b>'+v+'</b></div></div></div>';
 }).join('')+'</div>';
}
function kpi(label,value,sub,klass=''){
 return '<div class="kpi '+klass+'"><span>'+label+'</span><b>'+value+'</b><small>'+sub+'</small></div>';
}
function overviewKpis(a,r){
 const b=ledger.books[a];
 return '<div class="kpi-grid">'+kpi((ledger.scope(a)==='州'?'州库':ledger.scope(a)==='郡'?'郡库':'国库')+'可用',fmt(b.money)+'<i>贯</i>','预留工程 '+fmt(ledger.reserved(a)))+kpi('实存粮仓',fmt(b.grain)+'<i>石</i>','容量 '+fmt(ledger.capacity(a)))+
 (r?kpi(ledger.scope(a)==='州'?'全州预计钱余':'预计年度钱余',signed(r.cash)+'<i>贯</i>','税收 '+fmt(r.revenue),r.cash>=0?'good':'bad')+kpi(ledger.scope(a)==='州'?'全州预计粮余':'预计年度粮余',signed(r.grain)+'<i>石</i>','产粮 '+fmt(r.food+r.farm),r.grain>=0?'good':'bad'):
 kpi('全图实有钱',fmt(ledger.balanceTotal('money'))+'<i>贯</i>','含工程预留')+kpi('全图实有粮',fmt(ledger.balanceTotal('grain'))+'<i>石</i>','各级库存'))+'</div>';
}
function heading(title,sub=''){return '<div class="section-heading"><h3>'+title+'</h3>'+(sub?'<span>'+sub+'</span>':'')+'</div>'}
function hero(a,title,subtitle){
 const icon=ledger.scope(a)==='帝国'?'大':ledger.scope(a)==='州'?'州':'郡';
 return '<div class="gov-hero"><div class="hero-seal">'+icon+'</div><div><span class="eyebrow">'+yearText()+'</span><h2>'+title+'</h2><small>'+esc(subtitle)+'</small></div><div class="hero-tools">'+(CM[a]?localJump(ledger.prov(a),'summary','‹ '+(ledger.parent(a)?'':'原属')+esc(ledger.prov(a))):'')+'<button data-nav="directory">十三州</button><button data-nav="empire">帝国</button></div></div>';
}
function tabs(a,tab){
 if(a!=='帝国')return localTabs(a,tab);
 const c=caseDeskCounts(a),count=a==='帝国'?c.emperor:c.local;
 return '<nav class="gov-tabs">'+[['summary','总览'],['land','田籍'],['fiscal','钱粮'],['military','军务'],['build','营造'],['buffs','加成'],['orders','朝政'],['papers','案牍'+v07Badge(count)],['ai','奏议'+v07Badge(pendingMemos(a).length)]].map(([k,n])=>'<button data-tab="'+k+'" class="'+(tab===k?'on':'')+'">'+n+'</button>').join('')+'</nav>';
}
function v05QuickNav(a){
 const c=caseDeskCounts(a),m=pendingMemos(a);
 return '<div class="v05-quick-nav" aria-label="快捷管理">'+[
  ['papers','御批'+v07Badge(c.emperorReady),'待批 '+c.emperor+' · 到案 '+c.emperorReady],
  ['ai','奏议'+v07Badge(m.length),'可转呈 '+m.filter(canFileMemo).length+' 件'],
  ['orders','三省议政','税限 · 礼制 · 部银'],
  ['military','兵部','机动军 '+ledger.mobileArmies().length+' 支 · 招募']
 ].map(([tab,title,label])=>'<button data-tab="'+tab+'"><b>'+title+' ›</b><small>'+label+'</small></button>').join('')+'</div>';
}
function accountTable(r){
 return '<div class="finance-box"><table><thead><tr><th>年度科目</th><th>入账</th><th>支出预算</th><th>预计差额</th></tr></thead><tbody><tr><td>钱 · 贯</td><td>'+fmt(r.revenue)+'</td><td>'+fmt(r.expense)+'</td><td>'+balance(r.cash)+'</td></tr><tr><td>粮 · 石</td><td>'+fmt(r.food+r.farm)+'</td><td>'+fmt(r.use)+'</td><td>'+balance(r.grain)+'</td></tr></tbody></table><p>营造增税 '+signed(r.buildingRevenue||0)+' 贯　维护 '+fmt(r.maintenance||0)+' 贯　封渡损失 '+fmt(r.tradeLoss||0)+' 贯</p></div>';
}
function badge(text,kind=''){return '<span class="status '+kind+'">'+esc(text)+'</span>'}
function summary(a){
 const sc=ledger.scope(a),b=ledger.books[a];
 if(sc==='帝国'&&typeof roleEmpireDashboard==='function')return roleEmpireDashboard(a)+'<div class="tool-row"><button data-central>三省六部官制</button><button data-role-registry>官职表</button><button data-export>导出存档</button><label class="file-button">导入存档<input id="importSave" type="file" accept=".json"></label></div>';
 if(sc==='帝国'){
  const s=ledger.lastSettlement,all=W.provinces.map(p=>ledger.total(p.name)),f=ledger.fiscal(a).consolidated.forecast;
  return overviewKpis(a,null)+heading('天下总帐','全图库存含独立政权；朝廷合并账仅含直属辖区')+'<div class="state-pills"><div><span>朝廷领州</span><b>'+W.provinces.filter(p=>ledger.realm(p.name)==='帝国').length+'</b></div><div><span>朝廷领郡</span><b>'+Object.keys(CM).filter(k=>ledger.realm(k)==='帝国').length+'</b></div><div><span>实任 / 候任</span><b>'+ (D.people.length-A.unassigned.length)+' / '+A.unassigned.length+'</b></div><div><span>在建工程</span><b>'+ledger.orders.filter(o=>o.status==='施工中').length+'</b></div></div>'+
  heading('年度收支','汇总各地实际税源')+accountTable({revenue:f.money.totalIncome,expense:f.money.totalExpense,food:f.grain.totalIncome,farm:0,use:f.grain.totalExpense,cash:f.money.balance,grain:f.grain.balance,maintenance:ledger.maintenance(a)})+
  (s?'<div class="note good">上年度实际收钱 '+money(s.income)+'，实际运营支付 '+money(s.paid)+'，施工实付 '+money(s.constructed)+'；钱粮守恒差额 '+s.moneyResidual+' / '+s.grainResidual+'。</div>':'<div class="note">本轮正式统一结算，郡仅向州上解、州仅向朝廷上解；户部据收支按州拟案报皇帝，州牧据收支按郡拟案报户部。</div>')+
  '<div class="tool-row"><button data-central>三省六部官制</button><button data-export>导出存档</button><label class="file-button">导入存档<input id="importSave" type="file" accept=".json"></label></div>';
 }
 return localSummary(a);
}
function roadEdgeChoices(a){
 const index=points.findIndex(p=>p.key===a);
 return segments.filter(s=>s.a===index||s.b===index).map(s=>({id:[s.a,s.b].sort((x,y)=>x-y).join('/'),label:sites[s.a][0]+'—'+sites[s.b][0]}));
}
function roadPlan(a,id,l,node){
 if(id==='county_road')return node?[node]:roadEdgeChoices(a).slice(0,1).map(x=>x.id);
 if(id==='imperial_road'){const end=Number(node??104),rr=shortest(143,end);return rr.slice(1,[0,3,5,8][l]+1).map((n,i)=>[rr[i],n].sort((x,y)=>x-y).join('/'));}
 return [];
}
function buffPanel(a){
 const {groups,totals}=ledger.buffs(a),cap=ledger.capacity(a),stored=ledger.books[a].grain;
 const labels={admin:'行政效率',yield:'耕地肥力',tax:'征收效率',drill:'强化操练',storage:'仓容增幅'};
 const reach={帝国:'全国',州:'全州',郡:'本郡'};
 const amount=(key,n)=>'+'+Number(n.toFixed(2))+(['yield','storage'].includes(key)?'%':' 点');
 const stats=Object.keys(labels).map(key=>'<div><small>'+labels[key]+'</small><strong>'+amount(key,totals[key])+'</strong></div>').join('');
 return '<section class="v09-buffs">'+heading('施政加成',nameOf(a)+' · 合计')+
  '<div class="v09-stats">'+stats+'</div><p>同类加成逐级相加。行政与征收效率最高 100%，肥力最高 1.65。肥力、征收在辖郡结算，强化操练还受军饷和行政效率影响。</p>'+
  '<div class="v09-stock"><b>本级粮仓</b><span>'+fmt(stored)+' / '+fmt(cap)+' 石</span><progress value="'+Math.min(stored,cap)+'" max="'+cap+'"></progress></div>'+
  heading('加成来源','按实际管辖范围生效')+
  groups.map(({area,list})=>{
   const span=reach[ledger.scope(area)];
   return '<article><header><b>'+span+' · '+esc(nameOf(area))+'</b><button data-v09-build="'+esc(area)+'">前往营造 ›</button></header>'+
    (list.length?list.map(x=>'<div class="v09-source"><div><b>'+esc(x.name)+' · '+x.level+' 级</b><small>'+(x.operating?'运转 '+Math.round(x.operating*100)+'%':'已停运')+'</small></div><span>'+
      (x.stat?labels[x.stat]+' <b>'+amount(x.stat,x.amount)+'</b>'+(x.extra?'<small>'+esc(x.extra)+'</small>':''):x.operating?esc(x.effect):'停运期间无加成')+'</span></div>').join(''):
     '<p>暂无生效建筑。兴建学府、农署、征税机构、教场或粮仓，可惠及'+span+'。</p>')+'</article>';
  }).join('')+'<p>各项数值按运转率折算。建筑耐久低于 40 时停效，独立政权不再承接原上级加成。</p></section>';
}
function buildCards(a){
 const defs=BUILDINGS.filter(b=>b.scope===ledger.scope(a)),enabled=defs.filter(b=>b.enabled);
 return heading('营造簿','占用 '+ledger.orders.filter(o=>o.area===a&&o.status==='施工中').length+' / '+ledger.slots(a)+' 工程槽位')+
 '<div class="note">基本工期4／8／12季度，每季按进度支付工程款，当前营造效率 '+Math.round(50+ledger.administration(a).value/2)+'%；升级需预留全额工程款 '+money(ledger.reserved(a))+'，维护按年支出。</div>'+
 ['民政','军事','基础'].map(group=>heading(group==='基础'?'基础设施':group+'营造')+'<div class="building-grid">'+enabled.filter(b=>b.category===group).map(b=>{
  const current=ledger.getBuilding(a,b.id),q=ledger.quote(a,b.id),o=ledger.orders.find(o=>o.area===a&&o.building===b.id&&o.status==='施工中');
  const completed=typeof ledger.pendingBuilding==='function'?ledger.pendingBuilding(a,b.id):null;
  const req=ledger.requests.find(r=>r.kind==='build'&&r.area===a&&r.data.building===b.id&&['待审核','待资金'].includes(r.status));
  const art=group==='民政'?'禾':group==='军事'?'武':'道',l=q?.level||3;
  let selector='',edges;
  if(b.id==='county_road'){
   const choices=roadEdgeChoices(a);edges=roadPlan(a,b.id,l,current.edges?.[0]||choices[0]?.id);
   selector='<select data-road="'+b.id+'" aria-label="关联道路">'+choices.map(e=>'<option value="'+e.id+'" '+(edges[0]===e.id?'selected':'')+'>'+esc(e.label)+'</option>').join('')+'</select>';
  }else if(b.id==='imperial_road'){
   edges=roadPlan(a,b.id,l,104);selector='<select data-road="'+b.id+'" aria-label="驰道目标">'+points.map((p,i)=>'<option value="'+i+'" '+(i===104?'selected':'')+'>'+CM[p.key].name+'</option>').join('')+'</select><small>选择长安出发的方向；只建设前 '+[0,3,5,8][l]+' 段。</small>';
  }
  const why=q?ledger.eligible(a,b.id,edges):'已达三阶';
  return '<article class="building-card '+(current.level?'built':'')+'"><div class="build-top"><div class="building-mark">'+art+'</div><div><h4>'+b.name+'</h4><span>'+group+' · '+(current.level?'第 '+current.level+' 阶 / 状况 '+current.condition+'%':'尚未建设')+'</span></div><div class="tier">'+[1,2,3].map(n=>'<i class="'+(n<=current.level?'active':'')+'"></i>').join('')+'</div></div><p class="effect">'+b.effect+'</p>'+selector+
  (o?'<div class="progress"><i style="width:'+100*o.progress/o.years+'%"></i></div><div class="build-row">'+badge('施工 '+Math.round(100*o.progress/o.years)+'%','amber')+'<small>剩余预留 '+fmt(o.remaining)+'</small></div>':
  completed?'<div class="build-row">'+badge('已竣工','green')+'<small>第 '+completed.activationYear+' 年春投运</small></div>':
  req?'<div class="build-row">'+badge(req.status,'amber')+'<button data-tab="papers">查看案牍</button></div>':
  q?'<div class="build-meta"><span>造价 <b>'+money(q.cost)+'</b></span><span>工期 <b>'+(q.years*4)+' 季</b></span><span>维护 <b>'+money(q.upkeep)+'/年</b></span></div><button class="build-action" data-build="'+b.id+'" '+(why?'disabled title="'+esc(why)+'"':'')+'>'+(why?esc(why):current.level?'呈请扩建':'呈请营造')+'</button>':
  '<div class="build-row">'+badge('盛建三阶','green')+'<small>正在运营</small></div>')+'</article>';
 }).join('')+'</div>').join('')+
 '<details class="locked"><summary>未解锁的营造 · '+defs.filter(b=>!b.enabled).length+' 种</summary><div class="building-grid">'+defs.filter(b=>!b.enabled).map(b=>'<article class="building-card locked-card"><h4>'+b.name+' '+badge(b.locked)+'</h4><p>'+b.effect+'</p><small>一阶造价 '+money(buildingCost(b,1))+'，维护 '+money(buildingUpkeep(b,1))+'/年</small></article>').join('')+'</div></details>';
}
function opts(list,selected){return list.map(([k,v])=>'<option value="'+esc(k)+'" '+(String(k)===String(selected)?'selected':'')+'>'+esc(v)+'</option>').join('')}
function militaryButtons(a){return '<div class="choice-bar">'+['休整','常备','操练'].map((n,i)=>'<button data-army="'+i+'" class="'+(ledger.books[a].army===i?'on':'')+'">'+n+'</button>').join('')+'</div>'}
function ordersTab(a){
 const sc=ledger.scope(a),p=ledger.prov(a),b=ledger.books[a],local=ledger.realm(a)!=='帝国',taxLabels=['轻徭','常赋','加征'];
 if(sc==='郡'){
  return heading('郡政方略',local?'自治税案由本政权审核，来年生效':'税案经州牧、户部，来年生效')+'<div class="action-card"><h4>赋税政策 · '+taxLabels[b.tax]+'</h4><div class="choice-bar">'+taxLabels.map((n,i)=>'<button data-tax="'+i+'" '+(i===b.tax?'class="on" disabled':!local&&i>ledger.taxCap?'disabled title="超过朝廷税负上限"':'')+'>'+n+'</button>').join('')+'</div><p>'+(local?'自治郡按本政权税制办理。':'朝廷税负上限 · '+taxLabels[ledger.taxCap]+'。')+'税案核准后于下一年施行。</p></div>'+
  heading('都尉军务')+'<div class="action-card">'+militaryButtons(a)+'<p>守军不能移驻；操练提高操练度，不增加战争经验。</p></div>'+
  (ledger.realm(a)===a?heading('自治郡府任用','太守自行任用，无须中央审核')+'<div class="action-card"><select id="appointRole">'+opts(['郡丞','都尉'].map(role=>[a+'|'+role,role]))+'</select><select id="appointCandidate">'+opts(A.unassigned.map(id=>[id,BY[id].name+' · 行政 '+BY[id].admin]))+'</select><button data-appoint>呈太守核准</button></div>':'<button data-state="'+p+'">返回州府 · 预算与审核</button>');
 }
 if(sc==='州'){
  const ks=ledger.subordinates(a),g=A.provinces[a],choices=ks.map(k=>[k,CM[k].name]),targets=[...['州别驾','都督','刺史'].map(role=>[a+'|'+role,role]),...ks.flatMap(k=>['太守','郡丞','都尉'].map(role=>[k+'|'+role,CM[k].name+' · '+role]))];
  return heading('州牧预算与任免')+'<div class="action-grid"><div class="action-card"><h4>州牧拨付预算</h4><select id="budgetTo">'+opts(choices)+'</select><input id="budgetAmount" type="number" min="1" step="1000" value="10000"><button data-budget>下拨经费</button><small>已核定额度内，从州库实扣。</small></div><div class="action-card"><h4>太守与属官任命</h4><select id="appointRole">'+opts(targets)+'</select><select id="appointCandidate">'+opts(A.unassigned.map(id=>[id,BY[id].name+' · 行政 '+BY[id].admin]))+'</select><button data-appoint>'+(local?'呈州牧核准':'呈吏部审核')+'</button><small>'+(local?'独立政权内直接任用，无须朝廷审批。':'吏部、中书令审议，州级任用另须御批。')+'</small></div></div>'+
  heading('别驾民政')+'<div class="action-card"><select id="provTaxTarget">'+opts(choices)+'</select><select id="provTaxValue">'+opts(taxLabels.slice(0,local?3:ledger.taxCap+1).map((n,i)=>[i,n]),local?2:ledger.taxCap)+'</select><button data-prov-tax>呈请税案</button><small>'+(local?'州牧核准后，下一年生效。':'州牧审核后报户部，下一年生效。')+'</small></div>'+
  heading('都督 · 州兵军务')+'<div class="action-card">'+militaryButtons(a)+'<p>驻地固定在本州。守军操练、军饷与哗变情况请见军务。 </p><button data-tab="military">州军军务面板</button></div>'+
  heading('刺史 · 独立监察')+'<div class="action-card"><select id="audit">'+opts([['','未派遣'],['州府','州府 · 军需监察'],...choices],ledger.plans[a].audit)+'</select><p>每年选定一处巡察。州府审军需，郡府查征解流失。</p></div>'+
  heading('开仓赈济')+grainOrder(a,choices);
 }
 return v07Council()+heading('太仓调粮')+grainOrder(a,[...W.provinces.filter(p=>ledger.realm(p.name)==='帝国').map(p=>[p.name,p.name+' 州仓']),]);
}
function grainOrder(a,choices){return '<div class="action-card"><small>当前实粮 '+grain(ledger.books[a].grain)+'，年度可调额度 '+grain(ledger.grainLimit(a))+'</small><select id="grainTo">'+opts(choices)+'</select><input id="grainAmount" type="number" min="1" step="1000" value="10000"><button data-grain>呈请调粮</button></div>'}
function requestTitle(r){
 const special=typeof v06RequestTitle==='function'?v06RequestTitle(r):null;if(special)return special;
 const d=r.data||{};
 return {build:'营造 '+(BUILDING_BY[d.building]?.name||''),tax:'调整赋税 · '+['轻徭','常赋','加征'][d.value],appointment:'任 '+(BY[d.candidate]?.name||'')+' 为'+d.role,taxCap:'全国税负上限 · '+v07Taxes[d.value],rite:'礼制教化 · '+nameOf(r.area),recruit:'招募新军 · '+fmt(d.troops)+' 人',move:(d.unit&&d.unit!=='帝国'?'新募第'+d.unit.split('·募').at(-1)+'军':'羽林卫')+'移驻至 '+nameOf(d.destination),grain:'调粮至 '+nameOf(d.to)+' '+fmt(d.amount)+' 石'}[r.kind]||r.kind;
}
function papers(a){return caseDeskPanel(a);}
function renderGov(a,tab='summary'){
 if(!roleEmperor())return roleArea(a,tab);
 if(A.posts[a]){const i=sites.findIndex(x=>x[0]===a);if(i>=0)showPost(i,true);return;}
 roleScreen='legacy';$('info').classList.remove('r10-info','r103-area-mode');
 if(a!==govArea||tab!==govTab||$('info').hidden)govNotice='';
 govArea=a;govTab=tab;
 const sc=ledger.scope(a),p=ledger.prov(a);
 const top=$('info').scrollTop;
 if(sc==='州'){setActiveProvince(a);setActiveCmd(null);}
 if(sc==='郡'){setActiveProvince(p);setActiveCmd(a);}
 openPanel('info');
 $('detailTitle').textContent=sc==='帝国'?'帝国 · 国政':nameOf(a)+(sc==='州'?' · 州府':' · 郡府');
 const subtitle=sc==='帝国'?'三省六部 · 实领 '+W.provinces.filter(p=>ledger.realm(p.name)==='帝国').length+' 州':(sc==='州'?A.provinces[a].region+' · '+ledger.subordinates(a).length+' 郡':CM[a].geography)+(ledger.realm(a)!=='帝国'?' · 自治政权 '+nameOf(ledger.realm(a)):'');
 const newLocalSummary=tab==='summary'&&(sc==='州'&&typeof roleProvinceDashboard==='function'?roleProvinceDashboard:sc==='郡'&&typeof roleCountyDashboard==='function'?roleCountyDashboard:null);
 const data=newLocalSummary?newLocalSummary(a):(tab==='summary'&&sc==='帝国'&&typeof roleEmpireDashboard!=='function'?v05QuickNav(a):'')+{summary,build:buildCards,buffs:buffPanel,orders:ordersTab,papers,land:landPanel,fiscal:fiscalPanel,military:militaryPanel,ai:v04GovernancePanel}[tab](a);
 $('detail').innerHTML='<div class="gov gov-'+sc+'">'+r103AreaHeading(a,roleCurrent(),{legacy:true})+'<div class="r103-toolbar r103-legacy-tools"><button data-nav="directory">辖域</button><button data-role-home>‹ 人物</button><button data-role-inbox>案牍</button>'+(a!=='帝国'?'<button data-nav="empire">帝国</button>':'')+(CM[a]?localJump(ledger.prov(a),'summary','‹ '+esc(ledger.prov(a))):'')+'</div>'+tabs(a,tab)+'<div class="gov-content">'+(govNotice?'<div role="status" class="note notice">'+esc(govNotice)+'</div>':'')+(ledger.realm(a)!=='帝国'?'<div class="note warning">自治政权 '+esc(nameOf(ledger.realm(a)))+' · 此处操作以当地官职身份办理；不受朝廷节制。</div>':'')+data+'</div><div class="finish"><div><b>'+yearText()+'</b><small>'+savedNote+' · 冬季结束核算年度收支</small></div><button id="settle" class="primary">推进一季度 ›</button></div></div>';
 const sub=$('detail').querySelector('.local-sub');if(sub)$('detail').querySelector('.gov-content').prepend(sub);bindGov(a);if(sc!=='帝国')bindLocalDesk($('detail'),a);roleBind($('detail'));if(tab==='orders'&&(sc==='帝国'||sc==='州'&&ledger.parent(a)==='帝国')){$('detail').querySelector('.gov-content').insertAdjacentHTML('afterbegin',roleImperialAppointment(sc==='帝国'?null:a));roleBind($('detail'));}roleFilterActions($('detail'),a);r103BindPanelLinks($('detail'),a);if(typeof r16BindAreaSummary==='function')r16BindAreaSummary($('detail'));$('info').scrollTop=0;
}
function showProvince(a,tab='summary'){renderGov(a,tab)}
function showCommandery(a,tab='summary'){renderGov(a,tab)}
function showEmpire(tab='summary'){renderGov('帝国',tab)}
function bindGov(a){
 const root=$('detail'),p=ledger.prov(a),sc=ledger.scope(a);
 const act=(f)=>{const scroll=root.querySelector('.gov-content')?.scrollTop||0,tab=govTab;try{const r=f();govNotice=r?.ok===false?r.message:r?.message||'政令已记录。';saveGame();renderStats();renderGov(a,tab);renderPeople();renderCourt();if(['papers','ai'].includes(tab))root.querySelector('.gov-content').scrollTop=scroll;}catch(e){govNotice=e.message;renderGov(a,tab);}};
 const each=(q,fn)=>root.querySelectorAll(q).forEach(b=>b.onclick=()=>fn(b));
 each('[data-v09-build]',b=>renderGov(b.dataset.v09Build,'build'));
 bindV03Panel(root,a,act);bindV07(root,a,act);bindV04Governance(root,a,act);bindCaseDesk(root,a,act);
 each('[data-tab]',b=>{
  govNotice='';
  if(b.dataset.tab==='papers')v05ResetDesk(a,a==='帝国'?'emperor':'local');
  renderGov(a,b.dataset.tab);
 });
 each('[data-state]',b=>showProvince(b.dataset.state));
 each('[data-nav]',b=>{govNotice='';const nav=b.dataset.nav;nav==='directory'?openPanel('directory'):nav==='empire'?showEmpire(b.dataset.reqArea?'papers':'summary'):showProvince(b.dataset.reqArea||p,'papers')});
 root.querySelectorAll('[data-road]').forEach(sel=>sel.onchange=()=>{const id=sel.dataset.road,q=ledger.quote(a,id),btn=root.querySelector('[data-build="'+id+'"]');if(!q||!btn)return;const why=ledger.eligible(a,id,roadPlan(a,id,q.level,sel.value));btn.disabled=!!why;btn.title=why;btn.textContent=why|| (ledger.getBuilding(a,id).level?'呈请扩建':'呈请营造');});
 each('[data-build]',b=>act(()=>{const id=b.dataset.build,q=ledger.quote(a,id),road=root.querySelector('[data-road="'+id+'"]'),edges=roadPlan(a,id,q.level,road?.value);return ledger.request('build',a,{building:id,edges},ledger.proposalActor('build',a,{building:id}));}));
 each('[data-army]',b=>act(()=>ledger.setArmy(a,+b.dataset.army,sc==='州'?A.provinces[a].都督.actor:A.staff[a].都尉.actor)));
 each('[data-tax]',b=>act(()=>ledger.request('tax',a,{value:+b.dataset.tax},A.staff[a].郡丞.actor)));
 each('[data-prov-tax]',()=>act(()=>ledger.request('tax',$('provTaxTarget').value,{value:+$('provTaxValue').value},A.provinces[a].州别驾.actor)));
 each('[data-budget]',()=>act(()=>ledger.budget(a,$('budgetTo').value,+$('budgetAmount').value,A.provinces[a].州牧.actor)));
 if($('appointRole')){const repopulate=()=>v04CandidateOptions($('appointRole'),$('appointCandidate'));repopulate();$('appointRole').onchange=repopulate;}
 each('[data-appoint]',()=>act(()=>{const [k,role]=$('appointRole').value.split('|');return ledger.request('appointment',k,{role,candidate:$('appointCandidate').value},ledger.proposalActor('appointment',k,{}))}));
 each('[data-move]',()=>act(()=>ledger.request('move',a,{destination:$('moveTo').value},A.provinces[a].州牧.actor)));
 each('[data-grain]',()=>act(()=>ledger.request('grain',a,{to:$('grainTo').value,amount:+$('grainAmount').value},ledger.proposalActor('grain',a,{}))));
 for(const id of ['review','reject'])each('[data-'+id+']',b=>act(()=>{const req=ledger.requests.find(r=>r.id===+b.dataset[id]);return ledger.review(req.id,b.dataset.agency,id==='review',ledger.actorFor(req.area,b.dataset.agency));}));
 each('[data-cancel]',b=>act(()=>{const r=ledger.requests.find(x=>x.id===+b.dataset.cancel);return ledger.cancel(r.id,r.actor)}));
 each('[data-retry]',b=>act(()=>{const r=ledger.requests.find(x=>x.id===+b.dataset.retry);return ledger.retry(r.id,r.actor)}));
 if($('audit'))$('audit').onchange=e=>act(()=>ledger.audit(a,e.target.value,A.provinces[a].刺史.actor));
 each('[data-central]',()=>openPanel('central'));
 each('[data-export]',()=>exportGame());
 if($('importSave'))$('importSave').onchange=async e=>{try{const file=e.target.files[0];if(file&&ledger.loadState(JSON.parse(await file.text()))){refreshAfterStateChange();govNotice='存档已恢复';renderGov(a,govTab);}else throw Error('存档格式不符');}catch(err){govNotice=err.message;renderGov(a,govTab)}};
 $('settle').onclick=()=>act(()=>{const r=v05QuarterAction();renderStats();if(showRoads)traceRoute();else{paintRoads();render()}return r;});
}
