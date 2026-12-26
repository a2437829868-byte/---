/* V0.23: scope-aware people register; only currently visible seats enter the browse index. */
const R23Roster={page:1,size:60,actorKey:null};
const R23_GROUPS=[['中央','中央 · 朝廷'],['州','诸州 · 州府'],['郡','诸郡 · 郡府'],['要津','关隘渡口'],['未任','候任在野']];
function r23RosterRows(){
 return roleAccess.withSnapshot(()=>{
  const s=roleCurrent(),ranks=OFFICIAL_ORDER_V012.gradeOrder,provinceNames=W.provinces.map(p=>p.name);
  const rows=D.people.map(p=>{
   const seat=roleAccess.visibleSeat(p.id,s);if(!seat)return null;
   const office=seat.office||'未任',group=!seat.area||office==='未任'?'未任':roleAccess.isCentral(seat)?'中央':seat.level==='州'?'州':seat.level==='郡'?'郡':'要津';
   const grade=group==='未任'?'无实职':OFFICIAL_ORDER_V012.gradeOf(office),area=group==='中央'?'长安朝廷':group==='未任'?'':nameOf(seat.area);
   const province=group==='中央'||group==='未任'?'':provinceNames.find(x=>x===seat.area||seat.area?.startsWith(x+'/'))||provinceNames.find(x=>x===ledger.parent(ledger.recruitPayer(seat.area)||seat.area))||'';
   const rank=office==='皇帝'?-1:Math.max(0,ranks.indexOf(grade))+(ranks.includes(grade)?0:100);
   const search=[p.id,p.name,p.home,p.kind,office,grade,area,province].join(' ').toLowerCase();
   return {p,seat,office,group,grade,area,province,rank,search,self:p.id===s.actor};
  }).filter(Boolean);
  const idx=g=>R23_GROUPS.findIndex(x=>x[0]===g);
  rows.sort((a,b)=>idx(a.group)-idx(b.group)||a.rank-b.rank||Number(b.self)-Number(a.self)||provinceNames.indexOf(a.province)-provinceNames.indexOf(b.province)||a.p.name.localeCompare(b.p.name,'zh-CN')||a.p.id.localeCompare(b.p.id));
  return {rows,s,provinceNames};
 });
}
function r23RosterCard(r){
 const p=r.p,portrait=r13PortraitMini(p,'r23-portrait',(p.name||'无').slice(0,1));
 const office=r.group==='未任'?'候任在野':r.office,subtitle=[r.grade,r.area,typeof courtPlaceV024==='function'&&r.group!=='未任'?courtPlaceV024(r.office):''].filter(Boolean).join(' · '),identity=[Number.isFinite(p.age)?p.age+'岁':'',p.home?'籍 '+p.home:''].filter(Boolean).join(' · ');
 return '<button type="button" class="r23-person-card'+(r.self?' r23-self':'')+'" data-person="'+esc(p.id)+'">'+portrait+'<span class="r23-person-text"><span class="r23-person-name"><b>'+esc(p.name)+'</b>'+(r.self?'<small>当前人物</small>':'')+'</span><span class="r23-person-office">'+esc(office)+'</span><span class="r23-person-rank">'+esc(subtitle)+'</span><small class="r23-person-identity">'+esc(identity)+'</small></span><i class="r23-person-arrow" aria-hidden="true">›</i></button>';
}
function renderRosterV023(resetPage=false){
 const {rows,s,provinceNames}=r23RosterRows(),key=[s.actor,s.office,s.area].join('|');
 if(R23Roster.actorKey!==key){R23Roster.actorKey=key;R23Roster.page=1;$('q').value='';$('f').value='';$('rosterLevel').value='';$('rosterProvince').value='';}
 if(resetPage)R23Roster.page=1;
 const prov=$('rosterProvince'),old=prov.value,visibleProvinces=new Set(rows.map(x=>x.province).filter(Boolean));
 prov.innerHTML='<option value="">全部州域</option>'+provinceNames.filter(x=>visibleProvinces.has(x)).map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');
 if(visibleProvinces.has(old))prov.value=old;
 const level=$('rosterLevel').value,query=$('q').value.trim().toLowerCase(),status=$('f').value;
 const list=rows.filter(r=>(!query||r.search.includes(query))&&(!level||r.group===level)&&(!prov.value||prov.value===r.province)&&(!status||(status==='1'?r.group!=='未任':r.group==='未任')));
 const pages=Math.max(1,Math.ceil(list.length/R23Roster.size));R23Roster.page=Math.min(pages,Math.max(1,R23Roster.page));
 const start=(R23Roster.page-1)*R23Roster.size,visible=list.slice(start,start+R23Roster.size),parts=[];
 for(const [id,label] of R23_GROUPS){
  const group=visible.filter(r=>r.group===id);
  if(group.length)parts.push('<section class="r23-roster-group"><h3>'+esc(label)+' <small>'+list.filter(r=>r.group===id).length+' 人</small></h3><div class="r23-person-grid">'+group.map(r23RosterCard).join('')+'</div></section>');
 }
 $('people').innerHTML=parts.join('')||'<div class="r23-roster-empty">未找到符合条件且在本职可阅范围内的人物。<br>可更改筛选或清除搜索。</div>';
 $('total').textContent=fmt(rows.length)+' 人';
 $('cnt').textContent='符合条件 '+fmt(list.length)+' 人';
 $('rosterPage').textContent='第 '+R23Roster.page+' / '+pages+' 页'+(list.length?' · '+(start+1)+'–'+(start+visible.length)+' 人':'');
 $('rosterPrev').disabled=R23Roster.page<=1;$('rosterNext').disabled=R23Roster.page>=pages;
 if(resetPage||!$('roster').hidden)$('rosterScroll').scrollTop=0;
}
function bindRosterV023(){
 $('q').oninput=()=>renderRosterV023(true);
 for(const id of ['f','rosterLevel','rosterProvince'])$(id).onchange=()=>renderRosterV023(true);
 $('rosterReset').onclick=()=>{for(const id of ['q','f','rosterLevel','rosterProvince'])$(id).value='';renderRosterV023(true);$('q').focus();};
 $('rosterPrev').onclick=()=>{R23Roster.page--;renderRosterV023();};
 $('rosterNext').onclick=()=>{R23Roster.page++;renderRosterV023();};
}
