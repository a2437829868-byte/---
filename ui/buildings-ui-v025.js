/* V0.25 construction ledger: dense, shared building rows, real model quotes and scoped actions. */
function r25BuildingAvailable(b,a){return typeof buildingAvailable==='function'?buildingAvailable(b,a):b.scope===ledger.scope(a);}
function r25LevelMax(b){return b.maxLevel||b.values?.length||3;}
function r25Nominal(b,l){return l>0?(typeof buildingEffectText==='function'?buildingEffectText(b,l):b.effect||''):'尚未营建，无收益';}
function r25Live(a,b,c){return c.level?(typeof ledger.buildingEffects==='function'?ledger.buildingEffects(a,b.id):(typeof buildingEffectText==='function'?buildingEffectText(b,c.level,c.condition<40?0:(c.operating??1)):r25Nominal(b,c.level))):'尚未营建，无收益';}
function r25EffectString(v){return Array.isArray(v)?v.join('；'):String(v??'');}
function r25RoadChoices(a,b,c,q){
 if(!q||!['county_road','imperial_road'].includes(b.id))return {choices:[],selected:'',label:'',edges:[]};
 if(b.id==='county_road'){
  const choices=roadEdgeChoices(a),selected=c.edges?.[0]||choices[0]?.id||'';
  return {choices,selected,label:'关联道路',edges:roadPlan(a,b.id,q.level,selected)};
 }
 const choices=points.map((p,i)=>({id:String(i),label:nameOf(p.key)}));
 const degree={};
 for(const e of c.edges||[])for(const n of String(e).split('/'))degree[n]=(degree[n]||0)+1;
 const end=Object.keys(degree).find(n=>n!=='143'&&degree[n]===1);
 const selected=end||'104';
 return {choices,selected,label:'驰道方向',edges:roadPlan(a,b.id,q.level,selected)};
}
function r25BuildingDetails(a,b,c,q,road,why,order,completed,req,can){
 const max=r25LevelMax(b),live=r26CompactEffect(b,r25Live(a,b,c)),nominal=q?r26CompactEffect(b,r25Nominal(b,q.level)):'';
 const sourceCase=req||((order||completed)?ledger.requests.find(r=>r.id===(order||completed).id&&roleAccess.canSeeCase(r)):null);
 const lines=[
  b.category+' · '+(b.special?(b.funding==='central'?'中央大工程':'地方名胜'):b.scope+'级营造'),
  b.description||'',
  ...(b.special?r26WonderMetadata(a,b,c):[]),
  c.level?'当前：第 '+c.level+' 阶，耐久 '+c.condition+'%，运转 '+(c.condition<40?0:Math.round((c.operating??1)*100))+'%':b.special?'':'当前：尚未营建，无收益',
  c.level?'当前运转收益：'+live:'',
  c.level?'当前岁修预算：'+money(buildingUpkeep(b,c.level))+'/年':'',
  '最高：第 '+max+' 阶 · '+r26CompactEffect(b,r25Nominal(b,max))
 ];
 if(q&&b.enabled){const filed=sourceCase?.quote||q;lines.push('下阶：第 '+q.level+' 阶 · '+nominal,
  (sourceCase?'本案造价：':'下阶造价：')+money(filed.cost??q.cost)+' · 基本工期 '+(filed.quarters??(filed.years??q.years)*4)+' 季',
  '下阶维护：'+money(filed.upkeep??q.upkeep)+'/年');
  const funding=sourceCase?.quote?.funding||(!order&&!completed&&!req?q.funding:null);
  if(funding)lines.push((order||completed?'已核准筹资：':req?'呈案筹资（待核）':'拟筹资（尚未批准）：')+r26FundingText(funding));

  if(road.choices.length){const cap=typeof buildingRoadLimit==='function'?buildingRoadLimit(b,q.level):b.id==='imperial_road'?[0,3,5,8][q.level]:1;lines.push(road.label+'：'+(road.choices.find(e=>e.id===String(road.selected))?.label||'请选择')+'，该阶至多 '+cap+' 段现成道路。');}
 }
 else if(!b.enabled){lines.push('下阶：尚未开放','基本工期：未开放','维护：未开放','限制：'+(b.locked||'后续系统待开放'));}
 else lines.push('下阶：已达最高阶','工期：无新增工程','维护：按当前岁修预算支出');
 if(order){lines.push('施工进度：'+Math.round(100*order.progress/order.years)+'% · 目标第 '+order.target+' 阶','尚余工程预留：'+money(order.remaining));}
 if(completed)lines.push('已竣工，第 '+completed.activationYear+' 年春投运。');
 if(req)lines.push('呈案状态：'+req.status+' · 案号 #'+req.id);
 if(sourceCase?.source)lines.push('呈案来源：'+sourceCase.source+(sourceCase.source==='官员自主'?' · 依现行审批及财务约束办理':''));

 if(why&&!order&&!completed&&!req&&q&&b.enabled&&!why.startsWith('专项筹资缺额'))lines.push('限制：'+why);
 if(!can&&b.enabled)lines.push('阅览权限：非本职呈请事务。');
 if(b.enabled)lines.push(b.benefitRules?'辖域规则：同政权且投运后，按分期、地理权重与运转率折算；实际收益受各机制上限约束。':'收益按运转率折算；最终结算还受地理、容量、效率和各机制上限约束。');
 if(b.wonderPrimary==='study'||b.wonderExtras?.study)lines.push('特质习得概率另增年度研习增量的一半，均有概率上限。');
 return lines.filter(Boolean).join('\n');
}
function r25BuildingCard(a,b,s,order,completed,req){
 const c=ledger.getBuilding(a,b.id),q=ledger.quote(a,b.id),max=r25LevelMax(b),can=b.enabled&&roleAccess.canPropose('build',a,{building:b.id},s),road=r25RoadChoices(a,b,c,q);
 const why=q&&b.enabled?r26BuildRestriction(a,b,q,road.edges):!b.enabled?(b.locked||'未开放'):'已达最高阶';
 const detail=r25BuildingDetails(a,b,c,q,road,why,order,completed,req,can);
 let state='available',label='',extra='',action='';
 if(!b.enabled){state='locked';label='未开放';extra=b.locked||'后续开放';}
 else if(order){state='working';label='施工 '+Math.round(100*order.progress/order.years)+'%';extra='第 '+order.target+' 阶';}
 else if(completed){state='awaiting';label='已竣工';extra='第 '+completed.activationYear+' 年春投运';}
 else if(req){state='pending';label=(req.source==='官员自主'?'官议 · ':'')+req.status;extra='案号 #'+req.id;}
 else if(!q){state='complete';label='已达上限';extra=c.condition<40||c.operating===0?'停运待修':'正在运营';}
 else{
  label=c.level?'岁修 '+fmt(buildingUpkeep(b,c.level))+' 贯':'工期 '+(q.quarters??q.years*4)+' 季';
  extra='下阶 '+money(q.cost);
  if(can)action='<button type="submit" class="v025-upgrade" data-v025-upgrade="'+esc(b.id)+'"'+(why?' disabled title="'+esc(why)+'"':'')+' aria-label="'+esc((c.level?'呈请扩建':'呈请营造')+' '+b.name)+'">'+(why?(why.includes('缺额')?'缺款':'受限'):c.level?'扩建':'营造')+'<span aria-hidden="true"> ›</span></button>';
 }
 const progress=order?Math.max(0,Math.min(100,100*order.progress/order.years)):Math.max(0,Math.min(100,100*c.level/max));
 const icon=typeof buildingIconV025==='function'?buildingIconV025(b):'<span class="v025-icon-fallback">'+(b.category==='军事'?'武':b.category==='基础'?'工':'治')+'</span>';
 const body='<div class="v025-building-main"><div class="v025-building-detail" data-v025-building-detail tabindex="0" role="button" aria-label="'+esc(b.name+'营造明细')+'"'+r21Tip(b.name,detail)+(typeof r27BuildingCard==='function'?r27RichAttr(r27BuildingCard(a,b,c,q,road,why,order,completed,req,can)):'')+'>'+icon+
 '<div class="v025-building-name"><strong>'+esc(b.name)+'</strong><small>'+esc(b.special?'山河名胜':c.level?(c.condition<40?'停运':'运转 '+Math.round((c.operating??1)*100)+'%'):'未建')+'</small></div></div>'+
 '<div class="v025-level-wrap"><small>'+(b.special?'期数':'等级')+'</small><b class="v025-level">'+c.level+' / '+max+'</b></div></div>'+
 '<div class="v025-building-progress" aria-label="'+esc(order?'施工进度':'等级进度')+'"><i style="width:'+progress+'%"></i></div>'+
 '<div class="v025-building-foot"><span class="v025-building-status" title="'+esc(label)+'">'+esc(label)+'</span><small class="v025-building-cost" title="'+esc(extra)+'">'+esc(extra)+'</small>'+action+'</div>'+
 (can&&q&&!order&&!completed&&!req&&road.choices.length?'<label class="v025-road-option"><span>'+esc(road.label)+'</span><select name="edge" data-v025-route aria-label="'+esc(road.label)+'">'+opts(road.choices.map(e=>[e.id,e.label]),road.selected)+'</select></label>':'');
 const attrs=' class="v025-building'+(b.special?' v025-wonder':'')+(c.level?' v025-built':'')+'" data-v025-id="'+esc(b.id)+'" data-v025-state="'+state+'"';
 return can&&action?'<form'+attrs+' data-role-command="build" data-role-command-area="'+esc(a)+'" data-building="'+esc(b.id)+'">'+body+'</form>':'<article'+attrs+'>'+body+'</article>';
}
function r25BuildCards(a){
 const show=()=>{
  const s=roleCurrent(),defs=BUILDINGS.filter(b=>r25BuildingAvailable(b,a)&&roleAccess.canRead(a,b.category==='军事'?'milBuild':'build',s));
  const allowed=new Set(defs.map(b=>b.id)),orders=ledger.orders.filter(o=>o.area===a&&o.status==='施工中'&&allowed.has(o.building));
  const byOrder=new Map(orders.map(o=>[o.building,o])),byRequest=new Map(ledger.requests.filter(r=>r.kind==='build'&&r.area===a&&allowed.has(r.data.building)&&['待审核','待资金'].includes(r.status)&&roleAccess.canSeeCase(r,s)).map(r=>[r.data.building,r]));
  const current=defs.filter(b=>b.enabled),built=current.filter(b=>ledger.getBuilding(a,b.id).level>0).length;
  const card=b=>r25BuildingCard(a,b,s,byOrder.get(b.id),ledger.pendingBuilding?.(a,b.id),byRequest.get(b.id));
  const group=(label,items,sub='',span=6)=>items.length?'<section class="v025-building-group" style="--v025-span:'+span+'"><div class="v025-group-heading"><h3>'+label+'</h3><span>'+items.length+' 种'+(sub?' · '+sub:'')+'</span></div><div class="v025-building-grid">'+items.map(card).join('')+'</div></section>':'';
  const pair=(left,right)=>{
   const a=left[1].length,b=right[1].length; if(!a&&!b)return '';
   if(!a)return group(...right);if(!b)return group(...left);
   const span=Math.max(1,Math.min(5,Math.round(6*a/(a+b))));
   return '<div class="v025-build-pair">'+group(...left,span)+group(...right,6-span)+'</div>';
  };
  let stats='<span><small>已开放</small><b>'+current.length+'</b></span><span><small>已建类别</small><b>'+built+'</b></span><span><small>在建工程</small><b>'+orders.length+(roleAccess.canRead(a,'build',s)&&roleAccess.canRead(a,'milBuild',s)?' / '+ledger.slots(a):'')+'</b></span>';
  if(roleAccess.canRead(a,'fiscal',s)&&roleAccess.canRead(a,'build',s)&&roleAccess.canRead(a,'milBuild',s))stats+='<span><small>预留工程款</small><b>'+money(ledger.reserved(a))+'</b></span>';
  const header='<div class="v025-build-header"><div><small>'+esc(nameOf(a))+' · 营造典册</small><h2>工事与营缮</h2><p>悬停建筑图标或名称查阅实效、下阶预算与工期。</p></div><div class="v025-build-stats">'+stats+'</div></div>';
  const infoTip=r21Tip('营造法度','呈请依职权与审批链办理；获准且拨给经费后开工。\n工程款分季度支付，基本工期受行政营造效率影响。\n完工后依财政年度投运，维护按年支出，欠付会损耗耐久及收益。\n本级建筑和地域名胜仅在实际管辖范围生效；官员可自主依职权呈案、审批、筹资营造。中央大工程由朝廷专办。');
  return '<div class="v025-buildings">'+header+r26WonderOverview(a,true)+'<div class="v025-build-legend"><span'+infoTip+' tabindex="0" role="button">营造法度 ⓘ</span><span><i></i> 已建</span><span><i></i> 施工中</span><span>每阶逐步扩建，名胜因地而设</span></div>'+
   pair(['山河名胜',current.filter(b=>b.special),'独有营造'],['津梁水土',current.filter(b=>!b.special&&b.category==='基础'),''])+
   pair(['民政营造',current.filter(b=>!b.special&&b.category==='民政'),''],['武备营造',current.filter(b=>!b.special&&b.category==='军事'),''])+
   (defs.some(b=>!b.enabled)?'<details class="v025-locked"><summary>尚未开放的营造 · '+defs.filter(b=>!b.enabled).length+' 种</summary><div class="v025-building-grid">'+defs.filter(b=>!b.enabled).map(card).join('')+'</div></details>':'')+
   (!defs.length?'<p class="r10-muted">此处暂无本职可阅营造。</p>':'')+(typeof r27WorkshopPanel==='function'?r27WorkshopPanel(a):'')+'</div>';
 };
 return typeof roleAccess.withSnapshot==='function'?roleAccess.withSnapshot(show):show();
}
if(typeof document!=='undefined')document.addEventListener('change',e=>{
 const input=e.target;if(!input?.matches?.('[data-v025-route]'))return;
 const form=input.closest('form[data-role-command="build"]'),btn=form?.querySelector('[data-v025-upgrade]');if(!form||!btn)return;
 const a=form.dataset.roleCommandArea,b=BUILDING_BY[form.dataset.building],q=ledger.quote(a,b.id);if(!q){btn.disabled=true;return;}
 const c=ledger.getBuilding(a,b.id),road=r25RoadChoices(a,b,c,q);road.selected=input.value;road.edges=roadPlan(a,b.id,q.level,input.value);
 const why=ledger.eligible(a,b.id,road.edges);btn.disabled=!!why;btn.title=why||'';
 btn.innerHTML=(why?(why.includes('缺额')?'缺款':'受限'):c.level?'扩建':'营造')+'<span aria-hidden="true"> ›</span>';
 const detail=form.querySelector('[data-v025-building-detail]');detail.dataset.v021Tip=r25BuildingDetails(a,b,c,q,road,why,null,null,null,true);
 if(typeof r27BuildingCard==='function')detail.dataset.v027Card=JSON.stringify(r27BuildingCard(a,b,c,q,road,why,null,null,null,true));
});
/* V0.26: public geographic catalogue vs. authorized construction records. */
function r26CompactEffect(b,v){
 const text=r25EffectString(v);
 return b.benefitRules?text.replace(/^工程本址标准：/,'').replace(/；特质习得概率另增年度研习增量的一半（两项概率均有上限）/,'').replace(/；其余受益郡按分期和权度折算，同政权且工程运转时有效。?$/,''):text;
}
function r26FundingText(f){
 const rows=(f.sources||[]).map(x=>(x.area==='帝国'?'国库专款':(CM[x.area]?'郡库（':'州库（')+r26AreaLabel(x.area)+'）')+' '+money(x.amount));
 if(f.unfunded>0)rows.push('缺额 '+money(f.unfunded));
 return rows.length?rows.join(' · '):'尚无可核准筹资';
}
function r26BuildRestriction(a,b,q,edges){
 return ledger.eligible(a,b.id,edges)||(q.funding?.unfunded>0?'专项筹资缺额 '+money(q.funding.unfunded):'');
}
function r26WonderHost(b){return b.funding==='central'||b.scope==='帝国'?'帝国':b.areas?.[0]||null;}
function r26GeographicBeneficiaries(b){
 if(Array.isArray(b.beneficiaries)&&b.beneficiaries.length)return b.beneficiaries.filter(k=>ledger.books[k]);
 if(b.funding==='central'&&typeof ledger.wonderBeneficiaries==='function')return ledger.wonderBeneficiaries('帝国',b.id)||[];
 return b.areas?.filter(k=>ledger.books[k])||[];
}
function r26WonderBeneficiaries(a,b,level){
 const result=typeof ledger.wonderBeneficiaries==='function'?ledger.wonderBeneficiaries(a,b.id,level):null;
 return Array.isArray(result)?result:r26GeographicBeneficiaries(b).filter(k=>ledger.realm(k)===ledger.realm(a)&&(level==null||!b.benefitRules?.[k]||level>=b.benefitRules[k].phase));
}
function r26OperatingBeneficiaries(a,b,c){
 return c?.level&&c.condition>=40&&(c.operating??1)>0?r26WonderBeneficiaries(a,b,c.level):[];
}

