/* V0.12: personal rank, substantive appointments, court redistribution and six-year rotations. */
const r11E=v=>esc(v??'');
const r21Tip=(title,text)=>' data-v021-tip-title="'+r11E(title)+'" data-v021-tip="'+r11E(text)+'"';
const r11N=v=>typeof v==='number'&&Number.isFinite(v)?fmt(v):'—';
const r11Fail=message=>({ok:false,message});
const r11Name=id=>BY[id]?.name||'未详';
const r11CanSee=id=>!!id&&roleAccess.canSeePerson(id);
const r11CanCandidate=id=>r11CanSee(id)||!!BY[id]&&(A.unassigned||[]).includes(id)&&['皇帝','州牧','太守','吏部尚书','刺史'].includes(r11Actor().office);
const r11Seats=id=>ledger.officeSeats?.(id)||[];
const r11Profile=id=>ledger.career?.profile?.(id);
const r11Actor=()=>roleCurrent();
const r11Options=rows=>rows.map(([v,n])=>'<option value="'+r11E(v)+'">'+r11E(n)+'</option>').join('');
const r11Select=(name,label,rows,required=true)=>'<label>'+r11E(label)+'<select name="'+r11E(name)+'"'+(required?' required':'')+'>'+(required?'<option value="" selected disabled>请选择</option>':'<option value="">不指定</option>')+r11Options(rows)+'</select></label>';
const r11SeatLabel=t=>(!t.area?'未明付款辖区':['全国','帝国'].includes(t.area)?'朝廷':nameOf(t.area))+' · '+t.office;
const r11CurrentSeat=t=>{const s=r11Actor();return t.office===s.office&&t.area===roleAccess.areaOf(s);};
const r11Grade=o=>D.catalog.find(c=>c.name===o)?.grade||'';
const r12Style=id=>ledger.officialStyle?.(id)||null;
const r12Text=(v,fallback='—')=>typeof v==='string'&&v?v:typeof v==='number'?String(v):v?.name||v?.title||fallback;
const r12SeatStyle=t=>r12Style(t.actor)?.appointments?.find(x=>x.office===t.office&&x.area===t.area);
function r12OfficeTitle(t){const title=r12SeatStyle(t)?.title;if(title)return title.replace(/^(兼领|兼任|领)/,'');if(['全国','帝国'].includes(t.area)||!t.area)return t.office||'未任';const area=nameOf(t.area);return t.office==='州牧'?String(area).replace(/州$/,'')+'州牧':t.office==='太守'?String(area).replace(/郡$/,'')+'太守':area+' · '+t.office;}
const r12Money=v=>typeof v==='number'&&Number.isFinite(v)?r11N(v)+' 贯':'—';

const r22Signed=v=>(v>=0?'+':'')+r11N(v);
function r22PowerDetail(profile,seats=[]){
 if(!Number.isFinite(profile?.power))return '';
 const f=r11N,parts=[
  '从官年资：'+f(profile.tenureYears)+' 年 × 4 = '+f(profile.tenureYears*4),
  '关系网络：'+f(profile.network)+' × 0.5 = '+f(profile.network*.5),
  '散阶权势：'+r22Signed(profile.rankBonus),
  '爵位权势：'+r22Signed(profile.titleBonus),
  '历次考课累积：'+r22Signed(profile.assessmentBalance)
 ];
 for(const t of seats){const n=typeof CAREER_POWER_V015!=='undefined'?CAREER_POWER_V015.office(t.office,r12SeatStyle(t)?.grade||r11Grade(t.office),t.level):null;if(Number.isFinite(n))parts.push(r11SeatLabel(t)+'：'+r22Signed(n));}
 parts.push('实职权势小计：'+f(profile.officeBonus),'个人权势（不含实职）：'+f(profile.personalPower),'合计：'+f(profile.power)+'（总和四舍五入，最低为0）');
 return parts.join('\n');
}
function r22PayDetail(comp,field){
 const lines=(comp.lines||[]).filter(l=>field==='annual'?l.active!==false:!!l[field]),rows=lines.map(l=>{
  const label=l.office==='散阶俸'?(l.rankName?l.rankName+' · 散阶俸':'散阶俸'):l.office==='爵禄'?(l.nobleName?l.nobleName+' · 爵禄':'爵禄'):r11SeatLabel(l)+' · 职俸';
  return label+'：'+r12Money(l[field])+(field==='annual'&&l.unfunded?'（付款地未明）':field!=='annual'&&l.active===false?'（历任）':'');
 });
 return [...rows,'合计：'+r12Money(comp[field]),field==='annual'?'个人法定年俸，不含幕僚支出，非实领。':field==='paid'?'累计已由财政付给本人。':'累计待财政补付，不计入个人金库。'].join('\n');
}
function r22WalletBreakdown(vault,kind){
 const rows=kind==='balance'?(vault.entries||[]):(vault.entries||[]).filter(e=>e.year===vault.year),category=new Map();
 for(const e of rows){if(kind==='income'&&e.amount<=0||kind==='expense'&&e.amount>=0)continue;const k=(e.category||'其他')+' · '+(e.amount>=0?'收入':'支出');category.set(k,(category.get(k)||0)+e.amount);}
 if(kind==='balance'){
 const credits=rows.filter(e=>e.amount>0).reduce((n,e)=>n+e.amount,0),debits=rows.filter(e=>e.amount<0).reduce((n,e)=>n-e.amount,0);
 return ['账簿累计实收：'+r12Money(credits),'账簿累计实支：'+r12Money(debits),'实际余额：'+r12Money(vault.balance),'本年净收入：'+r12Money(vault.net),vault.lastIncomeYear?'最近实收：第'+r11N(vault.lastIncomeYear)+'年 · '+r12Money(vault.lastYearIncome):'尚无入账','仅记录实际入账；预估俸禄与欠俸不计余额。'].join('\n');
 }
 return [...Array.from(category,([name,v])=>name+'：'+r12Money(Math.abs(v))),'本年'+(kind==='income'?'实收':'实支')+'合计：'+r12Money(vault[kind])].join('\n');
}
function r22CareerMetricDetail(label,profile,visibleRecords){
 if(!profile)return '';
 if(label==='从官年资')return '从官 '+r11N(profile.tenureYears)+' 年，每年积累 4 点。\n本项权势：'+r11N(profile.tenureYears*4);
 if(label==='关系网络')return '关系得分：'+r11N(profile.network)+'\n本项权势：'+r11N(profile.network)+' × 0.5 = '+r11N(profile.network*.5)+'\n按各实职同僚与上级对本人的好感加权，再取多职平均。郡官权重75/25，其余60/40；缺席时取可用一方。';
 const rs=(profile.records||[]).filter(x=>Number.isFinite(x.score)),recent=Math.max(...rs.filter(x=>!x.legacy).map(x=>x.year)),legacy=Math.max(...rs.filter(x=>x.legacy).map(x=>x.year)),selected=Number.isFinite(recent)?rs.filter(x=>!x.legacy&&x.year===recent):rs.filter(x=>x.legacy&&x.year===legacy);
 return [...selected.filter(r=>visibleRecords.includes(r)).map(r=>(r.office||'考课')+' · '+(r.area||'')+'：'+r11N(r.score)+' 分'),'最近考成：'+r11N(profile.performance)+' 分',selected.length?'同轮各职考成取均值，每三年一考；仅列本人权限内的历史实职。':'暂无已核定考课，采用初始50分。','历次考课累积权势：'+r22Signed(profile.assessmentBalance)+'（每轮均分 − 60）× 0.5，含历史信用'].join('\n');
}

