
/* V0.14 官秩总簿：实席源于实际任职，不把预留名号伪作已实现的官署。 */
(function(root){
'use strict';
const RESERVED_OFFICES=[
 {name:'太尉',grade:'正一品',level:'中央',org:'三公',rights:['拟议国家军政'],reserved:true},
 {name:'司徒',grade:'正一品',level:'中央',org:'三公',rights:['拟议民政教化'],reserved:true},
 {name:'司空',grade:'正一品',level:'中央',org:'三公',rights:['拟议水土营造'],reserved:true},
 {name:'太傅',grade:'从一品',level:'中央',org:'师傅',rights:['拟议辅弼君主'],reserved:true},
 {name:'大司马',grade:'正一品',level:'中央',org:'军府',rights:['拟议统筹军政'],reserved:true},
 {name:'大将军',grade:'正一品',level:'中央',org:'军府',rights:['拟议诸军统率'],reserved:true},
 {name:'御史大夫',grade:'正三品',level:'中央',org:'监察',rights:['拟议百官监察'],reserved:true}
];
const RESERVED_COMMISSIONS=[
 {name:'都督中外诸军事',grade:'正一品',level:'中央',org:'军政差遣',rights:['拟授统一中外军务之权；暂未接入军令系统'],reserved:true},
 {name:'都督诸州军事',grade:'从二品',level:'跨州',org:'军政差遣',rights:['拟授跨州统兵、节制诸军；当前不产生权限'],reserved:true},
 {name:'使持节',grade:'不另定品',level:'中央／地方',org:'节钺差遣',rights:['拟授特定军政节制权限；须另行诏授'],reserved:true},
 {name:'假节',grade:'不另定品',level:'地方',org:'节钺差遣',rights:['拟授有限临军事务权限；尚未接入'],reserved:true},
 {name:'行某官事',grade:'不另定品',level:'中央／地方',org:'临时差遣',rights:['拟授临时代行职责；尚未接入'],reserved:true}
];
function collectOfficeSeatsV014(a){
 const out=[];const add=(t,office,level,area)=>out.push({...t,office:t?.office||office,level:t?.level||level,area:t?.area||area,actor:t?.actor||null});
 for(const t of a.court||[])add(t,t.office,'中央','全国');
 for(const [area,p] of Object.entries(a.provinces||{}))for(const office of ['州牧','州别驾','都督','刺史'])if(p[office])add(p[office],office,'州',area);
 for(const [area,t] of Object.entries(a.commanderies||{}))add(t,'太守','郡',area);
 for(const [area,p] of Object.entries(a.staff||{}))for(const office of ['郡丞','都尉'])if(p[office])add(p[office],office,'郡',area);
 for(const [area,t] of Object.entries(a.posts||{}))add(t,t.office,'要津',area);
 return out;
}
function registryV014({catalog=[],slots=[],people=[],style=()=>null,nobles=[],ranks=[],canReadSeat=()=>false,canReadVacancy=()=>false,canReadPerson=()=>false,full=false}={}){
 const by=new Map(people.map(p=>[p.id,p])),visible=slots.filter(t=>t.actor&&(full||canReadSeat(t))&&by.has(t.actor)),vacancies=slots.filter(t=>!t.actor&&(full||canReadVacancy(t)));
 const visiblePeople=people.filter(p=>full||canReadPerson(p)),cache=new Map();const getStyle=id=>{if(!cache.has(id))cache.set(id,style(id));return cache.get(id)};
 const taken=t=>{const p=by.get(t.actor),st=getStyle(t.actor),appointment=st?.appointments?.find(x=>x.office===t.office&&(x.area===t.area||x.area==='帝国'&&t.area==='全国'));return {actor:t.actor,name:p.name,area:t.area,office:t.office,title:appointment?.title||t.office,level:t.level}};
 const vacant=t=>({office:t.office,area:t.area,level:t.level});
 const row=(base,occupied=[],vacant=[])=>({...base,occupied,vacant,restricted:!full&&!base.reserved});
 const present=new Set(catalog.map(x=>x.name)),office=[...catalog.map(x=>row(x,visible.filter(t=>t.office===x.name).map(taken),vacancies.filter(t=>t.office===x.name).map(vacant))),...RESERVED_OFFICES.filter(x=>!present.has(x.name)).map(x=>row(x))];
 const lead=[],concurrent=[];
 for(const t of visible){
  const st=getStyle(t.actor),as=st?.appointments||[],i=as.findIndex(x=>x.office===t.office&&(x.area===t.area||x.area==='帝国'&&t.area==='全国'));
  if(i===0&&t.office==='州牧')lead.push({...taken(t),title:'领'+taken(t).title});
  if(i>0)concurrent.push({...taken(t),title:'兼领'+taken(t).title});
 }
 const commission=[row({name:'领州牧',grade:'从三品',level:'州',org:'实任差遣',rights:['现任州牧结衔；不是独立于州牧的额外领俸职位']},lead),
 row({name:'兼领',grade:'不另定品',level:'中央／地方',org:'兼任差遣',rights:['实任第二及后续岗位，品秩随各自职位；不虚构官职']},concurrent),...RESERVED_COMMISSIONS.map(x=>row(x))];
 const rank=ranks.map(x=>row({...x,level:x.track==='文'?'文散阶':'武散阶',org:'个人本官',rights:['散阶为本人品秩，不直接赋予某地治理职权']},visiblePeople.filter(p=>{const st=getStyle(p.id);return st?.grade===x.grade&&st?.rank===x.name&&st?.track===x.track;}).map(p=>({actor:p.id,name:p.name,title:x.name}))));
 const noble=nobles.filter(x=>x.level>0).slice().sort((a,b)=>b.level-a.level).map(x=>row({...x,grade:'爵序 '+x.level,nobleLevel:x.level,level:'封爵',org:'皇帝封授',rights:['仅皇帝可封授；与职事官品级分列','爵位不直接授予行政或军令权限']},visiblePeople.filter(p=>p.nobleLevel===x.level).map(p=>({actor:p.id,name:p.name,title:x.name}))));
 return {office,commission,rank,noble};
}
const LIVE_RIGHTS_V015=Object.freeze({
 皇帝:['阅览天下政务','裁决法定御批','独享封爵','州牧升贬御批','不得越级代办六部、州郡政令'],
 中书令:['审议中央到案奏议','复核政策与人事','参与中央考课','不得代其他机关签批'],
 侍中:['门下监察与封驳','参与中央考课','现行封驳依法触发；独立封驳指令暂未启用'],
 尚书令:['复核大额工程与军需案','协调国库及中央政务','参与中央考课'],
 吏部尚书:['六年统一铨选地方实任','核定州牧考成','审核荐举与弹章','州牧升贬报御批'],
 户部尚书:['主持钱粮预算与征解','拟订税负上限','核议钱粮请拨与调粮','地方税赋不得越权直接调控'],
 礼部尚书:['呈请州府礼制教化','办理依法到部的礼案'],
 兵部尚书:['提出中央募兵、机动军调令','核议军事营造与军案','查阅本职军务'],
 刑部尚书:['刑名监察','独立刑狱政令暂未启用'],
 工部尚书:['核议营造经费','呈请中央民政及基础工程'],
 州牧:['统辖本州及实际直属郡','核拨预算','审核到案州级政务','荐举候选、候吏部六年铨调','考课州属官及太守','依法呈请调兵及钱粮'],
 州别驾:['负责州郡民政与田籍','提出民用营造','拟办税赋、依法上报'],
 都督:['操练州军','提出军事营造','查阅辖内守军','不得随意调动郡军或赋税'],
 刺史:['确定本职监察对象','依据实际履职监察州郡','达到考成条件才可依法弹劾','州牧适用严格门槛'],
 太守:['治理本郡','依法呈请钱粮','考课郡丞与都尉','监督本郡政务，不越级调税领兵'],
 郡丞:['办理本郡赋税','民用建筑与田籍','不得任官或操练军队'],
 都尉:['本郡守军操练','军事营造','不得征调他处守军'],
 关将:['固定驻守本关','管制关隘通行'],
 渡将:['固定驻守本渡','管制渡口通行'],
 渡尉:['固定驻守本渡','管制渡口通行']
});
function registryEffectsV015(entry,kind,{payRule=()=>null,powerRules=null}={}){
 const rights=(kind==='office'&&!entry.reserved&&LIVE_RIGHTS_V015[entry.name]||entry.rights||[]).slice();
 if(entry.reserved)return {mode:'reserved',rights,pay:null,power:null,policy:'预留制度；实授功能未启用，不产生俸禄或权势。'};
 if(kind==='office'){
  const pay=payRule(entry.name)||null;
  return {mode:'office',rights,pay,power:powerRules?.office?.(entry.name,entry.grade,entry.level)??null,policy:(pay?.policy||'实职各有署衙经费，个人职俸按官秩定额；本署幕僚经费为署额扣除法定个人俸的余额')+'。所在地财政支付。'};
 }
 if(kind==='rank'||kind==='noble'){
  const base=Number.isFinite(entry.salary)?entry.salary:null,level=entry.nobleLevel??entry.level;
  return {mode:'personal',rights,pay:base===null?null:{base,min:base,max:base,policy:'随人发给，不因多职重复'},power:kind==='rank'?powerRules?.rank?.(entry.grade)??null:powerRules?.noble?.(level)??null,policy:'主要实职所在地财政实付；按人按年一次，不重复计领。未任者按上次任职地或籍贯规则。'};
 }
 if(entry.name==='兼领'){
  return {mode:'concurrent',rights,pay:null,power:null,policy:'各实际兼任职位分别独立领职俸，并按职位对应基数逐项累加权势，权势加成不另设上限（现行任职资格仍至多三实职）；散阶俸、爵禄不重复。结衔不另加权。'};
 }
 return {mode:'attached',rights,pay:null,power:0,policy:'随实职结衔，已在对应实职的俸给及权势内体现，不重复给俸或加权。'};
}
root.registryV014=registryV014;root.collectOfficeSeatsV014=collectOfficeSeatsV014;root.registryEffectsV015=registryEffectsV015;
if(typeof module!=='undefined')module.exports={registryV014,collectOfficeSeatsV014,registryEffectsV015,RESERVED_OFFICES,RESERVED_COMMISSIONS};
})(typeof globalThis==='undefined'?this:globalThis);

