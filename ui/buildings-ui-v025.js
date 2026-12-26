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
 const max=r25LevelMax(b),live=r25EffectString(r25Live(a,b,c)),nominal=q?r25EffectString(r25Nominal(b,q.level)):'';
 const lines=[
  b.category+' · '+(b.special?'地方名胜'+(b.region?' · '+b.region:''):b.scope+'级营造'),
  b.description||'',
  '当前：'+(c.level?'第 '+c.level+' 阶，耐久 '+c.condition+'%，运转 '+(c.condition<40?0:Math.round((c.operating??1)*100))+'%':'尚未营建'),
  '当前运转收益：'+live,
  '当前岁修预算：'+money(buildingUpkeep(b,c.level))+'/年',
  '最高：第 '+max+' 阶 · '+r25EffectString(r25Nominal(b,max))
 ];
 if(q&&b.enabled){lines.push('下阶：第 '+q.level+' 阶 · '+nominal,
  '下阶造价：'+money(q.cost),
  '基本工期：'+(q.quarters??q.years*4)+' 季（受营造效率影响）',
  '下阶维护：'+money(q.upkeep)+'/年');
  if(road.choices.length){const cap=typeof buildingRoadLimit==='function'?buildingRoadLimit(b,q.level):b.id==='imperial_road'?[0,3,5,8][q.level]:1;lines.push(road.label+'：'+(road.choices.find(e=>e.id===String(road.selected))?.label||'请选择')+'，该阶至多 '+cap+' 段现成道路。');}
 }
 else if(!b.enabled){lines.push('下阶：尚未开放','基本工期：未开放','维护：未开放','限制：'+(b.locked||'后续系统待开放'));}
 else lines.push('下阶：已达最高阶','工期：无新增工程','维护：按当前岁修预算支出');
 if(order){lines.push('施工进度：'+Math.round(100*order.progress/order.years)+'% · 目标第 '+order.target+' 阶','尚余工程预留：'+money(order.remaining));}
 if(completed)lines.push('已竣工，第 '+completed.activationYear+' 年春投运。');
 if(req)lines.push('呈案状态：'+req.status+' · 案号 #'+req.id);
 if(why&&!order&&!completed&&!req&&q&&b.enabled)lines.push('限制：'+why);
 if(!can&&b.enabled)lines.push('阅览权限：非本职呈请事务。');
 if(b.enabled)lines.push('收益按运转率折算；最终结算还受地理、容量、效率和各机制上限约束。');
 return lines.filter(Boolean).join('\n');
}
function r25BuildingCard(a,b,s,order,completed,req){
 const c=ledger.getBuilding(a,b.id),q=ledger.quote(a,b.id),max=r25LevelMax(b),can=b.enabled&&roleAccess.canPropose('build',a,{building:b.id},s),road=r25RoadChoices(a,b,c,q);
 const why=q&&b.enabled?ledger.eligible(a,b.id,road.edges):!b.enabled?(b.locked||'未开放'):'已达最高阶';
 const detail=r25BuildingDetails(a,b,c,q,road,why,order,completed,req,can);
 let state='available',label='',extra='',action='';
 if(!b.enabled){state='locked';label='未开放';extra=b.locked||'后续开放';}
 else if(order){state='working';label='施工 '+Math.round(100*order.progress/order.years)+'%';extra='第 '+order.target+' 阶';}
 else if(completed){state='awaiting';label='已竣工';extra='第 '+completed.activationYear+' 年春投运';}
 else if(req){state='pending';label=req.status;extra='案号 #'+req.id;}
 else if(!q){state='complete';label='已达上限';extra=c.condition<40||c.operating===0?'停运待修':'正在运营';}
 else{
  label=c.level?'岁修 '+fmt(buildingUpkeep(b,c.level))+' 贯':'工期 '+(q.quarters??q.years*4)+' 季';
  extra='下阶 '+money(q.cost);
  if(can)action='<button type="submit" class="v025-upgrade" data-v025-upgrade="'+esc(b.id)+'"'+(why?' disabled title="'+esc(why)+'"':'')+' aria-label="'+esc((c.level?'呈请扩建':'呈请营造')+' '+b.name)+'">'+(why?'受限':c.level?'扩建':'营造')+'<span aria-hidden="true"> ›</span></button>';
 }
 const progress=order?Math.max(0,Math.min(100,100*order.progress/order.years)):Math.max(0,Math.min(100,100*c.level/max));
 const icon=typeof buildingIconV025==='function'?buildingIconV025(b):'<span class="v025-icon-fallback">'+(b.category==='军事'?'武':b.category==='基础'?'工':'治')+'</span>';
 const body='<div class="v025-building-main"><div class="v025-building-detail" data-v025-building-detail tabindex="0" role="button" aria-label="'+esc(b.name+'营造明细')+'"'+r21Tip(b.name,detail)+'>'+icon+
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
  const infoTip=r21Tip('营造法度','呈请依职权与审批链办理；获准且拨给经费后开工。\n工程款分季度支付，基本工期受行政营造效率影响。\n完工后依财政年度投运，维护按年支出，欠付会损耗耐久及收益。\n本级建筑和地域名胜仅在实际管辖范围生效。');
  return '<div class="v025-buildings">'+header+'<div class="v025-build-legend"><span'+infoTip+' tabindex="0" role="button">营造法度 ⓘ</span><span><i></i> 已建</span><span><i></i> 施工中</span><span>每阶逐步扩建，名胜因地而设</span></div>'+
   pair(['山河名胜',current.filter(b=>b.special),'独有营造'],['津梁水土',current.filter(b=>!b.special&&b.category==='基础'),''])+
   pair(['民政营造',current.filter(b=>!b.special&&b.category==='民政'),''],['武备营造',current.filter(b=>!b.special&&b.category==='军事'),''])+
   (defs.some(b=>!b.enabled)?'<details class="v025-locked"><summary>尚未开放的营造 · '+defs.filter(b=>!b.enabled).length+' 种</summary><div class="v025-building-grid">'+defs.filter(b=>!b.enabled).map(card).join('')+'</div></details>':'')+
   (!defs.length?'<p class="r10-muted">此处暂无本职可阅营造。</p>':'')+'</div>';
 };
 return typeof roleAccess.withSnapshot==='function'?roleAccess.withSnapshot(show):show();
}
if(typeof document!=='undefined')document.addEventListener('change',e=>{
 const input=e.target;if(!input?.matches?.('[data-v025-route]'))return;
 const form=input.closest('form[data-role-command="build"]'),btn=form?.querySelector('[data-v025-upgrade]');if(!form||!btn)return;
 const a=form.dataset.roleCommandArea,b=BUILDING_BY[form.dataset.building],q=ledger.quote(a,b.id);if(!q){btn.disabled=true;return;}
 const c=ledger.getBuilding(a,b.id),road=r25RoadChoices(a,b,c,q);road.selected=input.value;road.edges=roadPlan(a,b.id,q.level,input.value);
 const why=ledger.eligible(a,b.id,road.edges);btn.disabled=!!why;btn.title=why||'';
 btn.innerHTML=(why?'受限':c.level?'扩建':'营造')+'<span aria-hidden="true"> ›</span>';
 form.querySelector('[data-v025-building-detail]').dataset.v021Tip=r25BuildingDetails(a,b,c,q,road,why,null,null,null,true);
});
