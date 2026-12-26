// Display-only choices. All costs, eligibility, approval routes and mutations live in treasury.
const v07View={army:'帝国',base:'直隶',mode:'roster',destination:'',troops:1000};
const v07Taxes=['轻徭','常赋','加征'];
function v07Badge(n){
 return n?'<span class="v07-count">'+fmt(n)+'</span>':'';
}
function v07Minister(office){
 const who=A.court.find(s=>s.office===office);
 return who?'<button class="v07-person" data-person="'+esc(who.actor)+'">'+esc(who.name)+'</button>':'';
}
function v07Council(){
 const states=W.provinces.map(p=>p.name).filter(k=>ledger.realm(k)==='帝国');
 const pending=ledger.requests.find(r=>r.kind==='taxCap'&&r.status==='待审核');
 const candidates=states.map(k=>{
  const chief=A.provinces[k].州牧;
  const loyalty=ledger.relationships?.courtLoyalty(chief.actor);
  const seen=ledger.requests.find(r=>r.area===k&&r.kind==='rite'&&
    (r.status==='待审核'||r.year===ledger.year&&r.status==='已完成'));
  return {k,chief,loyalty,seen};
 }).sort((x,y)=>Number(!!x.seen)-Number(!!y.seen)||x.loyalty-y.loyalty);
 const central=caseDeskCounts('帝国');
 return '<section class="v07-council">'+
  '<div class="v07-row"><h3>三省议政</h3><button data-v07-desk="ministries">中央在审 '+central.ministries+' ›</button></div>'+
  '<div class="v07-heads">'+[['中书令','政令审议'],['侍中','门下封驳'],['尚书令','统辖六部']].map(([title,desc])=>
   '<div>'+title+v07Minister(title)+'<small>'+desc+'</small></div>').join('')+'</div>'+
  '<div class="v07-pair"><section class="v07-card"><h4>户部 · 税负上限 '+v07Minister('户部尚书')+'</h4>'+
  '<p>现行上限 <b>'+v07Taxes[ledger.taxCap]+'</b>　仅约束朝廷辖郡</p>'+
  (pending?'<button data-v07-case="'+pending.id+'">查阅税案 #'+pending.id+' ›</button>':
  '<div class="v07-fields"><select aria-label="全国税负上限" data-v07-tax>'+opts(v07Taxes.map((name,i)=>[i,name]),ledger.taxCap)+'</select><button class="primary" data-v07-cap disabled>呈中书令</button></div>'+
  '<small data-v07-tax-note>降低上限会即时调低超限税率，撤销冲突税案。</small>')+'</section>'+
  '<section class="v07-card"><h4>礼部 · 教化 '+v07Minister('礼部尚书')+'</h4>'+
  '<p>州牧朝廷忠诚 +3，对礼部尚书好感 +2</p>'+
  '<div class="v07-fields"><select aria-label="礼制教化州府" data-v07-state>'+candidates.map(x=>
   '<option value="'+esc(x.k)+'" '+(x.seen?'disabled':'')+'>'+esc(x.k+' · '+x.chief.name)+' '+fmt(x.loyalty)+(x.seen?' · '+x.seen.status:'')+'</option>').join('')+
  '</select><button class="primary" data-v07-rite '+(!candidates.some(x=>!x.seen)?'disabled':'')+'>呈中书令</button></div><small>依忠诚升序排列，每州每年可行一次。</small></section></div>'+
  ministryCard()+
  '<div class="v07-row"><button data-tab="military">兵部 · 募军与调兵 ›</button><button data-v07-remit>户部 · 征解方案 ›</button><button data-central>三省六部名册 ›</button></div></section>';
}
function v07Locations(){
 const pairs=[];
 for(const {name} of W.provinces){
  if(ledger.realm(name)!=='帝国')continue;
  pairs.push([name,name+' · 州府']);
  for(const k of ledger.subordinates(name))pairs.push([k,name+' · '+nameOf(k)]);
  for(const k of Object.keys(A.posts))if(ledger.recruitPayer(k)===name)pairs.push([k,name+' · '+k]);
 }
 return pairs;
}
function v07Raise(a){
 if(ledger.realm(a)!=='帝国')return '';
 const states=a==='帝国'?v07Locations():[[a,nameOf(a)]];
 if(!states.length)return '<p>无可募兵的朝廷辖区。</p>';
 if(!states.some(([k])=>k===v07View.base))v07View.base=states[0][0];
 return '<section class="v07-card v07-recruit"><h4>兵部 · 招募独立军</h4>'+
  '<p>在朝廷辖区招募 500 至 20,000 人，守军留防。州郡支付募资，关渡由所属州出资。国库承担此后的军饷及军粮。</p>'+
  '<div class="v07-fields"><label>募兵地<select data-v07-base>'+opts(states,v07View.base)+'</select></label>'+
  '<label>兵员<input data-v07-size type="number" step="1" min="500" max="20000" value="'+v07View.troops+'"></label></div>'+
  '<div data-v07-quote aria-live="polite"></div><div class="v07-row"><small>即刻成军并扣款</small><button class="primary" data-v07-raise disabled>核准招募</button></div></section>';
}
function v07FieldDesk(a){
 const s=roleCurrent(),canCommand=s.office==='兵部尚书'&&roleAccess.canRead('帝国','military',s);
 if(a!=='帝国'){
  if(ledger.realm(a)!=='帝国'||!canCommand)return '';
  return '<div class="v273-local-actions"><button data-v07-open-raise="'+esc(a)+'">兵部招募独立军 ›</button></div>';
 }
 if(!roleAccess.canRead('帝国','military',s))return '';
 const armies=ledger.mobileArmies().filter(x=>ARMY_FLAGS_V027.unitVisible(x));
 const u=armies.find(x=>x.area===v07View.army)||armies[0];if(!u)return '';
 v07View.army=u.area;
 if(!canCommand&&v07View.mode!=='roster')v07View.mode='roster';
 const roster=v07View.mode==='roster';
 const header=v273ImperialOverview(armies)+'<div class="v07-row v07-switch v273-desk-header"><button data-v07-mode="roster" aria-pressed="'+roster+'">机动军名册 · '+armies.length+' 支</button>'+(canCommand?'<button data-v07-mode="recruit" aria-pressed="'+!roster+'">招募新军</button>':'')+'<span>兵部尚书 '+v07Minister('兵部尚书')+'</span></div>';
 if(!roster)return header+v07Raise(a);
 const origin=ledger.plans[u.location]?.keys[0]||u.location,from=ledger.prov(ledger.recruitPayer(origin));
 const places=Object.keys(CM).filter(k=>k!==origin&&ledger.realm(k)==='帝国'),order=u.order;
 const dest=places.includes(v07View.destination)?v07View.destination:places.find(k=>ledger.prov(k)===from&&ledger.marchPlan(u.area,k).ok)||places[0];
 const command=order?'<div class="v07-row"><b>'+esc(order.status)+' · '+esc(nameOf(order.destination))+'</b><button data-v07-case="'+order.id+'">调令 #'+order.id+' ›</button></div>':canCommand?'<div class="v07-fields"><label>移驻目的地<select data-v03-destination>'+opts(places.map(k=>[k,ledger.prov(k)+' · '+nameOf(k)]),dest)+'</select></label><button class="primary" data-v03-move disabled>呈请移驻</button></div><p data-v07-route aria-live="polite"></p><small>冬末执行，国库按实际路线付费；御批及尚书审批依现行调令制度。</small>':'<p class="r27-note">暂无调令 · 移驻须按本职权限呈办。</p>';
 return header+'<section class="v07-field v273-roster"><div class="v273-roster-top"'+(armies.length===1?' hidden':'')+'><span>机动军编制</span><select aria-label="机动军编制" data-v07-army>'+opts(armies.map(x=>[x.area,x.name+' · '+nameOf(x.location)]),u.area)+'</select></div>'+armies.map(x=>v273Row(x,'帝国',{selected:x.area===u.area,roster:true})).join('')+v273Fold('order|'+u.area,'调令与移驻',command,order?esc(order.status+' · '+nameOf(order.destination)):'驻扎 · '+u.name)+'</section>';
}
function bindV07(root,a,act){
 ARMY_FLAGS_V027.bind(root);if(typeof v273Bind==='function')v273Bind(root);
 const one=q=>root.querySelector(q);
 const on=(key,fn)=>root.querySelectorAll('[data-v07-'+key+']').forEach(b=>b.onclick=()=>fn(b));
 const issue=(kind,area,data)=>ledger.request(kind,area,data,ledger.proposalActor(kind,area,data));
 const army=one('[data-v07-army]'),dest=one('[data-v03-destination]');
 const reopen=()=>{govNotice='';showEmpire('military');};
 on('desk',b=>openEmperorDesk(b.dataset.v07Desk));
 on('case',b=>v06CaseJump(Number(b.dataset.v07Case),a));
 on('province',b=>{const p=b.dataset.v07Province;v06FinanceViews.set(p,'overview');showProvince(p,'fiscal');});
 on('remit',()=>{v06FinanceViews.set('帝国','remittance');govNotice='';showEmpire('fiscal');});
 on('open-raise',b=>{v07View.mode='recruit';v07View.base=b.dataset.v07OpenRaise;reopen();});
 on('mode',b=>{v07View.mode=b.dataset.v07Mode;reopen();});
 if(army){army.onchange=()=>{v07View.army=army.value;v07View.destination='';reopen();};for(const b of root.querySelectorAll('[data-v273-select]'))b.onclick=()=>{if(army.value===b.dataset.v273Select){const detail=root.querySelector('.v273-selected-detail');const pay=detail?.querySelector('details[data-v273-fold]');if(pay)pay.open=true;detail?.scrollIntoView({block:'nearest'});return;}army.value=b.dataset.v273Select;army.onchange();};}
 if(army&&dest){
  const btn=one('[data-v03-move]'),route=one('[data-v07-route]');
  dest.onchange=()=>{
   v07View.destination=dest.value;
   const plan=ledger.marchPlan(army.value,dest.value);
   route.textContent=plan.ok?(plan.chain.join(' → ')||'兵部直办')+'　预计 '+fmt(plan.money)+' 贯 · '+fmt(plan.grain)+' 石':plan.message;
   btn.disabled=!plan.ok;
   btn.textContent=plan.ok&&!plan.chain.length?'下达调令':'呈请移驻';
  };
  dest.onchange();
  btn.onclick=()=>act(()=>issue('move','帝国',{unit:army.value,destination:dest.value}));
 }
 const base=one('[data-v07-base]'),size=one('[data-v07-size]');
 if(base&&size){
  const check=()=>{
   const k=base.value,n=Number(size.value),a=ledger.recruitPayer(k),b=ledger.books[a],plan=ledger.recruitPlan(a,k,n);
   if(plan.money){v07View.troops=n;v07View.base=k;}
   one('[data-v07-raise]').disabled=!plan.ok;
   one('[data-v07-quote]').innerHTML=(plan.money?
    '<div class="v07-limits"><div>'+esc(nameOf(a))+'募资 · 贯<b>'+fmt(plan.money)+'</b><small>余 '+signed(b.money-plan.money)+'</small></div>'+
    '<div>本地军粮 · 石<b>'+fmt(plan.grain)+'</b><small>余 '+signed(b.grain-plan.grain)+'</small></div>'+
    '<div>配马<b>'+fmt(plan.horses)+' 匹</b></div></div>'+
    '<p>国库每年新增 '+fmt(plan.pay)+' 贯 · '+fmt(plan.supply)+' 石</p>':'')+
    (plan.ok?'':'<p class="loss">'+esc(plan.message)+'</p>');
  };
  base.onchange=size.oninput=check;check();
  on('raise',()=>act(()=>{
   const k=base.value,result=issue('recruit',ledger.recruitPayer(k),{area:k,troops:Number(size.value)});
   if(result.ok){v07View.army=ledger.requests.find(r=>r.id===result.id).unitKey;v07View.mode='roster';v07View.destination='';render();}
   return result;
  }));
 }
 const cap=one('[data-v07-tax]');
 if(cap){
  cap.onchange=()=>{
   const n=Number(cap.value),affected=Object.keys(CM).filter(k=>ledger.realm(k)==='帝国'&&ledger.books[k].tax>n).length;
   one('[data-v07-cap]').disabled=n===ledger.taxCap;
   one('[data-v07-tax-note]').textContent='核准即调低 '+affected+' 郡税率，并撤销超限税案。上调上限不自动加税。';
  };
  on('cap',()=>act(()=>issue('taxCap','帝国',{value:Number(cap.value)})));
 }
 on('rite',()=>act(()=>issue('rite',one('[data-v07-state]').value,{})));
}
function ministryCard(){
 const {base,finance,works,money,grain}=ledger.ministryBudget();
 const row=(title,c,g)=>'<div><span>'+title+'</span><b>'+fmt(c)+'</b><b>'+fmt(g)+'</b></div>';
 return '<section class="v07-card v08-funds"><h4>户部与工部 · 第 '+ledger.year+' 年部银</h4>'+
  '<div class="v08-grid"><div><span>核定项目</span><span>钱 · 贯</span><span>粮 · 石</span></div>'+
  row('年初国库',base.money,base.grain)+row('户部 15%',finance.money,finance.grain)+
  row('工部 12%',works.money,works.grain)+row('御批线 10%',money,grain)+'</div>'+
  '<small>部银是年度预算参考额度，共用国库。最低 5 万贯、1 万石。日常补缺与赈济由三省六部核拨。仅工程与军需达到对应御批线才呈皇帝，工程只计国库承担部分。</small></section>';
}
function reliefCard(a){
 if(ledger.scope(a)==='郡')return '';
 const rows=ledger.reliefReport(a);
 if(a!=='帝国'){
  const r=rows[0];
  const line=(label,key)=>'<div><span>'+label+'</span><b>'+fmt(r.money[key])+'</b><b>'+fmt(r.grain[key])+'</b></div>';
  return '<section class="v07-card"><h4>州郡合报 · 本年钱粮</h4><div class="v08-grid">'+
   '<div><span>测算项目</span><span>钱 · 贯</span><span>粮 · 石</span></div>'+
   line('州府可用余缺','free')+line('辖郡总需求','demand')+line('其中待州审','pending')+
   line('其中另案直拨','direct')+line('到账待转辖郡','earmarked')+line(ledger.parent(a)?'州府净请拨':'自治待筹','net')+'</div>'+
   '<small>州府余缺含库存和预计上解，扣除必需支出与旧欠。待审计入预测，未作实付。各郡缺口与请拨取较高值，另案由国库经州转拨的部分不重复申领。</small></section>';
 }
 const needy=rows.filter(x=>x.money.net||x.grain.net||x.money.direct||x.grain.direct);
 const sum=k=>needy.reduce((n,r)=>n+r[k].net+r[k].direct,0);
 const status=(p,k)=>{
  const r=ledger.requests.find(r=>r.area===p&&r.kind==='aid'&&r.data.resource===k&&['待审核','待资金'].includes(r.status));
  if(r)return '<button data-v07-case="'+r.id+'">#'+r.id+' '+esc(r.chain[r.step]||r.status)+' ›</button>';
  const g=ledger.grants.find(x=>x.area===p&&x.parent==='帝国'&&x.resource===k&&['待审核','待款','部分拨付'].includes(x.status));
  if(k==='grain'&&ledger.books[p].grain>=ledger.capacity(p))return '州仓已满';
  if(!g)return '待核算';
  if(!ledger.caseTiming(g).ready)return '在途';
  const info=ledger.aidPreview(p,k,1);
  return !info.connected?'道路不通':!info.available?'国库需留用':'户部待核';
 };
 const list=needy.flatMap(r=>['money','grain'].map(k=>{
  const x=r[k],unit=k==='money'?' 贯':' 石';
  if(!x.net&&!x.direct)return '';
  return '<div class="v08-need"><button data-v07-province="'+esc(r.area)+'">'+esc(r.area)+' ›</button><span>'+
   fmt(x.net+x.direct)+unit+'</span><span>'+(x.net?status(r.area,k):'辖郡另案')+'</span></div>';
 })).join('');
 return '<section class="v07-card"><div class="v07-row"><h4>户部 · 季度调剂</h4><button data-v07-remit>征解方案 ›</button></div>'+
  '<p>'+ (ledger.autonomyEnabled()?'每季复核':'自主政务已停')+' · '+needy.length+' 州待筹，含辖郡另案</p>'+
  '<details '+(needy.length<=3?'open':'')+'><summary>预计需筹 '+fmt(sum('money'))+' 贯 · '+fmt(sum('grain'))+' 石</summary>'+list+'</details>'+
  '<small>点击州名核对辖郡待审数。未到账的上解不作现银拨出。</small></section>';
}
