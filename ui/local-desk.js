// View state only. The simulation and its save format remain the source of truth.
const localLists = new Map();
function listState(a) {
  if (!localLists.has(a)) localLists.set(a,{sort:'risk',dir:-1,only:false,scroll:0,left:0});
  return localLists.get(a);
}
function localTabs(a,tab) {
  const cases=caseDeskCounts(a).local;
  const groups=[
    ['总览',['summary']], ['钱粮',['fiscal','land']], ['军务',['military']],
    ['营造',['build']], ['加成',['buffs']], ['治所',['ai','orders']], ['案牍'+(cases?'<span class="v07-count">'+cases+'</span>':''),['papers']]
  ];
  const names={fiscal:'收支与征解',land:'田籍',ai:'官员政务',orders:'地方政令'};
  const button=(value,label,on)=>'<button data-tab="'+value+'" class="'+(on?'on':'')+'"'+(on?' aria-current="page"':'')+'>'+label+'</button>';
  const group=groups.find(([,ids])=>ids.includes(tab));
  return '<nav class="gov-tabs local-tabs" aria-label="地方政务">'+groups.map(([title,ids])=>button(ids[0],title,ids.includes(tab))).join('')+'</nav>'+
    (group?.[1].length>1?'<div class="local-sub">'+group[1].map(id=>button(id,names[id],id===tab)).join('')+'</div>':'');
}
function localRow(r) {
  const a=r.key, unit=ledger.militaryInfo(a), issues=[];
  if(unit.mutiny) issues.push(['哗变','military']);
  else if(unit.lowPayYears>0) issues.push(['低饷','military']);
  if(r.hungry) issues.push(['预计缺粮','aid']);
  if(r.unpaid) issues.push(['预计缺钱','aid']);
  const chief=CM[a]?A.commanderies[a]:A.provinces[a].州牧;
  return {...r,unit,chief,name:nameOf(a),issues,risk:(unit.mutiny?10:0)+issues.length};
}
function localJump(a,tab,label,cls='') {
  return '<button class="ld-jump '+cls+'" data-local="'+esc(a)+'" data-view="'+tab+'">'+label+'</button>';
}
function localIssues(rows) {
  const problems=rows.flatMap(r=>r.issues.map(([reason,target])=>{
    const aid=target==='aid'&&v06Parent(r.key);
    return localJump(r.key,aid?'aid':target==='aid'?'fiscal':target,
      '<strong>'+esc(r.name)+'</strong> · '+reason+'　'+(aid?'请拨':target==='aid'?'查账':'查军务')+' ›');
  }));
  if(!problems.length) return '<div class="ld-clear">平稳　未见缺钱、缺粮或驻军低饷预警</div>';
  return '<section class="ld-warn" aria-label="需留意">'+problems.slice(0,3).join('')+
    (problems.length>3?'<details><summary>另有 '+(problems.length-3)+' 项预警</summary>'+problems.slice(3).join('')+'</details>':'')+'</section>';
}
function localStats(a,r,state) {
  const b=ledger.books[a],prefix=state?'全州':'本郡';
  const item=(label,v,sub,tab,tone='')=>localJump(a,tab,'<small>'+label+'</small><b>'+v+'</b><small>'+sub+'</small>',tone);
  return '<div class="ld-stats">'+
    item(prefix+'人口',fmt(r.pop),'行政效率 '+ledger.administration(a).value+'%','land')+
    item(prefix+'年钱余 · 贯',signed(r.cash),(state?'州':'郡')+'库存钱 '+fmt(b.money),'fiscal',r.cash<0?'ld-loss':'')+
    item(prefix+'年粮余 · 石',signed(r.grain),(state?'州':'郡')+'库存粮 '+fmt(b.grain),'fiscal',r.grain<0?'ld-loss':'')+
    item(state?'全州兵员':'驻军',fmt(r.troops),state?'州直属 '+fmt(r.own.troops):'民心 '+b.support,'military')+'</div>';
}
const localColumns=[['name','郡府'],['officer','太守'],['pop','人口'],['cash','钱余·贯'],['grain','粮余·石'],['support','民心'],['risk','预警']];
function localTable(a,rows) {
  const s=listState(a);
  const value=r=>s.sort==='officer'?r.chief.name:r[s.sort];
  const visible=rows.filter(r=>!s.only||r.risk).sort((x,y)=>{
    const l=value(x),r=value(y);
    return s.dir*(typeof l==='string'?l.localeCompare(r,'zh-CN'):l-r)||x.cash-y.cash;
  });
  const heads=localColumns.map(([key,title])=>{
    const on=s.sort===key;
    return '<th'+(on?' aria-sort="'+(s.dir>0?'ascending':'descending')+'"':'')+'><button data-sort="'+key+'">'+title+(on?(s.dir>0?'↑':'↓'):'')+'</button></th>';
  }).join('');
  const body=visible.map(r=>'<tr><td>'+localJump(r.key,'summary',esc(r.name))+'</td><td><button data-person="'+esc(r.chief.actor)+'">'+esc(r.chief.name)+'</button></td><td>'+fmt(r.pop)+'</td><td>'+balance(r.cash)+'</td><td>'+balance(r.grain)+'</td><td>'+r.support+'</td><td>'+
    (r.risk?localJump(r.key,'summary',r.issues[0][0]+(r.issues.length>1?' +'+(r.issues.length-1):''),'ld-loss'):'—')+'</td></tr>').join('');
  return '<div class="ld-head"><h3>辖郡 <small>'+visible.length+' / '+rows.length+'</small></h3><button data-alerts aria-pressed="'+s.only+'">仅看预警 · '+rows.filter(r=>r.risk).length+'</button></div>'+
    '<div class="ld-scroll"><table><thead><tr>'+heads+'</tr></thead><tbody>'+ (body||'<tr><td colspan="7">暂无'+(s.only?'预警':'辖郡')+'</td></tr>')+'</tbody></table></div><small>本年预计收支差额 · 钱以贯计，粮以石计。负数可由库存弥补。</small>';
}
function localSummary(a) {
  const state=ledger.scope(a)==='州',r=state?ledger.total(a):ledger.forecast(a);
  const own=localRow(state?r.own:r),rows=state?r.rows.map(localRow):[];
  const g=state?A.provinces[a]:A.staff[a],u=own.unit;
  const staff=state?[[g.州牧,'预算与任免'],[g.州别驾,'民政与营造'],[g.都督,'州军与训练','军事'],[g.刺史,'独立监察','廉洁']]:
    [[own.chief,'治民与郡政'],[g.郡丞,'营造与税赋'],[g.都尉,'训练与守备','军事']];
  let body='';
  if(state){
    const detached=ledger.plans[a].keys.filter(k=>ledger.parent(k)!==a);
    body='<section data-roster>'+localTable(a,rows)+'</section>'+
      (detached.length?'<p>已脱离辖区　'+detached.map(k=>localJump(k,'summary',esc(nameOf(k)))).join(' ')+'</p>':'');
  } else {
    const c=CM[a],products=[c.product1,c.product2,c.product3].filter(Boolean);
    body='<div class="ld-pair">'+localJump(a,'land','<small>风土 · 田籍 ›</small><strong>'+esc(products.join(' · ')||c.name)+'</strong>粮仓容量 '+fmt(ledger.capacity(a))+' 石')+
      localJump(a,'military','<small>守备 · 军务 ›</small><strong>战备 '+u.readiness+'　操练 '+u.training+'</strong>'+(u.hasSettlement?'上年实领':'预计满饷率')+' '+u.receivedRate+'%')+'</div>';
  }
  return '<div class="ld">'+localIssues([own,...rows].sort((x,y)=>y.risk-x.risk))+localStats(a,r,state)+
    '<div class="ld-chief">'+(state?'州牧':'太守')+'　<button data-person="'+esc(own.chief.actor)+'">'+esc(own.chief.name)+'</button>　'+esc(ledger.books[a].status)+
    localJump(a,'ai','官员政务'+v07Badge(pendingMemos(a).length)+' ›')+'</div>'+body+
    heading(state?'州府四官':'郡府三官','点选姓名查看履历')+officerCards(staff)+
    '<details class="ld-account"><summary>'+(state?'全州':'本郡')+'年度收支明细</summary>'+accountTable(r)+'</details></div>';
}
function bindLocalDesk(root,a) {
  const content=root.querySelector('.gov-content'),roster=root.querySelector('[data-roster]');
  function wire() {
    root.querySelectorAll('[data-local]').forEach(b=>b.onclick=()=>{
      if(roster){
        listState(a).scroll=content.scrollTop;
        listState(a).left=roster.querySelector('.ld-scroll').scrollLeft;
      }
      const dest=b.dataset.local,view=b.dataset.view;
      if(['aid','fiscal'].includes(view))v06FinanceViews.set(dest,view==='aid'?'aid':'overview');
      govNotice='';
      renderGov(dest,view==='aid'?'fiscal':view);
      if(ledger.scope(dest)==='州'&&view==='summary'&&CM[a]){
        root.querySelector('.gov-content').scrollTop=listState(dest).scroll;
        root.querySelector('.ld-scroll').scrollLeft=listState(dest).left;
      }
    });
  }
  wire();
  if(!roster)return;
  roster.onclick=e=>{
    const b=e.target.closest('[data-sort],[data-alerts]');
    if(!b)return;
    const s=listState(a),key=b.dataset.sort;
    if(key){s.dir=s.sort===key?-s.dir:['name','officer','cash','grain','support'].includes(key)?1:-1;s.sort=key;}
    else s.only=!s.only;
    const left=roster.querySelector('.ld-scroll').scrollLeft;
    roster.innerHTML=localTable(a,ledger.total(a).rows.map(localRow));
    wire();
    roster.querySelector('.ld-scroll').scrollLeft=left;
    roster.querySelector(key?'[data-sort="'+key+'"]':'[data-alerts]').focus({preventScroll:true});
  };
}

