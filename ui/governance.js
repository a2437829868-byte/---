function signed(v){return (v>0?'+':'')+fmt(v)}
function balance(v){return '<b class="'+(v<0?'loss':'gain')+'">'+signed(v)+'</b>'}
function directory(){
 const rows=W.provinces.map(p=>{
  const r=ledger.total(p.name),plan=ledger.plans[p.name];
  return `<tr class="click" data-name="${p.name}"><td><button>${p.name}</button></td><td>${p.commanderies}</td><td>${A.provinces[p.name].州牧.name}</td><td>${balance(r.cash)}</td><td>${balance(r.grain)}</td><td>${fmt(r.troops)}</td><td>${plan.year}</td></tr>`;
 }).join('');
 $('regions').innerHTML='<table><thead><tr><th>州府</th><th>辖郡</th><th>州牧</th><th>钱余 · 贯</th><th>粮余 · 石</th><th>兵力</th><th>年度</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function officers(list){
 return '<div class="council">'+list.map(([a,duty,ability])=>{
  const p=BY[a.actor],grade=D.catalog.find(x=>x.name===a.office).grade;
  return `<div><strong>${a.office}</strong><small>${grade}</small>${personLink(a)}<span>${duty}</span><b>${ability||'行政'} ${ability?p.dims[ability]:a.admin}</b></div>`;
 }).join('')+'</div>';
}
function accounts(r){
 return `<table class="account"><thead><tr><th>年度预算</th><th>现存</th><th>收入</th><th>支出</th><th>结余</th></tr></thead>
 <tbody><tr><td>钱 · 贯</td><td>${fmt(r.treasury)}</td><td>${fmt(r.revenue)}</td><td>${fmt(r.expense)}</td><td>${balance(r.cash)}</td></tr>
 <tr><td>粮 · 石</td><td>${fmt(r.store)}</td><td>${fmt(r.food+r.farm)}</td><td>${fmt(r.use)}</td><td>${balance(r.grain)}</td></tr></tbody></table>
 <details><summary>查看钱粮明细</summary>民政 ${fmt(r.civil)} 贯 · 郡兵军饷 ${fmt(r.pay)} 贯 · 州军分摊 ${fmt(r.provincePay)} 贯<br>田赋 ${fmt(r.food)} 石 · 屯田 ${fmt(r.farm)} 石<br>郡兵耗粮 ${fmt(r.supply)} 石 · 州军分摊 ${fmt(r.provinceGrain)} 石 · 民用 ${fmt(r.use-r.supply-r.provinceGrain)} 石</details>${r.tradeLoss?`<div class="alert">${r.affected?.join("、")||"辖郡渡口"}封锁，钱税减少 ${fmt(r.tradeLoss)} 贯</div>`:""}`;
}
function stats(r){
 return '<div class="ledgerStats">'+[['人口',r.pop],['兵员',r.troops],['战马',r.horses]].map(([n,v])=>'<div>'+n+'<b>'+fmt(v)+'</b></div>').join('')+'</div>';
}
function showProvince(name){
 setActiveProvince(name);setActiveCmd(null);
 const gov=A.provinces[name],plan=ledger.plans[name],r=ledger.total(name);
 const list=r.rows.slice().sort((a,b)=>Number(b.unpaid||b.hungry)-Number(a.unpaid||a.hungry)||a.cash-b.cash);
 const audit=plan.audit&&plan.audit!=="州府"?ledger.forecast(plan.audit):null;
 const danger=list.filter(x=>x.unpaid||x.hungry).map(x=>CM[x.key].name);
 $('detailTitle').textContent=name+' · 州政　 第 '+plan.year+' 年';
 $('detail').innerHTML=`<div class="gov">
 <div class="crumb"><button id="up">‹ 十三州</button>${gov.region} · ${r.rows.length} 郡</div>
 ${stats(r)}<div class="caption">含州军 ${fmt(gov.州司马.troops)} 人、战马 ${fmt(gov.州司马.horses)} 匹，关隘、渡口另计</div>
 ${accounts(r)}
 ${danger.length?'<div class="alert">预计缺饷或断粮　'+danger.join('、')+'</div>':''}
 <h3>州府官署</h3>${officers([[gov.州牧,'统筹民政'],[gov.州长史,'督核征收'],[gov.州司马,'训练州郡军'],[gov.州录事参军,'核定粮册'],[gov.州监察使,'巡察属官','洞察']])}
 <div class="audit"><label>监察派遣　<select id="audit"><option value="">本年未派遣</option><option value="州府" ${plan.audit==="州府"?"selected":""}>州府 · 核查军需</option>${r.rows.map(x=>`<option value="${x.key}" ${x.key===plan.audit?'selected':''}>${CM[x.key].name} · 流失 ${x.risk}%</option>`).join('')}</select></label>
 <p>${plan.audit==='州府'?'核查州司马军需与录事粮册，节省军饷 '+fmt(r.savings)+' 贯并减少军粮损耗。':audit?'复核郡守、郡丞经手的钱粮，征收流失由 '+audit.risk+'% 降至 '+(audit.risk-audit.relief)+'%。':'每年可查州府军需或一郡钱粮。监察使洞察越高，追回越多。'}</p></div>
 <h3>辖郡收支 <small>点击郡名调整赋税与军务</small></h3>
 <table class="countyList"><thead><tr><th>郡府</th><th>郡守</th><th>钱余</th><th>粮余</th><th>兵力</th><th>民心</th></tr></thead><tbody>
 ${list.map(x=>`<tr class="click" data-area="${x.key}"><td><button>${CM[x.key].name}</button></td><td>${A.commanderies[x.key].name}</td><td>${balance(x.cash)}</td><td>${balance(x.grain)}</td><td>${fmt(x.troops)}</td><td>${ledger.books[x.key].support}</td></tr>`).join('')}</tbody></table>
 <div class="finish"><div>${plan.report||'各郡独立核算，结余留存。'}<br><small>仅结算本州，刷新页面重开推演。</small></div><button id="settle">结算本年</button></div></div>`;
 $('up').onclick=()=>openPanel('directory');
 $('audit').onchange=e=>{plan.audit=e.target.value;refreshGov(()=>showProvince(name))};
 $('settle').onclick=()=>{ledger.settle(name);showProvince(name)};
}
function refreshGov(draw){
 const top=$('info').scrollTop;
 draw();$('info').scrollTop=top;
}
function showCommandery(key){
 const name=key.split('/')[0],plan=ledger.plans[name],book=ledger.books[key],r=ledger.forecast(key);
 setActiveProvince(name);setActiveCmd(key);
 const group=(id,labels)=>labels.map((label,i)=>`<button data-policy="${id}" data-value="${i}" class="${book[id]===i?'on':''}">${label}</button>`).join('');
 $('detailTitle').textContent=CM[key].name+' · 郡政　 第 '+plan.year+' 年';
 $('detail').innerHTML=`<div class="gov">
 <div class="crumb"><button id="up">‹ ${name} · 州政</button>${esc(CM[key].geography)}</div>
 ${stats(r)}${accounts(r)}
 <h3>郡署分职</h3>${officers([[A.commanderies[key],'总理郡政'],[A.staff[key].郡丞,'民政钱粮'],[A.staff[key].郡尉,'统兵守备','意志']])}
 <div class="caption">${r.relief?'监察使驻郡 · 流失从 '+r.risk+'% 降至 '+(r.risk-r.relief)+'%':'征收流失 '+r.risk+'% · 可回州府派遣监察使'}</div>
 <h3>本年政令 <small>选择后立即更新预算</small></h3>
 <div class="policies">赋税 ${group('tax',['轻徭','常赋','加征'])}</div>
 <div class="policies">军务 ${group('army',['屯田','常备','操练'])}</div>
 <div class="forecast">民心　${book.support} → ${r.support}　　 战备　${book.readiness} → ${r.readiness}</div>
 <p>民心影响来年征收。屯田可节饷补粮，操练提升战备。结算后预计可战 ${fmt(Math.round(r.troops*r.readiness/100))} 人。</p>
 ${r.unpaid||r.hungry?'<div class="alert">预计'+(r.unpaid?'缺饷 ':'')+(r.hungry?'断粮':'')+'，民心和战备将受损。</div>':''}
 <div class="finish"><small>政令延续至下次调整，按州统一结算。</small><button id="review">回州府核算</button></div></div>`;
 $('up').onclick=$('review').onclick=()=>showProvince(name);
 for(const b of $('detail').querySelectorAll('[data-policy]'))b.onclick=()=>{
  book[b.dataset.policy]=+b.dataset.value;refreshGov(()=>showCommandery(key));
 };
}
