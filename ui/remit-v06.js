/* V0.6: differentiated remittance proposals, evidence-backed fiscal previews,
 * and discretionary aid requests. All mutations go through treasury approval APIs. */
const V06_RES=[['money','钱','贯'],['grain','粮','石']];
const v06FinanceViews=new Map(),v06Drafts=new Map();
function v06FinanceView(a){return v06FinanceViews.get(a)||'overview';}
function v06Pct(v){return v!==null&&v!==undefined&&Number.isFinite(Number(v))?String(Math.round(Number(v)*10000)/100)+'%':'—';}
function v06PctNumber(v){return Number.isFinite(Number(v))?Math.round(Number(v)*10000)/100:0;}
function v06TextAmount(v,unit){return v!==null&&v!==undefined&&Number.isFinite(Number(v))?fmt(Number(v))+' '+unit:'—';}
function v06FiscalNav(a,view=v06FinanceView(a)){
 return '<nav class="v06-finance-nav" aria-label="钱粮管理">'+[['overview','收支总账'],['remittance','征解方案'],['aid','请拨钱粮']].map(([k,n])=>'<button data-v06-finance-view="'+k+'" aria-pressed="'+(k===view)+'" class="'+(k===view?'on':'')+'">'+n+'</button>').join('')+'</nav>';
}
function v06ActiveRemit(a){return (ledger.requests||[]).filter(r=>r.kind==='remit'&&r.area===a&&['待审核','待资金','待生效','执行中'].includes(r.status)).sort((x,y)=>Number(y.id)-Number(x.id))[0]||null;}
function v06Parent(a){return typeof ledger.parent==='function'?ledger.parent(a):a==='帝国'?null:ledger.scope(a)==='郡'?ledger.prov(a):'帝国';}
function v06PendingChild(f,x){
 const p=(f.childRates||[]).find?.(r=>r.area===x.area)||{};
 return x.pendingRate||x.pending||p.pendingRate||p.pending||p.approvedRate||null;
}
function v06ChildHasPending(f,plan){return plan.children.some(x=>v06PendingChild(f,x));}
function v06Outward(a,f){
 if(a==='帝国')return '';
 const p=v06Parent(a),rate=f.rate||f.outboundRate||{},pending=f.pendingRate;
 if(!p)return '<div class="v06-status-box"><b>独立政权</b><p>本府不受原上级征解；无须向其申报钱粮。</p></div>';
 const inReview=(ledger.requests||[]).find(r=>r.kind==='remit'&&r.area===p&&r.status==='待审核'&&(r.data?.rates||[]).some(x=>x.area===a));
 const row=inReview?.data.rates.find(x=>x.area===a);
 return '<div class="v06-status-box"><div class="v06-out-title"><b>本府上解 · '+esc(nameOf(p))+'</b><span class="v03-chip">当前有效</span></div><div class="v06-out-rates">'+V06_RES.map(([k,label])=>'<div><span>'+label+'解比例</span><strong>'+v06Pct(rate[k])+'</strong></div>').join('')+'</div><p>仅按本府真实可解正盈余征解；保留本级必要支出及安全储备。下属不得直接修改上级核定的比例。</p>'+
 (pending?'<div class="v06-notice">已获核准、下一财政年度生效：钱 '+v06Pct(pending.money)+'，粮 '+v06Pct(pending.grain)+'。</div>':'')+
 (row?'<div class="v06-notice">上级拟案待核准：钱 '+v06Pct(row.money)+'，粮 '+v06Pct(row.grain)+'。<button data-v06-case-jump="'+inReview.id+'">查案牍 ›</button></div>':'')+'</div>';
}
function v06Signature(plan){return String(plan.year)+':'+plan.children.map(x=>x.area+'='+x.current.money+'/'+x.current.grain).join(';');}
function v06Draft(a,plan){
 const sig=v06Signature(plan),old=v06Drafts.get(a);
 if(old&&old.sig===sig)return old;
 const draft={sig,rates:plan.children.map(x=>({area:x.area,money:x.proposed.money,grain:x.proposed.grain}))};
 v06Drafts.set(a,draft);return draft;
}
function v06ValidateRates(plan,rows,allowSame=false){
 if(!Array.isArray(rows)||rows.length!==plan.children.length||!rows.length)return {ok:false,message:'方案须覆盖全部实辖下级'};
 const seen=new Set();let changed=false;
 for(const row of rows){
  const x=plan.children.find(c=>c.area===row.area);
  if(!x||seen.has(row.area))return {ok:false,message:'包含重复或非实辖地区'};
  seen.add(row.area);
  for(const [k,label] of V06_RES){
   const n=row[k],old=x.current[k];
   if(!Number.isFinite(n)||n<0||n>.8+1e-9||Math.abs(n*100-Math.round(n*100))>1e-7)return {ok:false,message:nameOf(row.area)+' '+label+'解比例须为0至80%的整数百分比'};
   if(Math.abs(n-old)>.15+1e-9)return {ok:false,message:nameOf(row.area)+' '+label+'解比例变动每次不得超过15个百分点'};
   if(Math.abs(n-old)>1e-9)changed=true;
  }
 }
 if(!changed&&!allowSame)return {ok:false,message:'拟案比例均与当前有效比例相同，无须提交'};
 return {ok:true,changed};
}
function v06Authority(parent){
 if(parent==='帝国')return {proposer:'户部尚书',review:'皇帝',actor:A.court.find(x=>x.office==='户部尚书')?.actor};
 if(ledger.scope(parent)==='州')return {proposer:'州牧',review:ledger.realm(parent)==='帝国'?'户部、中书令':'州牧（自治）',actor:A.provinces[parent]?.州牧?.actor};
 return {proposer:'—',review:'—',actor:null};
}
function v06ResourceCards(resources,preview){
 return '<div class="v06-resource-grid">'+V06_RES.map(([k,label,unit])=>{
  const x=resources[k]||{},p=preview?.resources?.[k]||x,short=p.unfunded;
  const core=[['本级预计支出',x.ownExpense],['安全储备',x.reserve],['下级可解盈余',x.eligibleTotal]],rows=[['期初可用',x.opening],['本级自有收入',x.ownIncome],['欠付待补',x.arrears],['下级必要补助',x.childNeed],...(Number.isFinite(x.upperContribution)?[['预计上解额',x.upperContribution]]:[]),...(Number.isFinite(x.upperProvision)?[['上解所需盈余',x.upperProvision]]:[])];
  return '<article class="v06-resource"><div class="v06-resource-top"><span>'+label+'库 · 年度测算</span><b>'+unit+'</b></div><div class="v06-resource-kpi"><span>净需求 / 需征解</span><strong>'+v06TextAmount(x.required,unit)+'</strong></div><div class="v06-resource-lines">'+core.map(([n,v])=>'<div><span>'+n+'</span><b>'+v06TextAmount(v,unit)+'</b></div>').join('')+'</div><details class="v06-resource-details"><summary>展开测算依据</summary><div class="v06-resource-lines">'+rows.map(([n,v])=>'<div><span>'+n+'</span><b>'+v06TextAmount(v,unit)+'</b></div>').join('')+'</div></details><div class="v06-receipts"><div><span>按现行比例预计实解</span><b>'+v06TextAmount(x.expectedCurrent,unit)+'</b></div><div><span>按算法推荐预计实解</span><b>'+v06TextAmount(x.expectedProposed,unit)+'</b></div><div class="draft"><span>拟案预计实解</span><b data-v06-total="'+k+'">'+v06TextAmount(p.expectedProposed,unit)+'</b></div><div class="short"><span>拟案仍有缺口</span><b data-v06-short="'+k+'" class="'+(short>0?'loss':'gain')+'">'+v06TextAmount(short,unit)+'</b></div></div></article>';
 }).join('')+'</div>';
}
function v06RateCell(x,k,unit,draft,approved,disabled){
 const old=x.current[k],proposal=x.proposed[k],manual=draft[k],min=Math.max(0,v06PctNumber(old)-15),max=Math.min(80,v06PctNumber(old)+15);
 return '<div class="v06-rate-cell"><div class="v06-rate-line"><span>现行 <b>'+v06Pct(old)+'</b></span><span>→ 建议 <b>'+v06Pct(proposal)+'</b></span></div><div class="v06-rate-line"><label>拟案 <input type="number" min="'+min+'" max="'+max+'" step="1" data-v06-rate-area="'+esc(x.area)+'" data-v06-rate-resource="'+k+'" aria-label="'+esc(nameOf(x.area)+' '+(k==='money'?'钱':'粮')+'解比例')+'" value="'+v06PctNumber(manual)+'" '+(disabled?'disabled':'')+'> %</label></div><div class="v06-rate-line v06-row-flow"><span>可解盈余 '+v06TextAmount(x.surplus[k],unit)+'</span><span>预计实解 <b data-v06-flow-area="'+esc(x.area)+'" data-v06-flow-resource="'+k+'">'+v06TextAmount(Math.floor(x.surplus[k]*manual+1e-9),unit)+'</b></span></div>'+(approved?'<small class="v06-pending-rate">已批 · '+v06Pct(approved[k])+'</small>':'')+'</div>';
}
function v06RemittancePanel(a,f){
 const outward=v06Outward(a,f);
 if(ledger.scope(a)==='郡')return '<section class="v06-remit">'+heading('征解方案','郡府查询现行及已核准上解比例')+outward+'</section>';
 if(typeof ledger.remittancePlan!=='function')return '<section class="v06-remit">'+outward+'<div class="v03-empty">财政测算尚不可用。</div></section>';
 const plan=ledger.remittancePlan(a),auth=v06Authority(a),active=v06ActiveRemit(a);
 if(!plan||!Array.isArray(plan.children)||!plan.children.length)return '<section class="v06-remit">'+outward+'<div class="v03-empty">本政权无可征解的直属辖地。</div></section>';
 const approved=v06ChildHasPending(f,plan),disabled=!!active||approved||!!plan.busy||!auth.actor;
 const draft=v06Draft(a,plan),valid=v06ValidateRates(plan,draft.rates,true);
 const preview=valid.ok?(ledger.remittancePlan(a,draft.rates)||plan):plan;
 const pending=active?'<div class="v06-notice">已提交上解批案 #'+active.id+' · '+esc(active.status)+'。本年度现行比例不变。<button data-v06-case-jump="'+active.id+'">查阅审批 ›</button></div>':approved?'<div class="v06-notice">本批案已获核准，下一财政年度生效。本年度不可重复呈案。</div>':'';
 const actionBar='<div class="v06-form-foot"><div><b data-v06-draft-change>'+draft.rates.filter(r=>{const x=plan.children.find(c=>c.area===r.area);return Math.abs(r.money-x.current.money)>1e-9||Math.abs(r.grain-x.current.grain)>1e-9;}).length+' 地拟调整</b><small data-v06-draft-error></small></div><button class="primary" data-v06-submit-rates '+(disabled||!v06ValidateRates(plan,draft.rates).ok?'disabled':'')+'>呈'+esc(auth.review)+'核准 ›</button></div>';
 const rows=plan.children.map(x=>'<tr data-v06-plan-row="'+esc(x.area)+'"><td><button class="v06-area-link" data-v06-area="'+esc(x.area)+'">'+esc(x.name||nameOf(x.area))+'</button><small>可解盈余测算</small></td>'+V06_RES.map(([k,,u])=>'<td>'+v06RateCell(x,k,u,draft.rates.find(r=>r.area===x.area),v06PendingChild(f,x),disabled)+'</td>').join('')+'</tr>').join('');
 return '<section class="v06-remit">'+outward+'<div class="v06-hero"><div class="v06-stamp" aria-hidden="true">賦</div><div><h3>征解方案</h3><p>第 '+plan.year+' 年 · '+esc(auth.proposer)+'据收支测算拟案，报'+esc(auth.review)+'审批。</p></div><div class="v06-hero-tools"><span>'+plan.children.length+' 直属辖地</span><button data-v06-jump-plan>逐地拟案 ↓</button></div></div>'+
 '<div class="v06-explain"><b>以收支平衡为依据，不作统一比例强征</b><p>净需求纳入本级收支、欠付、安全储备及下级必要补助。各地只按可解正盈余上解，不侵占正常支出、库存安全底线。比例区间 0–80%的整数百分比，每批每地最多调整 15 个百分点；财政缺口如仍存在，应请拨或压减支出。</p></div>'+pending+actionBar+v06ResourceCards(plan.resources,preview)+
 '<div class="v06-plan-title" id="v06PlanTitle"><div><h4>分地征解 · 钱粮分别核定</h4><small>现行比例 → 算法建议 → 手工拟案，可随时查本地收支。</small></div><div><button data-v06-use-recommended '+(disabled?'disabled':'')+'>采用建议</button><button data-v06-use-current '+(disabled?'disabled':'')+'>恢复现行</button></div></div>'+
 '<div class="v06-plan-scroll"><table aria-label="逐地上解方案"><thead><tr><th scope="col">直属辖区</th><th scope="col">钱解 · 贯</th><th scope="col">粮解 · 石</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
 '<p class="v06-rule-caption">审批不是直接改税；案牍到案后审理，生效以新财政年为准。推荐与试算不移动钱粮。</p></section>';
}
function v06AidActor(a){return typeof ledger.proposalActor==='function'?(ledger.proposalActor('aid',a,{})||null):ledger.scope(a)==='州'?A.provinces[a]?.州牧?.actor:A.commanderies?.[a]?.actor;}
function v06AidPath(a){const p=v06Parent(a);if(!p)return '';const realm=ledger.realm(a);return ledger.scope(a)==='州'?'户部':realm==='帝国'?'州牧 → 户部':'州牧（自治）';}
function v06AidRows(a){
 return (ledger.requests||[]).filter(r=>r.kind==='aid'&&(r.area===a||a==='帝国'&&ledger.realm(r.area)==='帝国'||ledger.scope(a)==='州'&&ledger.realm(r.area)===ledger.realm(a)&&ledger.parent(r.area)===a)).sort((x,y)=>y.id-x.id);
}
function v06AidPreviewMarkup(a,resource,amount,category='relief'){
 if(typeof ledger.aidPreview!=='function')return '<p>呈案后按实际库存、政权管辖及安全储备核拨。</p>';
 if(!Number.isSafeInteger(amount)||amount<=0)return '<div class="v06-notice">请输入正整数请拨数量，方可测算可拨额。</div>';
 const p=ledger.aidPreview(a,resource,amount),unit=resource==='money'?'贯':'石';
 const path=ledger.aidChain?.(a,resource,amount,category);
 return (path?'<p class="v06-notice">本案送审　'+esc(path.join(' → '))+'</p>':'')+'<div class="v06-aid-preview"><div><span>实际拨付来源</span><b>'+esc(p.source?nameOf(p.source):'无合法来源')+'</b></div><div><span>来源需保留储备</span><b>'+v06TextAmount(p.reserve,unit)+'</b></div><div><span>目前可拨上限</span><b class="'+(p.available<amount?'loss':'gain')+'">'+v06TextAmount(p.available,unit)+'</b></div>'+(resource==='grain'?'<div><span>收粮方剩余仓容</span><b>'+v06TextAmount(p.capacityRoom,unit)+'</b></div>':'')+'<p class="v06-aid-path">实拨路径：'+(p.path||[]).map(x=>esc(nameOf(x))).join(' → ')+'；'+esc(p.reason||'待核准')+'。'+(p.canPay?'当下测算可供实拨，仍须完成审批。':'可先呈案；实际资金不足时批准后仍须等待。')+'</p></div>';
}
function v06AidPanel(a,f){
 const rows=v06AidRows(a),path=v06AidPath(a),actor=v06AidActor(a),form=path&&actor?'<div class="v06-aid-form"><div><h4>自主呈请拨款 / 拨粮</h4><p>上解后如仍有军饷、赈济、营造或其他确需，可由本府主官主动呈案，按实际库藏审批；批准不等同于已拨付。</p></div><div class="v06-aid-fields"><label class="purpose">款项类别<select data-v09-category><option value="relief">补缺与赈济</option><option value="works">工程专项</option><option value="military">军饷与军粮</option></select></label><label>资源<select data-v06-aid-resource aria-label="请拨资源"><option value="money">钱 · 贯</option><option value="grain">粮 · 石</option></select></label><label>金额 / 数量<input data-v06-aid-amount type="number" min="1" step="1" value="10000" aria-label="请拨数量"></label><label class="purpose">具体用途<input data-v06-aid-purpose type="text" maxlength="100" placeholder="例：修渠补款、赈济、支付军饷" aria-label="请拨用途"></label></div><div data-v06-aid-preview>'+v06AidPreviewMarkup(a,'money',10000)+'</div><div class="v06-form-foot"><div><b>'+(ledger.aidChain?'补缺与赈济无需御批':'补缺常规路径 · '+esc(path))+'</b><small>本府主官具名，按类别与数额送审，详见上方本案送审路径。</small></div><button class="primary" data-v06-aid-submit>呈请拨付 ›</button></div></div>':'<div class="v06-status-box"><b>'+ (a==='帝国'?'朝廷为最终核拨机关':'本政权无上级拨付机关')+'</b><p>'+ (a==='帝国'?'使用案牍六部审批栏办理各州郡请拨案；此处查看申请及实付记录。':'独立政权无权向原上级请拨，仅能依本府库藏运行。')+'</p></div>';
 const list=rows.length?'<div class="v06-aid-list">'+rows.slice(0,30).map(r=>'<article><div><button class="v06-area-link" data-v06-case-jump="'+r.id+'">#'+r.id+' '+esc(nameOf(r.area))+' · '+(r.data.resource==='money'?'请拨钱':'请拨粮')+' ›</button><span class="v03-chip '+(['待审核','待资金'].includes(r.status)?'warning':'ok')+'">'+esc(r.status)+'</span></div><p>申报 '+v06TextAmount(r.data.amount,r.data.resource==='money'?'贯':'石')+' · '+esc(r.data.purpose||'用途未载')+'</p><p>'+esc(r.message||'尚未拨付，待办')+'</p></article>').join('')+'</div>':'<div class="v03-empty">暂无主动请拨案。</div>';
 return '<section class="v06-aid">'+(typeof reliefCard==='function'&&ledger.scope(a)==='州'?reliefCard(a):'')+form+heading('自主请拨记录','申请、审批与实际拨付状态')+list+heading('财政缺口请拨','原有缺口申报按实际库藏办理')+v03GrantCards(a,f.grants)+'</section>';
}
function v06RequestTitle(r){
 if(r.kind==='remit')return nameOf(r.area)+' · 上解比例奏案';
 if(r.kind==='aid')return nameOf(r.area)+' · '+({works:'工程专项',military:'军需',relief:'补缺赈济'}[r.data.category]||'补缺赈济')+' · 请拨'+(r.data?.resource==='money'?'钱':'粮')+' '+fmt(r.data?.amount||0)+(r.data?.resource==='money'?' 贯':' 石');
 return null;
}
function v06CaseSummary(r){
 if(r.kind==='aid')return '<div class="v06-case-summary"><b>请拨用途</b><p>'+esc(r.data?.purpose||'—')+'</p><p>金额：'+v06TextAmount(r.data?.amount,r.data?.resource==='money'?'贯':'石')+'；以实际库藏及财政储备为准，不因呈案自动拨付。</p>'+(r.paid?'<p>已实际拨付 '+v06TextAmount(r.paid,r.data?.resource==='money'?'贯':'石')+' · 逐级过账 '+(r.paymentPath||[]).map(x=>esc(nameOf(x))).join(' → ')+'</p>':['待审核','待资金'].includes(r.status)?v06AidPreviewMarkup(r.area,r.data.resource,r.data.amount):'')+'</div>';
 if(r.kind!=='remit')return '';
 const p=r.data?.plan,rows=r.data?.rates||[],children=p?.children||[];
 return '<div class="v06-case-summary"><b>逐地上解拟案 · '+rows.length+' 辖地</b><div class="v06-case-rec">'+V06_RES.map(([k,label,u])=>'<span>'+label+'预计实解 <b>'+v06TextAmount(p?.resources?.[k]?.expectedProposed,u)+'</b> · 未满足 '+v06TextAmount(p?.resources?.[k]?.unfunded,u)+'</span>').join('')+'</div><details><summary>展开全部拟定比例（逐地核准）</summary><table><thead><tr><th>辖地</th><th>钱解</th><th>粮解</th></tr></thead><tbody>'+rows.map(x=>{const c=children.find(y=>y.area===x.area);return '<tr><td>'+esc(nameOf(x.area))+'</td><td>'+(c?v06Pct(c.current.money)+' → ':'')+v06Pct(x.money)+'</td><td>'+(c?v06Pct(c.current.grain)+' → ':'')+v06Pct(x.grain)+'</td></tr>';}).join('')+'</tbody></table></details><p>核准后于下一财政年生效；本年仍按已批准现行比例执行。</p></div>';
}
function v06CaseJump(id,a){
 const r=(ledger.requests||[]).find(x=>Number(x.id)===Number(id));if(!r)return;
 const stage=r.chain?.[r.step],active=['待审核','待资金','待生效','执行中'].includes(r.status);
 let target,group;
 if(!active){target=a;group='history';}else if(r.status!=='待审核'){target=a;group='progress';}else if(stage==='皇帝'||['吏部','户部','礼部','兵部','刑部','工部','中书令','尚书令'].includes(stage)){target='帝国';group=stage==='皇帝'?'emperor':'ministries';}else{target=stage==='州牧'?ledger.prov(r.area):r.area;group='local';}
 v05ResetDesk(target,group);v05DeskState(target).query='#'+id;
 if(target==='帝国')showEmpire('papers');else if(CM[target])showCommandery(target,'papers');else showProvince(target,'papers');
}
function v06UpdatePreview(root,a,plan,state){
 const draft=state.rates,v=v06ValidateRates(plan,draft,true),sub=v06ValidateRates(plan,draft);
 const error=root.querySelector('[data-v06-draft-error]'),button=root.querySelector('[data-v06-submit-rates]');
 if(error)error.textContent=v.ok?(sub.ok?'拟案尚未提交':sub.message):v.message;
 if(button)button.disabled=!sub.ok||!!plan.busy||!!v06ActiveRemit(a)||v06ChildHasPending(ledger.fiscal(a),plan)||!v06Authority(a).actor;
 if(!v.ok)return;
 const p=ledger.remittancePlan(a,draft)||plan;if(p.valid===false){if(error)error.textContent='拟案未通过财政规则校验';if(button)button.disabled=true;return;}
 for(const [k,,u] of V06_RES){const x=p.resources?.[k]||{},t=root.querySelector('[data-v06-total="'+k+'"]'),sh=root.querySelector('[data-v06-short="'+k+'"]');if(t)t.textContent=v06TextAmount(x.expectedProposed,u);if(sh){sh.textContent=v06TextAmount(x.unfunded,u);sh.className=x.unfunded>0?'loss':'gain';}}
 for(const x of p.children||[])for(const [k,,u] of V06_RES){const e=[...root.querySelectorAll('[data-v06-flow-area]')].find(n=>n.dataset.v06FlowArea===x.area&&n.dataset.v06FlowResource===k);if(e)e.textContent=v06TextAmount(x.expectedProposed?.[k],u);}
 const changed=draft.filter(r=>{const x=plan.children.find(c=>c.area===r.area);return x&&(r.money!==x.current.money||r.grain!==x.current.grain);}).length,e=root.querySelector('[data-v06-draft-change]');if(e)e.textContent=changed+' 地拟调整';
}
function bindV06Finance(root,a,act){
 if(!root.querySelector('.v06-finance-nav'))return;
 const each=(q,fn)=>root.querySelectorAll(q).forEach(b=>b.onclick=()=>fn(b));
 each('[data-v06-finance-view]',b=>{v06FinanceViews.set(a,b.dataset.v06FinanceView);govNotice='';renderGov(a,'fiscal');});
 each('[data-v06-case-jump]',b=>v06CaseJump(Number(b.dataset.v06CaseJump),a));
 each('[data-v06-jump-plan]',()=>root.querySelector('#v06PlanTitle')?.scrollIntoView({block:'start',behavior:'smooth'}));
 each('[data-v06-area]',b=>{const k=b.dataset.v06Area;v06FinanceViews.set(k,'overview');CM[k]?showCommandery(k,'fiscal'):showProvince(k,'fiscal');});
 const radio=root.querySelector('[data-v06-aid-submit]'),resInput=root.querySelector('[data-v06-aid-resource]'),amountInput=root.querySelector('[data-v06-aid-amount]'),aidPreviewBox=root.querySelector('[data-v06-aid-preview]');
 const category=root.querySelector('[data-v09-category]');
 if(radio&&resInput&&amountInput&&aidPreviewBox){const preview=()=>{aidPreviewBox.innerHTML=v06AidPreviewMarkup(a,resInput.value,Number(amountInput.value),category?.value);};if(category)category.onchange=preview;resInput.onchange=amountInput.oninput=preview;}
 if(radio)radio.onclick=()=>act(()=>{
  const resource=root.querySelector('[data-v06-aid-resource]')?.value,amount=Number(root.querySelector('[data-v06-aid-amount]')?.value),purpose=(root.querySelector('[data-v06-aid-purpose]')?.value||'').trim();
  if(!['money','grain'].includes(resource)||!Number.isSafeInteger(amount)||amount<=0||!purpose||purpose.length>100)return {ok:false,message:'请填写正整数请拨数量及明确用途（1–100字）'};
  return ledger.requestAid(a,resource,amount,purpose,v06AidActor(a),category?.value||'relief');
 });
 const inputs=[...root.querySelectorAll('[data-v06-rate-area]')];
 if(!inputs.length)return;
 const plan=ledger.remittancePlan(a),state=v06Draft(a,plan);
 const read=()=>{state.rates=plan.children.map(x=>{const r={area:x.area};for(const [k] of V06_RES){const f=inputs.find(e=>e.dataset.v06RateArea===x.area&&e.dataset.v06RateResource===k);r[k]=f&&f.value.trim()!==''?Number(f.value)/100:NaN;}return r;});return state.rates;};
 inputs.forEach(e=>{e.oninput=()=>{read();v06UpdatePreview(root,a,plan,state);};});
 function preset(use){for(const i of inputs){const x=plan.children.find(c=>c.area===i.dataset.v06RateArea);i.value=v06PctNumber(x[use][i.dataset.v06RateResource]);}read();v06UpdatePreview(root,a,plan,state);}
 each('[data-v06-use-recommended]',()=>preset('proposed'));
 each('[data-v06-use-current]',()=>preset('current'));
 each('[data-v06-submit-rates]',()=>act(()=>{const rows=read(),v=v06ValidateRates(plan,rows);if(!v.ok)return v;return ledger.requestRemit(a,rows,v06Authority(a).actor);}));
 // Render the initial proposal from the authoritative pure preview; no actual levy changes here.
 if(inputs.some(i=>!i.disabled))v06UpdatePreview(root,a,plan,state);
}