/* Browser adapter. All holder rows are permission scoped before rendering. */
let r14RegistryState={tab:'office',q:'',grade:'',status:''};
const r14RegistryTabs=[['office','职事官'],['commission','差遣与兼领'],['rank','文武散阶'],['noble','爵位']];
function r14OfficeRegistry(){
 const s=roleCurrent(),full=roleEmperor(),rankList=typeof OFFICIAL_ORDER_V012!=='undefined'?(OFFICIAL_ORDER_V012.rankCatalog?.()||[]):[];
 const r=registryV014({catalog:D.catalog||[],slots:collectOfficeSeatsV014(A),people:D.people,style:id=>ledger.officialStyle?.(id),ranks:rankList,nobles:ledger.nobleCatalog||[],
  full,canReadSeat:t=>roleAccess.canSeeSeat(t,s),canReadPerson:p=>roleAccess.canSeePerson(p.id,s),canReadVacancy:t=>{
   const area=roleAccess.areaOf(t);return (s.office==='吏部尚书'||['中书令','尚书令','侍中','州牧','太守'].includes(s.office))&&roleAccess.managed(area,s)&&roleAccess.canRead(area,'people',s);
  }});
 const clean=v=>esc(String(v??'')),st=r14RegistryState;
 const effect=x=>registryEffectsV015(x,st.tab,{payRule:o=>ledger.officialPayRule?.(o),powerRules:typeof CAREER_POWER_V015==='undefined'?null:CAREER_POWER_V015});
 const gradeOptions=st.tab==='noble'?r.noble.map(x=>x.grade):[...new Set(['不入品',...(D.world.grades||[]),'不另定品'])];
 const opt=(v,n=v)=>'<option value="'+clean(v)+'"'+(st.grade===v?' selected':'')+'>'+clean(n)+'</option>';
 const text=(t)=>(t.name+' '+t.grade+' '+t.level+' '+t.org+' '+(t.rights||[]).join(' ')+' '+t.occupied.map(x=>[x.name,x.title,x.area].join(' ')).join(' ')+' '+t.vacant.map(x=>x.area).join(' ')).toLowerCase();
 const areaLabel=a=>a==='全国'||a==='帝国'?'长安朝廷':a?nameOf(a):'';
 const statusOf=x=>x.reserved?'未启用 · 虚席':x.vacant.length?(x.occupied.length?'有实席空缺':'实席待授'):x.occupied.length?(full?'现有任职':'本职可见'):(full?'目前未授':'名册受职权限制');
 const matches=x=>(!st.q||text(x).includes(st.q.toLowerCase())||x.occupied.some(h=>String(areaLabel(h.area)).includes(st.q)))&&(!st.grade||x.grade===st.grade)&&(!st.status||(st.status==='held'?x.occupied.length>0:st.status==='vacant'?x.vacant.length>0:st.status==='reserved'?x.reserved:!x.reserved&&!x.occupied.length&&!x.vacant.length));
 const payCache=new Map();
 const holderPay=(h,entry)=>{
  if(st.tab!=='office'||!h.area||typeof ledger.compensation!=='function')return '';
  const area=h.area==='全国'?'帝国':h.area,payer=ledger.recruitPayer(area)||area;
  if(!full&&h.actor!==s.actor&&!roleAccess.canRead(payer,'fiscal',s))return '';
  if(!payCache.has(h.actor))payCache.set(h.actor,ledger.compensation(h.actor));
  const line=payCache.get(h.actor)?.lines?.find(l=>l.active!==false&&l.area===area&&l.office===entry.name);
  const rule=ledger.officialPayRule?.(entry.name);if(line&&rule?.min===rule?.max&&line.annual===rule.min)return '';
  return line&&Number.isFinite(line.annual)?'<small data-r15-holderpay="'+clean(h.actor)+'">预计本职岁俸 '+clean(fmt(line.annual))+' 贯</small>':'';
 };
 const renderHolder=(h,entry,withPay=false)=>'<button class="r14-holder" data-person="'+clean(h.actor)+'"><span>'+(typeof r13PortraitMini==='function'?r13PortraitMini(BY[h.actor],'r14-holder-seal',h.name.slice(0,1)):'<i>'+clean(h.name.slice(0,1))+'</i>')+'</span><span><b>'+clean(h.name)+'</b><small>'+clean([h.title,h.title?.includes(areaLabel(h.area))?'':areaLabel(h.area)].filter(Boolean).join(' · '))+'</small>'+(withPay?holderPay(h,entry):'')+(st.tab==='commission'&&entry.name==='兼领'&&typeof CAREER_POWER_V015!=='undefined'?'<small>实职权势 +'+clean(fmt(CAREER_POWER_V015.office(h.office,OFFICIAL_ORDER_V012.gradeOf(h.office),h.level)))+'</small>':'')+'</span><em>›</em></button>';
 const rowCells=x=>{
  const e=effect(x),pay=e.pay;
  const money=n=>Number.isFinite(n)?fmt(n)+' 贯':'—';
  const range=(min,max)=>Number.isFinite(min)&&Number.isFinite(max)?min===max?money(min):fmt(min)+'–'+money(max):'尚未定额';
  const headline=e.mode==='reserved'?'未启用':e.mode==='attached'?'随实职，不另计':e.mode==='concurrent'?'各实职独立给俸':pay?range(pay.min,pay.max):'待定';
  const power=e.mode==='reserved'?'不产生':e.mode==='attached'?'不另计':e.mode==='concurrent'?'按实职累加':Number.isFinite(e.power)?'+'+fmt(e.power):'待定';
  const tip=(title,body)=>' data-v021-tip-title="'+clean(title)+'" data-v021-tip="'+clean(body)+'"';
  let breakdown='';
  if(e.mode==='office'&&pay){
   const staff=range(Math.max(0,pay.grossMin-pay.max),Math.max(0,pay.grossMax-pay.min)),place=typeof courtPlaceV024==='function'?courtPlaceV024(x.name):'署衙';
   breakdown=place+'基础年拨（未计公廨扩建）：'+range(pay.grossMin,pay.grossMax)+'\n主官法定职俸：'+range(pay.min,pay.max)+'\n幕僚、小吏经费'+(pay.min!==pay.max?'（区间估算）':'')+'：'+staff+'\n基础幕僚、小吏经费 = '+place+'基础年拨 − 主官法定职俸。'+e.policy;
  }else if(e.mode==='personal'||e.mode==='concurrent')breakdown=e.policy;
  const primary=e.rights.slice(0,2),extra=e.rights.slice(2);
  const rightItems=items=>items.map(t=>'<li>'+clean(t)+'</li>').join('');
  const rightCell='<div class="r22-rights" role="cell"><ul class="r22-rights-summary">'+rightItems(primary.length?primary:['不另授实职权柄。'])+'</ul>'+(extra.length?'<details class="r22-rights-more"><summary>其余 '+extra.length+' 项</summary><ul>'+rightItems(extra)+'</ul></details>':'')+(x.reserved?'<small class="r22-reserved-note">拟议权柄，尚未生效</small>':'')+'</div>';
  const payCell='<div class="r22-pay" role="cell">'+(breakdown?'<button type="button" class="r15-pay-cell"'+tip(x.name+' · 俸给明细',breakdown)+'><b>'+clean(headline)+'<span class="r22-detail-sign" aria-label="查看明细"> ⓘ</span></b></button>':'<div class="r15-pay-cell"><b>'+clean(headline)+'</b></div>')+'</div>';
  const powerCell='<div class="r15-power-cell" role="cell"><b>'+clean(power)+'</b></div>';
  return rightCell+payCell+powerCell;
 };
 const draw=()=>{
  const rows=r[st.tab].filter(matches),order=st.tab==='noble'?gradeOptions:['不入品',...(D.world.grades||[]),'不另定品'],groups=new Map();
  for(const x of rows){if(!groups.has(x.grade))groups.set(x.grade,[]);groups.get(x.grade).push(x);}
  const keys=[...groups.keys()].sort((a,b)=>(order.indexOf(a)<0?99:order.indexOf(a))-(order.indexOf(b)<0?99:order.indexOf(b)));
  const indexed=rows.map((x,i)=>[x,i]),indices=new Map(indexed);
  const canExpand=x=>!!(x.occupied.length||x.vacant.length);
  const counts=x=>[x.occupied.length?(st.tab==='noble'?'受爵 ':'现任 ')+x.occupied.length+' 人／席':'',x.vacant.length?'空缺 '+x.vacant.length+' 席':''].filter(Boolean).join(' · ');
  const holderCell=(x,i)=>{
   const status='<span class="r14-office-status '+(x.reserved?'reserved':x.vacant.length?'vacant':x.occupied.length?'held':'muted')+'">'+clean(statusOf(x))+'</span>';
   const toggle=canExpand(x)?'<button type="button" class="r23-roster-toggle" aria-controls="r23-roster-'+i+'" aria-expanded="false"><span class="r23-roster-count">'+clean(counts(x))+'</span><span class="r23-chevron" aria-hidden="true">⌄</span><span class="r23-toggle-label">展开名册</span></button>':'';
   const note=!canExpand(x)&&!x.reserved&&!full?'<p class="r14-note">本职权限内未见任职资料；不代表全国无人。</p>':'';
   return '<div class="r22-holders-cell" role="cell">'+status+toggle+note+'</div>';
  };
  const row=x=>{const i=indices.get(x),expand=canExpand(x);return '<article class="r14-office-row'+(expand?' r23-expandable':'')+'" data-r23-row="'+i+'" role="row"><div class="r14-office-head" role="cell"><h4>'+clean(x.name)+'</h4><p>'+clean(x.grade+' · '+(st.tab==='office'&&!x.reserved&&typeof courtPlaceV024==='function'?courtPlaceV024(x.name):x.org)+' · '+x.level)+'</p></div>'+rowCells(x)+holderCell(x,i)+(expand?'<div id="r23-roster-'+i+'" class="r23-roster-panel" role="cell" hidden></div>':'')+'</article>';};
  const head='<div class="r22-list-head" role="row"><span role="columnheader">官职 / 品秩</span><span role="columnheader">权柄与职责</span><span role="columnheader">法定岁俸</span><span role="columnheader">权势</span><span role="columnheader">任职名册</span></div>';
  const out=keys.length?head+keys.map(g=>'<section class="r14-grade" role="rowgroup"><h3><span>'+clean(g)+'</span><small>'+groups.get(g).length+' 项</small></h3><div class="r14-office-grid">'+groups.get(g).map(row).join('')+'</div></section>').join(''):'';
  const dest=document.getElementById('r14RegistryRows');if(dest){
   dest.innerHTML=out||'<div class="r14-empty">没有符合当前筛选的名号或实席。</div>';
   const panelContent=x=>{
    const held=x.occupied.length?'<div class="r23-roster-section"><h5>'+(st.tab==='noble'?'受爵者':'现任人员')+' <span>'+x.occupied.length+' 人／席</span></h5><div class="r14-holder-grid">'+x.occupied.map(h=>renderHolder(h,x,true)).join('')+'</div></div>':'';
    const vacant=x.vacant.length?'<div class="r23-roster-section r23-vacant-section"><h5>实席空缺 <span>'+x.vacant.length+' 席</span></h5><div class="r14-vacancy-list">'+x.vacant.map(t=>'<label>'+clean(areaLabel(t.area)+' · '+t.office)+' · 待授</label>').join('')+'</div></div>':'';
    return held+vacant;
   };
   for(const el of dest.querySelectorAll('.r23-expandable')){
    const x=rows[Number(el.dataset.r23Row)],btn=el.querySelector('.r23-roster-toggle'),panel=el.querySelector('.r23-roster-panel');
    const toggle=()=>{
     const open=btn.getAttribute('aria-expanded')!=='true';
     btn.setAttribute('aria-expanded',String(open));btn.querySelector('.r23-toggle-label').textContent=open?'收起名册':'展开名册';
     el.classList.toggle('r23-open',open);
     panel.hidden=!open;panel.innerHTML=open?panelContent(x):'';
    };
    btn.addEventListener('click',toggle);
    el.addEventListener('click',event=>{
     if(!event.target.closest('button,a,input,select,textarea,summary,details,[data-person],.r23-roster-panel,[data-v021-tip]'))toggle();
    });
   }
  }
  const count=document.getElementById('r14RegistryCount');if(count)count.textContent='展示 '+rows.length+' 项 · '+rows.reduce((a,x)=>a+x.occupied.length,0)+' 人／席';
 };

 roleFrame('官秩总簿 · 官职表','<div class="r10-topnav"><button data-role-home>‹ 人物</button><button data-role-directory>辖区</button><button data-role-career>仕途考成</button></div><section class="r14-registry"><div class="r14-registry-hero"><div><small>大汉架空官制 · 铨叙名籍</small><h2>官秩总簿</h2><p>实席实时更新</p></div><div class="r14-registry-stamp">官<br>秩</div></div><div class="r15-registry-meta"><div class="r14-registry-scope">'+(full?'天子阅览全部实任与空缺。':'制度名目公开，仅展示本职有权查阅的人员；未开放资料不等于无人。')+'</div><div class="r15-registry-legend"><span>个人定俸，公廨岁给另计 · 实职权势逐项累加，散阶爵位另计</span></div></div><nav class="r14-registry-tabs">'+r14RegistryTabs.map(([k,n])=>'<button data-r14-tab="'+k+'" class="'+(st.tab===k?'on':'')+'">'+n+'</button>').join('')+'</nav><div class="r14-registry-filters"><input id="r14RegistrySearch" type="search" value="'+clean(st.q)+'" placeholder="搜索官职、姓名、州郡或名号"><select id="r14RegistryGrade" aria-label="品秩">'+opt('','全部品秩')+gradeOptions.map(g=>opt(g)).join('')+'</select><select id="r14RegistryStatus" aria-label="任职状态">'+[['','全部状态'],['held','已有任职'],['vacant','实席空缺'],['reserved','预留未启用'],['unfilled','未见任职']].map(([v,n])=>'<option value="'+v+'"'+(v===st.status?' selected':'')+'>'+n+'</option>').join('')+'</select><span id="r14RegistryCount"></span></div><div id="r14RegistryRows" role="table" aria-label="官职与品秩一览"></div></section>','registry');
 document.querySelectorAll('[data-r14-tab]').forEach(b=>b.onclick=()=>{st.tab=b.dataset.r14Tab;st.grade='';st.status='';r14OfficeRegistry();});
 document.getElementById('r14RegistryGrade').onchange=e=>{st.grade=e.target.value;draw()};
 document.getElementById('r14RegistryStatus').onchange=e=>{st.status=e.target.value;draw()};
 document.getElementById('r14RegistrySearch').oninput=e=>{st.q=e.target.value.trim();draw()};
 draw();
}