function r11VisibleSeats(id,self=false){
 return r11Seats(id).filter(t=>self||roleEmperor()||roleAccess.list().some(raw=>raw.actor===id&&raw.office===t.office&&roleAccess.areaOf(raw)===t.area&&roleAccess.canSeeSeat(raw)));
}
function r11CareerCard(p,self=false){
 if(!p||!r11CanSee(p.id))return '';
 const profile=r11Profile(p.id),seats=r11VisibleSeats(p.id,self),style=r12Style(p.id),comp=ledger.compensation?.(p.id),noble=ledger.nobleCatalog?.find(x=>Number(x.level)===Number(p.nobleLevel??0)),
 conclusion=(self||roleEmperor()||seats.length===r11Seats(p.id).length)?ledger.conclusion?.(p.id):seats.map(t=>r12OfficeTitle(t)).join('、');
 const allVisible=self||roleEmperor()||seats.length===r11Seats(p.id).length, payVisible=self||roleEmperor(),metric=(label,val,unit='')=>'<div class="r11-metric"'+(Number.isFinite(val)?r21Tip(label,r22CareerMetricDetail(label,profile,visibleRecords)):'')+'><small>'+r11E(label)+'</small><b>'+r11N(val)+(Number.isFinite(val)&&unit?'<small> '+unit+'</small>':'')+'</b></div>';
 const rank=allVisible?profile?.power:null;
 const posts=seats.length?seats.map(t=>{const st=r12SeatStyle(t),grade=st?.grade||r11Grade(t.office),title=(st?.title?.startsWith('兼领')?st.title:r12OfficeTitle(t)),weight=typeof CAREER_POWER_V015!=='undefined'&&typeof CAREER_POWER_V015.office==='function'?CAREER_POWER_V015.office(t.office,grade,t.level):null;return '<article class="r11-office"><div><b>'+r11E(title)+'</b><small>'+r11E(r11SeatLabel(t))+(grade?' · 职品 '+r11E(grade):'')+'</small></div>'+(Number.isFinite(weight)?'<span class="r17-seat-weight">+'+r11N(weight)+'<small>权势</small></span>':'')+(self?(r11CurrentSeat(t)?'<span class="r11-pill">当前执职</span>':'<button type="button" data-r11-seat="'+r11E(t.area)+'" data-r11-office="'+r11E(t.office)+'">切换执职</button>'):'')+'</article>';}).join(''):'<p class="r11-empty">目前没有权限范围内的实任官职。</p>';
 const rankText=r12Text(style?.rank,allVisible?'尚无散阶':'未公开'),gradeText=r12Text(style?.grade,'—'),nobleText=r12Text(style?.noble,noble?.name||'无爵');
 const classification='<div class="r11-office"><div><small>散阶 · 本官品秩</small><b>'+r11E(allVisible?rankText:'未公开')+'</b></div><span class="r11-pill">'+r11E(allVisible?gradeText:'未公开')+'</span></div><div class="r11-office"><div><small>封爵</small><b>'+r11E(nobleText)+'</b></div><span class="r11-pill">爵位</span></div>';
 const pay=payVisible&&comp?'<h4>俸给 · 公廨与个人</h4><div class="r11-pay"><span'+r21Tip('个人预估岁俸',r22PayDetail(comp,'annual'))+'>个人预估岁俸 <b>'+r12Money(comp.annual)+'</b></span><span'+r21Tip('累计实领',r22PayDetail(comp,'paid'))+'>累计实领 <b>'+r12Money(comp.paid)+'</b></span><span'+r21Tip('累计欠俸',r22PayDetail(comp,'arrears'))+'>累计欠俸 <b>'+r12Money(comp.arrears)+'</b></span></div>'+(comp.lines?.length?'<details><summary>公廨拨给明细</summary>'+comp.lines.map(line=>{
 const entitlement=['散阶俸','爵禄'].includes(line.office);
 const place=typeof courtPlaceV024==='function'?courtPlaceV024(line.office):'本署'; const current=line.active===false?['历史付款记录，不再计入本年预估。']:entitlement?[(line.office==='散阶俸'?(line.rankName||'散阶'):(line.nobleName||'爵位'))+'：'+r12Money(line.nominal??line.annual),line.unfunded?'付款辖区未明，本年暂不列支':'由'+(line.payer==='帝国'?'国库':nameOf(line.payer))+'独立列支，一人每年一次']:[place+'预计总拨：'+r12Money(line.appropriation),place+'佐吏开支：'+r12Money(line.distributed),'本人法定职俸：'+r12Money(line.statutory??line.annual),place+'经费独立，先付佐吏。'];
 const last=line.receivedBudget==null?[]:entitlement?['第'+r11N(line.lastYear)+'年实领：'+r12Money(line.receivedBudget)]:line.payrollScheme!=='institution-fixed-v5'?['历史旧制实领（不按新比例追溯）：'+r12Money(line.retained??line.receivedBudget)]:['第'+r11N(line.lastYear)+'年'+place+'实拨：'+r12Money(line.receivedBudget),place+'佐吏实付：'+r12Money(line.paidToStaff),'本人实留：'+r12Money(line.retained)];
 const details=[...current,...last].join('\n');
 return '<div class="r11-payline"'+r21Tip(r11SeatLabel(line),details)+'><span>'+r11E(r11SeatLabel(line))+'</span><b>个人 '+r12Money(line.annual)+' / 年</b><small>累计实领 '+r12Money(line.paid)+' · 欠俸 '+r12Money(line.arrears)+'</small></div>';
 }).join('')+'</details>':''):'';
 const vault=self&&ledger.personalTreasury?.(p.id),vaultBox=vault?'<section id="r16-personal-treasury"><h4>个人金库 · 仅本人可见</h4><div class="r11-pay"><span'+r21Tip('当前实际余额',r22WalletBreakdown(vault,'balance'))+'>实际余额 <b>'+r12Money(vault.balance)+'</b></span><span'+r21Tip('本年实收',r22WalletBreakdown(vault,'income'))+'>本年第'+r11N(vault.year)+'年实收 <b>'+r12Money(vault.income)+'</b></span><span'+r21Tip('本年实支',r22WalletBreakdown(vault,'expense'))+'>本年实支 <b>'+r12Money(vault.expense)+'</b></span></div>'+ (vault.entries?.length?'<details><summary>最近收支记录（最多12笔）</summary>'+vault.entries.slice(-12).reverse().map(e=>'<div class="r11-payline"><span>'+r11E('第'+e.year+'年 · '+(e.category==='人情往来'?(BY[e.counterparty]?.name||'往来人物'):e.payer==='帝国'?'国库':e.payer?nameOf(e.payer):'来源未详')+' · '+e.category+' · '+e.kind)+'</span><b class="'+(e.amount<0?'r18-expense':'r18-income')+'">'+(e.amount<0?'支出 −':'收入 +')+r12Money(Math.abs(e.amount))+'</b></div>').join('')+'</details>':'')+'</section>':'';
 const records=Array.isArray(profile?.records)?profile.records:[],rec=(rec)=>{const reviewers=(rec.reviewers||[]).filter(x=>self||roleEmperor()||r11CanSee(x.actor)),reviewerText=reviewers.map(x=>r11Name(x.actor)+(x.source?'（'+x.source+'）':'')+(x.score!=null?' '+r11N(x.score)+'分':' · 待核定')).join('、');return '<article class="r11-record"><div><b>'+r11E((rec.periodStart!=null?'第'+rec.periodStart+'–'+rec.periodEnd+'年':rec.year!=null?'第'+rec.year+'年（旧制）':'')+' '+(rec.office||rec.role||'考成'))+'</b><small>'+r11E(rec.area||'')+' '+r11E(rec.status||'')+'</small></div><strong>'+r11N(rec.score??rec.recommended)+'</strong><p>'+r11E(rec.detail||rec.reason||rec.summary||'')+'</p>'+(reviewerText?'<small>考官：'+r11E(reviewerText)+'</small>':'')+(rec.evidenceScore!=null?'<div class="r18-exam-summary"><span>客观证据 <b>'+r11N(rec.evidenceScore)+'</b></span><span>建议均分 <b>'+r11N(rec.recommended)+'</b></span><span>扣分前核定 <b>'+r11N(rec.rawScore)+'</b></span><span>弹劾扣分 <b>'+r11N(rec.impeachmentPenalty)+'</b></span></div>':'')+(reviewers.some(x=>x.suggested!=null)?'<details class="r11-full"><summary>考官排序与评定依据</summary>'+reviewers.map(x=>'<article class="r18-exam-review"><b>'+r11E(r11Name(x.actor))+'</b><small>'+r11E(x.method||x.source||'')+' · 建议 '+r11N(x.suggested)+' 分</small><p>客观分 '+r11N(x.objectiveScore)+' · 客观名次 '+r11N(x.objectiveRank)+' · 考官名次 '+r11N(x.reviewerRank)+' / '+r11N(x.cohortSize)+' · 品阶 '+r11E(x.grade||'—')+'</p></article>').join('')+'</details>':'')+(rec.metrics?.length?'<details class="r11-full"><summary>考成依据</summary>'+rec.metrics.map(m=>'<div class="r11-metric-line"'+(m.detail?r21Tip(m.name||'考课依据',m.detail+(Number.isFinite(m.weight)?'\n权重：'+m.weight:'')+'\n实际值：'+r11N(m.value)):'')+'><b>'+r11E(m.name)+'</b><span>'+r11N(m.value)+'</span></div>').join('')+'</details>':'')+'</article>';};
 const visibleRecords=records.filter(r=>self||roleEmperor()||r.area&&roleAccess.managed(r.area)&&(r.reviewers?.some(x=>x.actor===ledger.playerActor)||roleAccess.canRead(r.area,'people')||roleAccess.canRead(r.area,'audit')));
 return '<section class="r11-card" id="r11-career"><header><div><small>仕籍 · 实授与封爵</small><h3>'+r11E(conclusion||'未授官职')+'</h3></div><span class="r11-power"'+(allVisible&&profile?r21Tip('累积权势',r22PowerDetail(profile,seats)):'')+'><small>累积权势</small><strong>'+r11N(rank)+'</strong></span></header><div class="r11-inner"><div class="r11-metrics">'+metric('从官年资',allVisible?profile?.tenureYears:null,'年')+metric('关系网络',allVisible?profile?.network:null)+metric('考成',allVisible?profile?.performance:null,'分')+'</div><div class="r17-career-columns"><div class="r17-career-posts"><h4>职爵与本官</h4>'+classification+'<h4>实际差遣 <small>'+seats.length+' 席 · 权势全额累加</small></h4>' +posts+'</div><div class="r17-career-finance">'+vaultBox+pay+'</div></div><h4>三年考课</h4>'+(allVisible&&profile?.impeachmentPenalty!=null?'<span class="r18-exam-note r21-summary-chip"'+((self||roleEmperor())&&profile.impeachments?.length?r21Tip('弹劾考课扣分',[...profile.impeachments.map(x=>'第'+r11N(x.year)+'年：扣 '+r11N(x.points)+' 分'),'合计：'+r11N(profile.impeachmentPenalty)+' 分（计入考课，不重复扣权势）'].join('\n')):'')+'>弹劾扣分 '+r11N(profile.impeachmentPenalty)+'</span>':'')+(visibleRecords.length?'<div class="r11-records">'+visibleRecords.slice(-12).reverse().map(rec).join('')+'</div>':'<p class="r11-empty">暂无权限内考课记录；每三年考课、每六年由吏部铨调。</p>')+'</div></section>';
}
function r11CandidateOptions(ids,exclude=''){
 return [...new Set(ids)].filter(id=>id!==exclude&&r11CanCandidate(id)).map(id=>{const power=ledger.career?.power?.(id),s=r11VisibleSeats(id);return {id,power,label:r11Name(id)+(s.length?' · '+s.map(t=>t.office).join('、'):' · 在野')+(power!=null?' · 权势 '+r11N(power):'')};}).sort((a,b)=>(b.power??0)-(a.power??0)).map(x=>[x.id,x.label]);
}
function r11ExaminerSeat(s,r){const isState=ledger.scope(r.area)==='州',isCounty=ledger.scope(r.area)==='郡';if(isState)return r.office==='州牧'?s.office==='吏部尚书':s.office==='州牧'&&s.area===r.area;if(isCounty)return r.office==='太守'?s.office==='州牧'&&ledger.parent(r.area)===s.area:s.office==='太守'&&s.area===r.area;if(['全国','帝国'].includes(r.area))return ['中书令','侍中','门下侍中','尚书令','尚书左仆射','尚书右仆射'].includes(r.office)?s.office==='皇帝':['中书令','侍中','门下侍中','尚书令'].includes(s.office);return s.office==='兵部尚书';}
function r11ReviewTargets(s){
 if(!ledger.career?.reviewAssessment)return [];
 return D.people.filter(p=>p.id!==s.actor&&r11CanSee(p.id)).flatMap(p=>(r11Profile(p.id)?.records||[]).filter(r=>r11ExaminerSeat(s,r)&&r.status==='待考定'&&r.reviewers?.some(x=>x.actor===s.actor&&x.score===null)&&Number.isFinite(r.recommended)).map(r=>({id:p.id,r})));
}
function r11Proposals(kind,s){
 const list=roleAccess.list().filter(t=>t.actor!==s.actor&&t.area&&r11CanSee(t.actor));
 return list.filter(t=>roleAccess.canPropose(kind,t.area,{role:t.office},s)).filter((t,i,a)=>a.findIndex(x=>x.area===t.area&&x.office===t.office)===i);
}
const r11Form=(kind,heading,fields,help)=>'<form class="r11-form" data-r11-form="'+kind+'"><h4>'+r11E(heading)+'</h4><div class="r11-form-grid">'+fields+'</div><small>'+r11E(help)+'</small><button type="submit">呈办</button></form>';
const r11Reason='<label class="r11-full">呈办根由<textarea name="reason" rows="2" maxlength="300" placeholder="说明考量"></textarea></label>';
function r12RotationDesk(s){
 if(typeof ledger.rotationPlan!=='function')return '';
 const plan=ledger.rotationPlan()||{},central=['吏部尚书','皇帝'].includes(s.office),rows=central?(plan.rows||[]).filter(r=>!r.actor||r11CanSee(r.actor)):[],pending=rows.filter(r=>['待吏部','待御批'].includes(r.status));
 const recs=(plan.recommendations||[]).filter(r=>central||r.actor===s.actor);if(!central&&!recs.length)return '';
 const actionAllowed=r=>s.office==='皇帝'?r.status==='待御批':r.status==='待吏部';
 const item=r=>'<article class="r11-record"><div><b>'+r11E(r11Name(r.actor))+' · '+r11E(r12OfficeTitle({actor:r.actor,area:r.area,office:r.office}))+'</b><small>'+r11E(r.kind||'铨调')+' · '+r11E(r.status||'尚未呈办')+'</small></div><strong>'+r11N(r.score)+'</strong><p>权势 '+r11N(r.power)+(r.targetArea&&r.targetOffice?' · 建议 '+r11E(r12OfficeTitle({area:r.targetArea,office:r.targetOffice})): '')+(r.replacement&&r11CanCandidate(r.replacement)?' · 接任 '+r11E(r11Name(r.replacement)):'')+'</p><p>'+r11E(r.reason||'')+'</p>'+(actionAllowed(r)&&typeof ledger.decideRotation==='function'&&pending.includes(r)?'<div class="r11-full"><button type="button" data-r12-rotation="'+r11E(r.id)+'" data-r12-approve="yes">准予</button> <button type="button" data-r12-rotation="'+r11E(r.id)+'" data-r12-approve="no">驳回</button></div>':'')+'</article>';
 return '<section class="r11-form"><h4>六年铨调 · '+(s.office==='皇帝'?'御批':s.office==='吏部尚书'?'吏部':'本职荐举')+'</h4><p class="r11-empty">每三年一考课，每六年综合选任；以实绩、官资、关系与权势为依据。'+(plan.cycle!=null?'当前铨期 '+r11E(plan.cycle)+'。':'')+'</p>'+(rows.length?rows.map(item).join('') :'<p class="r11-empty">尚无本期铨调案。</p>')+(recs.length?'<h4>具名荐举登记</h4>'+recs.slice(-40).reverse().map(r=>'<div class="r11-record"><b>'+r11E(r.id+' · '+r11Name(r.data.candidate))+'</b><small>'+r11E(nameOf(r.area)+' '+r.data.role+' · '+r.status)+'</small><p>'+r11E(r.reason||'待六年吏部铨选')+'</p></div>').join(''):'')+'</section>';
}
function r11CareerWorkstation(s,a){
 if(!s||s.actor!==ledger.playerActor||!ledger.career)return '';
 const cards=[],rotation=r12RotationDesk(s);if(rotation)cards.push(rotation);const ids=D.people.map(p=>p.id),available=r11CandidateOptions(A.unassigned||[],s.actor);
 const targets=r11ReviewTargets(s);
 if(targets.length)cards.push(r11Form('review','三年考课 · 本职审核',r11Select('record','待考成官员',targets.map(x=>{const v=x.r.reviewers.find(v=>v.actor===s.actor),score=v?.suggested??x.r.recommended;return [x.r.id,r11Name(x.id)+' · '+x.r.office+' · 本官建议 '+r11N(score)+(v?.cohortSize>1?' · 排名 '+r11N(v.reviewerRank)+'/'+r11N(v.cohortSize):'')];}))+'<label>核定分数<input name="score" type="number" min="0" max="100" required placeholder="0–100"></label>','三年一考，按本官建议分上下十分核定；客观证据与本人排行均保留，六年一铨。'));
 if(s.office==='皇帝'&&ledger.grantNoble&&ledger.nobleCatalog?.length){
  cards.push(r11Form('noble','皇帝 · 封爵',r11Select('candidate','封授人物',r11CandidateOptions(ids,s.actor))+r11Select('level','爵位',ledger.nobleCatalog.map(n=>[n.level,n.name+(n.salary!=null?' · 爵禄 '+r11N(n.salary)+' 贯':'')+(typeof CAREER_POWER_V015!=='undefined'?' · 权势 +'+r11N(CAREER_POWER_V015.noble(n.level)):'')])),'仅皇帝可封爵。实际增加爵位权势及法定俸禄，由主要任职所在地财政独立列支。'));
 }
 const appointment=r11Proposals('appointment',s).filter(t=>!a||a==='帝国'||a===t.area||ledger.parent(t.area)===a);
 if(appointment.length){
  const slots=appointment.map(t=>[JSON.stringify([t.area,t.office]),r11SeatLabel(t)+' · 现任 '+r11Name(t.actor)]);
  // Local officers nominate; final authority remains with the authorized appointment chain.
  const held=r11CandidateOptions(ids.filter(id=>r11Seats(id).length),s.actor);
  if(held.length)cards.push(r11Form('appointment','举荐实任候选',r11Select('target','拟任职位',slots)+r11Select('mode','任用方式',[['transfer','建议擢调'],['concurrent','建议兼领']])+r11Select('candidate','实任候选人',held)+r11Select('replacement','调任时原缺接任人',available,false)+r11Reason,'仅提交举荐意见；兼领须累积总权势至少150、同一政权、最多三实职；每一实职权势全额累加；兼领及擢调由吏部审核，按官资、考课与实际权势综合衡量，不属于举荐人直接任命。'));
 }
 if(ledger.career.canImpeach&&s.office==='刺史'){
  const all=roleAccess.list().filter(t=>t.area&&roleAccess.managed(t.area,s)&&t.actor!==s.actor&&roleAccess.managed(t.area));
  const eligible=all.filter(t=>ledger.career.canImpeach(t.area,t.office,s.actor)?.ok);
  if(eligible.length)cards.push(r11Form('impeach','监察 · 正式弹劾',r11Select('target','拟弹劾官员',eligible.map(t=>[JSON.stringify([t.area,t.office]),r11SeatLabel(t)+' · '+r11Name(t.actor)]))+r11Select('replacement','拟接任人',available,false)+r11Reason,'仅对达到考成失职门槛者呈递正式弹章，须经法定审理。州牧适用更严格的门槛。'));
  else cards.push('<div class="r11-empty">监察：职权范围内暂无达到正式弹劾条件的官员。</div>');
 }
 return cards.length?'<section class="r11-card r11-work" id="r11-workstation"><header><div><small>仕途 · 法定权限</small><h3>考课与铨叙</h3></div></header><div class="r11-inner">'+cards.join('')+'</div></section>':'';
}
function r11BindCareer(root,act){
 const actor=ledger.playerActor,initial=r11Actor(),same=()=>ledger.playerActor===actor&&initial.office===r11Actor().office&&initial.area===r11Actor().area;
 const run=fn=>act(()=>{if(!same())return r11Fail('当前扮演身份已改变，请重新打开本职政务。');const v=fn();if(v===true)return {ok:true,message:'已切换当前执职。'};if(v===false)return r11Fail('无法切换到此职。');return v?.reason&&!v.message?{...v,message:v.reason}:v;});
 root.querySelectorAll('[data-r12-rotation]').forEach(b=>b.onclick=()=>run(()=>{const s=r11Actor(),r=ledger.rotationPlan?.()?.rows?.find(x=>String(x.id)===b.dataset.r12Rotation);if(!r||!['吏部尚书','皇帝'].includes(s.office)||!ledger.decideRotation)return r11Fail('无此铨调权限或案件已失效。');if(s.office==='皇帝'?r.status!=='待御批':r.status!=='待吏部')return r11Fail('非本职铨调案件。');return ledger.decideRotation(r.id,b.dataset.r12Approve==='yes',actor);}));
 root.querySelectorAll('[data-r11-seat]').forEach(b=>b.onclick=()=>run(()=>ledger.selectPlayerSeat?.(b.dataset.r11Seat,b.dataset.r11Office)??false));
 root.querySelectorAll('[data-r11-form]').forEach(f=>f.onsubmit=e=>{
  e.preventDefault();const v=Object.fromEntries(new FormData(f));run(()=>{
   const s=r11Actor(),kind=f.dataset.r11Form;
   if(v.candidate&&!r11CanCandidate(v.candidate))return r11Fail('无权查阅此候选人物。');
   if(kind==='noble')return s.office==='皇帝'&&ledger.grantNoble?ledger.grantNoble(v.candidate,Number(v.level),actor):r11Fail('仅皇帝可封爵。');
   if(kind==='review')return r11ReviewTargets(s).some(x=>String(x.r.id)===v.record)?ledger.career.reviewAssessment(r11ReviewTargets(s).find(x=>String(x.r.id)===v.record).r.id,Number(v.score),actor):r11Fail('非本人待考成官员。');
   const [a,role]=JSON.parse(v.target||'[]');if(!a||!role)return r11Fail('请选择官职。');
   const data={role,replacement:v.replacement||undefined};
   if(v.replacement&&!r11CanCandidate(v.replacement))return r11Fail('无权查阅接任人物。');
   if(kind==='impeach')return s.office==='刺史'&&roleAccess.managed(a,s)&&ledger.career?.canImpeach(a,role,actor)?.ok?ledger.request('impeachment',a,data,actor,v.reason):r11Fail('本职不具备该弹劾权限或考成未达门槛。');
   if(kind==='appointment'){
    if(!roleAccess.canPropose('appointment',a,data,s))return r11Fail('无此荐任职权。');
    return ledger.request('appointment',a,{...data,candidate:v.candidate,concurrent:v.mode==='concurrent'},actor,v.reason);
   }
   return r11Fail('未知仕途操作。');
  });
 });
}

