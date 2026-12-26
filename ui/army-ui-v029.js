/* V0.29 UI: a read-only view + explicit requests against the authoritative game ledger. */
const v029View=new Map();
const v029E=s=>esc(String(s??''));
const v029N=n=>Number.isFinite(Number(n))&&n!==null&&n!==''?fmt(Number(n)):'—';
const v029Amount=(n,unit)=>v029N(n)+(Number.isFinite(Number(n))&&n!=null?' '+unit:'');
const v029Actor=()=>roleCurrent();
const v029Key=(a)=>ledger.playerActor+'|'+a;
const v029Name=k=>k==='帝国'?'朝廷':typeof nameOf==='function'?nameOf(k):k;
const v029State=a=>{const k=v029Key(a);if(!v029View.has(k))v029View.set(k,{mode:'roster',unit:'',formation:{name:'',commander:'',sources:{},recruits:0,recruitArea:'',home:'',composition:{}},destination:'',commander:'',guardPage:0,guardSearch:''});return v029View.get(k);};
const v029Ready=()=>typeof BATTLE_V029!=='undefined'&&typeof ARMY_RULES_V029!=='undefined'&&typeof ledger.armiesForArea==='function'&&typeof ledger.armyFormationPlan==='function'&&typeof ledger.armyMandate==='function';
const v029Types=()=>typeof BATTLE_V029==='undefined'?{}:BATTLE_V029.types||{};
const v029Rows=a=>v029Ready()&&roleAccess.canRead(a,'military')?(ledger.armiesForArea(a)||[]):[];
const v029UnitId=u=>u?.unit||u?.id||u?.area;
const v029Unit=(u)=>typeof u==='string'?ledger.militaryInfo(u):u;
const v029Metric=(label,value,tip='',tone='')=>v273Metric(label,value,tip,tone);
function v029Opt(value,label,selected){return '<option value="'+v029E(value)+'"'+(String(selected)===String(value)?' selected':'')+'>'+v029E(label)+'</option>';}
function v029Select(name,label,rows,selected){return '<label>'+v029E(label)+'<select name="'+v029E(name)+'">'+rows.map(([id,text])=>v029Opt(id,text,selected)).join('')+'</select></label>';}
function v029Input(name,label,value,min=0,max=20000){return '<label>'+v029E(label)+'<input type="number" inputmode="numeric" name="'+v029E(name)+'" value="'+v029E(value??0)+'" step="1" min="'+min+'" max="'+max+'"></label>';}
function v029Badge(text,style=''){return '<span class="v029-badge '+v029E(style)+'">'+v029E(text)+'</span>';}
function v029Fold(a,id,title,inner,note='',open=false){return v273Fold('v029|'+a+'|'+id,title,inner,note,open);}
function v029Disabled(reason){return '<p class="v029-reason" role="status">'+v029E(reason||'当前职任无权执行此令。')+'</p>';}
function v029SourceRows(a){return typeof ledger.armyFormationSources==='function'?ledger.armyFormationSources(a)||[]:[];}
function v029Candidates(a,except=null){return typeof ledger.armyCommanderCandidates==='function'?ledger.armyCommanderCandidates(a,except)||[]:[];}
function v029CanForm(a){const s=v029Actor();return roleAccess.canRead(a,'military',s)&&rolePrimary(s)===a&&(a==='帝国'?s.office==='兵部尚书':ledger.scope(a)==='州'&&s.office==='都督');}
function v029PublicReason(p){return p?.ok?(p.message||'可呈请；须由实际审批链核准。'):p?.message||'未达到编制或职权要求。';}
function v029Composition(u){return u?.composition&&typeof u.composition==='object'?u.composition:u?.battleSummary?.composition||{};}
function v029CompositionLabel(map){return Object.entries(map||{}).filter(([,n])=>Number(n)>0).map(([k,n])=>(v029Types()[k]?.name||k)+' '+v029N(n)).join(' · ')||'未列兵种';}
function v029Phase(m){return m?.active?'在任统兵':m?.expiresTick!=null?'授权届满':'未授统兵';}
function v029Header(a,mobiles,guards){
 const base=a==='帝国'&&typeof v273ImperialOverview==='function'?v273ImperialOverview(mobiles):'<div class="v273-overview"><div><small>'+v029E(v029Name(a))+' · 军卫</small><h2>军政簿籍</h2><p>固定驻防、机动兵权分籍</p></div><div class="v273-overview-metrics">'+v029Metric('可阅机动军',v029Amount(mobiles.length,'支'))+v029Metric('机动兵员',v029Amount(mobiles.reduce((n,u)=>n+Number(u.troops||0),0),'人'))+v029Metric('固定编制',v029Amount(guards.length,'支'))+v029Metric('固定兵员',v029Amount(guards.reduce((n,u)=>n+Number(u.troops||0),0),'人'))+'</div></div>';
 return (v029State(a).mode==='roster'?base:'')+'<div class="v029-mode"><button type="button" data-v029-mode="roster" aria-pressed="'+(v029State(a).mode==='roster')+'">军队名册 · '+mobiles.length+' 支</button>'+(v029CanForm(a)?'<button type="button" data-v029-mode="formation" aria-pressed="'+(v029State(a).mode==='formation')+'">申请组建 / 拆编</button>':'')+'<button type="button" data-v029-mode="reports" aria-pressed="'+(v029State(a).mode==='reports')+'">军务奏议与报告</button><small>审批按实职 · 费用实际核算</small></div>';
}
function v029RowsCompact(army,a,st,detailsOnly=false){
 const k=v029UnitId(army),m=army.mobile?ledger.armyMandate(k):null,composition=v029CompositionLabel(v029Composition(army)),pending=(ledger.requests||[]).find(r=>r.data?.unit===k&&['armyMarch','armyBattle','armyMandate','armyDisband'].includes(r.kind)&&['待审核','待资金','待生效'].includes(r.status)&&roleAccess.canSeeCase(r)),meta='<span class="v029-roster-composition">'+v029E(composition)+'</span>'+(m?v029Badge((m.standing?'常设统兵':v029Phase(m))+(Number.isFinite(m.remaining)?' · 余 '+v029N(m.remaining)+' 季':''),m.active?'':'v029-warn'):'')+(pending?v029Badge('案 #'+pending.id+' · '+pending.status,''):'');
 let html=v273Row(army,army.mobile?a:(army.area||a),{selected:st.unit===k,roster:!detailsOnly}).replace('data-v273-select=','data-v029-unit-select=');
 html=html.replace('</span></div></div><div class="v273-unit-metrics">','</span>'+meta+'</div></div><div class="v273-unit-metrics">');
 return '<div class="v029-unit-wrap" data-v029-unit="'+v029E(k)+'">'+html+'</div>';
}
function v029TypeInputs(composition={}){
 const names={blades:'长兵',bows:'弓具',armor:'甲胄',harness:'骑装',elite:'精列军备',shields:'盾卫军具',crossbows:'弩士军具',chariots:'车士军具',imperial:'羽卫精装',horses:'军马'};
 const one=(k)=>{const t=v029Types()[k];return '<label class="v029-type"'+r21Tip(t.name||k,[t.description||'游戏兵种参数',t.maintenance!=null?'游戏军费系数：'+v029N(t.maintenance):'',t.requires&&Object.keys(t.requires).length?'所需军备：'+Object.entries(t.requires).map(([id,n])=>(names[id]||id)+' '+n).join(' · '):'基础兵种：无需专项军备'].filter(Boolean).join('\n'))+'><span>'+v029E(t.name||k)+'</span><input type="number" data-v029-type="'+v029E(k)+'" value="'+v029E(composition[k]||0)+'" min="0" step="1" max="20000" aria-label="'+v029E(t.name||k)+'兵员"></label>';};
 return typeof v030TypeInputs==='function'&&typeof TACTICS_V030!=='undefined'?v030TypeInputs(composition,one):Object.keys(v029Types()).map(one).join('');
}
function v029Formation(a){
 const st=v029State(a),d=st.formation,sources=v029SourceRows(a),candidates=v029Candidates(a),types=v029Types();
 if(!v029CanForm(a))return v029Disabled('本职无申请组建或抽调固定守军的权限。');
 const sourceFields=sources.map(s=>{const id=s.unit||s.id;return '<div class="v029-source"><div><b>'+v029E(v029Name(s.area||id)+' · '+(s.name||'固定守军'))+'</b><small>当前 '+v029Amount(s.troops,'人')+' · 可抽 '+v029Amount(s.available??s.maxAvailable,'人')+'</small></div><label><span>抽调兵员</span><input data-v029-source="'+v029E(id)+'" type="number" min="0" max="'+v029E(s.available??s.maxAvailable??0)+'" step="1" value="'+v029E(d.sources[id]||0)+'" aria-label="'+v029E(s.name||id)+'抽调兵员"></label></div>';}).join('');
 const available=typeof ledger.armyRecruitAreas==='function'?ledger.armyRecruitAreas(a)||[]:[];const local=available.map(r=>[r.id||r.area,r.name+' · 可募 '+v029N(r.available)+' 人']);
 const form='<form data-v029-formation novalidate><div class="v029-formation-layout"><div class="v029-formation-left"><div class="v029-form-head"><label>军号<input name="name" type="text" maxlength="24" value="'+v029E(d.name)+'" placeholder="自拟军号"></label>'+v029Select('commander','拟任将领',[['','选择将领'],...candidates.map(x=>[x.id,x.name+(x.office?' · '+x.office:'')])],d.commander)+'</div>'+v029Fold(a,'source','编制来源 · 现有守军抽调',sourceFields?'<div class="v029-source-list">'+sourceFields+'</div>':'<p class="v029-note">暂无有权抽调的守军来源。</p>',sources.length+' 处',false)+'<div class="v029-section"><h4>另募新兵</h4><div class="v029-fields">'+v029Select('recruitArea','募兵地',local,d.recruitArea||local[0]?.[0])+v029Input('recruits','新募兵员',d.recruits,0,20000)+v029Select('home','驻籍 / 归建地',local,d.home||local[0]?.[0])+'</div></div></div><div class="v029-formation-right"><div class="v029-section"><div class="v029-section-head"><h4>兵种编成</h4><small>编制合计须等于抽调与新募人数</small></div><div class="v029-type-grid">'+v029TypeInputs(d.composition)+'</div><div class="v029-inline"><button type="button" data-v029-fill>余数填入默认兵种</button><span data-v029-count>待核算</span></div></div><div class="v029-quote" data-v029-formation-quote aria-live="polite">正在核算合法编制、经费与库存…</div><div class="v029-submit"><button type="submit" class="primary" disabled>呈请组建独立军</button><small>不是即时成军；依奏议和批准执行。</small></div></div></div></form>';
 return '<section class="v029-panel"><header><div><h3>申请组建独立军</h3><small>抽调与新募 · 兵种、经费、将领及实际授权</small></div><button type="button" data-v029-mode="roster">返回名册</button></header>'+form+'</section>';
}
function v029GearQuote(p){
 const names={blades:'长兵',bows:'弓具',armor:'甲胄',harness:'骑装',elite:'精列军备',shields:'盾卫军具',crossbows:'弩士军具',chariots:'车士军具',imperial:'羽卫精装',horses:'军马'},req=p?.requirements||{},avail=p?.availability||{},short=p?.shortages||{},stock=Array.isArray(p?.stock)?p.stock:[],allocation=Array.isArray(p?.allocation)?p.allocation:[];
 const group=Object.entries(req).filter(([,n])=>Number(n)>0).map(([id,n])=>'<div class="v029-record"><b>'+v029E(names[id]||id)+'</b><span>所需 '+v029N(n)+' · 已计 '+v029N(avail[id]??0)+(short[id]?' · 缺 '+v029N(short[id]):'')+'</span></div>').join('');
 const items=(rows)=>rows.map(x=>'<div class="v029-record"><div><b>'+v029E(typeof r27ItemName==='function'?r27ItemName(x):x.templateId||x.name)+'</b><small>'+v029E(x.quality&&typeof r27QualityText==='function'?r27QualityText(x.quality):x.quality||'')+'</small></div><span>'+v029Amount(x.quantity,'件')+'</span></div>').join('');
 const shortages=Object.entries(short).filter(([,n])=>Number(n)>0).map(([id,n])=>(names[id]||id)+' 缺 '+v029N(n)).join(' · ');
 if(!group&&!stock.length&&!allocation.length&&!shortages)return '';
 return '<div class="v029-section"><h4>实配装备与品质</h4>'+group+(shortages?'<p class="v029-reason">'+v029E(shortages)+'</p>':'')+(allocation.length?'<details class="v029-report" open><summary>拟实际拨发 '+allocation.reduce((n,x)=>n+Number(x.quantity||0),0)+' 件</summary>'+items(allocation)+'</details>':'')+(stock.length?'<details class="v029-report"><summary>可用军器清册 · '+stock.reduce((n,x)=>n+Number(x.quantity||0),0)+' 件</summary>'+items(stock)+'</details>':'')+'</div>';
}
function v029PlanFields(p){
 const stats=[];for(const [k,l,u] of [['troops','编制','人'],['horses','随军马匹','匹'],['limit','编制上限','人'],['quota','可用额度','人'],['money','预计钱耗','贯'],['grain','预计粮耗','石'],['grainCargo','当前携粮','石'],['grainCapacity','携粮上限','石'],['quarters','游戏行程','季']])if(Number.isFinite(p?.[k]))stats.push(v029Metric(l,v029Amount(p[k],u)));
 const funding=p?.funding;const fund=funding?'<div class="v029-section"><h4>筹措与缺额</h4><div class="v029-funding">'+[['local','地方'],['central','中央'],['unfunded','未筹足']].map(([k,l])=>funding[k]?'<div><b>'+l+'</b><span>'+v029Amount(funding[k].money,'贯')+'</span><span>'+v029Amount(funding[k].grain,'石')+'</span></div>':'').join('')+'</div></div>':'';
 const supplied=p?.source&&Number.isFinite(p?.carried)&&Number.isFinite(p?.capacity)?'<div class="v029-section"><h4>实际仓储 · '+v029E(v029Name(p.source))+'</h4><div class="v029-quote-grid">'+v029Metric('可用仓粮',v029Amount(p.available,'石'))+v029Metric('本次补粮',v029Amount(p.amount,'石'))+'</div></div>':'';
 const gearRows=v029GearQuote(p),supply=p?.supply?'<div class="v029-section"><h4>游戏行粮与仓储</h4><div class="v029-quote-grid">'+v029Metric('取粮地',v029Name(p.supply.source||'—'))+v029Metric('当前携粮',v029Amount(p.supply.carried,'石'))+v029Metric('游戏行粮需求',v029Amount(p.supply.needed,'石'))+v029Metric('可用仓粮',v029Amount(p.supply.available,'石'))+v029Metric('缺额',v029Amount(p.supply.unfunded,'石'))+'</div></div>':'';
 const chain=Array.isArray(p?.chain)?p.chain.join(' › '):p?.chain;
 return (stats.length?'<div class="v029-quote-grid">'+stats.join('')+'</div>':'')+fund+gearRows+supply+supplied+(chain?'<div class="v029-chain"><small>审批链</small><b>'+v029E(chain)+'</b></div>':'');
}
function v029Draft(form,a){
 const get=n=>form.querySelector('[name="'+n+'"]')?.value||'',sources=Array.from(form.querySelectorAll('[data-v029-source]')).map(el=>({unit:el.dataset.v029Source,troops:Number(el.value||0)})).filter(x=>x.troops!==0),composition=Object.fromEntries(Array.from(form.querySelectorAll('[data-v029-type]')).map(el=>[el.dataset.v029Type,Number(el.value||0)]).filter(([,n])=>n!==0));
 const state=v029State(a).formation;state.name=get('name');state.commander=get('commander');state.sources=Object.fromEntries(sources.map(x=>[x.unit,x.troops]));state.recruits=Number(get('recruits')||0);state.recruitArea=get('recruitArea');state.home=get('home');state.composition=composition;
 return {name:state.name,commander:state.commander,sources,recruits:state.recruits,recruitArea:state.recruitArea,home:state.home,composition};
}
function v029ShowQuote(form,a){
 const spec=v029Draft(form,a),total=spec.recruits+spec.sources.reduce((n,s)=>n+s.troops,0),formed=Object.values(spec.composition).reduce((n,s)=>n+s,0),line=form.querySelector('[data-v029-count]');if(line)line.textContent='兵员 '+v029N(total)+' · 兵种 '+v029N(formed);
 const plan=ledger.armyFormationPlan(a,spec,ledger.playerActor),view=form.querySelector('[data-v029-formation-quote]');view.innerHTML=v029PlanFields(plan)+'<p class="v029-reason '+(plan?.ok?'v029-ok':'')+'">'+v029E(v029PublicReason(plan))+'</p>';form.querySelector('button[type=submit]').disabled=!plan?.ok;return {spec,plan};
}
function v029CommandPanel(a,u){
 const key=v029UnitId(u),m=ledger.armyMandate(key)||{},st=v029State(a),s=v029Actor(),candidates=v029Candidates(m.owner||a,key),locations=Object.keys(CM).filter(k=>k!==u.location&&ledger.realm(k)===ledger.realm(m.owner||a)).map(k=>[k,ledger.prov(k)+' · '+v029Name(k)]);
 const emperor=s.office==='皇帝'&&typeof ledger.canSetMinistryMobilization==='function'&&ledger.canSetMinistryMobilization(key),direct=s.office==='皇帝'&&typeof ledger.canDirectArmyMarch==='function'&&ledger.canDirectArmyMarch(key),canMove=!!m.canAct||direct;
 const status='<div class="v029-quote-grid">'+v029Metric('归属',v029Name(m.owner||u.owner||a))+v029Metric('将领',u.commanderName||m.commanderName||v03Commander(m.commander||u.commander))+v029Metric('授权状态',m.standing?'常设统兵':v029Phase(m))+v029Metric('剩余任期',m.standing?'常设':Number.isFinite(m.remaining)?v029Amount(m.remaining,'季'):'未授')+'</div>';
 const targets=typeof ledger.armyBattleTargets==='function'?ledger.armyBattleTargets(key)||[]:[];
 const battle=m.canAct&&targets.length?'<form data-v029-action="battle"><div class="v029-fields">'+v029Select('target','游戏战斗对象',targets.map(t=>[t.id,t.name+' · '+v029Name(t.location||t.owner)]),targets[0]?.id)+'<button type="submit">呈请战斗</button></div><div data-v029-action-quote aria-live="polite"></div></form>':'';
 const actions=(canMove?'<form data-v029-action="march"><div class="v029-fields">'+v029Select('destination','移驻目的地',locations,st.destination||locations[0]?.[0])+'<button type="submit">'+(direct?'直接移驻':'呈请移驻')+'</button>'+(direct&&typeof v029StartMapOrder==='function'&&(typeof v029CanStartMapOrder!=='function'||v029CanStartMapOrder(key))?'<button type="button" data-v029-map-order="'+v029E(key)+'">在地图选址 ›</button>':'')+'</div><div data-v029-action-quote aria-live="polite"></div></form>':'')+(m.canRenew?'<form data-v029-action="mandate"><div class="v029-fields">'+v029Select('commander','拟任 / 续任将领',candidates.map(x=>[x.id,x.name]),m.commander||st.commander)+'<button type="submit">呈请授权</button></div><div data-v029-action-quote aria-live="polite"></div></form>':'')+(m.canDisband?'<form data-v029-action="disband"><button type="submit">呈请遣散 / 归建</button><div data-v029-action-quote aria-live="polite"></div></form>':'');
 const allowed=m.ministryMobilizationAllowed??u.ministryMobilizationAllowed,cargoNow=m.grainCargo??u.grainCargo,cargoCap=m.grainCapacity??u.grainCapacity;
 const toggle=typeof allowed==='boolean'?'<div class="v029-toggle"><div><strong>允许兵部调动</strong><small>'+(allowed?'已许可 · 兵部依现行规则呈办':'已关闭 · 兵部不得申请或自主选军')+'</small></div>'+(emperor?'<button type="button" aria-label="允许兵部调动" data-v029-mobilization="'+v029E(key)+'" aria-pressed="'+allowed+'">'+(allowed?'允许':'关闭')+'</button>':v029Badge('皇帝专有开关'))+'</div>':'';
 const cargo=Number.isFinite(cargoNow)&&Number.isFinite(cargoCap)?'<div class="v029-section v029-supply"><div class="v029-section-head"><h4>行军携粮 · 游戏库存</h4><small>按实际当地官仓补粮</small></div><div class="v029-quote-grid">'+v029Metric('当前携粮',v029Amount(cargoNow,'石'))+v029Metric('携粮容量',v029Amount(cargoCap,'石'))+v029Metric('可补容量',v029Amount(Math.max(0,cargoCap-cargoNow),'石'))+'</div>'+(typeof ledger.armySupplyPlan==='function'&&typeof ledger.supplyArmy==='function'&&(m.canAct||direct)?'<form data-v029-action="supply"><div class="v029-fields">'+v029Input('amount','补粮数量',Math.min(1000,Math.max(0,cargoCap-cargoNow)),1,Math.max(1,cargoCap-cargoNow))+'<button type="submit">从当地仓补粮</button></div><div data-v029-action-quote aria-live="polite"></div></form>':'')+'</div>':'';
 return status+(m.startTick!=null&&m.expiresTick!=null?'<p class="v029-note">起任季序 '+v029N(m.startTick)+' · 届满季序 '+v029N(m.expiresTick)+'</p>':'')+toggle+(actions||'<p class="v029-note">'+v029E(m.active?'现有合法统帅授权 · 本职仅可阅':m.message||'授权、职权或归属条件不满足，当前不可调兵。')+'</p>')+(cargo?v029Fold(a,'supply|'+key,'当地官仓与携粮',cargo,v029Amount(cargoNow,'石')+' / '+v029Amount(cargoCap,'石'),false):'')+battle;
}
function v029CompositionPanel(a,u){
 const key=v029UnitId(u),m=u.mobile?ledger.armyMandate(key):null;
 const owner=rolePrimary(v029Actor()),office=v029Actor().office,can=u.mobile?!!m?.canAct:u.area===owner&&['都督','都尉'].includes(office);
 const current=v029CompositionLabel(v029Composition(u)),gear=Array.isArray(u.equipment)?u.equipment:[];
 const actual=gear.length?'<div class="v029-section"><h4>已实配军具 · 品质与数量</h4>'+gear.map(x=>'<div class="v029-record"><div><b>'+v029E(typeof r27ItemName==='function'?r27ItemName(x):x.name||x.templateId)+'</b><small>'+v029E(typeof r27QualityText==='function'?r27QualityText(x.quality):x.quality)+'</small></div><span>'+v029Amount(x.quantity,'件')+'</span></div>').join('')+'</div>':'<p class="v029-note">暂无已配发专项装备；不得凭空转成高级兵种。</p>';
 return '<p class="v029-note">现役编制：'+v029E(current)+'</p>'+actual+(can&&typeof ledger.setArmyComposition==='function'?'<form data-v029-composition="'+v029E(key)+'"><div class="v029-type-grid">'+v029TypeInputs(v029Composition(u))+'</div><p data-v029-composition-quote aria-live="polite"></p><button type="submit">核定现役兵种</button></form>':v029Disabled('非现任有权将领；仅可阅读兵种与装备。'));
}
function v029PolicyPanel(a,u){
 const s=v029Actor(),key=v029UnitId(u),mode=Number(u.mode??ledger.books[a]?.army),modes=['休整/屯田','常备','操练'];
 const can=(key===a&&rolePrimary(s)===a&&['都督','都尉','兵部尚书'].includes(s.office));
 return '<div class="v273-policy"><span>军令 · '+v029E(modes[mode]||'常备')+'</span>'+(can?'<div class="v03-actions">'+modes.map((n,i)=>'<button data-v03-army="'+i+'" class="'+(mode===i?'on':'')+'" '+(mode===i?'disabled':'')+'>'+n+'</button>').join('')+'</div>':'<small>依现行统兵权限执行</small>')+'</div>';
}
function v029PayPanel(u){
 const metrics=[v029Metric('战争经验',v029N(u.experience)),v029Metric('战备',v03Pct(u.readiness),v22ReadinessDetail(u)),v029Metric('预计军饷',v029Amount(u.expectedPay,'贯'),v22ArmyCostDetail(u)),v029Metric('预计军粮',v029Amount(u.expectedGrain,'石')),v029Metric('满饷率',v03Pct(u.fullPayRate),v22FullPayDetail(u)),v029Metric('实际领饷',v03Pct(u.receivedRate),v22ActualPayDetail(u)),v029Metric('军马',v029Amount(u.horses,'匹')),v029Metric('装备增益',v03Pct(u.equipmentBonus))];
 const posted=u.hasSettlement!==false,paid=u.paid??u.budgetPaid??(posted&&Number.isFinite(u.receivedPay)&&Number.isFinite(u.leakage)?u.receivedPay+u.leakage:undefined);return '<div class="v029-quote-grid">'+metrics.join('')+'</div><div class="v029-quote-grid">'+v029Metric('实际拨付',posted?v029Amount(paid,'贯'):'尚未结算')+v029Metric('财政拨付率',posted?v03Pct(u.fundedRate??u.budgetRate):'尚未结算')+v029Metric('贪污损耗',posted?v029Amount(u.leakage,'贯'):'尚未结算')+v029Metric('军士实领',posted?v029Amount(u.receivedPay,'贯'):'尚未结算')+v029Metric('财政欠拨',posted&&Number.isFinite(paid)&&Number.isFinite(u.expectedPay)?v029Amount(Math.max(0,u.expectedPay-paid),'贯'):'尚未结算')+v029Metric('军粮实配率',posted?v03Pct(u.grainRate):'尚未结算')+'</div>'+(u.mutiny?'<p class="v273-alert">军队哗变 · 军纪告急</p>':'');
}
function v029Reports(a){
 const s=v029Actor(),kinds=new Set(['recruit','move','armyFormation','armyMarch','armyMandate','armyDisband','armyBattle']);
 const requests=(ledger.requests||[]).filter(r=>kinds.has(r.kind)&&roleAccess.canSeeCase(r,s)&&(a==='帝国'||r.area===a||ledger.parent(r.area)===a));
 const cases=requests.map(r=>'<div class="v029-record"><div><b>#'+v029E(r.id)+' · '+v029E(r.title||({recruit:'招募',move:'调令',armyFormation:'组建与拆编',armyMarch:'移驻调令',armyMandate:'独立军授任',armyDisband:'独立军归建',armyBattle:'军务战斗'})[r.kind]||r.kind)+'</b><small>'+v029E(v029Name(r.area))+' · '+v029E(r.status)+'</small></div><button type="button" data-role-read="'+v029E(r.id)+'" data-case-type="request">阅奏议 ›</button></div>').join('');
 const reports=typeof ledger.armyBattleReports==='function'?ledger.armyBattleReports(a)||[]:[];
 return '<section class="v029-panel"><header><div><h3>军务奏议与报告</h3><small>只展示当前职权可阅内容</small></div><button type="button" data-v029-mode="roster">返回名册</button></header><div class="v029-section"><h4>兵部与地方呈案</h4>'+ (cases||'<p class="v029-note">暂无本职可阅军务奏议。</p>')+'</div>'+(typeof v030CampaignPanel==='function'?v030CampaignPanel(a):'')+'<div class="v029-section"><h4>战斗报告</h4>'+ (reports.length?reports.map(r=>v029BattleReport(r)).join(''):'<p class="v029-note">暂无本职可阅战报。</p>')+'</div></section>';
}
function v029BattleReport(r){
 if(typeof v030BattleReport==='function'&&typeof TACTICS_V030!=='undefined'){const html=v030BattleReport(r);if(html)return html;}
 const side=(s,txt)=>s?'<div class="v029-battle-side"><b>'+v029E(s.name||txt)+'</b><span>战前 '+v029N(s.before?.troops??s.before)+'</span><span>战后 '+v029N(s.after?.troops??s.after)+'</span><span>损失 '+v029N(s.losses?.troops??s.losses)+'</span><span>阅历 '+v029N(s.experienceGain)+'</span></div>':'';
 return '<details class="v029-report"><summary>'+v029E(r.title||r.message||'军阵报告')+' · '+v029E(({attacker:'攻方获胜',defender:'守方获胜',draw:'相持'})[r.winner]||r.status||'已结算')+'</summary>'+(typeof v030BattleLocation==='function'?v030BattleLocation(r):'')+'<div class="v029-battle-grid">'+side(r.attacker,'攻方')+side(r.defender,'守方')+'</div></details>';
}
function v029GuardList(a,guards,st){
 const q=st.guardSearch.trim(),filtered=guards.filter(u=>!q||[u.name,v029Name(u.area),u.commanderName].some(v=>String(v||'').includes(q))),pageSize=18,pages=Math.max(1,Math.ceil(filtered.length/pageSize));st.guardPage=Math.min(Math.max(0,st.guardPage||0),pages-1);
 const list=filtered.slice(st.guardPage*pageSize,(st.guardPage+1)*pageSize);
 return '<div class="v029-guard-tools"><form data-v029-guard-search><input type="search" name="q" value="'+v029E(q)+'" placeholder="查州郡或将领" aria-label="查守军"><button type="submit">筛选</button></form><div><button type="button" data-v029-guard-page="-1" '+(st.guardPage===0?'disabled':'')+'>上一页</button><span>'+(st.guardPage+1)+' / '+pages+' 页 · '+filtered.length+' 支</span><button type="button" data-v029-guard-page="1" '+(st.guardPage+1>=pages?'disabled':'')+'>下一页</button></div></div><div class="v029-list">'+(list.length?list.map(u=>v029RowsCompact(u,a,st)).join(''):'<p class="v029-note">暂无符合筛选的固定守军。</p>')+'</div>';
}
function v029MilitaryPanel(a){
 if(!v029Ready()||!roleAccess.canRead(a,'military'))return '<div class="v03-empty">非本职军务查阅范围。</div>';
 const rows=v029Rows(a).map(v029Unit).filter(Boolean),mobiles=rows.filter(u=>u.mobile),guards=rows.filter(u=>!u.mobile),st=v029State(a);if(!rows.some(u=>v029UnitId(u)===st.unit))st.unit=v029UnitId(mobiles[0]||guards[0]);
 if(!v029CanForm(a)&&st.mode==='formation')st.mode='roster';
 const header=v029Header(a,mobiles,guards);
 if(st.mode==='formation')return '<div class="v029-desk">'+header+v029Formation(a)+'</div>';
 if(st.mode==='reports')return '<div class="v029-desk">' +header+v029Reports(a)+'</div>';
 const unit=rows.find(u=>v029UnitId(u)===st.unit);const list=(units,title)=>units.length?'<section class="v029-list"><div class="v029-section-head"><h3>'+title+'</h3><small>'+units.length+' 支</small></div>'+units.map(u=>v029RowsCompact(u,a,st)).join('')+'</section>':'';
 const ownGuards=guards.filter(u=>u.area===a);const otherGuards=guards.filter(u=>u.area!==a);
 const detail=unit?'<div class="v273-selected-detail v029-unit-details"><div class="v273-detail-head"><strong>'+v029E(unit.name||v029Name(unit.area)+'守军')+'</strong><small>军令与实领军备</small></div>'+(typeof v030CommanderCard==='function'?v030CommanderCard(unit):'')+(typeof v030MovementCard==='function'?v030MovementCard(unit):'')+v029PolicyPanel(a,unit)+(unit.mobile?v029Fold(a,'mandate|'+st.unit,'统兵授权与调令',v029CommandPanel(a,unit),'实际授权及呈案',false):'')+v029Fold(a,'composition|'+st.unit,'兵种编成与实配装备',v029CompositionPanel(a,unit),v029CompositionLabel(v029Composition(unit)),false)+v029Fold(a,'pay|'+st.unit,'军纪、战备与俸饷',v029PayPanel(unit),'军事财用实录',false)+(typeof r27ArmoryPanel==='function'?r27ArmoryPanel(unit.mobile?(unit.owner||a):unit.area,st.unit,unit):'')+'</div>':'';
 return '<div class="v029-desk">'+header+(typeof v030CampaignPanel==='function'?v030CampaignPanel(a):'')+list(mobiles,'机动独立军')+list(ownGuards,'本级固定守军')+(otherGuards.length?v029Fold(a,'guards','下辖固定守军',v029GuardList(a,otherGuards,st),otherGuards.length+' 支',false):'')+detail+(!rows.length?'<p class="v029-note">暂无可阅军队编制。</p>':'')+'</div>';
}
function v029PersonalCommand(p,self){
 if(!v029Ready()||!self||p?.id!==ledger.playerActor||typeof ledger.commandUnits!=='function')return '';
 const list=ledger.commandUnits().filter(u=>u.mobile&&u.commander===p.id).map(u=>({record:u,unit:ledger.militaryInfo(u.id),mandate:ledger.armyMandate(u.id)})).filter(x=>x.unit&&x.mandate?.commander===p.id);
 if(!list.length)return '';
 return '<section class="v029-panel" id="v029-person-command"><header><h3>统兵与军权</h3><small>'+list.length+' 支 · 仅本人</small></header>'+list.map(({record,unit,mandate})=>'<div class="v029-record"><div><b>'+v029E(unit.name)+'</b><small>'+v029Amount(unit.troops,'人')+' · '+v029E(v029Phase(mandate))+'</small></div><button type="button" data-v029-open-self-army="'+v029E(record.id)+'">阅本军档案 ›</button></div>').join('')+'</section>';
}
function v029BindArmy(root,a,act,options={}){
 if(!root.querySelector('.v029-desk'))return;const st=v029State(a),reopen=options.reopen||(()=>roleArea(a,'military'));
 ARMY_FLAGS_V027.bind(root);v273Bind(root);if(typeof v030BindCampaign==='function')v030BindCampaign(root,a,act);
 const updateClassTotals=()=>{for(const f of root.querySelectorAll('.v030-class')){const value=[...f.querySelectorAll('[data-v029-type]')].reduce((n,i)=>n+Math.max(0,Number(i.value)||0),0);const label=f.querySelector('[data-v030-class]');if(label)label.textContent=v029N(value)+' 人';}};
 if(!root.dataset.v030TotalsBound){root.dataset.v030TotalsBound='yes';root.addEventListener('input',updateClassTotals);root.addEventListener('click',()=>queueMicrotask(updateClassTotals));}
 for(const b of root.querySelectorAll('[data-v029-mobilization]'))b.onclick=()=>{const k=b.dataset.v029Mobilization;if(typeof ledger.canSetMinistryMobilization==='function'&&ledger.canSetMinistryMobilization(k))act(()=>ledger.setArmyMobilizationAllowed(k,b.getAttribute('aria-pressed')!=='true'));};
 for(const b of root.querySelectorAll('[data-v029-map-order]'))b.onclick=()=>{if(typeof v029StartMapOrder==='function'){document.getElementById('v029-army-record')?.close();v029StartMapOrder(b.dataset.v029MapOrder);}};
 for(const b of root.querySelectorAll('[data-v029-mode]'))b.onclick=()=>{st.mode=b.dataset.v029Mode;reopen();};
 for(const b of root.querySelectorAll('[data-v029-unit-select]'))b.onclick=()=>{if(st.unit===b.dataset.v029UnitSelect){root.querySelector('.v029-unit-details')?.scrollIntoView({block:'nearest'});return;}st.unit=b.dataset.v029UnitSelect;reopen();};
 const search=root.querySelector('[data-v029-guard-search]');if(search)search.onsubmit=e=>{e.preventDefault();st.guardSearch=search.querySelector('input').value;st.guardPage=0;reopen();};
 for(const b of root.querySelectorAll('[data-v029-guard-page]'))b.onclick=()=>{st.guardPage+=Number(b.dataset.v029GuardPage);reopen();};
 const form=root.querySelector('[data-v029-formation]');if(form){
  let timer=null;const update=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(form.isConnected)v029ShowQuote(form,a);},100);};form.addEventListener('input',update);form.addEventListener('change',update);
  const fill=form.querySelector('[data-v029-fill]');fill.onclick=()=>{const d=v029Draft(form,a),sum=d.recruits+d.sources.reduce((n,x)=>n+x.troops,0),types=Object.keys(v029Types()),id=types.includes('militia')?'militia':types[0],el=Array.from(form.querySelectorAll('[data-v029-type]')).find(x=>x.dataset.v029Type===id);if(el){const other=Object.entries(d.composition).filter(([k])=>k!==id).reduce((n,[,v])=>n+v,0);el.value=String(Math.max(0,sum-other));v029ShowQuote(form,a);}};
  form.onsubmit=e=>{e.preventDefault();const {spec,plan}=v029ShowQuote(form,a);if(!plan?.ok)return;act(()=>{const result=ledger.requestArmyFormation(a,spec,ledger.playerActor);if(result?.ok){st.mode='reports';st.formation={name:'',commander:'',sources:{},recruits:0,recruitArea:'',home:'',composition:{}};}return result;});};v029ShowQuote(form,a);
 }
 for(const f of root.querySelectorAll('[data-v029-composition]')){
  const key=f.dataset.v029Composition,quote=f.querySelector('[data-v029-composition-quote]'),btn=f.querySelector('button[type=submit]');
  const draft=()=>Object.fromEntries([...f.querySelectorAll('[data-v029-type]')].map(el=>[el.dataset.v029Type,Number(el.value||0)]).filter(([,n])=>n!==0));
  const check=()=>{const composition=draft(),p=typeof ledger.armyCompositionPlan==='function'?ledger.armyCompositionPlan(key,composition,ledger.playerActor):null;quote.innerHTML=p?v029GearQuote(p)+'<small>'+v029E(v029PublicReason(p))+'</small>':'按实际装备与兵额核验；不得凭空配置。';btn.disabled=p?!p.ok:false;return {composition,p};};
  f.addEventListener('input',check);f.onsubmit=e=>{e.preventDefault();const {composition,p}=check();if(p&&!p.ok)return;act(()=>ledger.setArmyComposition(key,composition,ledger.playerActor));};check();
 }
 for(const f of root.querySelectorAll('[data-v029-action]')){
  const action=f.dataset.v029Action,key=st.unit,input=f.querySelector(action==='supply'?'input[name=amount]':'select'),quote=f.querySelector('[data-v029-action-quote]'),btn=f.querySelector('button[type=submit]');const method={march:'armyMarchPlan',mandate:'armyMandatePlan',disband:'armyDisbandPlan',battle:'armyBattlePlan',supply:'armySupplyPlan'}[action],request={march:'requestArmyMarch',mandate:'requestArmyMandate',disband:'requestArmyDisband',battle:'requestArmyBattle',supply:'supplyArmy'}[action];
  const args=()=>[key,...(input?[action==='supply'?Number(input.value):input.value]:[]),ledger.playerActor];
  const check=()=>{const p=typeof ledger[method]==='function'?ledger[method](...args()):null;if(p){quote.innerHTML=v029PlanFields(p)+'<small>'+v029E(p.ok&&action==='supply'?'确认即从合法官仓实际拨粮，不另呈审批。':p.ok&&action==='march'&&typeof ledger.canDirectArmyMarch==='function'&&ledger.canDirectArmyMarch(key)?'天子直接军令 · 无审批；'+(p.message||'依游戏结算执行。'):v029PublicReason(p))+'</small>';btn.disabled=!p.ok;}else{quote.textContent='提交后按实际职权、审批及经费条件核准。';btn.disabled=typeof ledger[request]!=='function';}return p;};if(input){input.onchange=check;if(action==='supply')input.oninput=check;}
  f.onsubmit=e=>{e.preventDefault();const p=check();if(p&&!p.ok)return;if(typeof ledger[request]==='function')act(()=>ledger[request](...args()));};check();
 }
}

