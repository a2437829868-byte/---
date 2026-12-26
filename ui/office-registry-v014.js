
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
 const noble=nobles.filter(x=>x.level>0).slice().sort((a,b)=>b.level-a.level).map(x=>row({...x,grade:'爵序 '+x.level,level:'封爵',org:'皇帝封授',rights:['不等同官职品级','法定爵禄 '+x.salary+' 贯／年']},visiblePeople.filter(p=>p.nobleLevel===x.level).map(p=>({actor:p.id,name:p.name,title:x.name}))));
 return {office,commission,rank,noble};
}
root.registryV014=registryV014;root.collectOfficeSeatsV014=collectOfficeSeatsV014;
if(typeof module!=='undefined')module.exports={registryV014,collectOfficeSeatsV014,RESERVED_OFFICES,RESERVED_COMMISSIONS};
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
 const gradeOptions=st.tab==='noble'?r.noble.map(x=>x.grade):[...new Set(['不入品',...(D.world.grades||[]),'不另定品'])];
 const opt=(v,n=v)=>'<option value="'+clean(v)+'"'+(st.grade===v?' selected':'')+'>'+clean(n)+'</option>';
 const text=(t)=>(t.name+' '+t.grade+' '+t.level+' '+t.org+' '+(t.rights||[]).join(' ')+' '+t.occupied.map(x=>[x.name,x.title,x.area].join(' ')).join(' ')+' '+t.vacant.map(x=>x.area).join(' ')).toLowerCase();
 const areaLabel=a=>a==='全国'||a==='帝国'?'长安朝廷':a?nameOf(a):'';
 const statusOf=x=>x.reserved?'未启用 · 虚席':x.vacant.length?(x.occupied.length?'有实席空缺':'实席待授'):x.occupied.length?(full?'现有任职':'本职可见'):(full?'目前未授':'名册受职权限制');
 const matches=x=>(!st.q||text(x).includes(st.q.toLowerCase())||x.occupied.some(h=>String(areaLabel(h.area)).includes(st.q)))&&(!st.grade||x.grade===st.grade)&&(!st.status||(st.status==='held'?x.occupied.length>0:st.status==='vacant'?x.vacant.length>0:st.status==='reserved'?x.reserved:!x.reserved&&!x.occupied.length&&!x.vacant.length));
 const renderHolder=h=>'<button class="r14-holder" data-person="'+clean(h.actor)+'"><span>'+(typeof r13PortraitMini==='function'?r13PortraitMini(BY[h.actor],'r14-holder-seal',h.name.slice(0,1)):'<i>'+clean(h.name.slice(0,1))+'</i>')+'</span><span><b>'+clean(h.name)+'</b><small>'+clean([h.title,areaLabel(h.area)].filter(Boolean).join(' · '))+'</small></span><em>›</em></button>';
 const draw=()=>{
  const rows=r[st.tab].filter(matches),order=st.tab==='noble'?gradeOptions:['不入品',...(D.world.grades||[]),'不另定品'],groups=new Map();
  for(const x of rows){if(!groups.has(x.grade))groups.set(x.grade,[]);groups.get(x.grade).push(x);}
  const keys=[...groups.keys()].sort((a,b)=>(order.indexOf(a)<0?99:order.indexOf(a))-(order.indexOf(b)<0?99:order.indexOf(b)));
  const row=x=>'<article class="r14-office-row"><div class="r14-office-head"><div><h4>'+clean(x.name)+'</h4><p>'+clean(x.org+' · '+x.level)+'</p></div><span class="r14-office-status '+(x.reserved?'reserved':x.vacant.length?'vacant':x.occupied.length?'held':'muted')+'">'+clean(statusOf(x))+'</span></div><div class="r14-rights">'+clean((x.rights||[]).join('；'))+'</div>'+(x.reserved?'<p class="r14-note">制度预留，拟定品秩；目前没有实授或可执行权限。</p>':(x.occupied.length?'<details class="r14-holders" '+(st.q||x.occupied.length<=3?'open':'')+'><summary>现任'+(st.tab==='noble'?'受爵者':'人员')+' '+x.occupied.length+' 人／席　›</summary><div class="r14-holder-grid">'+x.occupied.map(renderHolder).join('')+'</div></details>':'')+(x.vacant.length?'<details class="r14-holders" open><summary>实席空缺 '+x.vacant.length+' 席</summary><div class="r14-vacancy-list">'+x.vacant.map(t=>'<label>'+clean(areaLabel(t.area)+' · '+t.office)+' · 待授</label>').join('')+'</div></details>':'')+(!x.occupied.length&&!x.vacant.length?'<p class="r14-note">'+(full?'此名号目前没有实任人员。':'本职权限内未见任职资料；不代表全国无人。')+'</p>':''))+'</article>';
  const out=keys.map(g=>'<section class="r14-grade"><h3><span>'+clean(g)+'</span><small>'+groups.get(g).length+' 项</small></h3><div class="r14-office-grid">'+groups.get(g).map(row).join('')+'</div></section>').join('');
  const dest=document.getElementById('r14RegistryRows');if(dest)dest.innerHTML=out||'<div class="r14-empty">没有符合当前筛选的名号或实席。</div>';
  const count=document.getElementById('r14RegistryCount');if(count)count.textContent='展示 '+rows.length+' 项 · '+rows.reduce((a,x)=>a+x.occupied.length,0)+' 人／席';
 };
 roleFrame('官秩总簿 · 官职表','<div class="r10-topnav"><button data-role-home>‹ 人物</button><button data-role-directory>辖区</button><button data-role-career>仕途考成</button></div><section class="r14-registry"><div class="r14-registry-hero"><div><small>大汉架空官制 · 铨叙名籍</small><h2>官秩总簿</h2><p>核对职事官、差遣、本官散阶及爵位。实席按照当前任职实时更新；预留名号尚不授予职权。</p></div><div class="r14-registry-stamp">官<br>秩</div></div><div class="r14-registry-scope">'+(full?'天子阅览全部实任与空缺。':'制度名目公开，仅展示本职有权查阅的人员；未开放资料不等于无人。')+'</div><nav class="r14-registry-tabs">'+r14RegistryTabs.map(([k,n])=>'<button data-r14-tab="'+k+'" class="'+(st.tab===k?'on':'')+'">'+n+'</button>').join('')+'</nav><div class="r14-registry-filters"><input id="r14RegistrySearch" type="search" value="'+clean(st.q)+'" placeholder="搜索官职、姓名、州郡或名号"><select id="r14RegistryGrade" aria-label="品秩">'+opt('','全部品秩')+gradeOptions.map(g=>opt(g)).join('')+'</select><select id="r14RegistryStatus" aria-label="任职状态">'+[['','全部状态'],['held','已有任职'],['vacant','实席空缺'],['reserved','预留未启用'],['unfilled','未见任职']].map(([v,n])=>'<option value="'+v+'"'+(v===st.status?' selected':'')+'>'+n+'</option>').join('')+'</select><span id="r14RegistryCount"></span></div><div id="r14RegistryRows"></div></section>','registry');
 document.querySelectorAll('[data-r14-tab]').forEach(b=>b.onclick=()=>{st.tab=b.dataset.r14Tab;st.grade='';st.status='';r14OfficeRegistry();});
 document.getElementById('r14RegistryGrade').onchange=e=>{st.grade=e.target.value;draw()};
 document.getElementById('r14RegistryStatus').onchange=e=>{st.status=e.target.value;draw()};
 document.getElementById('r14RegistrySearch').oninput=e=>{st.q=e.target.value.trim();draw()};
 draw();
}