function r26AreaLabel(a){return a==='帝国'?'中央':CM[a]?nameOf(a):a;}
function r26ScopeNames(keys,compact=false){
 if(!keys.length)return '暂无同政权适用辖地';
 if(keys.length<=12)return keys.map(r26AreaLabel).join('、');
 const groups=new Map();
 for(const k of keys){
  const p=CM[k]?ledger.prov(k):k;
  if(!groups.has(p))groups.set(p,[]);
  groups.get(p).push(k);
 }
 return [...groups].map(([p,ks])=>p==='帝国'?'中央':p+'（'+ks.filter(k=>CM[k]).length+' 郡'+(ks.includes(p)?'及州府':'')+'）'+(ks.some(k=>CM[k])&&!compact?' '+ks.filter(k=>CM[k]).map(r26AreaLabel).join('、'):'')).join('；');
}
function r26WonderMetadata(a,b,c=null){
 const geo=r26GeographicBeneficiaries(b),actual=r26WonderBeneficiaries(a,b);
 const phaseRules=b.benefitRules?Object.entries(b.benefitRules).map(([k,v])=>r26AreaLabel(k)+'（第 '+v.phase+' 期起 · '+Math.round(v.weight*100)+'%）').join('、'):null;
 const lines=[
  '落址：'+(b.region||r26AreaLabel(a)),
  '营造经费与岁修：'+(b.payer||(a==='帝国'?'国库专款':'当地府库，可依制度申请上级拨款'))+(b.funding==='central'||a==='帝国'?' · 中央专办':' · 当地专属工程'),
  '受益范围（全期规划'+(phaseRules?' · 地理权重':'')+'）：'+(phaseRules||((b.benefitLabel?b.benefitLabel+' · ':'')+(geo.length?r26ScopeNames(geo,true):(b.region||r26AreaLabel(a)))))
 ];
 if(actual.length!==geo.length||geo.some(k=>!actual.includes(k)))lines.push('同政权潜在适用：'+r26ScopeNames(actual,b.funding==='central'));

 if(c){
  const active=r26OperatingBeneficiaries(a,b,c);
  lines.push('当前投运受益：'+(active.length?r26ScopeNames(active,b.funding==='central'):c.level?'暂无有效受益地':'尚未营建，无收益'));
  if(c.level<r25LevelMax(b)&&b.benefitRules){
   const next=r26WonderBeneficiaries(a,b,c.level+1).filter(k=>!r26WonderBeneficiaries(a,b,c.level).includes(k));
   if(next.length)lines.push('下一期新增适用：'+r26ScopeNames(next)+'（仍须实际投运）');
  }
 }
 return lines;
}
function r26VisibleWonderRecords(a,forBuild=false){
 const s=roleCurrent(),state=ledger.scope(a)==='州';
 const targets=new Set([a,...(state?ledger.subordinates(a):[])]);
 return BUILDINGS.filter(b=>b.special&&b.enabled).flatMap(b=>{
  const domain=b.category==='军事'?'milBuild':'build',host=r26WonderHost(b);
  if(!host||!roleAccess.canRead(a,domain,s)||(forBuild&&host===a))return [];
  const geo=r26GeographicBeneficiaries(b),localSite=host===a||(state&&ledger.prov(host)===a),localTargets=geo.filter(k=>targets.has(k));
  if(!localSite&&!localTargets.length)return [];
  const actual=r26WonderBeneficiaries(host,b),beneficiaries=localTargets.filter(k=>actual.includes(k));
  const readable=roleAccess.canRead(host,domain,s);
  return [{b,host,readable,localSite,localTargets,beneficiaries,connected:ledger.realm(host)===ledger.realm(a)}];
 });
}
function r26WonderOverview(a,forBuild=false){
 const show=()=>{
  const records=r26VisibleWonderRecords(a,forBuild);
  if(!records.length)return '';
  const render=({b,host,readable,localSite,localTargets,beneficiaries,connected})=>{
   const max=r25LevelMax(b),c=readable?ledger.getBuilding(host,b.id):null;
   const state=!connected?'异政权 · 不受益':c?c.level+' / '+max+' 期':'适用地 · 状态限阅';
   const detail=[b.description||'',...r26WonderMetadata(host,b,c)];
   if(localTargets.length)detail.push('本地适用：'+r26ScopeNames(localTargets)+(beneficiaries.length===localTargets.length?'':'；实际同政权适用 '+r26ScopeNames(beneficiaries)));
   if(c){detail.push('当前：'+c.level+' / '+max+' 期','当前运转收益：'+r26CompactEffect(b,r25Live(host,b,c)));if(localTargets.length){const receiving=r26OperatingBeneficiaries(host,b,c).filter(k=>localTargets.includes(k));detail.push('本辖当前受益：'+(receiving.length?r26ScopeNames(receiving):'暂无实际投运受益'));}}
   else detail.push('本职仅查阅地理及辖域影响，工程等级、账目与奏案不在权限范围。');
   detail.push('辖域规则：仅同政权且实际投运受益，按分期和地理权重折算。');
   const icon=typeof buildingIconV025==='function'?buildingIconV025(b):'';
   return '<article class="v026-wonder-record" data-r26-wonder-id="'+esc(b.id)+'"><div class="v026-wonder-detail" tabindex="0" role="button"'+r21Tip(b.name,detail.filter(Boolean).join('\n'))+(typeof r27WonderOverviewCard==='function'?r27RichAttr(r27WonderOverviewCard(b,host,c,readable,connected,localTargets)):'')+'>'+icon+'<div><strong>'+esc(b.name)+'</strong><small>'+esc(localSite?'落址 '+r26AreaLabel(host):'受益项目 · '+r26AreaLabel(host))+'</small></div></div><span class="v026-wonder-phase">'+esc(state)+'</span>'+
    (readable?'<button type="button" class="v026-wonder-open" data-role-area="'+esc(host)+'" data-role-tab="build" data-r26-wonder-jump="'+esc(b.id)+'" aria-label="前往'+esc(b.name)+'营造">营造 ›</button>':'')+'</article>';
  };
  return '<section class="v026-wonder-overview" data-r26-wonder-overview><div class="v026-wonder-heading"><h3>'+(forBuild?'周边山河名胜':'山河名胜')+'</h3><small>'+records.length+' 项 · 落址与受益范围分别列示</small></div><div class="v026-wonder-grid">'+records.map(render).join('')+'</div></section>';
 };
 return typeof roleAccess.withSnapshot==='function'?roleAccess.withSnapshot(show):show();
}
function r26AttachWonderOverview(a,data){
 const html=r26WonderOverview(a);if(!html)return data;
 const marker='<div class="r16-primary">',i=data.indexOf(marker);
 return i<0?html+data:data.slice(0,i)+html+data.slice(i);
}
if(typeof document!=='undefined')document.addEventListener('click',e=>{
 const button=e.target?.closest?.('[data-r26-wonder-jump]');if(!button)return;
 const id=button.dataset.r26WonderJump;
 requestAnimationFrame(()=>{
  const card=[...document.querySelectorAll('.v025-building[data-v025-id]')].find(x=>x.dataset.v025Id===id);
  if(card){card.scrollIntoView({block:'nearest',inline:'nearest'});card.classList.add('v026-wonder-selected');setTimeout(()=>card.classList.remove('v026-wonder-selected'),1450);}
 });
});