function v029OpenArmy(key,message=''){
 if(!v029Ready())return false;
 const m=ledger.armyMandate(key);if(!m)return false;
 const actor=v029Actor(),owner=m.owner||'帝国',publicRead=roleAccess.canRead(owner,'military',actor),own=m.commander===ledger.playerActor;
 if(!publicRead&&!own)return false;const u=ledger.militaryInfo(key);if(!u||!u.mobile)return false;
 const st=v029State(owner);st.unit=key;st.mode='roster';
 const old=document.getElementById('v029-army-record');if(old){if(old.open)old.close();old.remove();}
 const d=document.createElement('dialog');d.id='v029-army-record';d.className='v029-army-record';d.setAttribute('aria-labelledby','v029-record-title');
 d.innerHTML='<div class="v029-record-head"><div><small>军籍档案 · '+v029E(v029Name(owner))+'</small><h2 id="v029-record-title">'+v029E(u.name)+'</h2></div><button type="button" data-v029-close aria-label="关闭军籍档案">×</button></div><div class="v029-record-scroll"><div class="v029-desk">'+(message?'<div class="v029-reason v029-ok" role="status">'+v029E(message)+'</div>':'')+v029RowsCompact(u,owner,st,true)+(typeof v030CommanderCard==='function'?v030CommanderCard(u):'')+(typeof v030MovementCard==='function'?v030MovementCard(u):'')+v029Fold(owner,'mandate|'+key,'统兵授权与调令',v029CommandPanel(owner,u),'军令 · 携粮 · 兵权',true)+v029Fold(owner,'composition|'+key,'兵种编成与实配装备',v029CompositionPanel(owner,u),v029CompositionLabel(v029Composition(u)),false)+v029Fold(owner,'pay|'+key,'军纪、战备与俸饷',v029PayPanel(u),'军事财用实录',false)+(publicRead&&typeof r27ArmoryPanel==='function'?r27ArmoryPanel(owner,key,u):'')+'</div></div><div class="v029-record-footer">'+(publicRead?'<button type="button" data-v029-owner-desk>进入所属军务名册 ›</button>':'')+'<button type="button" data-v029-close>返回地图</button></div>';
 document.body.append(d);const close=()=>{if(d.open)d.close();};d.addEventListener('close',()=>d.remove(),{once:true});for(const b of d.querySelectorAll('[data-v029-close]'))b.onclick=close;
 const go=d.querySelector('[data-v029-owner-desk]');if(go)go.onclick=()=>{close();roleArea(owner,'military');};
 const act=fn=>{let result;roleAction(()=>{result=fn();return result;});v029OpenArmy(key,result?.message||'军令已记录。');};
 v029BindArmy(d,owner,act,{reopen:()=>v029OpenArmy(key)});if(publicRead&&typeof r27BindEquipment==='function')r27BindEquipment(d,act);d.showModal();return true;
}

if(typeof document!=='undefined')document.addEventListener('click',event=>{const b=event.target?.closest?.('[data-v029-open-self-army]');if(!b)return;const key=b.dataset.v029OpenSelfArmy,m=ledger.armyMandate(key);if(m?.commander===ledger.playerActor)v029OpenArmy(key);});