/* V0.18 · Character development and scoped political interaction desk. */
const R18_ACTIONS={gift:'送礼',bribe:'贿赂',sway:'拉拢',slander:'诽谤',impeach:'弹劾'};
const r18Pct=v=>Number.isFinite(v)?Number(v.toFixed(1))+'%':'—';
const r18Tick=v=>Number.isInteger(v)?'第'+(Math.floor(v/4)+1)+'年 · 第'+(v%4+1)+'季':'时间未详';
const r18Dev=id=>roleAccess.canSeePerson(id)?ledger.developmentProfile?.(id):null;
const r18ContactList=()=>{const rows=ledger.interactionContacts?.();return Array.isArray(rows)?rows.filter(x=>x?.id&&x.id!==ledger.playerActor):D.people.filter(p=>p.id!==ledger.playerActor&&roleAccess.canSeePerson(p.id)&&ledger.interactionReachable?.(p.id)).map(p=>({id:p.id,name:p.name}));};
const r18LogDate=e=>Number.isInteger(e.tick)?r18Tick(e.tick):e.year!=null?'第'+e.year+'年':'时间未详';
const r18LogName=id=>BY[id]?.name||'未详';
function r18TraitChips(p,self){
 const d=r18Dev(p.id);if(!d)return '';
 const traits=Array.isArray(d.traits)?d.traits:[];
 return '<div class="r18-trait-chips"><span class="r19-hero-slotcount">特质 '+r19SlotUsed(d)+'/'+r19SlotMax(d)+'</span>'+r19TraitSlots(d,true)+'<span class="r18-study-chip">研习 · '+r11E(d.path||'未专修')+'</span></div>'+(self?'<button type="button" class="r18-hero-link" data-role-scroll="r18-development">修业与特质 ›</button>':ledger.interactionReachable?.(p.id)?'<button class="r18-hero-link" type="button" data-r18-open-interaction="'+r11E(p.id)+'">与此人交互 ›</button>':'');
}
function r18DevelopmentCard(p,self){
 const d=r18Dev(p.id);if(!d)return '';
 const traits=d.traits||[],next=d.next||{},active=d.path||'未专修',canChoose=self&&p.id===ledger.playerActor&&typeof ledger.chooseStudy==='function';
 const traitCards=r19TraitSlots(d);
 const paths=['行政','军事','外交'];
 const choice=canChoose?'<form data-r18-study class="r18-study-form"><label>研习方向<select name="path">'+paths.map(path=>'<option value="'+r11E(path)+'"'+(d.path===path?' selected':'')+'>'+r11E(path)+'</option>').join('')+'</select></label><button type="submit">确定研习方向</button></form>':'';
 const learning=paths.map(k=>'<div class="r18-learning-level"><span>'+k+'</span><b>'+r11N(d.acquired?.[k])+'</b><small>已获研习等级</small></div>').join('');
 const aptitude=PEOPLE_V04.stats(p).悟性,studyModifier=d.modifiers?.studyChance||0,studyTraits=(d.traits||[]).filter(t=>t.effects?.studyChance).map(t=>t.name+'：'+r22Signed(t.effects.studyChance)+' 个百分点'),chanceTip=(trait=false)=>[...studyTraits,'悟性：'+r11N(aptitude),'基础概率：'+(trait?'10% + 悟性 × 0.45':'15% + 悟性 × 0.65'),'特质修正：'+r22Signed(trait?studyModifier*.5:studyModifier)+' 个百分点','辖地学宫：'+r22Signed((d.schoolBonus||0)*(trait?.5:1))+' 个百分点','实际概率：'+r18Pct(trait?next.traitChance:next.annualChance)+(trait?'（上下限 5–65%）':'（上下限 5–90%，能力成长无上限）')].join('\n');
 const events=Array.isArray(d.events)?d.events:[],eventRows=events.slice(-12).reverse().map(e=>'<article class="r18-event"><small>'+r11E(e.year!=null?'第'+e.year+'年':'时间未详')+' · '+r11E(e.path||'研习')+'</small><b>'+r11E(e.message||e.trait||'研习记录')+'</b>'+(Number.isFinite(e.gain)?'<span>'+ (e.gain>=0?'+':'')+r11N(e.gain)+' 能力</span>':'')+'</article>').join('');
 return '<section class="r11-card r18-development" id="r18-development"><header><div><small>修身 · 人物成长</small><h3>特质与研习</h3></div><span class="r11-pill">'+r11E(active)+'</span></header><div class="r11-inner"><h4>人物特质 <small>'+r19SlotUsed(d)+' / '+r19SlotMax(d)+' 槽位，悬停或点击查看效果</small></h4><div class="r19-trait-board">'+traitCards+'</div><h4>研习生涯 <small>能力成长不封顶</small></h4>'+(!d.path?'<p class="r19-study-note">尚未选择研习方向；下方概率为选择方向后的基础预估。</p>':next.canGainTrait===false?'<p class="r19-study-note">当前方向无可获取或升级的特质，仍可继续提升能力。</p>':next.eligibleNew!=null||next.eligibleUpgrade!=null?'<p class="r19-study-note">当前方向可获取 '+r11N(next.eligibleNew)+' 项、可升阶 '+r11N(next.eligibleUpgrade)+' 项。</p>':'')+'<div class="r18-study-status"><div><small>当前方向</small><b>'+r11E(active)+'</b>'+(d.reason?'<small>'+r11E(d.reason)+'</small>':'')+'</div><div><small>本方向累计</small><b>'+r11N(d.years)+' 年</b></div><div'+r21Tip('年度能力增益概率',chanceTip())+'><small>年度能力增益概率</small><b>'+r18Pct(next.annualChance)+'</b></div><div'+r21Tip('三年获取或升阶概率',chanceTip(true))+'><small>三年获取或升阶概率</small><b>'+r18Pct(next.traitChance)+'</b></div><div><small>距下次研习考核</small><b>'+(next.nextTraitInYears!=null?r11N(next.nextTraitInYears)+' 年':'—')+'</b></div></div><div class="r18-learning-levels">'+learning+'</div>'+choice+'<h4>历次研习记录</h4>'+(events.length?'<div class="r18-events">'+eventRows+'</div>':'<p class="r11-empty">暂无研习事件，随游戏年度结算记录实际结果。</p>')+'</div></section>';
}
function r18InteractionAffordance(p,self){
 if(!p||!r18Dev(p.id))return '';
 return self?'<button type="button" data-r18-open-interaction="">人际交互</button>':ledger.interactionReachable?.(p.id)?'<button type="button" data-r18-open-interaction="'+r11E(p.id)+'">与此人交互</button>':'';
}
function r18ActionForm(target,profile){
 if(!target)return '<p class="r11-empty">请选择一位可接触人物。</p>';
 const sway=profile.sway,canSway=!sway,options=Object.entries(R18_ACTIONS).map(([kind,name])=>'<option value="'+kind+'"'+(kind==='sway'&&!canSway?' disabled':'')+'>'+name+(kind==='sway'&&!canSway?' · 正在拉拢他人':'')+'</option>').join('');
 const instructions='<div class="r18-action-notes"><p><b>送礼</b>　以本人实际私库钱款维系关系。</p><p><b>贿赂</b>　属于政治交易，可能招致不利后果。</p><p><b>拉拢</b>　长期经营一位人物；同一时间只可拉拢一人。</p><p><b>诽谤</b>　针对目标发起政治攻讦，结果取决于实际规则。</p><p><b>弹劾</b>　具名呈报事由并等待吏部审议。</p></div>';
 return '<form class="r18-interact-form" data-r18-interact="'+r11E(target)+'"><label>交互方式<select name="kind">'+options+'</select></label><label data-r18-amount>个人钱款（贯）<input name="amount" type="number" min="1" step="1" value="1" required></label><label data-r18-reason hidden>弹劾根由<textarea name="reason" maxlength="160" rows="3" placeholder="具体事由、可核查的事实"></textarea></label><button type="submit">确认执行</button></form>'+instructions;
}
function r18CaseRows(profile){
 const actor=ledger.playerActor,office=roleCurrent().office,all=Array.isArray(profile.cases)?profile.cases:[],pending=Array.isArray(profile.ministerInbox)?profile.ministerInbox:[],rows=[...all,...pending.filter(r=>r&&typeof r==='object'&&!all.some(x=>x.id===r.id))];
 if(!rows.length)return '<p class="r11-empty">暂无本人相关弹劾案；吏部可以审查依法收到的弹章。</p>';
 const now=ledger.tick,reviewable=r=>office==='吏部尚书'&&r.status==='待审'&&pending.some(x=>x===r.id||x?.id===r.id),dateReady=r=>Number.isFinite(now)&&Number.isFinite(r.readyTick)&&now>=r.readyTick;
 return rows.slice(-30).reverse().map(r=>{const can=reviewable(r),ready=dateReady(r),evidence=typeof r.evidence==='string'?r.evidence:typeof r.evidence==='number'?String(r.evidence):Array.isArray(r.evidence)?r.evidence.map(e=>e.detail).filter(Boolean).join('；'):r.evidence?.summary||'';
 return '<article class="r18-case"><div><b>#'+r11E(r.id)+' · '+r11E(r18LogName(r.actor))+' → '+r11E(r18LogName(r.target))+'</b><span class="r11-pill">'+r11E(r.status)+'</span></div><small>呈报 '+r18Tick(r.filedTick)+' · 可审 '+r18Tick(r.readyTick)+(r.deadlineTick!=null?' · 截止 '+r18Tick(r.deadlineTick):'')+'</small><p>'+r11E(r.reason||'未填写根由')+'</p>'+(evidence?'<p>案据：'+r11E(evidence)+'</p>':'<p>暂无已记录客观证据。</p>')+(r.decisionReason?'<p>裁决：'+r11E(r.decisionReason)+'</p>':'')+(can?'<div class="r18-case-actions"><button type="button" data-r18-review="'+r11E(r.id)+'" data-r18-approve="yes"'+(ready?'':' disabled')+'>核准成立</button><button type="button" data-r18-review="'+r11E(r.id)+'" data-r18-approve="no"'+(ready?'':' disabled')+'>驳回弹章</button>'+(ready?'':'<small>尚未到案</small>')+'</div>':'')+'</article>';
 }).join('');
}
let r18SelectedContact='';
function roleInteractionDesk(id=r18SelectedContact){return typeof r19ReadSnapshot==='function'?r19ReadSnapshot(()=>roleInteractionDeskSnapshot(id)):roleInteractionDeskSnapshot(id);}
function roleInteractionDeskSnapshot(id=r18SelectedContact){
 const own=ledger.playerActor,profile=ledger.interactionProfile?.(),contacts=r18ContactList(),target=contacts.find(c=>c.id===id)||null;
 r18SelectedContact=target?.id||'';
 if(!profile){roleNotice='人际交互暂不可用。';roleHome();return;}
 const vault=ledger.personalTreasury?.(own),sway=profile.sway,active=sway?'<div class="r18-sway"><small>正在拉拢</small><b>'+r11E(r18LogName(sway.target))+'</b><span>剩余 '+r11N(sway.remaining)+' 季度</span>'+(ledger.stopSway?'<button type="button" data-r18-stop-sway>中止拉拢</button>':'')+'</div>':'<div class="r18-sway"><small>拉拢计划</small><b>暂无进行中</b><span>可选择一人建立长期关系</span></div>';
 const log=(profile.logs||[]).slice(-20).reverse().map(e=>'<article class="r18-event"><small>'+r18LogDate(e)+' · '+r11E(R18_ACTIONS[e.kind]||e.kind)+'</small><b>'+r11E(r18LogName(e.actor))+' → '+r11E(r18LogName(e.target))+'</b><p>'+r11E(e.detail||'')+'</p>'+(Number.isFinite(e.amount)?'<span>涉及 '+r11N(e.amount)+' 贯</span>':'')+'</article>').join('');
 const title=BY[own]?.name||'本人';
 const options=contacts.map(c=>'<option value="'+r11E(c.id)+'" '+(c.id===target?.id?'selected':'')+'>'+r11E((c.name||r18LogName(c.id))+(c.office?' · '+c.office:'')+(c.area?' · '+nameOf(c.area):''))+'</option>').join('');
 const favor=target&&ledger.relationships?.favor,dual=typeof favor==='function'?'<div class="r18-favor"><div><small>我对'+r11E(target.name||r18LogName(target.id))+'的好感</small><b>'+r11N(ledger.relationships.favor(own,target.id))+'</b></div><div><small>对方对我的好感</small><b>'+r11N(ledger.relationships.favor(target.id,own))+'</b></div></div>':'';
 const targetCard=target?'<div class="r18-target-card">'+(typeof r13PortraitMini==='function'?(roleAccess.canSeePerson(target.id)?'<button type="button" class="r102-preview-avatar-button" data-person="'+r11E(target.id)+'" aria-label="'+r11E((target.name||'人物')+'的档案')+'">'+r13PortraitMini(BY[target.id],'r18-contact-avatar',(target.name||'—').slice(0,1))+'</button>':r13PortraitMini(BY[target.id],'r18-contact-avatar',(target.name||'—').slice(0,1))):'')+'<div><small>当前交互对象</small><b>'+r11E(target.name||r18LogName(target.id))+'</b><span>'+r11E(target.office||'')+' '+r11E(target.area?nameOf(target.area):'')+'</span></div>'+(roleAccess.canSeePerson(target.id)?'<button type="button" data-person="'+r11E(target.id)+'">人物档案 ›</button>':'')+'</div>':'';
 roleFrame('人际交互 · '+title,'<div class="r10-topnav"><button data-role-home>‹ 我的人物</button><button class="on" data-r18-open-interaction="'+r11E(target?.id||'')+'">人际交互</button><button data-role-scroll="r18-cases">弹劾案卷</button><button data-role-scroll="r18-logs">往来记录</button></div><section id="r18-interaction" class="r18-interaction-desk"><div class="r18-interaction-head"><div><small>人物经营 · 本人私务</small><h3>往来与谋略</h3><p>只可选择依法能接触的人物；私人金库与交互结果以实际记录为准。</p></div><div class="r18-vault"><small>本人实际私库余额</small><b>'+r12Money(vault?.balance)+'</b></div>'+active+'</div><div class="r18-interaction-grid"><section class="r11-card"><header><div><small>选择联络对象</small><h3>交往与行动</h3></div></header><div class="r11-inner"><label class="r18-target-label">搜索联系人<input id="r18-contact-search" type="search" placeholder="姓名、官职或辖区"></label><label class="r18-target-label">可接触人物 · '+contacts.length+' 人<select id="r18-target"><option value="">请选择人物</option>'+options+'</select></label>'+targetCard+dual+r18ActionForm(target?.id,profile)+'</div></section><div class="r18-interaction-rail"><section class="r11-card" id="r18-cases"><header><div><small>正式案卷</small><h3>弹劾与核议</h3></div></header><div class="r11-inner">'+r18CaseRows(profile)+'</div></section><section class="r11-card" id="r18-logs"><header><div><small>本人往来记录</small><h3>交互履历</h3></div></header><div class="r11-inner">'+(log||'<p class="r11-empty">暂无交互记录。</p>')+'</div></section></div></div></section>','interactions');
}
function r18Bind(root,act){
 r19BindTraits(root);const actor=ledger.playerActor;
 root.querySelectorAll('[data-r18-open-interaction]').forEach(b=>b.onclick=()=>roleInteractionDesk(b.dataset.r18OpenInteraction||''));
 const picker=root.querySelector('#r18-target'),search=root.querySelector('#r18-contact-search');if(picker)picker.onchange=()=>roleInteractionDesk(picker.value);if(picker&&search)search.oninput=()=>{const q=search.value.trim();for(const opt of picker.options)opt.hidden=!!(q&&opt.value&&opt.value!==picker.value&&!opt.textContent.includes(q));};
 root.querySelectorAll('form[data-r18-study]').forEach(f=>f.onsubmit=e=>{e.preventDefault();const path=f.elements.path.value;act(()=>actor===ledger.playerActor&&['行政','军事','外交'].includes(path)&&ledger.chooseStudy?ledger.chooseStudy(path):r11Fail('只能修改本人研习方向。'));});
 root.querySelectorAll('form[data-r18-interact]').forEach(f=>{
  const kind=f.elements.kind,amount=f.elements.amount,reason=f.elements.reason;
  const update=()=>{const money=['gift','bribe'].includes(kind.value),complaint=kind.value==='impeach';amount.disabled=!money;amount.required=money;f.querySelector('[data-r18-amount]').hidden=!money;reason.disabled=!complaint;reason.required=complaint;f.querySelector('[data-r18-reason]').hidden=!complaint;};
  kind.onchange=update;update();f.onsubmit=e=>{e.preventDefault();const target=f.dataset.r18Interact,k=kind.value;act(()=>{if(actor!==ledger.playerActor||!ledger.interactionReachable?.(target)||!R18_ACTIONS[k]||!ledger.interact)return r11Fail('当前无权与该人物交互。');const options={};if(['gift','bribe'].includes(k))options.amount=Number(amount.value);if(k==='impeach')options.reason=reason.value.trim();return ledger.interact(target,k,options);});};
 });
 root.querySelectorAll('[data-r18-stop-sway]').forEach(b=>b.onclick=()=>act(()=>actor===ledger.playerActor&&ledger.stopSway?ledger.stopSway():r11Fail('仅本人可停止拉拢。')));
 root.querySelectorAll('[data-r18-review]').forEach(b=>b.onclick=()=>act(()=>{if(actor!==ledger.playerActor||roleCurrent().office!=='吏部尚书'||!ledger.reviewInteraction)return r11Fail('只有吏部可以核议弹章。');const profile=ledger.interactionProfile?.(),r=(profile?.cases||[]).concat(profile?.ministerInbox||[]).find(x=>String(x?.id)===b.dataset.r18Review);if(!r||!profile?.ministerInbox?.some(x=>x.id===r.id)||r.status!=='待审'||!(ledger.tick>=r.readyTick))return r11Fail('尚未到案或该案件已经处理。');return ledger.reviewInteraction(r.id,b.dataset.r18Approve==='yes');}));
}


