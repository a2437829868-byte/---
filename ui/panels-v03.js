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
function v03Plain(html){return String(html||'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"');}
/* V0.22: tooltips contain useful, actual calculations instead of definitions. */
function v22Val(n,u=''){return Number.isFinite(n)?v03Fmt(n)+(u?' '+u:''):'—';}
function v22Percent(n){return Number.isFinite(n)?v03Pct(n):'—';}
function v22AdminDetail(x){
 if(!x||![x.chief,x.finance,x.military,x.value].every(Number.isFinite))return '';
 const raw=.5*x.chief+.25*x.finance+.25*x.military,base=Math.round(Math.max(0,Math.min(100,raw)));
 return ['主官素质：'+x.chief+' × 50% = '+v03Fmt(x.chief*.5),'财政状况：'+x.finance+' × 25% = '+v03Fmt(x.finance*.25),'军队状况：'+x.military+' × 25% = '+v03Fmt(x.military*.25),'基础行政效率（取整，0–100%）：'+base+'%','有效营造等加成（受100%上限限制）：'+v03Signed(x.value-base)+' 个百分点','有效行政效率：'+x.value+'%'].join('\n');
}
function v22BudgetDetail(q,unit){
 if(!q||!Number.isFinite(q.totalIncome)||!Number.isFinite(q.totalExpense))return '';
 const entries=(obj)=>v03Rows(obj).filter(([,v])=>Number.isFinite(v)&&v!==0).map(([k,v])=>(typeof courtFiscalLabelV024==='function'?courtFiscalLabelV024(k):k)+'：'+v22Val(v,unit));
 return ['预计收入：'+v22Val(q.totalIncome,unit),...entries(q.income),'','预计支出：'+v22Val(q.totalExpense,unit),...entries(q.expense),'','预计净额：'+v22Val(q.totalIncome-q.totalExpense,unit),'预算未实际结算。'].join('\n');
}
function v22RatioDetail(n,d,u=''){
 return Number.isFinite(n)&&Number.isFinite(d)&&d>0?'分子：'+v22Val(n,u)+'\n分母：'+v22Val(d,u)+'\n比率：'+v22Percent(100*n/d):'';
}
function v22YieldDetail(t){
 if(!t||![t.cultivated,t.fertility,t.grainPotential].every(Number.isFinite))return '';
 return '已垦田地：'+v22Val(t.cultivated,'亩')+'\n有效肥力：'+t.fertility+'（当地上限 '+(t.fertilityCap??1.65)+'；大型水利奇观可提高）\n单位产量：1.2 石 / 标准亩\n总产（向下取整）：'+v22Val(t.grainPotential,'石')+'\n此为民间产粮估计，不是实物税收。';
}
function v22GrowthDetail(t){
 if(!t||typeof POPULATION_RULES==='undefined'||!Number.isFinite(t.growthCivilQuality)||!Number.isFinite(t.growthRate))return '';
 const parts=POPULATION_RULES.components(t.growthCivilQuality,t.growthBenefits);
 return ['年增长基准：'+(parts.base*100).toFixed(2)+'%','有效民政官素质：'+t.growthCivilQuality,'民政加成：'+(parts.civilBonus>=0?'+':'')+(parts.civilBonus*100).toFixed(2)+' 个百分点','建筑效益：+'+(parts.buildingBonus*100).toFixed(2)+'%（百分点）','有效年增长率（0.40%—2.00%）：'+(parts.value*100).toFixed(2)+'%','现有人口：'+v22Val(t.population,'人'),'预计新增：'+v22Val(t.annualGrowth,'人')].join('\n');
}
function v22TaxDetail(t,isMoney){
 if(!t)return '';
 const rows=isMoney?[['田赋折钱',t.assessedCash,t.cash],['人头税',t.assessedHead,t.head]]:[['实物田赋',t.assessedGrain,t.grain]],unit=isMoney?'贯':'石';
 if(!rows.every(([,a,b])=>Number.isFinite(a)&&Number.isFinite(b)))return '';
 const assessed=rows.reduce((n,r)=>n+r[1],0),actual=rows.reduce((n,r)=>n+r[2],0);
 return [...rows.flatMap(([label,a,b])=>[label+'应征：'+v22Val(a,unit),label+'预计实征：'+v22Val(b,unit)]),'合计应征：'+v22Val(assessed,unit),'预计实征：'+v22Val(actual,unit),(isMoney?'钱税未征解：':'赋粮未征解：')+v22Val(assessed-actual,unit),'征收效率（引擎税率取整显示）：'+v22Percent(isMoney?t.moneyEfficiency:t.grainEfficiency)].join('\n');
}
function v22ReadinessDetail(u){
 if(!u||![u.training,u.experience,u.receivedRate,u.grainRate,u.readiness].every(Number.isFinite))return '';
 return ['操练：'+u.training+' × 55%','经验：'+u.experience+' × 20%',(u.hasSettlement?'实领饷率：':'预计领饷率：')+u.receivedRate+' × 15%',(u.hasSettlement?'军粮配给率：':'预计粮配率：')+u.grainRate+' × 10%',...(u.mutiny?['哗变：基础战备取25%']:[]),'最终战备（取整）：'+u.readiness+'%'].join('\n');
}
function v22CombatDetail(u){
 if(!u||![u.troops,u.training,u.experience,u.receivedRate,u.grainRate,u.combat].every(Number.isFinite))return '';
 return ['兵员：'+v22Val(u.troops,'人'),'操练系数：0.35 + 0.65 × '+u.training+'% = '+v03Fmt(.35+.65*u.training/100),'经验系数：1 + 0.5 × '+u.experience+'% = '+v03Fmt(1+.5*u.experience/100),(u.hasSettlement?'饷粮系数：':'预计饷粮系数：')+v03Fmt(.4+.6*u.receivedRate/100)+' × '+v03Fmt(.4+.6*u.grainRate/100),...(u.mutiny?['哗变系数：0.15']:[]),...(u.fortificationBonus?['驻地城防系数：1 + '+v03Fmt(u.fortificationBonus)+'%（野战不享受）']:[]),'以上因子相乘并取整（系数显示有四舍五入）：'+v22Val(u.combat)].join('\n');
}
function v22FullPayDetail(u){
 if(!u||!Number.isFinite(u.fullPayRate)||!Number.isFinite(u.militaryQuality))return '';
 const p=typeof BY!=='undefined'?BY[u.commander]:null,allowed=typeof roleAccess==='undefined'||roleAccess.canSeePerson(u.commander);
 if(!allowed)return '';
 const integrity=p?.stats?.廉洁,bonus=typeof TRAITS_V018!=='undefined'&&p?TRAITS_V018.modifiers(p).integrity:0;
 if(allowed&&Number.isFinite(integrity)){
  const eff=Math.max(0,integrity+bonus);
  return '有效军事：'+u.militaryQuality+'\n有效廉洁：'+eff+'\n满饷率 = 20 + 0.8 × (军事 × 40% + 廉洁 × 60%)（最终0–100%）\n取整结果：'+u.fullPayRate+'%';
 }
 return allowed?'有效军事：'+u.militaryQuality+'\n满饷率由军事、廉洁综合计算。': '';
}
function v22ActualPayDetail(u){
 if(!u||!u.hasSettlement||![u.receivedPay,u.leakage,u.fundedRate,u.receivedRate].every(Number.isFinite))return '';
 return '上期实拨：'+v22Val(u.receivedPay+u.leakage,'贯')+'\n上期贪污损耗：'+v22Val(u.leakage,'贯')+'\n上期实领：'+v22Val(u.receivedPay,'贯')+'\n上期财政拨付率：'+u.fundedRate+'%\n上期实际领饷率：'+u.receivedRate+'%';
}
function v22ArmyCostDetail(u){
 if(!u||![u.expectedSalary,u.expectedHorsePay,u.expectedPay].every(Number.isFinite))return '';
 return '士兵年饷：'+v22Val(u.expectedSalary,'贯')+'\n军马年费：'+v22Val(u.expectedHorsePay,'贯')+'\n合计应发：'+v22Val(u.expectedPay,'贯');
}
function v03Tip(label,detail){return detail?' data-v021-tip="'+esc(v03Plain(detail))+'" data-v021-tip-title="'+esc(label)+'"':'';}
function v03Info(label,detail){return '<span class="v03-info"'+v03Tip(label,detail)+' aria-label="'+esc(label)+'说明">?</span>';}
function v03Metric(label,val,sub,klass=''){
 const keep=sub&&/预估本年差额|上年实增|可垦上限|剩余可垦|密度/.test(sub)&&!sub.includes('\n');
 return '<div class="v03-metric '+klass+'"'+v03Tip(label,keep?'':sub)+'><span>'+esc(label)+'</span><b>'+val+'</b>'+(keep?'<small>'+sub+'</small>':'')+'</div>';
}
function v03Gauge(label,value,hint,kind=''){
 const x=Math.max(0,Math.min(100,Number(value)||0));
 return '<div class="v03-gauge '+kind+'"'+v03Tip(label,hint)+'><div><span>'+esc(label)+'</span><b>'+v03Pct(value)+'</b></div><div class="v03-gauge-track" role="progressbar" aria-label="'+esc(label)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+x+'"><i style="width:'+x+'%"></i></div></div>';
}
function v03Header(seal,title,sub,tag=''){
 return '<div class="v03-pagehead"><div class="v03-seal" aria-hidden="true">'+esc(seal)+'</div><div><h3>'+esc(title)+'</h3></div>'+(tag?'<span class="v03-heading-tag">'+esc(tag)+'</span>':'')+'</div>';
}
function v03Rows(obj){return Object.entries(obj||{}).map(([k,v])=>[k,typeof v==='object'&&v!==null?(v.amount??v.actual??v.value):v]);}
function v03Total(obj){return v03Rows(obj).reduce((n,[,v])=>n+v03Num(v),0);}
function v03Income(r){return r?.totalIncome??v03Total(r?.income);}
function v03Expense(r){return r?.totalExpense??v03Total(r?.expense);}
function v03Net(r){return r?.balance??(v03Income(r)-v03Expense(r));}
function v03RowsHtml(obj,unit,klass){
 const rows=v03Rows(obj);
 return rows.length?rows.map(([k,v])=>'<tr><td>'+esc(typeof courtFiscalLabelV024==='function'?courtFiscalLabelV024(k):k)+'</td><td class="'+klass+'">'+v03Amount(v,unit)+'</td></tr>').join(''):'<tr><td class="v03-muted" colspan="2">本期无此类入账</td></tr>';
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
  const state=String(g.status??'待审核'),pending=!/驳回|撤销|完成|结清|已结案|已转呈|已拨足|失效|独立|逾期|closed|rejected|fulfilled/i.test(state)&&left>0;
  const cap=Math.max(0,Math.min(left,v03Num(ledger.books?.[a]?.[g.resource]))),timing=typeof ledger.caseTiming==='function'?ledger.caseTiming(g):null,ready=!timing||timing.ready&&!timing.overdue;
  return '<article class="v03-grant"><div class="v03-grant-head"><b>'+esc(v03Area(g.area))+' · 请拨'+(g.resource==='money'?'钱':'粮')+'</b><span class="v03-chip '+(pending?'warning':'ok')+'">'+v03Text(state)+'</span></div><p>'+esc(v03Area(g.parent))+' → '+esc(v03Area(g.area))+'　　第 '+v03Text(g.year)+' 年</p><div class="v03-grant-totals"><span>申报 <b>'+v03Amount(want,unit)+'</b></span><span>已实拨 <b>'+v03Amount(paid,unit)+'</b></span><span>未拨 <b class="'+(left?'loss':'')+'">'+v03Amount(left,unit)+'</b></span></div>'+
  (g.requestId?'<button data-v06-case-jump="'+g.requestId+'">查看转呈案 #'+g.requestId+' ›</button>':'')+
  (pending&&g.parent==='帝国'&&ledger.threshold&&want>=ledger.threshold('户部',g.resource)?'<p class="v03-note">本案累计核拨达 '+v03Amount(ledger.threshold('户部',g.resource),unit)+'，须呈中书令、尚书令。</p>':'')+
  (a===g.parent&&pending&&!ready?'<p class="v03-note">'+(timing.overdue?'逾期不可审批':'在途 · 到案 '+(typeof v05Date==='function'?v05Date(timing.readyTick):'后办理'))+'</p>':'')+(a===g.parent&&pending&&ready?'<div class="v03-control-line"><label>准拨金额 <input type="number" min="1" max="'+left+'" step="1" value="'+cap+'" data-v03-grant-input="'+esc(g.id)+'" aria-label="拨付金额"></label><button class="primary" data-v03-grant="'+esc(g.id)+'" '+(!cap?'disabled':'')+'>代行准拨</button><button data-v03-reject="'+esc(g.id)+'">驳回</button></div>':'')+'</article>';
 }).join('')+'</div>';
}
function fiscalPanel(a){
 const f=ledger.fiscal(a);
 if(!f)return '<div class="v03-empty">暂无本级钱粮资料。</div>';
 const sc=ledger.scope(a),budget=f.forecast||{},m=budget.money||{},g=budget.grain||{},admin=f.admin||{},arrears=f.arrears||{},b=ledger.books[a]||{},status=String(f.status||'未评估');
 const healthy=/安定|正常|平稳|无异常/.test(status);
 const tax=f.taxEfficiency??admin.taxEfficiency??(sc==='郡'&&typeof ledger.forecast==='function'?ledger.forecast(a)?.taxEfficiency:undefined);
 const assessment=f.taxAssessment||f.tax||f.assessment||{};
 const taxGauges=tax!=null?(typeof tax==='object'?v03Gauge('折钱田赋及人头税实收率',tax.money,v22TaxDetail(assessment,true))+v03Gauge('实物赋粮实收率',tax.grain,v22TaxDetail(assessment,false)):v03Gauge('实际征收效率',tax,'')):'';
 const taxLoss=(!v22TaxDetail(assessment,true)||!v22TaxDetail(assessment,false))&&(assessment.moneyLost!==undefined||assessment.grainLost!==undefined)?'<div class="v03-factors v03-tax-factors"><span>应征钱税 · 贯 <b>'+v03Fmt(v03Num(assessment.assessedCash)+v03Num(assessment.assessedHead))+'</b></span><span>钱税未征解 · 贯 <b>'+v03Fmt(assessment.moneyLost)+'</b></span><span>应征赋粮 · 石 <b>'+v03Fmt(assessment.assessedGrain)+'</b></span><span>赋粮未征解 · 石 <b>'+v03Fmt(assessment.grainLost)+'</b></span></div>':'';
 const taxRates=assessment.grainRate!==undefined?'<div class="v03-tax-rates"><span class="v03-card-caption">现行税率</span><div class="v03-factors"><span>实物田赋<b>'+v03Pct(v03RatePct(assessment.grainRate))+'</b></span><span>田赋折钱<b>'+v03Pct(v03RatePct(assessment.moneyRate))+'</b></span><span>人头税<b>'+v03Fmt(assessment.headRate)+'</b><small>贯 / 人 / 年</small></span></div></div>':'';
 const riskGauge=Number.isFinite(f.risk)?v03Gauge('财政失序风险',f.risk,'',f.risk>=55?'warning':''):'';
 const view=v06FinanceView(a),title=v03Header('度','钱粮簿','第 '+f.year+' 年 · '+(sc==='郡'?'郡府专账':sc==='州'?'州府专账 · 不含辖郡重计':'朝廷专账'),status);
 if(view==='remittance')return '<section class="v03">'+title+v06FiscalNav(a,view)+v06RemittancePanel(a,f)+'</section>';
 if(view==='aid')return '<section class="v03">'+title+v06FiscalNav(a,view)+v06AidPanel(a,f)+'</section>';
 const remit=v06Outward(a,f);
 const c=f.consolidated;
 const aggregate=c&&(sc!=='郡')?'<details class="v03-details"><summary>合并钱粮总账 · 本级及下辖</summary><div class="v03-note">各级合并账 · 内部上解及拨付抵消</div>'+v03BookPair(c.forecast||c)+((c.last)?'<h4>前期合并实绩</h4>'+v03BookPair(c.last,true):'')+'</details>':'';
 return '<section class="v03">'+title+v06FiscalNav(a,view)+
 (typeof reliefCard==='function'?(a==='帝国'?ministryCard():'')+reliefCard(a):'')+
 '<div class="v03-metrics">'+v03Metric('钱库可用',v03Amount(b.money,'贯'),'预估本年差额 '+v03Balance(v03Net(m),'贯'))+v03Metric('粮仓实存',v03Amount(b.grain,'石'),'预估本年差额 '+v03Balance(v03Net(g),'石'))+v03Metric('累计欠付钱',v03Amount(arrears.money,'贯'),'',v03Num(arrears.money)>0?'bad':'')+v03Metric('累计欠付粮',v03Amount(arrears.grain,'石'),'',v03Num(arrears.grain)>0?'bad':'')+'</div>'+
 '<div class="v03-admin">'+v03Gauge('行政效率',admin.value,v22AdminDetail(admin),healthy?'':'warning')+taxGauges+taxLoss+taxRates+riskGauge+'</div>'+
 heading('本年预计收支','分列钱、粮的来源去向')+v03BookPair(budget)+
 '<h3 class="v03-title">逐级征解</h3>'+remit+'<div class="v06-status-box"><b>各地收支约束下的上解方案</b><div class="v03-chiprow"><span class="v03-chip">钱粮分列</span><span class="v03-chip">按正盈余征解</span><span class="v03-chip">审批后次年生效</span></div><div class="tool-row"><button data-v06-finance-view="remittance">查看征解方案 ›</button><button data-v06-finance-view="aid">请拨钱粮 ›</button></div></div>'+aggregate+
 '<details class="v03-details" '+(!f.last?'':'')+'><summary>'+(f.last?'第 '+f.last.year+' 年 · 结算实录':'上一年 · 结算实录')+'</summary>'+(f.last?'<div class="tool-row"><label>查阅财年 <select data-v03-history>'+ (f.years||[f.last.year]).slice().reverse().map(y=>'<option value="'+y+'">第 '+y+' 年</option>').join('')+'</select></label></div><div data-v03-history-detail>'+v03BookPair(f.last,true)+'</div>':'<div class="v03-empty">尚未结算首个财年；本页预算并非已经收付的账目。</div>')+'</details>'+
 '</section>';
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
  const buildingFactors=[['农田开垦',growth.farm],['水利灌溉',growth.water],['市贸发展',growth.market]].filter(([,value])=>Number.isFinite(value)&&value>0);
  const buildingNotes=buildingFactors.length?buildingFactors.map(([label,value])=>'<span class="v03-chip">'+label+' <b>'+Number(value).toFixed(2)+'</b></span>').join(''):'<span class="v03-chip v03-chip-quiet">暂无生效的营造增益</span>';
  return '<section class="v03">'+v03Header('田','田籍 · '+v03Area(a),'疆域、户口、田赋税基','地理禀赋')+
  '<div class="v03-metrics">'+v03Metric('辖境面积',v03Amount(t.areaKm2,'平方公里'),'')+v03Metric('在籍人口',v03Amount(t.population,'人'),'密度 '+v03Fmt(density)+' 人/平方公里')+v03Metric('可垦上限',v03Amount(t.arableCap,'亩'),'')+v03Metric('已垦田',v03Amount(t.cultivated,'亩'),'剩余可垦 '+v03Amount(Math.max(0,v03Num(t.arableCap)-v03Num(t.cultivated)),'亩'))+'</div>'+
  '<div class="v21-land-grid"><div class="v21-land-growth">'+heading('户口增长','')+'<div class="v03-metrics">'+v03Metric('人口年增长率',pct(t.growthRate),v22GrowthDetail(t))+v03Metric('本年预计新增',delta(t.annualGrowth),'上年实增 '+delta(t.lastGrowth))+'</div>'+
  '<div class="v03-chiprow">'+buildingNotes+'</div>'+
  '</div><div class="v21-land-production">'+heading('田土开垦','')+'<div class="v03-landchart">'+v03Gauge('田地开发率',ratio,v22RatioDetail(t.cultivated,t.arableCap,'亩'))+'<div class="v03-fertility"><span>当前有效肥力指数</span><b>'+ (Number.isFinite(Number(t.fertility))?Number(t.fertility).toFixed(2):'—')+'</b></div></div>'+
  heading('年粮产与赋税','')+'<div class="v03-grain-potential v03-explainer"><div class="v03-card-caption">全年总产估计'+''+'</div><strong'+v03Tip('全年总产估计',v22YieldDetail(t))+'>'+v03Amount(t.grainPotential,'石')+'</strong><button class="v03-link-action" data-tab="fiscal">查看实物税与折钱田赋 ›</button></div>'+
  heading('地理档案','')+'<div class="v03-origin v03-explainer"><div class="v03-card-caption">地形与环境</div><h4>'+v03Text(t.terrain||CM[a]?.geography)+'</h4>'+(CM[a]?.geography&&CM[a].geography!==t.terrain?'<p>'+v03Text(CM[a].geography)+'</p>':'')+'<div class="v03-source"><span>资料依据 '+v03Info('资料依据',v03Text(t.source))+'</span></div></div></div></div></section>';
 }
 const rows=v03CountyKeys(a).map(k=>({key:k,...v03LandEntry(k)})),sum=key=>rows.reduce((n,r)=>n+v03Num(r[key]),0),cap=sum('arableCap'),taken=sum('cultivated');
 const n=sum('population'),known=rows.length>0&&rows.every(r=>Number.isFinite(r.growthRate)&&Number.isFinite(r.annualGrowth)),lastKnown=rows.length>0&&rows.every(r=>Number.isFinite(r.lastGrowth));
 const weightedRate=n>0&&known?rows.reduce((s,r)=>s+r.population*r.growthRate,0)/n:null;
 const list=rows.slice().sort((x,y)=>v03Num(y.grainPotential)-v03Num(x.grainPotential));
 return '<section class="v03">'+v03Header('疆','田籍总册 · '+v03Area(a),'统计各郡辖境面积与田赋禀赋',rows.length+' 郡')+
 '<div class="v03-metrics">'+v03Metric('辖境合计',v03Amount(Math.round(sum('areaKm2')),'平方公里'),'')+v03Metric('在籍人口',v03Amount(sum('population'),'人'),'')+v03Metric('已垦田',v03Amount(taken,'亩'),'可垦上限 '+v03Amount(cap,'亩'))+v03Metric('估算总产',v03Amount(Math.round(sum('grainPotential')),'石'),'')+v03Metric('人口年增长率',pct(weightedRate),'')+v03Metric('本年预计新增',known?delta(sum('annualGrowth')):'—','上年实增 '+(lastKnown?delta(sum('lastGrowth')):'—'))+'</div><div class="v03-landchart">'+v03Gauge('区域开垦率',cap?100*taken/cap:0,v22RatioDetail(taken,cap,'亩'))+'</div>'+
 heading('各郡田籍','按理论粮产排序 · 点击郡名查明细')+'<div class="v03-register"><table><thead><tr><th scope="col">郡府</th><th scope="col">人口 / 年增长</th><th scope="col">已垦亩</th><th scope="col">肥力</th><th scope="col">粮产 · 石</th></tr></thead><tbody>'+list.map(r=>'<tr><td><button class="v03-land-link" data-v03-land="'+esc(r.key)+'">'+esc(v03Area(r.key))+'</button><small>'+v03Text(r.terrain)+'</small></td><td>'+v03Fmt(r.population)+'<small>'+pct(r.growthRate)+'</small></td><td>'+v03Fmt(r.cultivated)+'</td><td>'+(Number.isFinite(Number(r.fertility))?Number(r.fertility).toFixed(2):'—')+'</td><td>'+v03Fmt(Math.round(v03Num(r.grainPotential)))+'</td></tr>').join('')+'</tbody></table></div></section>';
}
function v03Commander(x){return typeof x==='string'?BY[x]?.name||x:x?.name||BY[x?.actor]?.name||'—';}
function militaryPanel(a){
 const field=typeof v07FieldDesk==='function'&&ledger.mobileArmies;
 const tools=field?v07FieldDesk(a):'';
 if(field&&a==='帝国'&&v07View.mode==='recruit')return tools;
 const key=field&&a==='帝国'?v07View.army:a;
 const u=ledger.militaryInfo(key);if(!u)return '<div class="v03-empty">本地暂无独立驻军编制。</div>';
 const sc=ledger.scope(a),isMobile=sc==='帝国',name=u.name||(isMobile?'羽林卫':v03Area(a)+'守军');
 const posted=u.hasSettlement!==false,command=u.commanderName||v03Commander(u.commander),paid=posted?(u.paid??u.budgetPaid??(v03Num(u.receivedPay)+v03Num(u.leakage))):undefined,expected=u.expectedPay,actual=posted?u.receivedPay:undefined,budgetRate=posted?(u.budgetRate??u.fundedRate??(v03Num(expected)>0&&paid!==undefined?100*v03Num(paid)/v03Num(expected):undefined)):undefined;
 const alert=!!u.mutiny&&String(u.mutiny)!=='正常'&&String(u.mutiny)!=='无';
 const current=u.location?.name||u.location?.key||u.location||a,pending=u.pending?u.pending.destination||u.pending.to||u.pending.location||u.pending:null;
 return tools+'<section class="v03">'+v03Header('武',name,isMobile?(u.kind==='recruit'?'新募军 · 国库供养':'禁军 · 独立可移动编制'):'地方驻防 · 固定守军编制',isMobile?'机动部队':'驻地守军')+
 '<div class="v03-army-banner"><div class="v03-army-badge">軍</div><div'+v03Tip('实战战斗力',v22CombatDetail(u))+'><span>实战战斗力</span><strong>'+v03Fmt(u.combat)+'</strong></div><span class="v03-chip '+(alert?'warning':'ok')+'">'+(alert?'哗变 / 军纪告急':'在册')+'</span></div>'+
 '<div class="v03-metrics">'+v03Metric('兵员',v03Amount(u.troops,'人'),'')+v03Metric('军马',v03Amount(u.horses,'匹'),'')+v03Metric('操练度',v03Pct(u.training),'')+v03Metric('战争经验',v03Fmt(u.experience),'')+'</div>'+
 heading('军饷督察','区分财库欠拨、军官侵吞、士兵实领')+'<div class="v03-pay">'+(posted?'':'<div class="v03-note">尚未结算 · 预计数据</div>')+v03Gauge('满饷率 · 军事主官',u.fullPayRate,v22FullPayDetail(u))+v03Gauge('财政拨付率',budgetRate,'',Number(budgetRate)<80?'warning':'')+v03Gauge(posted?'实际领饷率':'预计实领率',u.receivedRate,posted?v22ActualPayDetail(u):'',Number(u.receivedRate)<70?'warning':'')+
 '<div class="v03-pay-items"><span'+v03Tip('应发军饷',v22ArmyCostDetail(u))+'>应发军饷 <b>'+v03Amount(expected,'贯')+'</b></span><span>财政实拨 <b>'+v03Amount(paid,'贯')+'</b></span><span>贪污损耗 <b class="'+(v03Num(u.leakage)?'loss':'')+'">'+v03Amount(posted?u.leakage:undefined,'贯')+'</b></span><span>军士实领 <b>'+v03Amount(actual,'贯')+'</b></span><span>财政欠拨 <b class="loss">'+v03Amount(posted?Math.max(0,v03Num(expected)-v03Num(paid)):undefined,'贯')+'</b></span><span>军粮实配率 <b>'+v03Pct(posted?u.grainRate:undefined)+'</b></span></div><div class="v03-resource"><span>预计年需军粮'+'</span><b>'+v03Amount(u.expectedGrain,'石')+'</b></div></div>'+
 (alert?'<div class="v03-alert">⚠ 军队哗变风险或实际哗变：'+v03Text(typeof u.mutiny==='string'?u.mutiny:'实际满饷不足，须优先补给并整肃军纪。')+'</div>':'')+
 heading('统兵与调令','操练不得代替战争经验')+'<div class="v03-policy"><div class="v03-armyline"><span>军事主官 <b>'+esc(command)+'</b></span><span>驻地 <b>'+esc(v03Area(current))+'</b></span></div>'+(u.kind==='recruit'?'<p>新募军按常备模式操练，军饷由国库实付。</p>':'<div class="v03-actions">'+['休整/屯田','常备','操练'].map((n,i)=>'<button data-v03-army="'+i+'" class="'+(Number(u.mode??ledger.books[a]?.army)===i?'on':'')+'" '+(Number(u.mode??ledger.books[a]?.army)===i?'disabled':'')+'>'+n+'</button>').join('')+'</div><p>'+(isMobile?'羽林卫移驻须御批。道路或钱粮不足，调令顺延。':'守军固定驻防。兵部可另募机动军，不抽调本地守军。')+'</p>')+
 (isMobile&&!field?'<div class="v03-control-line"><label>调令目的地 <select data-v03-destination aria-label="羽林卫目的地">'+Object.entries(CM).filter(([k])=>!ledger.realm||ledger.realm(k)==='帝国').map(([k,v])=>'<option value="'+esc(k)+'" '+(k===current?'disabled':'')+'>'+esc(k.split('/')[0]+' · '+v.name)+'</option>').join('')+'</select></label><button data-v03-move class="primary" '+(pending?'disabled':'')+'>呈请移驻</button></div>'+(pending?'<div class="v03-note">待执行或审核中的去向：'+esc(v03Area(pending))+'。可在案牍查看调令。</div><button data-tab="papers">查阅调令案牍 ›</button>':''):'')+'</div></section>'+(typeof r27ArmoryPanel==='function'?r27ArmoryPanel(a,key,u):'');
}
function bindV03Panel(root,a,act){
 if(typeof r27BindEquipment==='function')r27BindEquipment(root,act);
 const each=(q,fn)=>root.querySelectorAll(q).forEach(button=>button.onclick=()=>fn(button));
 const val=q=>root.querySelector(q)?.value;
 const hs=root.querySelector('[data-v03-history]');if(hs)hs.onchange=()=>{const x=ledger.statementAt(a,Number(hs.value));root.querySelector('[data-v03-history-detail]').innerHTML=v03BookPair(x,true);};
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
 if(typeof bindV06Finance==='function')bindV06Finance(root,a,act);
}