// Refresh on state changes, never on pan or zoom.
function paintLocalLens(){
  const mode=$('localLens').value;
  const legend=$('lensKey');
  legend.hidden=!mode;
  const labels={cash:'年钱余 · 贯',grain:'年粮余 · 石',support:'民心',troops:'驻军',pop:'人口',admin:'行政效率'};
  const rows=mode?points.map(p=>{
    const domain={cash:'fiscal',grain:'fiscal',pop:'land',troops:'military',support:'audit',admin:'audit'}[mode];
    if(typeof roleAccess!=='undefined'&&ledger.playerActor&&!roleAccess.canRead(p.key,domain))return null;
    const r=ledger.forecast(p.key);
    return mode==='admin'?r.admin.value:r[mode];
  }):[];
  const sorted=rows.filter(x=>x!==null).sort((x,y)=>x-y);
  const net=mode==='cash'||mode==='grain';
  const lo=net?0:sorted[Math.floor(sorted.length/3)]??0,hi=net?0:sorted[Math.floor(2*sorted.length/3)]??0;
  legend.textContent=mode?labels[mode]+'　'+(net?'赤字 · 持平 · 结余':'低于 '+fmt(lo)+' · 中 · 高于 '+fmt(hi)):'';
  points.forEach((p,i)=>{
    const v=rows[i],dot=p.dot;
    dot.style.fill=!mode||v===null?'':v<lo?'#a13622':v>hi?'#006662':'#b68837';
    dot.querySelector('title').textContent=nameOf(p.key)+(mode&&v!==null?' · '+labels[mode]+' '+fmt(v):mode?' · 无此情报':'');
  });
}