/* V0.19 compact traits with accessible hover, focus and touch details. */
const r19TraitLevel=t=>Math.max(1,Math.min(3,Number(t.level)||1));
const r19TraitMax=t=>Math.max(r19TraitLevel(t),Math.min(3,Number(t.maxLevel)||(t.category==='研习'?3:1)));
const r19SlotMax=d=>Math.max(1,Math.min(12,Number(d.slotsMax)||12));
const r19SlotUsed=d=>Math.min(r19SlotMax(d),Math.max(0,Number.isFinite(d.slotsUsed)?d.slotsUsed:(d.traits||[]).length));
function r19TraitButton(t,compact=false,historicalBasis=null){
 const level=r19TraitLevel(t),max=r19TraitMax(t),name=t.name||'未名特质',description=t.description||'暂无效果说明',category=t.category||'特质',path=t.path||'',rarity=t.rarity||'',icon=t.icon||name.slice(0,1),history=t.origin==='history'&&historicalBasis?historicalBasis:null,label=[name,category,path,rarity,'等级 '+level+'/'+max,description,history?.basis,history?.note,history?.source].filter(Boolean).join(' · ');
 const pips=Array.from({length:max},(_,i)=>'<i'+(i<level?' class="filled"':'')+'></i>').join('');
 return '<button type="button" class="r19-trait-tile'+(compact?' r19-compact':'')+'" data-r19-trait="'+r11E(t.id||name)+'" data-r18-trait="'+r11E(t.id||name)+'" data-r19-name="'+r11E(name)+'" data-r19-description="'+r11E(description)+'" data-r19-category="'+r11E(category)+'" data-r19-path="'+r11E(path)+'" data-r19-rarity="'+r11E(rarity)+'" data-r19-origin="'+r11E(t.origin||'')+'" data-r19-basis="'+r11E(history?.basis||'')+'" data-r19-note="'+r11E(history?.note||'')+'" data-r19-source="'+r11E(history?.source||'')+'" data-r19-level="'+level+'" data-r19-max="'+max+'" aria-label="'+r11E(label)+'" aria-haspopup="true"><span class="r19-trait-glyph" aria-hidden="true">'+(typeof traitBadgeV021==='function'?(traitBadgeV021(t.id)||r11E(icon)):r11E(icon))+'</span><span class="r19-trait-pips" aria-hidden="true">'+pips+'</span></button>';
}
function r19TraitSlots(d,compact=false){
 const list=Array.isArray(d.traits)?d.traits:[],max=r19SlotMax(d),used=r19SlotUsed(d),empty=compact?'':Array.from({length:Math.max(0,max-used)},()=>'<span class="r19-empty-slot" aria-label="空余特质槽位">·</span>').join('');
 return '<div class="r19-trait-slots'+(compact?' r19-compact-slots':'')+'">'+list.slice(0,max).map(t=>r19TraitButton(t,compact,d.historicalBasis)).join('')+empty+'</div>';
}
let r19TooltipAbort=null;
function r19ClearTooltip(){const old=document.getElementById('r19-trait-tooltip');if(old){document.querySelector('[aria-describedby="r19-trait-tooltip"]')?.removeAttribute('aria-describedby');old.remove();}}
function r19BindTraits(root){
 r19TooltipAbort?.abort();r19ClearTooltip();const abort=new AbortController();r19TooltipAbort=abort;const opts={signal:abort.signal};let active=null,pinned=false;
 const hide=()=>{r19ClearTooltip();active=null;pinned=false;};window.r19TooltipDismiss=hide;
 const show=(button,pin=false)=>{
  if(!button?.isConnected)return;
  if(active===button&&document.getElementById('r19-trait-tooltip')){pinned=pin;return;}
  r19ClearTooltip();window.V021DetailTooltip?.hide();window.V023PersonPreview?.hide();active=button;pinned=pin;
  const dat=button.dataset,tip=document.createElement('div');tip.id='r19-trait-tooltip';tip.setAttribute('role','tooltip');tip.className='r19-trait-tooltip';
  const meta=[dat.r19Category,dat.r19Rarity,dat.r19Path,'等级 '+dat.r19Level+'/'+dat.r19Max].filter(Boolean).join(' · ');
  const history=dat.r19Origin==='history'&&(dat.r19Basis||dat.r19Note||dat.r19Source)?'<div class="r20-trait-basis"><small>历史开局依据 · 游戏抽象</small><b>'+r11E(dat.r19Basis)+'</b><p>'+r11E(dat.r19Note)+'</p>'+(dat.r19Source?'<small class="r20-trait-source">出处：'+r11E(dat.r19Source)+'</small>':'')+'</div>':'';
  tip.innerHTML='<header><span class="r19-tooltip-glyph">'+(typeof traitBadgeV021==='function'?(traitBadgeV021(dat.r19Trait)||r11E(button.querySelector('.r19-trait-glyph')?.textContent||'')):r11E(button.querySelector('.r19-trait-glyph')?.textContent||''))+'</span><div><b>'+r11E(dat.r19Name)+'</b><small>'+r11E(meta)+'</small></div></header><p>'+r11E(dat.r19Description)+'</p>'+history;
  document.body.append(tip);button.setAttribute('aria-describedby',tip.id);
  const r=button.getBoundingClientRect(),box=tip.getBoundingClientRect(),gap=9;
  const left=Math.max(gap,Math.min(innerWidth-box.width-gap,r.left+(r.width-box.width)/2));
  let top=r.bottom+gap;if(top+box.height>innerHeight-gap)top=Math.max(gap,r.top-box.height-gap);
  tip.style.left=left+'px';tip.style.top=top+'px';
 };
 root.querySelectorAll('[data-r19-trait]').forEach(button=>{
  button.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!pinned)show(button);},opts);
  button.addEventListener('pointerleave',()=>{if(active===button&&!pinned&&document.activeElement!==button)hide();},opts);
  button.addEventListener('focus',()=>{if(active!==button)show(button);},opts);
  button.addEventListener('blur',()=>{if(active===button)hide();},opts);
  button.addEventListener('click',e=>{e.preventDefault();if(active===button&&pinned)hide();else show(button,true);},opts);
 });
 document.addEventListener('pointerdown',e=>{if(active&&!active.contains(e.target))hide();},opts);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){hide();e.preventDefault();e.stopPropagation();}},{...opts,capture:true});
 root.addEventListener('scroll',()=>{if(active)hide();},{...opts,capture:true});
 window.addEventListener('resize',()=>{if(active)hide();},opts);
}
