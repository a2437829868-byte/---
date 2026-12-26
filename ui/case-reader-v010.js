/* V0.10 · 具名案卷阅读器。只展示案卷原文、已记载的呈请参数和履历，不推测官员动机。 */
const R10_CASE_READER=(()=>{
 const labels={appointment:'人事任命',impeachment:'监察弹劾',tax:'调整赋税',taxCap:'全国税负上限',build:'营造工程',aid:'请拨钱粮',remit:'分辖上解',move:'军队移驻',recruit:'招募新军',grain:'官粮调拨',rite:'礼制教化',grant:'缺口请拨',memo:'奏议'};
 const tax=['轻徭','常赋','加征'],categories={relief:'补缺与赈济',works:'工程专项',military:'军需'};
 const memoStatus={new:'未阅',dismissed:'已阅归档',converted:'已转正式呈请',expired:'已过期'};
 const clean=(v,f='未记载')=>v===null||v===undefined||String(v).trim()===''||/^(null|undefined|NaN)$/i.test(String(v).trim())?f:String(v);
 const h=v=>clean(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=v=>typeof v==='number'&&Number.isFinite(v);
 const amt=(v,u='')=>number(v)?v.toLocaleString('zh-CN',{maximumFractionDigits:2})+(u?' '+u:''):'未记载';
 const pct=v=>number(v)?amt(v*100)+'%':'未记载';
 const area=a=>{if(!a)return '未记载';return clean(typeof nameOf==='function'?nameOf(a):a,clean(a));};
 const person=id=>id?clean(typeof BY!=='undefined'?BY[id]?.name:null,clean(id)):'未记载';
 const building=id=>id?clean(typeof BUILDING_BY!=='undefined'?BUILDING_BY[id]?.name:null,clean(id)):'未记载';
 const unit=d=>d.unit&&d.unit!=='帝国'?'新募第'+clean(String(d.unit).split('·募').at(-1))+'军':'羽林卫';
 const resUnit=r=>r==='money'?'贯':r==='grain'?'石':'';
 const resName=r=>r==='money'?'钱款':r==='grain'?'粮食':'钱粮';
 const office=(id,f)=>clean(f,typeof BY!=='undefined'?clean(BY[id]?.office,'职官未记载'):'职官未记载');
 const ledgerNow=()=>typeof ledger==='undefined'?null:ledger;
 const time=t=>Number.isSafeInteger(t)&&t>=0?'第 '+(Math.floor(t/4)+1)+' 年 · '+['春','夏','秋','冬'][t%4]+'季':'未记载';
 const filed=r=>time(r.submittedTick??r.tick??(number(r.year)&&number(r.quarter)?(r.year-1)*4+r.quarter-1:undefined));
 const typeOf=(r,type)=>type||r?.caseType||(r?.detail&&!r?.kind?'memo':r?.parent&&r?.resource&&!r?.kind?'grant':'request');
 function title(r,type){
  if(!r)return '案卷信息缺失';
  type=typeOf(r,type);
  const d=r.data||{},a=area(r.area);
  if(type==='memo')return clean(r.detail,a+' · 奏议');
  if(type==='grant')return a+' · 财政缺口请拨'+resName(r.resource);
  switch(r.kind){
   case 'impeachment':return a+' · 弹劾'+person(d.expected)+'（'+clean(d.role,'官员')+'）';
   case 'appointment':return a+' · 荐任'+person(d.candidate)+'为'+clean(d.role,'官员');
   case 'tax':return a+' · 调整赋税为'+clean(tax[d.value],'待查税率');
   case 'taxCap':return '全国税负上限 · '+clean(tax[d.value],'待查税率');
   case 'build':return a+' · 营造'+building(d.building);
   case 'aid':return a+' · '+clean(categories[d.category],'请拨')+' · '+resName(d.resource)+' '+amt(d.amount,resUnit(d.resource));
   case 'remit':return a+' · 分辖上解比例奏案';
   case 'move':return unit(d)+' · 移驻'+area(d.destination);
   case 'recruit':return area(d.area||r.area)+' · 招募新军 '+amt(d.troops,'人');
   case 'grain':return a+' · 调粮至'+area(d.to)+' '+amt(d.amount,'石');
   case 'rite':return a+' · 礼制教化';
   default:return a+' · '+clean(labels[r.kind]||r.kind,'未分类案牍');
  }
 }
 function aiRecord(r){
  const l=ledgerNow();if(!l||typeof l.aiHistory!=='function'||r?.id===undefined)return null;
  return l.aiHistory().find(x=>String(x.requestId)===String(r.id)&&x.kind===r.kind&&x.actor===r.actor&&x.ok===true&&!x.advisory)||null;
 }
 function reason(r,type,record){
  if(type==='memo')return {label:'官员奏议原文',text:clean(r.reason,'此奏议未保存根由。')};
  if(type==='grant')return {label:'账目触发条件',text:'此案由财政缺口自动汇总生成：'+area(r.area)+'呈请上级'+area(r.parent)+'拨付'+resName(r.resource)+' '+amt(r.amount,resUnit(r.resource))+'。金额来自已记载的缺款或欠粮，不代表已经获得拨付。'};
  const d=r.data||{},stored=(typeof r.filingReason==='string'?r.filingReason:'')||r.reason||r.proposalReason||r.aiReason||r.submissionReason||d.reason;
  if(stored)return {label:'呈报时记载的根由',text:clean(stored)};
  if(record?.reason)return {label:'官员呈报时的决策理由',text:clean(record.reason)};
  if(d.purpose)return {label:'申请人填写的用途',text:clean(d.purpose)};
  const facts={
   appointment:'具名申请任命'+person(d.candidate)+'为'+area(r.area)+clean(d.role,'官员')+'。案卷只保存了推荐人选与职位，并未保存推荐者的具体用人理由。',
   tax:'申请将'+area(r.area)+'赋税调整为'+clean(tax[d.value],'待查税率')+'。未记录提出调整的具体缘由。',
   taxCap:'申请将全国税负上限定为'+clean(tax[d.value],'待查税率')+'。未记录提出调整的具体缘由。',
   build:'申请在'+area(r.area)+'营造'+building(d.building)+'。未记录发起人选择该工程的具体原因。',
   remit:'申请调整直接辖区的钱粮上解率，逐地比例及当时财政测算已保存在奏案内。未记录发起人的额外文字陈述。',
   move:'申请将'+unit(d)+'移驻'+area(d.destination)+'。未记录具体调动原因。',
   recruit:'申请在'+area(d.area||r.area)+'招募'+amt(d.troops,'人')+'。未记录具体募军原因。',
   grain:'申请由'+area(r.area)+'向'+area(d.to)+'调粮'+amt(d.amount,'石')+'。未记录具体调粮原因。',
   rite:'申请在'+area(r.area)+'实施礼制教化。未记录发起人的额外文字陈述。'
  };
  return {label:'据已保存的案情整理（非奏疏原文）',text:facts[r.kind]||'此案未保存具体根由。下方仅列已记录的申请内容，不能据此推断发起人动机。'};
 }
 function plainSummary(r,type,why,rec){
  const d=r.data||{},a=area(r.area),sender=type==='grant'?(typeof courtAreaPlaceV024==='function'?courtAreaPlaceV024(a,ledgerNow()?.scope?.(r.area)):a+'官署'):person(r.actor),u=resUnit(d.resource);
  if(type==='memo')return sender+'上呈这份意见，尚不是正式政令。以下保留具名建议与原始理由，供有权官员判断。';
  if(type==='grant')return a+'报告财政缺口，拟由'+area(r.parent)+'拨付'+resName(r.resource)+' '+amt(r.amount,resUnit(r.resource))+'，尚未实拨 '+amt(Math.max(0,(r.amount||0)-(r.paid||0)),resUnit(r.resource))+'。';
  if(r.kind==='impeachment')return sender+'呈请弹劾'+person(d.expected)+'，涉及'+a+clean(d.role,'官员')+'；由法定机关审核，不直接罢免。';
  if(r.kind==='appointment'){
   const score=String(why.text||'').match(/现任匹配[ ]*([\d.]+)[，, ]+候选[ ]*([\d.]+)/);
   return sender+'呈请任命'+person(d.candidate)+'为'+a+clean(d.role,'官员')+'。'+(score?'按呈报时的岗位匹配评估，现任为 '+score[1]+' 分，拟任者为 '+score[2]+' 分，较现任'+(Number(score[2])>=Number(score[1])?'高 ':'低 ')+Math.abs(Number(score[2])-Number(score[1])).toFixed(1)+' 分。原记录其余行政、廉洁、野心与忠诚数值属于荐举者。':'用人依据见下方已保存的根由。')+' 此案须依原审批链核准，方可变更任职。';
  }
  if(r.kind==='tax')return sender+'申请将'+a+'税制调整为'+clean(tax[d.value],'待查税率')+'。批准后次年实施，影响财政收入和民心，具体理由见呈报原文。';
  if(r.kind==='taxCap')return sender+'拟将朝廷辖区的全国税负上限设为'+clean(tax[d.value],'待查税率')+'，需依案审议。';
  if(r.kind==='build')return sender+'请求在'+a+'营造'+building(d.building)+'，呈案造价 '+amt(r.quote?.cost,'贯')+'，经审批后方可按季施工。';
  if(r.kind==='aid')return sender+'以'+clean(d.purpose,'未记载具体用途')+'为用途，请拨'+resName(d.resource)+' '+amt(d.amount,u)+'，实际入库须核准且库藏及运输条件满足。';
  if(r.kind==='remit')return sender+'提出调整'+(Array.isArray(d.rates)?d.rates.length:'若干')+'个直属辖区的钱粮上解比例；下级留用与上级财政之间的具体测算见下方。';
  if(r.kind==='move')return sender+'申请将'+unit(d)+'调往'+area(d.destination)+'，须依现有军令审批和实际路线执行。';
  if(r.kind==='recruit')return sender+'申请在'+area(d.area||r.area)+'招募'+amt(d.troops,'人')+'新军，募兵钱粮与执行条件列于下方。';
  if(r.kind==='grain')return sender+'申请将'+a+'官粮 '+amt(d.amount,'石')+'拨至'+area(d.to)+'；审签与实际过账分开。';
  if(r.kind==='rite')return sender+'提出在'+a+'实施礼制教化；实际生效须经过原有审批。';
  return sender+'向有权机关呈递此案。详细申请参数和原已记载的理由如下。';
 }
 const item=([k,v])=>'<div class="r10-reader-fact"><dt>'+h(k)+'</dt><dd>'+h(v)+'</dd></div>';
 const facts=rows=>'<dl class="r10-reader-facts">'+rows.map(item).join('')+'</dl>';
 const block=(heading,body)=>'<section class="r10-reader-block"><h3>'+h(heading)+'</h3>'+body+'</section>';
 function currentTax(a){
  const l=ledgerNow();
  if(!l||typeof roleAccess==='undefined'||typeof roleAccess.canRead!=='function'||!roleAccess.canRead(a,'fiscal'))return null;
  return l.books?.[a]?.tax;
 }
 function describe(r,type){
  const l=ledgerNow(),d=r.data||{},u=resUnit(d.resource),a=area(r.area);
  if(type==='memo'){
   const p=r.suggest;
   return facts([['原奏议',r.detail],['建议事项',p?title({kind:p.kind,area:p.area,data:p.data}):'无具名可转呈事项'],['关联正式案号',r.requestId!=null?'#'+r.requestId:'尚无']])+'<p class="r10-reader-note">奏议是建议，不等同于政令、审批或实付。只有转成正式呈请后才进入对应权限和审批链。</p>';
  }
  if(type==='grant')return facts([['申请辖区',a],['拨款上级',area(r.parent)],['请拨总额',amt(r.amount,resUnit(r.resource))],['累计实拨',amt(r.paid,resUnit(r.resource))],['尚未实拨',number(r.amount)&&number(r.paid)?amt(Math.max(0,r.amount-r.paid),resUnit(r.resource)):'未记载'],['转呈案号',r.requestId!=null?'#'+r.requestId:'未转呈']])+'<p class="r10-reader-note">实付以资金、交通、仓容及审批状态为准；未拨部分不会凭空计入库存。</p>';
  let rows=[],note='',extra='';
  switch(r.kind){
   case 'appointment':
    rows=[['拟任辖区',a],['拟任职位',d.role],['被荐人',person(d.candidate)],['人物编号',d.candidate]];
    if(r.status==='已完成')note='案卷记录任命已生效；前任列候任。';
    else note='核准前人选和岗位仍须合法且无冲突；生效后候选人接替现职，不能提前行权。';
    break;
   case 'tax':
    rows=[['实施辖区',a],['拟议税负',tax[d.value]]];const now=currentTax(r.area);if(number(now))rows.push(['查阅时现行税负（非呈报时）',tax[now]]);
    note='审批通过后于下一财政年施行；会影响征税与民心，实际结果取决于届时土地、人口、行政及政策。';break;
   case 'taxCap':
    rows=[['拟议全国税负上限',tax[d.value]]];if(typeof roleAccess!=='undefined'&&roleAccess.canRead('帝国','fiscal')&&number(l?.taxCap))rows.push(['查阅时全国税负上限（非呈报时）',tax[l.taxCap]]);
    note='核准后立即调整朝廷辖区税率，撤销超出新上限的未完成税案；独立政权不受此上限直接节制。';break;
   case 'build':
    rows=[['施工地',a],['项目',building(d.building)],['扩建目标',number(r.quote?.level)?'第 '+r.quote.level+' 级':'未记载'],['呈案造价',amt(r.quote?.cost,'贯')],['预计工期',number(r.quote?.years)?amt(4*r.quote.years,'季度'):'未记载']];
    if(Array.isArray(d.edges)&&d.edges.length)rows.push(['道路选线',d.edges.map(x=>typeof x==='object'?Object.values(x).join('—'):clean(x)).join('、')]);
    note='所有工程须按既有预算与审批规则全额预留，之后按季度实付，竣工次年投运。';
    if(Array.isArray(l?.orders)){const o=l.orders.find(x=>x.id===r.id);if(o)rows.push(['查阅时工程状态',o.status],['剩余预留',amt(o.remaining,'贯')]);}break;
   case 'aid':
    rows=[['申请辖区',a],['用途类别',categories[d.category]||'未记载'],['申请用途',d.purpose],['请拨金额',amt(d.amount,u)],['累计实付',number(r.paid)?amt(r.paid,u):r.status==='已完成'?'未记载':amt(0,u)],['拟议来源',area(d.source)],['呈案路径',Array.isArray(d.path)?d.path.map(area).join(' → '):'未记载']];
    if(Array.isArray(r.paymentPath))rows.push(['实际过账',r.paymentPath.map(area).join(' → ')]);
    note='批准不等于实际入库；钱粮来源、路线、必要储备、库存与仓容必须符合拨付条件。';break;
   case 'remit':{
    const p=d.plan||{},rs=Array.isArray(d.rates)?d.rates:[],cs=p.children||[];
    rows=[['调整对象',rs.length+' 个直接辖区'],['呈报时预计上解钱',amt(p.resources?.money?.expectedProposed,'贯')],['呈报时预计上解粮',amt(p.resources?.grain?.expectedProposed,'石')],['呈报时预计未满足钱需',amt(p.resources?.money?.unfunded,'贯')],['呈报时预计未满足粮需',amt(p.resources?.grain?.unfunded,'石')]];
    extra=rs.length?'<div class="r10-reader-table"><table><thead><tr><th>辖区</th><th>钱解比例</th><th>粮解比例</th></tr></thead><tbody>'+rs.map(x=>{const c=cs.find(y=>y.area===x.area);return '<tr><td>'+h(area(x.area))+'</td><td>'+h((number(c?.current?.money)?pct(c.current.money)+' → ':'')+pct(x.money))+'</td><td>'+h((number(c?.current?.grain)?pct(c.current.grain)+' → ':'')+pct(x.grain))+'</td></tr>';}).join('')+'</tbody></table></div>':'';
    note='上解率经批准后于下一财政年生效；所列预计收支为呈报时的测算，不等于实际到账。';break;
   }
   case 'grain':
    rows=[['粮源',a],['收粮处',area(d.to)],['拟调拨粮',amt(d.amount,'石')]];
    note='实施时需要检查库存、仓容、交通连通与年度调粮额度；实际拨粮后才从来源扣粮并计入收粮处。';break;
   case 'move':
    rows=[['部队',unit(d)],['目的地',area(d.destination)]];
    note='核准调令后于年末按实际行军路线执行；道路或军费不满足时顺延。仅机动军可以移驻。';break;
   case 'recruit':
    rows=[['募兵地点',area(d.area||r.area)],['拟募人数',amt(d.troops,'人')],['一次性钱费（按规则计算）',number(d.troops)?amt(d.troops*20,'贯'):'未记载'],['一次性粮费（按规则计算）',number(d.troops)?amt(d.troops*8,'石'):'未记载']];
    if(r.unitKey)rows.push(['已成立军团',r.unitKey]);
    note='资金不足不能成军；新募军为独立机动军，驻地守军不随之移动。';break;
   case 'rite':
    rows=[['教化辖区',a],['施政性质','礼制教化']];
    note='批准生效后按现有规则提升州牧对朝廷忠诚 3 点、对礼部尚书好感 2 点；同州每年仅一次。';break;
   default:rows=[['案由类型',labels[r.kind]||r.kind],['涉及辖区',a]];note='此类型暂无专门细项，具体结果以存档中的状态和已记载处理消息为准。';
  }
  return facts(rows)+extra+(note?'<p class="r10-reader-note">'+h(note)+'</p>':'');
 }
 function trail(r,type){
  if(type==='memo')return facts([['奏议状态',memoStatus[r.status]||r.status],['结案时间',time(r.closedTick)],['转呈案号',r.requestId!=null?'#'+r.requestId:'无']]);
  const l=ledgerNow(),timing=typeof l?.caseTiming==='function'?l.caseTiming(r):{},status=clean(r.status);
  const chain=type==='grant'?[r.parent==='帝国'?'户部':'上级治所']:r.chain||[];
  let chainHtml='<ol class="r10-reader-chain">'+chain.map((x,i)=>'<li class="'+(type==='request'&&i<r.step?'done':i===r.step||type==='grant'?'current':'')+'">'+h(x)+(type==='request'&&i<r.step?'<span>已办理</span>':type==='request'&&i===r.step&&status==='待审核'?'<span>当前审签</span>':'')+'</li>').join('')+'</ol>';
  if(!chain.length)chainHtml='<p class="r10-reader-note">无待审链条（按规则直办或旧档未保存）。</p>';
  const reviews=Array.isArray(r.reviews)?r.reviews:[];
  return facts([['呈递时间',filed(r)],['当前状态',status],['当前机关',type==='request'&&status==='待审核'?chain[r.step]:type==='grant'&&['待审核','部分拨付','待款'].includes(status)?chain[0]:'无待审机关'],['到案时间',time(timing?.readyTick??r.readyTick)],['审批期限',time(timing?.deadlineTick??r.deadlineTick)]])+chainHtml+
    (reviews.length?'<ol class="r10-reader-reviews">'+reviews.map(x=>'<li><strong>'+h(x.agency)+' · '+h(person(x.actor))+'</strong><span>'+h(time(x.tick??(number(x.year)&&number(x.quarter)?(x.year-1)*4+x.quarter-1:undefined)))+' · '+h(x.approve===true?'核准':x.approve===false?'驳回':x.result||x.action||x.status||'已办理')+'</span></li>').join('')+'</ol>':'<p class="r10-reader-note">案卷暂无逐项审签记录。</p>')+
    (r.message?'<div class="r10-reader-result"><b>记录结果</b><p>'+h(r.message)+'</p></div>':'<p class="r10-reader-note">暂无额外处理结果记载。</p>')+
    (r.vetoReason?'<div class="r10-reader-result"><b>门下封驳理由</b><p>'+h(r.vetoReason)+'</p></div>':'');
 }
 function html(r,type){
  if(!r)return '<div class="r10-case-reader"><p>未找到案卷。</p></div>';
  type=typeOf(r,type);
  const rec=type==='request'?aiRecord(r):null,why=reason(r,type,rec),source=type==='grant'?'财政自动汇总':type==='memo'?'官员奏议':clean(r.source,'旧档来文');
  const applicant=type==='grant'?(r.actor?person(r.actor):(typeof courtAreaPlaceV024==='function'?courtAreaPlaceV024(area(r.area),ledgerNow()?.scope?.(r.area)):area(r.area)+'官署')+'（自动汇总）'):clean(r.name||rec?.name,person(r.actor));
  const post=type==='grant'?'地方治所':rec?.office||r.office||r.applicantOffice;
  return '<article class="r10-case-reader"><header class="r10-reader-banner"><div class="r10-reader-eyebrow">中華帝國 · '+h(type==='memo'?'奏议':type==='grant'?'财政请拨':'具名奏案')+' #'+h(r.id)+'</div><h2>'+h(title(r,type))+'</h2><div class="r10-reader-meta"><span>'+h(applicant)+(post?' · '+h(post):'')+'</span><span>'+h(source)+'</span><span>'+h(filed(r))+'</span></div></header>'+
   block('根由与呈报内容','<p class="r10-reader-summary">'+h(plainSummary(r,type,why,rec))+'</p><div class="r10-reader-reason"><b>'+h(why.label)+'</b><p>'+h(why.text)+'</p>'+(rec?.detail?'<small>呈报摘要：'+h(rec.detail)+'</small>':'')+'</div>')+
   block('申请事项与预期作用',describe(r,type))+block('呈递、审签与执行',trail(r,type))+'</article>';
 }
 return {title,html};
})();
function r10CaseTitle(r,type){return R10_CASE_READER.title(r,type);}
function r10MemoTitle(m){return r10CaseTitle(m,'memo');}
function r10CaseReaderHtml(r,type='request'){return R10_CASE_READER.html(r,type);}
if(typeof module!=='undefined')module.exports={r10CaseTitle,r10MemoTitle,r10CaseReaderHtml};
