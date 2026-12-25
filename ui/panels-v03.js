/* V0.3 imperial account, land register and military pages.
 * All values come from the simulation; controls call its existing permission-checked methods.
 */
const V03_UNITS={money:'贯',grain:'石'};
function v03Num(v){return typeof v==='number'&&Number.isFinite(v)?v:0;}
function v03Text(v){return v===undefined||v===null||v===''?'—':esc(String(v));}
function v03Fmt(v){return v===undefined||v===null||!Number.isFinite(Number(v))?'—':fmt(Number(v));}
function v03Pct(v){return v===undefined||v===null||!Number.isFinite(Number(v))?'—':Math.round(Number(v)*10)/10+'%';}
function v03Amount(v,unit=''){return v03Fmt(v)+(unit?' <small class="v03-unit">'+esc(unit)+'</small>':'');}
function v03Signed(v){return v===undefined||v===null?'—':(Number(v)>0?'+':'')+v03Fmt(v);}
function v03Balance(v,unit=''){return '<b class="'+(Number(v)<0?'loss':'gain')+'">'+v03Signed(v)+'</b>'+(unit?' <small class="v03-unit">'+unit+'</small>':'');}
function v03Area(a){return CM?.[a]?.name||a||'—';}
function v03Metric(label,val,sub,klass=''){return '<div class="v03-metric '+klass+'"><span>'+esc(label)+'</span><b>'+val+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div>';}
function v03Gauge(label,value,hint,kind=''){
 const x=Math.max(0,Math.min(100,Number(value)||0));
 return '<div class="v03-gauge '+kind+'"><div><span>'+esc(label)+'</span><b>'+v03Pct(value)+'</b></div><div class="v03-gauge-track" role="progressbar" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+x+'"><i style="width:'+x+'%"></i></div>'+(hint?'<small>'+hint+'</small>':'')+'</div>';
}
function v03Header(seal,title,sub,tag=''){
 return '<div class="v03-pagehead"><div class="v03-seal" aria-hidden="true">'+esc(seal)+'</div><div><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></div>'+(tag?'<span class="v03-heading-tag">'+esc(tag)+'</span>':'')+'</div>';
}
function v03Rows(obj){return Object.entries(obj||{}).map(([k,v])=>[k,typeof v==='object'&&v!==null?(v.amount??v.actual??v.value):v]);}
function v03Total(obj){return v03Rows(obj).reduce((n,[,v])=>n+v03Num(v),0);}
function v03Income(r){return r?.totalIncome??v03Total(r?.income);}
function v03Expense(r){return r?.totalExpense??v03Total(r?.expense);}
function v03Net(r){return r?.balance??(v03Income(r)-v03Expense(r));}
function v03RowsHtml(obj,unit,klass){
 const rows=v03Rows(obj);
 return rows.length?rows.map(([k,v])=>'<tr><td>'+esc(k)+'</td><td class="'+klass+'">'+v03Amount(v,unit)+'</td></tr>').join(''):'<tr><td class="v03-muted" colspan="2">本期无此类入账</td></tr>';
}
function v03LedgerBlock(resource,r,actual=false){
 if(!r)return '';
 const unit=V03_UNITS[resource],name=resource==='money'?'钱库':'粮仓',income=v03Income(r),expense=v03Expense(r),net=actual?income-expense:v03Net(r);
 return '<article class="v03-book"><header><div class="v03-book-seal">'+(resource==='money'?'钱':'粮')+'</div><div><h4>'+name+(actual?'实录':'预算')+'</h4><small>'+unit+' · '+(actual?'收付实绩':'本年预测')+'</small></div><strong class="'+(net<0?'loss':'gain')+'">'+v03Balance(net,unit)+'</strong></header>'+
 (actual?'<div class="v03-book-opening"><span>期初'+(resource==='money'?' · 含工程预留':'')+' <b>'+v03Amount(r.opening,unit)+'</b></span><span>期末'+(resource==='money'?' · 含工程预留':'')+' <b>'+v03Amount(r.closing,unit)+'</b></span></div>':'')+
 '<table aria-label="'+name+'明细"><thead><tr><th scope="col">收入科目</th><th scope="col">金额</th></tr></thead><tbody>'+v03RowsHtml(r.income,unit,'gain')+'<tr class="v03-subtotal"><td>收入合计</td><td>'+v03Amount(income,unit)+'</td></tr></tbody></table>'+
 '<table aria-label="'+name+'支出明细"><thead><tr><th scope="col">支出科目</th><th scope="col">金额</th></tr></thead><tbody>'+v03RowsHtml(r.expense,unit,'')+'<tr class="v03-subtotal"><td>支出合计</td><td>'+v03Amount(expense,unit)+'</td></tr></tbody></table>'+
 '<div class="v03-book-net"><span>'+ (actual?'本年实收减实付':'预计盈余 / 亏空')+'</span><span>'+v03Balance(net,unit)+'</span></div>'+
 (actual?'<div class="v03-book-opening v03-arrear"><span>当年欠付 <b class="'+(v03Num(r.unpaid)>0?'loss':'')+'">'+v03Amount(r.unpaid,unit)+'</b></span><span>累计欠额 <b class="'+(v03Num(r.arrears)>0?'loss':'')+'">'+v03Amount(r.arrears,unit)+'</b></span></div>':'')+'</article>';
}
function v03BookPair(data,actual=false){return data?'<div class="v03-book-grid">'+v03LedgerBlock('money',data.money,actual)+v03LedgerBlock('grain',data.grain,actual)+'</div>':'';}
function v03RatePct(n){return Number.isFinite(Number(n))?Math.round(Number(n)*10000)/100:0;}
function v03Actor(a,role){if(a==='帝国')return A.court.find(x=>x.office===role)?.actor;return A.provinces[a]?.[role]?.actor||A.staff[a]?.[role]?.actor;}
function v03FiscalActor(a){return v03Actor(a,a==='帝国'?'户部尚书':'州牧');}
function v03GrantCards(a,list){
 const grants=(list||[]).filter(g=>g.area===a||g.parent===a||a==='帝国'&&g.parent===a).slice().sort((x,y)=>Number(y.year)-Number(x.year)||Number(y.id)-Number(x.id));
 if(!grants.length)return '<div class="v03-empty">尚无本级拨粮、拨款申请。</div>';
 return '<div class="v03-grants">'+grants.map(g=>{
  const unit=V03_UNITS[g.resource]||'',want=v03Num(g.amount),paid=v03Num(g.paid),left=Math.max(0,want-paid);
  const state=String(g.status??'待审核'),pending=!/驳回|撤销|完成|结清|已拨足|失效|独立|逾期|closed|rejected|fulfilled/i.test(state)&&left>0;
  const cap=Math.max(0,Math.min(left,v03Num(ledger.books?.[a]?.[g.resource]))),timing=typeof ledger.caseTiming==='function'?ledger.caseTiming(g):null,ready=!timing||timing.ready&&!timing.overdue;
  return '<article class="v03-grant"><div class="v03-grant-head"><b>'+esc(v03Area(g.area))+' · 请拨'+(g.resource==='money'?'钱':'粮')+'</b><span class="v03-chip '+(pending?'warning':'ok')+'">'+v03Text(state)+'</span></div><p>'+esc(v03Area(g.parent))+' → '+esc(v03Area(g.area))+'　　第 '+v03Text(g.year)+' 年</p><div class="v03-grant-totals"><span>申报 <b>'+v03Amount(want,unit)+'</b></span><span>已实拨 <b>'+v03Amount(paid,unit)+'</b></span><span>未拨 <b class="'+(left?'loss':'')+'">'+v03Amount(left,unit)+'</b></span></div>'+
  (a===g.parent&&pending&&!ready?'<p class="v03-note">'+(timing.overdue?'逾期不可审批':'在途 · 到案 '+(typeof v05Date==='function'?v05Date(timing.readyTick):'后办理'))+'</p>':'')+(a===g.parent&&pending&&ready?'<div class="v03-control-line"><label>准拨金额 <input type="number" min="1" max="'+left+'" step="1" value="'+cap+'" data-v03-grant-input="'+esc(g.id)+'" aria-label="拨付金额"></label><button class="primary" data-v03-grant="'+esc(g.id)+'" '+(!cap?'disabled':'')+'>代行准拨</button><button data-v03-reject="'+esc(g.id)+'">驳回</button></div>':'')+'</article>';
 }).join('')+'</div>';
}
function fiscalPanel(a){
 const f=ledger.fiscal(a);
 if(!f)return '<div class="v03-empty">暂无本级钱粮资料。</div>';
 const sc=ledger.scope(a),budget=f.forecast||{},m=budget.money||{},g=budget.grain||{},admin=f.admin||{},arrears=f.arrears||{},b=ledger.books[a]||{},status=String(f.status||'未评估');
 const healthy=/安定|正常|平稳|无异常/.test(status);
 const outward=f.outboundRate||f.rate||{},edit=f.childRate||f.rate||{};
 const rateLabel=sc==='帝国'?'州解朝廷':sc==='州'?'辖郡解州':'本郡解州';
 const tax=f.taxEfficiency??admin.taxEfficiency??(sc==='郡'&&typeof ledger.forecast==='function'?ledger.forecast(a)?.taxEfficiency:undefined);
 const assessment=f.taxAssessment||f.tax||f.assessment||{};
 const taxGauges=tax!=null?(typeof tax==='object'?v03Gauge('折钱田赋及人头税实收率',tax.money,'未征解的钱税为贪污、漏征与损耗')+v03Gauge('实物赋粮实收率',tax.grain,'未征解的实物赋粮不入官仓'):v03Gauge('实际征收效率',tax,'理论应征与实收之间的差额为贪污、漏征及损耗')):'';
 const taxLoss=assessment.moneyLost!==undefined||assessment.grainLost!==undefined?'<div class="v03-factors v03-tax-factors"><span>应征钱税 · 贯 <b>'+v03Fmt(v03Num(assessment.assessedCash)+v03Num(assessment.assessedHead))+'</b></span><span>钱税未征解 · 贯 <b>'+v03Fmt(assessment.moneyLost)+'</b></span><span>应征赋粮 · 石 <b>'+v03Fmt(assessment.assessedGrain)+'</b></span><span>赋粮未征解 · 石 <b>'+v03Fmt(assessment.grainLost)+'</b></span></div>':'';
 const taxRates=assessment.grainRate!==undefined?'<p class="v03-note">现行税率：实物田赋 '+v03Pct(v03RatePct(assessment.grainRate))+'；田赋折钱 '+v03Pct(v03RatePct(assessment.moneyRate))+'；人头税 '+v03Fmt(assessment.headRate)+' 贯/人/年。</p>':'';
 const riskGauge=Number.isFinite(f.risk)?v03Gauge('财政失序风险',f.risk,'长期欠付会引发民心下降、叛乱乃至独立',f.risk>=55?'warning':''):'';
 const pending=f.pendingRate?'<div class="v03-note">已核定下年上解：钱 '+v03Pct(v03RatePct(f.pendingRate.money))+'、粮 '+v03Pct(v03RatePct(f.pendingRate.grain))+'。</div>':'';
 const remit=sc==='郡'&&f.independent?'<div class="v03-note">独立郡府：本地税赋全部留存，原属州与朝廷均无征解权。</div>':sc==='郡'
 ?'<div class="v03-policy"><div><h4>现行上解 · '+rateLabel+'</h4><p>受州牧核定，按真实正盈余征解；郡府不得自行改率。</p></div><div class="v03-rate-read"><span>钱 <b>'+v03Pct(v03RatePct(outward.money))+'</b></span><span>粮 <b>'+v03Pct(v03RatePct(outward.grain))+'</b></span></div></div>'
 :'<div class="v03-policy"><div><h4>'+rateLabel+' · 上解比例</h4><p>由'+(sc==='帝国'?'户部尚书':'州牧')+'核定，仅对真实盈余征解，调整后以下一年度为准。</p></div><div class="v03-control-line"><label>钱 <input data-v03-money-rate min="0" max="80" step="1" type="number" aria-label="钱上解比例" value="'+v03RatePct(edit.money)+'"> %</label><label>粮 <input data-v03-grain-rate min="0" max="80" step="1" type="number" aria-label="粮上解比例" value="'+v03RatePct(edit.grain)+'"> %</label><button class="primary" data-v03-rate>核定比例</button></div></div>'+
 (sc==='州'&&f.independent?'<div class="v03-note">独立州府：不向朝廷解送钱粮，仅管理本政权实辖诸郡。</div>':sc==='州'&&f.childRate?'<div class="v03-note">本州上解朝廷：钱 '+v03Pct(v03RatePct(outward.money))+'，粮 '+v03Pct(v03RatePct(outward.grain))+'。</div>':'');
 const c=f.consolidated;
 const aggregate=c&&(sc!=='郡')?'<details class="v03-details"><summary>合并钱粮总账 · 本级及下辖</summary><div class="v03-note">内部上解、拨付在合并账中抵消，不能重复计入全国收入。</div>'+v03BookPair(c.forecast||c)+((c.last)?'<h4>前期合并实绩</h4>'+v03BookPair(c.last,true):'')+'</details>':'';
 return '<section class="v03">'+v03Header('度','钱粮簿','第 '+f.year+' 年 · '+(sc==='郡'?'郡府专账':sc==='州'?'州府专账 · 不含辖郡重计':'朝廷专账'),status)+
 '<div class="v03-metrics">'+v03Metric('钱库可用',v03Amount(b.money,'贯'),'预估本年差额 '+v03Balance(v03Net(m),'贯'))+v03Metric('粮仓实存',v03Amount(b.grain,'石'),'预估本年差额 '+v03Balance(v03Net(g),'石'))+v03Metric('累计欠付钱',v03Amount(arrears.money,'贯'),'未实付不计作支出',v03Num(arrears.money)>0?'bad':'')+v03Metric('累计欠付粮',v03Amount(arrears.grain,'石'),'受实际供给约束',v03Num(arrears.grain)>0?'bad':'')+'</div>'+
 '<div class="v03-admin">'+v03Gauge('行政效率',admin.value,'影响税收、营造及军队操练',healthy?'':'warning')+'<div class="v03-factors"><span>主官素质 <b>'+v03Pct(admin.chief)+'</b></span><span>财政状况 <b>'+v03Pct(admin.finance)+'</b></span><span>军队状况 <b>'+v03Pct(admin.military)+'</b></span></div>'+taxGauges+taxLoss+taxRates+riskGauge+'</div>'+
 heading('本年预计收支','分列钱、粮的来源去向')+v03BookPair(budget)+
 '<h3 class="v03-title">逐级征解</h3>'+remit+pending+aggregate+
 '<details class="v03-details" '+(!f.last?'':'')+'><summary>'+(f.last?'第 '+f.last.year+' 年 · 结算实录':'上一年 · 结算实录')+'</summary>'+(f.last?'<div class="tool-row"><label>查阅财年 <select data-v03-history>'+ (f.years||[f.last.year]).slice().reverse().map(y=>'<option value="'+y+'">第 '+y+' 年</option>').join('')+'</select></label></div><div data-v03-history-detail>'+v03BookPair(f.last,true)+'</div>':'<div class="v03-empty">尚未结算首个财年；本页预算并非已经收付的账目。</div>')+'</details>'+
 heading('请拨钱粮','上级据实际库藏审批')+v03GrantCards(a,f.grants)+'</section>';
}
function v03CountyKeys(a){return a==='帝国'?Object.keys(CM).filter(k=>!ledger.realm||ledger.realm(k)==='帝国'):ledger.subordinates?ledger.subordinates(a):ledger.plans?.[a]?.keys||Object.keys(CM).filter(k=>k.split('/')[0]===a);}
function v03LandEntry(a){
 const cur=ledger.land(a)||{},base=(typeof LAND_DATA!=='undefined'?LAND_DATA[a]:typeof window!=='undefined'?window.LAND_DATA?.[a]:null)||{};
 return {...base,...cur};
}
function landPanel(a){
 const sc=ledger.scope(a);
 const pct=x=>typeof x==='number'&&Number.isFinite(x)?(x*100).toFixed(2)+'%':'—';
 const delta=x=>typeof x==='number'&&Number.isFinite(x)?v03Amount(x,'人'):'—';
 if(sc==='郡'){
  const t=v03LandEntry(a),ratio=v03Num(t.arableCap)>0?Math.min(100,100*v03Num(t.cultivated)/t.arableCap):0;
  const density=v03Num(t.areaKm2)>0?v03Num(t.population)/t.areaKm2:0;
  const parts=typeof POPULATION_RULES!=='undefined'&&Number.isFinite(t.growthCivilQuality)?POPULATION_RULES.components(t.growthCivilQuality,t.growthBenefits):null;
  const growth=t.growthBenefits||{};
  return '<section class="v03">'+v03Header('田','田籍 · '+v03Area(a),'疆域、户口、田赋税基','地理禀赋')+
  '<div class="v03-metrics">'+v03Metric('辖境面积',v03Amount(t.areaKm2,'平方公里'),'依地图州界与治所估算')+v03Metric('在籍人口',v03Amount(t.population,'人'),'密度 '+v03Fmt(density)+' 人/平方公里')+v03Metric('可垦上限',v03Amount(t.arableCap,'亩'),'地貌限制，不等于辖境面积')+v03Metric('已垦田',v03Amount(t.cultivated,'亩'),'剩余可垦 '+v03Amount(Math.max(0,v03Num(t.arableCap)-v03Num(t.cultivated)),'亩'))+'</div>'+
  heading('户口增长','基准为每年 1.00%，结算时按当年有效条件增长')+'<div class="v03-metrics">'+v03Metric('人口年增长率',pct(t.growthRate),'民政能力与民生营造共同影响')+v03Metric('本年预计新增',delta(t.annualGrowth),'上年实增 '+delta(t.lastGrowth))+'</div>'+
  '<div class="v03-origin"><div class="v03-factors"><span>基准增长<b>1.00%</b></span><span>民政官素质<b>'+v03Fmt(t.growthCivilQuality)+'</b><small>'+(parts?(parts.civilBonus>=0?'+':'')+(parts.civilBonus*100).toFixed(2)+' 个百分点':'')+'</small></span><span>建筑效益<b>'+(parts?'+'+(parts.buildingBonus*100).toFixed(2)+'%':'—')+'</b><small>实际有效营造效果</small></span></div><p>广田苑：'+v03Fmt(growth.farm)+'；官渠陂堰：'+v03Fmt(growth.water)+'；诸市大廛等市贸：'+v03Fmt(growth.market)+'。只有在运转的建筑产生增长加成，人口增长不会自动扩大耕地，可垦上限仍由地理条件决定。</p></div>'+
  '<div class="v03-landchart">'+v03Gauge('田地开发率',ratio,'已垦田 / 可垦上限')+'<div class="v03-fertility"><span>当前有效肥力指数</span><b>'+ (Number.isFinite(Number(t.fertility))?Number(t.fertility).toFixed(2):'—')+'</b><small>1.00 为标准田地</small></div></div>'+
  heading('年粮产与赋税','理论产粮不直接入仓')+'<div class="v03-grain-potential"><span>按已垦田与肥力测算的总产</span><strong>'+v03Amount(t.grainPotential,'石')+'</strong><p>土地面积 × 肥力 × 单位产量；官府只征收实物税和折钱田赋，不模拟民户完整经济。</p><button data-tab="fiscal">查看实物税与折钱田赋 ›</button></div>'+
  heading('地理档案','数值为本游戏地理校准估算')+'<div class="v03-origin"><h4>'+v03Text(t.terrain||CM[a]?.geography)+'</h4><p>'+v03Text(CM[a]?.geography)+'</p><p>'+v03Text(t.source)+'</p></div></section>';
 }
 const rows=v03CountyKeys(a).map(k=>({key:k,...v03LandEntry(k)})),sum=key=>rows.reduce((n,r)=>n+v03Num(r[key]),0),cap=sum('arableCap'),taken=sum('cultivated');
 const n=sum('population'),known=rows.length>0&&rows.every(r=>Number.isFinite(r.growthRate)&&Number.isFinite(r.annualGrowth)),lastKnown=rows.length>0&&rows.every(r=>Number.isFinite(r.lastGrowth));
 const weightedRate=n>0&&known?rows.reduce((s,r)=>s+r.population*r.growthRate,0)/n:null;
 const list=rows.slice().sort((x,y)=>v03Num(y.grainPotential)-v03Num(x.grainPotential));
 return '<section class="v03">'+v03Header('疆','田籍总册 · '+v03Area(a),'统计各郡辖境面积与田赋禀赋',rows.length+' 郡')+
 '<div class="v03-metrics">'+v03Metric('辖境合计',v03Amount(Math.round(sum('areaKm2')),'平方公里'),'按各郡口径合计')+v03Metric('在籍人口',v03Amount(sum('population'),'人'),'各郡户口总和')+v03Metric('已垦田',v03Amount(taken,'亩'),'可垦上限 '+v03Amount(cap,'亩'))+v03Metric('估算总产',v03Amount(Math.round(sum('grainPotential')),'石'),'税收前理论粮产')+v03Metric('人口年增长率',pct(weightedRate),'按各郡现有人口加权')+v03Metric('本年预计新增',known?delta(sum('annualGrowth')):'—','上年实增 '+(lastKnown?delta(sum('lastGrowth')):'—'))+'</div><div class="v03-landchart">'+v03Gauge('区域开垦率',cap?100*taken/cap:0,'各郡已垦田合计 / 可垦上限合计')+'</div>'+
 heading('各郡田籍','按理论粮产排序 · 点击郡名查明细')+'<div class="v03-register"><table><thead><tr><th scope="col">郡府</th><th scope="col">人口 / 年增长</th><th scope="col">已垦亩</th><th scope="col">肥力</th><th scope="col">粮产 · 石</th></tr></thead><tbody>'+list.map(r=>'<tr><td><button class="v03-land-link" data-v03-land="'+esc(r.key)+'">'+esc(v03Area(r.key))+'</button><small>'+v03Text(r.terrain)+'</small></td><td>'+v03Fmt(r.population)+'<small>'+pct(r.growthRate)+'</small></td><td>'+v03Fmt(r.cultivated)+'</td><td>'+(Number.isFinite(Number(r.fertility))?Number(r.fertility).toFixed(2):'—')+'</td><td>'+v03Fmt(Math.round(v03Num(r.grainPotential)))+'</td></tr>').join('')+'</tbody></table></div></section>';
}
function v03Commander(x){return typeof x==='string'?BY[x]?.name||x:x?.name||BY[x?.actor]?.name||'—';}
function militaryPanel(a){
 const u=ledger.militaryInfo(a);if(!u)return '<div class="v03-empty">本地暂无独立驻军编制。</div>';
 const sc=ledger.scope(a),isMobile=sc==='帝国',name=u.name||(isMobile?'羽林卫':v03Area(a)+'守军');
 const posted=u.hasSettlement!==false,command=u.commanderName||v03Commander(u.commander),paid=posted?(u.paid??u.budgetPaid??(v03Num(u.receivedPay)+v03Num(u.leakage))):undefined,expected=u.expectedPay,actual=posted?u.receivedPay:undefined,budgetRate=posted?(u.budgetRate??u.fundedRate??(v03Num(expected)>0&&paid!==undefined?100*v03Num(paid)/v03Num(expected):undefined)):undefined;
 const alert=!!u.mutiny&&String(u.mutiny)!=='正常'&&String(u.mutiny)!=='无';
 const current=u.location?.name||u.location?.key||u.location||a,pending=u.pending?u.pending.destination||u.pending.to||u.pending.location||u.pending:null;
 return '<section class="v03">'+v03Header('武',name,isMobile?'禁军 · 独立可移动编制':'地方驻防 · 固定守军编制',isMobile?'机动部队':'驻地守军')+
 '<div class="v03-army-banner"><div class="v03-army-badge">軍</div><div><span>实战战斗力</span><strong>'+v03Fmt(u.combat)+'</strong><small>兵员、操练度、战争经验与实际领饷共同决定</small></div><span class="v03-chip '+(alert?'warning':'ok')+'">'+(alert?'哗变 / 军纪告急':'在册')+'</span></div>'+
 '<div class="v03-metrics">'+v03Metric('兵员',v03Amount(u.troops,'人'),'编制内兵员')+v03Metric('军马',v03Amount(u.horses,'匹'),'驻军军马')+v03Metric('操练度',v03Pct(u.training),'受主官与行政效率影响')+v03Metric('战争经验',v03Fmt(u.experience),'经验仅战争获得；操练不增加')+'</div>'+
 heading('军饷督察','区分财库欠拨、军官侵吞、士兵实领')+'<div class="v03-pay">'+(posted?'':'<div class="v03-note">尚未结算首个财年，实拨与实领仍待结算；当前满饷率是按军官素质推算。</div>')+v03Gauge('满饷率 · 军事主官',u.fullPayRate,'军事能力（40%）与廉洁（60%）共同决定；差额为贪污或损耗')+v03Gauge('财政拨付率',budgetRate,'实际拨付 / 应发军饷',Number(budgetRate)<80?'warning':'')+v03Gauge(posted?'实际领饷率':'预计实领率',u.receivedRate,'士兵真正领到的军饷；过低可能哗变',Number(u.receivedRate)<70?'warning':'')+
 '<div class="v03-pay-items"><span>应发军饷 <b>'+v03Amount(expected,'贯')+'</b></span><span>财政实拨 <b>'+v03Amount(paid,'贯')+'</b></span><span>贪污损耗 <b class="'+(v03Num(u.leakage)?'loss':'')+'">'+v03Amount(posted?u.leakage:undefined,'贯')+'</b></span><span>军士实领 <b>'+v03Amount(actual,'贯')+'</b></span><span>财政欠拨 <b class="loss">'+v03Amount(posted?Math.max(0,v03Num(expected)-v03Num(paid)):undefined,'贯')+'</b></span><span>军粮实配率 <b>'+v03Pct(posted?u.grainRate:undefined)+'</b></span></div><p>预计年需军粮 '+v03Amount(u.expectedGrain,'石')+'；财政实拨是库中实际支出，侵吞部分不回流国库。</p></div>'+
 (alert?'<div class="v03-alert">⚠ 军队哗变风险或实际哗变：'+v03Text(typeof u.mutiny==='string'?u.mutiny:'实际满饷不足，须优先补给并整肃军纪。')+'</div>':'')+
 heading('统兵与调令','操练不得代替战争经验')+'<div class="v03-policy"><div class="v03-armyline"><span>军事主官 <b>'+esc(command)+'</b></span><span>驻地 <b>'+esc(v03Area(current))+'</b></span></div><div class="v03-actions">'+['休整/屯田','常备','操练'].map((n,i)=>'<button data-v03-army="'+i+'" class="'+(Number(u.mode??ledger.books[a]?.army)===i?'on':'')+'" '+(Number(u.mode??ledger.books[a]?.army)===i?'disabled':'')+'>'+n+'</button>').join('')+'</div><p>'+(isMobile?'羽林卫可申请移驻，道路或钱粮不足则调令等待。':'本地守军不得跨区调动；将来另设拆分军队功能。本期可更改守军训练模式。')+'</p>'+
 (isMobile?'<div class="v03-control-line"><label>调令目的地 <select data-v03-destination aria-label="羽林卫目的地">'+Object.entries(CM).filter(([k])=>!ledger.realm||ledger.realm(k)==='帝国').map(([k,v])=>'<option value="'+esc(k)+'" '+(k===current?'disabled':'')+'>'+esc(k.split('/')[0]+' · '+v.name)+'</option>').join('')+'</select></label><button data-v03-move class="primary" '+(pending?'disabled':'')+'>呈请移驻</button></div>'+(pending?'<div class="v03-note">待执行或审核中的去向：'+esc(v03Area(pending))+'。可在案牍查看调令。</div><button data-tab="papers">查阅调令案牍 ›</button>':''):'')+'</div></section>';
}
function bindV03Panel(root,a,act){
 const each=(q,fn)=>root.querySelectorAll(q).forEach(button=>button.onclick=()=>fn(button));
 const val=q=>root.querySelector(q)?.value;
 const hs=root.querySelector('[data-v03-history]');if(hs)hs.onchange=()=>{const x=ledger.statementAt(a,Number(hs.value));root.querySelector('[data-v03-history-detail]').innerHTML=v03BookPair(x,true);};
 each('[data-v03-rate]',()=>act(()=>{
  const money=Number(val('[data-v03-money-rate]')),grain=Number(val('[data-v03-grain-rate]'));
  if(!Number.isFinite(money)||!Number.isFinite(grain)||money<0||grain<0||money>80||grain>80)return {ok:false,message:'两项比例均须为 0 至 80%'};
  return ledger.setRemit(a,money/100,grain/100,v03FiscalActor(a));
 }));
 each('[data-v03-grant]',b=>act(()=>{
  const id=b.dataset.v03Grant,amount=Number(val('[data-v03-grant-input="'+id+'"]'));
  if(!Number.isSafeInteger(amount)||amount<=0)return {ok:false,message:'请输入正整数拨款金额；不拨请用驳回'};
  return ledger.decideGrant(Number(id),amount,v03FiscalActor(a));
 }));
 each('[data-v03-reject]',b=>act(()=>ledger.decideGrant(Number(b.dataset.v03Reject),0,v03FiscalActor(a))));
 each('[data-v03-army]',b=>act(()=>ledger.setArmy(a,Number(b.dataset.v03Army),v03Actor(a,a==='帝国'?'兵部尚书':ledger.scope(a)==='州'?'都督':'都尉'))));
 each('[data-v03-move]',()=>act(()=>{
  if(a!=='帝国')return {ok:false,message:'常备地方守军不得调动'};
  return ledger.request('move','帝国',{destination:val('[data-v03-destination]')},ledger.proposalActor('move','帝国',{}));
 }));
 each('[data-v03-land]',b=>showCommandery(b.dataset.v03Land,'land'));
}
