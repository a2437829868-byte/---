/* V0.5 quarterly political clock. Fiscal harvest, recurring annual salaries,
 * maintenance, population, training and levy remittances settle once at winter-end.
 * Engineering progress is paid from reserved funds at the close of every quarter.
 * Monetary transfers/reservations are ledger entries, not revenue. */
function approvalTiers(chain,origin='州'){
 let previous='',tier=0;
 return chain.map(agency=>{
  const group=['州牧','太守'].includes(agency)?'local':agency==='皇帝'?'emperor':'central';
  if(group!==previous){
   tier=group==='local'?Math.max(1,tier+1):group==='central'?Math.max(origin==='郡'?2:1,tier+1):Math.max(1,tier+1);
   previous=group;
  }
  return Math.min(3,tier);
 });
}
function makeTreasury(world,counties,seats,officers,closedFerries) {
 const EMPIRE='帝国', books={},plans={},buildings={},requests=[],orders=[],journal=[],movements={};
 const armyReform=typeof BATTLE_V029!=='undefined'&&typeof ARMY_RULES_V029!=='undefined';let armyReports=[],armyPoliticalEvents=[],lastArmyPoliticalTick=-1,armyInternal=false;
 const tacticsModel=armyReform&&typeof TACTICS_V030!=='undefined'?TACTICS_V030:null;
 const tacticsCatalog=tacticsModel?.buildCatalog(Object.values(officers))||null;
 let commandStudies=[];
 const progression=tacticsModel?.makeProgression({catalog:tacticsCatalog,people:Object.values(officers),lookupBattle:id=>armyReports.find(r=>String(r.id)===id&&r.settled===true),lookupStudy:id=>commandStudies.find(r=>r.id===id)})||null;
 const commandProgression=id=>{const p=progression?.profile(id);return p?{...p,aptitude:tacticsCatalog.mainByActor[id]?.aptitude||null}:null;};

 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), round=Math.round, copy=o=>JSON.parse(JSON.stringify(o));
 const areaKeys=Object.keys(counties), provinceNames=world.provinces.map(p=>p.name), areas=[EMPIRE,...provinceNames,...areaKeys];
 const scope=a=>a===EMPIRE?'帝国':counties[a]?'郡':seats.provinces[a]?'州':null;
 const prov=a=>scope(a)==='郡'?a.split('/')[0]:a;
 const account=(money=0,grain=0)=>({money,grain,support:70,readiness:65,tax:1,army:1});
 let year=1,quarter=1,engineeringThroughTick=-1,quarterEngineering=0,seq=0,lastSettlement=null,geographyReady=false,taxCap=2,geo={connected:()=>true,hasTrade:()=>true,arable:k=>['稻','麦','粟','黍','豆'].some(x=>[1,2,3].some(i=>counties[k]?.['product'+i]===x)),water:()=>false,roadEdges:()=>[],route:()=>[],routeCost:()=>0,edgeOpen:()=>true};
 books[EMPIRE]=account();
 for(const p of world.provinces){
  books[p.name]=account();plans[p.name]={keys:areaKeys.filter(k=>prov(k)===p.name),year,audit:'',report:''};
  movements[p.name]={location:plans[p.name].keys[0],pending:null};
  for(const k of plans[p.name].keys){
   const money=round(LAND_DATA[k].population*.1375), part=Math.floor(money*.10);
   const initialGrain=round(LAND_DATA[k].population*.10);books[k]=account(money-2*part,Math.floor(initialGrain*.80));books[p.name].grain+=Math.floor(initialGrain*.17);books[EMPIRE].grain+=initialGrain-Math.floor(initialGrain*.80)-Math.floor(initialGrain*.17);
   books[p.name].money+=part;books[EMPIRE].money+=part;
  }
 }
 for(const a of areas)buildings[a]={};
 const getBuilding=(a,id)=>buildings[a]?.[id]||{level:0,condition:100,operating:1,edges:[]};
 const level=(a,id)=>getBuilding(a,id).level;
 const value=(a,id)=>{const b=getBuilding(a,id),def=BUILDING_BY[id];return def&&b.level&&b.condition>=40?buildingValue(def,b.level)*b.operating:0};
 const item=(a,id)=>!!books[a]&&buildingAvailable(BUILDING_BY[id],a);
 const house=(a,role)=>scope(a)==='州'?seats.provinces[a][role]:role==='太守'?seats.commanderies[a]:seats.staff[a]?.[role];
 const court=office=>seats.court.find(s=>s.office===office);
 const ministry={'工部':'工部尚书','户部':'户部尚书','吏部':'吏部尚书','兵部':'兵部尚书','礼部':'礼部尚书','刑部':'刑部尚书','中书令':'中书令','尚书令':'尚书令','侍中':'侍中','皇帝':'皇帝'};
 const actorFor=(a,gov)=>gov==='太守'&&scope(a)==='郡'?house(a,'太守')?.actor:gov==='州牧'&&!ownIndependentCounty(a)?house(prov(a),'州牧')?.actor:ministry[gov]&&realm(a)===EMPIRE?court(ministry[gov])?.actor:null;
 const officerFactor=(a,dim='admin')=>{
  let s=scope(a)==='郡'?house(a,'郡丞'):scope(a)==='州'?house(a,'州别驾'):court('工部尚书');
  let o=officers[s.actor];return .8+(dim==='admin'?o.admin:o.dims[dim])/250;
 };
 const militaryFactor=a=>.8+officers[house(a,scope(a)==='州'?'都督':'都尉').actor].dims.意志/250;
 const ok=(extra={})=>({ok:true,...extra}),fail=message=>({ok:false,message});
 const clockTick=()=>4*(year-1)+quarter-1;
 const calendarLabel=()=>('第'+year+'年·'+['春','夏','秋','冬'][quarter-1]+'（第'+quarter+'季度）');
 const openGrantStatus=r=>['待审核','部分拨付','待款'].includes(r.status);
 const isGrant=r=>!!r&&!Array.isArray(r.chain)&&typeof r.resource==='string'&&typeof r.parent==='string';
 function caseTiming(r){
  if(!r)return {tier:0,ready:false,readyTick:null,nextTick:null,age:0,deadlineTick:null,remaining:0,overdue:false};
  const at=clockTick(),start=Number.isSafeInteger(r.submittedTick)?r.submittedTick:at,deadline=Number.isSafeInteger(r.deadlineTick)?r.deadlineTick:start+3;
  const tier=isGrant(r)?1:r.tierByStep?.[r.step]??r.tierByStep?.at(-1)??0;
  const readyTick=Number.isSafeInteger(r.readyTick)?r.readyTick:start+Math.max(1,tier);
  const active=isGrant(r)?openGrantStatus(r):r.status==='待审核';
  return {tier,ready:active&&at>=readyTick&&at<=deadline&&readyTick<=deadline,readyTick,nextTick:readyTick,age:Math.max(0,at-start),
   submittedTick:start,deadlineTick:deadline,remaining:Math.max(0,deadline-at),overdue:r.status==='逾期'||active&&(at>deadline||readyTick>deadline),currentTick:at};
 }
 function initializeTiming(r,rebase=false){
  const at=clockTick(),grant=isGrant(r),level=r.originLevel||(r.kind==='appointment'&&scope(r.area)==='郡'&&!ownIndependentCounty(r.area)?'州':scope(r.area));
  r.originLevel=level;r.submittedTick=at;r.submittedQuarter=quarter;r.submittedYear=year;r.deadlineTick=at+3;
  if(grant){r.tierByStep=[1];r.readyTick=at+1;}
  else{
   const tiers=approvalTiers(r.chain,level);
   // Old saves retain accomplished reviews but restart transit for unfinished ones;
   // historical approvals are never auto-executed or erased.
   if(rebase&&r.step>0&&r.step<tiers.length){const base=tiers[r.step];r.tierByStep=tiers.map((n,i)=>i<r.step?0:n-base+1);}
   else r.tierByStep=tiers;
   r.readyTick=at+Math.max(1,r.tierByStep[r.step]??1);
  }
  r.tier=grant?1:r.tierByStep[r.step]??r.tierByStep.at(-1)??0;
 }
 function expireCases(){
  const at=clockTick();
  for(const r of requests)if(r.status==='待审核'&&caseTiming(r).overdue){r.status='逾期';r.expiredTick=at;r.message='三季度审核时限届满；剩余机关不再执行，需重新呈请';}
  for(const r of grants)if(openGrantStatus(r)&&caseTiming(r).overdue){r.status='逾期';r.expiredTick=at;r.message='请拨审核时限届满；已实付保留，未拨部分须重新请拨';}
 }
 function timingAfterReview(r,priorTier){
  if(r.step>=r.chain.length){r.approvedTick=clockTick();return;}
  const newTier=r.tierByStep[r.step];r.tier=newTier;
  r.readyTick=Math.max(r.submittedTick+newTier,clockTick()+(newTier>priorTier?1:0));
  if(r.readyTick>r.deadlineTick){r.status='逾期';r.expiredTick=clockTick();r.message='错过前序时限，剩余机关不能在三季度内到达；需重新呈请';}
 }
 const activeOrders=a=>orders.filter(o=>o.area===a&&o.status==='施工中');
 const awaitingActivation=o=>o.status==='已完成'&&Number.isInteger(o.activationYear)&&!o.activated;
 const pendingBuilding=(a,id)=>orders.find(o=>o.area===a&&o.building===id&&awaitingActivation(o))||null;
 const reserved=a=>activeOrders(a).reduce((n,o)=>n+o.remaining,0);
 const balanceTotal=resource=>Object.values(books).reduce((n,b)=>n+b[resource],0)+(resource==='money'?orders.filter(o=>o.status==='施工中').reduce((n,o)=>n+o.remaining,0):armyReform?Object.values(military.units).reduce((n,u)=>n+(u.grainCargo||0),0):0);
 const hasPeople=typeof PEOPLE_V04!=='undefined';
 let relationships=null,interactions=null;
 const traitModel=typeof TRAITS_V018!=='undefined'?TRAITS_V018:null;
 const officialOrder=typeof OFFICIAL_ORDER_V012==="undefined"?null:OFFICIAL_ORDER_V012;
 let rotationState={cycle:0,rows:[],recommendations:[],next:0};
 const aiState={lastYear:0,lastReviewTick:-1,history:[],memoranda:[],memoSeq:0},manualLocks=new Set();
 let aiEnabled=hasPeople&&typeof runOfficerAI==='function',inAI=false; let playerActor=null,playerLocked=false,selectedSeat=null,career=null,careerService=null;
 const nobleCatalog=Object.freeze([{level:0,name:"无爵",salary:0},{level:1,name:"关内侯",salary:500},{level:2,name:"亭侯",salary:1000},{level:3,name:"乡侯",salary:1800},{level:4,name:"县侯",salary:3000},{level:5,name:"郡公",salary:5000},{level:6,name:"王爵",salary:8000}].map(Object.freeze));
 const officeSalary={"皇帝":4000,"中书令":2400,"尚书令":2400,"侍中":2000,"州牧":1800,"州别驾":1200,"都督":1200,"刺史":1200,"太守":800,"郡丞":500,"都尉":500,"关将":500,"渡将":400,"渡尉":400};
 const roleSalary=role=>officeSalary[role]??(role.endsWith("尚书")?1800:0);
 function allSeatRefs(){return [...seats.court.map(t=>[EMPIRE,t]),...Object.entries(seats.provinces).flatMap(([a,p])=>["州牧","州别驾","都督","刺史"].map(role=>[a,p[role]])),...Object.entries(seats.commanderies),...Object.entries(seats.staff).flatMap(([a,p])=>["郡丞","都尉"].map(role=>[a,p[role]])),...Object.values(seats.posts||{}).map(t=>[t.area,t])].filter(([a,t])=>t?.actor);}
 function officeSeats(id){
  // Direct traversal: allocate only matching posts, not 509 intermediate tuples per query.
  if(!id)return [];const out=[],add=(area,t)=>{if(t?.actor===id)out.push({actor:id,office:t.office,area,level:scope(area)||"其他"});};
  for(const t of seats.court)add(EMPIRE,t);
  for(const [a,p] of Object.entries(seats.provinces))for(const role of ['州牧','州别驾','都督','刺史'])add(a,p[role]);
  for(const [a,t] of Object.entries(seats.commanderies))add(a,t);
  for(const [a,p] of Object.entries(seats.staff)){add(a,p.郡丞);add(a,p.都尉);}
  for(const t of Object.values(seats.posts||{}))add(t.area,t);return out;
 }
 function primarySeat(id){const p=officers[id],ss=officeSeats(id);return ss.find(t=>t.office===p?.office&&(t.area===p.area||t.area===EMPIRE))||ss[0]||null;}
 function syncPerson(id){const p=officers[id],r=primarySeat(id),t=r&&allSeatRefs().find(([a,t])=>a===r.area&&t.office===r.office)?.[1];if(!p)return;const previousPay=p.area==='全国'?EMPIRE:homeOf(p.area);if(books[previousPay])p.lastPayArea=previousPay;if(r){p.office=r.office;p.area=t.area;p.lastPayArea=homeOf(r.area);seats.unassigned=seats.unassigned.filter(x=>x!==id);}else{p.office=null;p.area=null;if(!seats.unassigned.includes(id))seats.unassigned.push(id);}delete p.troops;delete p.horses;if(t?.troops){p.troops=t.troops;p.horses=t.horses;}}
 function playerSeat(){return officeSeats(playerActor).find(t=>selectedSeat?.area===t.area&&selectedSeat?.office===t.office)||primarySeat(playerActor);}
 function selectPlayerSeat(area,office){const t=officeSeats(playerActor).find(t=>t.area===area&&t.office===office);if(!t)return fail("非本人职任");selectedSeat={area,office};return ok();}
 function legalSeatTitle(t){return officialOrder?officialOrder.seatTitle(t,a=>counties[a]?.name||a):t.office;}
 function initOfficialRank(id,mode='retain'){
  if(!officialOrder||!officers[id])return;
  const p=officers[id],best=officeSeats(id).filter(t=>t.office!=='皇帝').map(t=>officialOrder.rank(t.office)).sort((a,b)=>a.order-b.order)[0];
  if(best&&(!p.officialRank||best.order<p.officialRank.order||mode==='demote'))p.officialRank=best;
 }
 function officialStyle(id){
  const p=officers[id];if(!p)return {rank:'无散阶',grade:'未定品',appointments:[],noble:'无爵',conclusion:''};
  const ss=officeSeats(id),first=primarySeat(id),ordered=first?[first,...ss.filter(t=>t.area!==first.area||t.office!==first.office)]:ss;
  const appointments=ordered.map(t=>({...t,grade:officialOrder?.gradeOf(t.office)||'未定品',title:legalSeatTitle(t)}));
  const rank=p.officialRank||ordered.filter(t=>t.office!=='皇帝').map(t=>officialOrder?.rank(t.office)).filter(Boolean).sort((a,b)=>a.order-b.order)[0];
  const noble=nobleCatalog[p.nobleLevel||0]?.name||'无爵';
  const titles=appointments.map((t,i)=>(i?'兼领':t.office==='州牧'?'领':'')+t.title);
  const conclusion=first?.office==='皇帝'?'皇帝':[rank?.name,...titles,...(p.nobleLevel?[noble]:[])].filter(Boolean).join('、')||'候任';
  return {rank:rank?.name||'无散阶',grade:rank?.grade||'未定品',track:rank?.track||'',appointments,noble,conclusion};
 }
 function conclusion(id){if(officialOrder)return officialStyle(id).conclusion;const p=officers[id];if(!p)return "";const ss=officeSeats(id),first=primarySeat(id),ordered=first?[first,...ss.filter(t=>t.area!==first.area||t.office!==first.office)]:ss;return [...ordered.map((t,i)=>(t.office==="皇帝"?"":i?"兼领":"领")+(t.level==="州"?t.area:t.level==="郡"?(counties[t.area]?.name||t.area.split("/").at(-1)):t.level==="其他"?t.area:"")+(t.level==="州"&&t.area.endsWith("州")&&t.office.startsWith("州")?t.office.slice(1):t.office)),...(p.nobleLevel?[nobleCatalog[p.nobleLevel]?.name]:[])].filter(Boolean).join("、")||"候任";}
 function grantNoble(id,level,actor){const p=officers[id];if(actor!==court("皇帝")?.actor||id===actor||!p||!Number.isInteger(level)||!nobleCatalog[level])return fail("封爵须由天子裁定，爵等无效");if((p.nobleLevel||0)===level)return fail("爵等未改变");p.nobleLevel=level;log("封爵",EMPIRE,id,0,"money",nobleCatalog[level].name);return ok({message:"已定爵："+nobleCatalog[level].name});}
 const salaryEntry=(id,area,office)=>{const p=officers[id];p.salaryLedger??={};return p.salaryLedger[JSON.stringify([area,office])]??={area,office,annual:0,paid:0,arrears:0};};
 const officeGrossBase=Object.freeze({'皇帝':32000,'中书令':8000,'尚书令':8000,'侍中':8000,'州牧':30000,'州别驾':24000,'都督':18000,'刺史':12000,'太守':6000,'郡丞':5000,'都尉':3000,'关将':500,'渡将':400,'渡尉':400});
 function officeBudgetBase(office){return officeGrossBase[office]??(office.endsWith('尚书')?16000:office.endsWith('侍郎')?10000:8000);}
 function officialPayRule(office){
  const grossBase=officeBudgetBase(office),sc=['州牧','州别驾','都督','刺史'].includes(office)?'州':['太守','郡丞','都尉'].includes(office)?'郡':['关将','渡将','渡尉'].includes(office)?'要津':'中央';
  const factors=sc==='州'?[.8,1.5]:sc==='郡'?[.7,1.6]:[1,1],grossFloor=round(grossBase*factors[0]),grossMin=office==='都督'?grossFloor-round(grossFloor*100/700):grossFloor,grossMax=round(grossBase*factors[1]),net=officialOrder?officialOrder.officeNetSalary(office):roleSalary(office);
  return {policy:'个人法定职俸为固定官秩定额，'+(sc==='州'||sc==='郡'?'署衙基础总拨随当地人口变化':'署衙基础总拨固定')+'；公廨扩建提高实际员额、薪粮支出'+'；余下全为本署抽象幕僚小吏经费，先付幕僚，余额实发官员'+(office==='都督'?'；州府监察节省时总拨另有扣减':''),scope:sc,share:null,base:net,min:net,max:net,grossBase,grossMin,grossMax,variable:false,grossVariable:factors[0]!==factors[1]};
 }
 function officePayroll(a){return ownForecast(a).offices;}
 function payArea(p,primary){
  if(primary){const a=homeOf(primary.area);return books[a]?a:null;}
  if(p.lastPayArea&&books[p.lastPayArea])return p.lastPayArea;
  const past=Object.values(p.salaryLedger||{}).filter(x=>!['散阶俸','爵禄'].includes(x.office)&&Number.isInteger(x.lastYear)&&books[homeOf(x.area)]).sort((a,b)=>b.lastYear-a.lastYear);
  if(past.length)return homeOf(past[0].area);
  for(const a of [p.origin_location,p.home])if(a&&books[a])return a;
  return null;
 }
 function personalEntitlements(p,primary,ss=[]){
  const payer=payArea(p,primary),rank=p.officialRank||ss.filter(t=>t.office!=='皇帝').map(t=>officialOrder.rank(t.office)).sort((x,y)=>x.order-y.order)[0];
  const rankDue=primary?.office==='皇帝'?0:officialOrder.rankSalary(rank?.grade),nobleDue=nobleCatalog[p.nobleLevel||0]?.salary||0;
  return [{office:'散阶俸',kind:'rank',due:rankDue,payer,rankName:rank?.name||''},{office:'爵禄',kind:'noble',due:nobleDue,payer,nobleName:nobleCatalog[p.nobleLevel||0]?.name||''}].filter(r=>r.due>0);
 }
 function personalPayRoster(a){
  const by=new Map();for(const [area,t] of allSeatRefs()){const id=t.actor;if(!by.has(id))by.set(id,[]);by.get(id).push({actor:id,area,office:t.office});}
  const rows=[];for(const p of Object.values(officers)){const ss=by.get(p.id)||[],primary=ss.find(t=>t.office===p.office&&(t.area===p.area||t.area===EMPIRE))||ss[0]||null;
   // Filter by the actual payer before creating entitlement records. No cache
   // survives an appointment, change of rank, independence or load.
   if(primary?homeOf(primary.area)!==a:payArea(p,null)!==a)continue;
   for(const row of personalEntitlements(p,primary,ss))if(row.payer===a)rows.push({...row,id:p.id});
  }return rows;
 }
 function officePayLabel(area,office){return !scope(area)?'要津俸 · '+area:office==='州别驾'?'别驾署':office+'署';}
 function compensationV012(id){
  const p=officers[id];if(!p)return {annual:0,paid:0,arrears:0,lines:[]};
  const lines=Object.values(copy(p.salaryLedger||{}));for(const l of lines){l.annual=0;l.active=false;}
  for(const t of officeSeats(id)){
   const payer=homeOf(t.area),label=officePayLabel(t.area,t.office),pay=officePayroll(payer),alloc=officialOrder.institutionDistribute(pay[label]||0,pay[label]||0,officialOrder.officeNetSalary(t.office));
   let l=lines.find(x=>x.area===t.area&&x.office===t.office);if(!l){l={area:t.area,office:t.office,paid:0,arrears:0};lines.push(l);}
   Object.assign(l,{annual:alloc.personalDue,payer,active:true,isPrincipal:true,kind:'institution',appropriation:alloc.total,distributed:alloc.staffDue,statutory:officialOrder.officeNetSalary(t.office),ratio:null,staffRatio:null});
  }
  for(const row of personalEntitlements(p,primarySeat(id),officeSeats(id))){
   let l=lines.find(x=>x.area===row.payer&&x.office===row.office);if(!l){l={area:row.payer,office:row.office,paid:0,arrears:0};lines.push(l);}
   Object.assign(l,{annual:row.payer?row.due:0,nominal:row.due,payer:row.payer,active:true,kind:row.kind,rankName:row.rankName,nobleName:row.nobleName,unfunded:!row.payer});
  }
  return {annual:lines.reduce((n,x)=>n+x.annual,0),paid:lines.reduce((n,x)=>n+x.paid,0),arrears:lines.reduce((n,x)=>n+x.arrears,0),lines};
 }
 function compensation(id){if(officialOrder)return compensationV012(id);const p=officers[id];if(!p)return {annual:0,paid:0,arrears:0,lines:[]};const lines=Object.values(copy(p.salaryLedger||{}));for(const l of lines)l.annual=0;for(const t of officeSeats(id)){let l=lines.find(x=>x.area===t.area&&x.office===t.office);if(!l){l={area:t.area,office:t.office,paid:0,arrears:0};lines.push(l);}l.annual=roleSalary(t.office);}if(p.nobleLevel){let l=lines.find(x=>x.area===EMPIRE&&x.office==="爵禄");if(!l){l={area:EMPIRE,office:"爵禄",paid:0,arrears:0};lines.push(l);}l.annual=nobleCatalog[p.nobleLevel]?.salary||0;}return {annual:lines.reduce((n,x)=>n+x.annual,0),paid:lines.reduce((n,x)=>n+x.paid,0),arrears:lines.reduce((n,x)=>n+x.arrears,0),lines};}
 let personalInSettlement=0;
 const personalSum=()=>Object.values(officers).reduce((n,p)=>n+(p.personalCash?.balance||0),0);
 function creditPersonal(id,area,office,amount,arrears=false,payer=homeOf(area)){
  if(!Number.isSafeInteger(amount)||amount<=0)return;
  const p=officers[id];if(!p)throw Error('个人实收人物不存在');
  p.personalCash??={balance:0,entries:[]};const w=p.personalCash;
  if(!Number.isSafeInteger(w.balance+amount))throw Error('个人金库余额溢出');
  w.balance+=amount;w.entries.push({year,quarter,tick:clockTick(),area,payer,office,category:office==='爵禄'?'爵禄':office==='散阶俸'?'散阶俸':'实职俸',kind:arrears?'补发欠俸':'实际发俸',amount});personalInSettlement+=amount;
 }
 function personalTreasury(id){
  if(playerActor!==id||!officers[id])return null;
  const w=officers[id].personalCash||{balance:0,entries:[]},entries=copy(w.entries),current=entries.filter(e=>e.year===year),income=current.filter(e=>e.amount>0).reduce((n,e)=>n+e.amount,0),expense=current.filter(e=>e.amount<0).reduce((n,e)=>n-e.amount,0),last=entries.filter(e=>e.amount>0).at(-1)?.year??null;
  return {balance:w.balance,income,expense,net:income-expense,year,entries,lastIncomeYear:last,lastYearIncome:last?entries.filter(e=>e.year===last&&e.amount>0).reduce((n,e)=>n+e.amount,0):0};
 }
 function noteSalary(id,area,office,due,paid,detail=null){const l=salaryEntry(id,area,office);l.annual=due;l.paid+=paid;l.arrears+=due-paid;if(detail)Object.assign(l,detail);creditPersonal(id,area,office,paid,false,detail?.payer??homeOf(area));}
 function mark(kind,area){if(!inAI)manualLocks.add(kind+':'+area);}
 const stat=(p,k,d=50)=>{const n={'行政':'administration','军事':'military','外交':'diplomacy','廉洁':'integrity'}[k];return Math.max(0,(p?.stats?.[k]??d)+(p&&traitModel?traitModel.modifiers(p)[n]||0:0)+(p&&typeof EQUIPMENT_V027!=='undefined'?EQUIPMENT_V027.modifiers(p)[n]||0:0));};
 function schoolBonus(p){const seat=primarySeat(p.id),area=seat?homeOf(seat.area):payArea(p,null);return books[area]?sources(area).reduce((n,k)=>n+extra(k,tiers[scope(k)]+'_academy','study'),0)+regionalBonus(area,'study'):0;}
 function commandSchoolLevel(p){const seat=primarySeat(p.id),area=seat?homeOf(seat.area):payArea(p,null);return books[area]?Math.min(12,sources(area).reduce((n,k)=>{const id=tiers[scope(k)]+'_academy';return n+level(k,id)*operating(k,id);},0)):0;}
 function settleCommandStudy(p,result){
  if(!progression||!result?.ok||result.path!=='军事'||p.development?.lastYear!==year)return;
  const profile=commandProgression(p.id);if(!profile||profile.slots.length>=profile.unlockedSlots)return;
  const id='study:'+p.id+':'+year;if(commandStudies.some(x=>x.id===id))return;
  const record={id,actor:p.id,year,completed:true,path:'军事',schoolLevel:commandSchoolLevel(p),insight:p.stats?.悟性??50};
  commandStudies.push(record);const r=progression.recordStudy(p.id,id);if(!r.ok){commandStudies.pop();return;}record.learned=r.learned;record.chance=r.chance;
 }
 function developmentProfile(id){const p=officers[id];if(!p||!traitModel)return null;const school=schoolBonus(p);return {...traitModel.profile(p,school),schoolBonus:school,reason:p.npcStudyReason||(p.development?.path?'本人选择或沿用旧档主修':'待本人选择')};}
 function chooseStudy(path){if(!playerActor||!traitModel)return fail('先选择扮演人物');const p=officers[playerActor],r=traitModel.select(p,path,year);if(r.ok){delete p.npcStudyReason;playerLocked=true;}return r;}
 function chooseNPCStudy(p){
  // Role duty dominates opening specialization. Real fiscal/military condition and
  // personality affect later reevaluation; keep an unfinished three-year course.
  const office=p.office||'',a=p.area==='全国'?EMPIRE:homeOf(p.area),b=books[a],stats=p.stats||{},paths=traitModel.paths;
  const military=['都督','都尉','关将','渡将','渡尉','兵部尚书'].includes(office),diplomatic=['礼部尚书','中书令','侍中','吏部尚书'].includes(office),chief=['皇帝','州牧','太守','尚书令'].includes(office);
  const base=military?'军事':diplomatic?'外交':office?'行政':p.kind==='武'?'军事':paths.slice().sort((x,y)=>(stats[y]??50)-(stats[x]??50))[0];
  const score=Object.fromEntries(paths.map(k=>[k,(100-(stats[k]??50))*.22+(k===base?45:0)]));
  const reasons={[base]:office?'本职 '+office+' 需要'+base+'能力':'按个人现有专长择业'};
  if(b&&office){if((b.financeHealth??100)<65&&(chief||!military&&!diplomatic)){score.行政+=(65-b.financeHealth)*.55;reasons.行政=(reasons.行政?reasons.行政+'；':'')+'辖地财政状况需改善';}
   if((b.militaryHealth??100)<65&&(chief||military)){score.军事+=(65-b.militaryHealth)*.65;reasons.军事=(reasons.军事?reasons.军事+'；':'')+'辖地军务状况需改善';}}
  if((stats.野心??50)>=70||traitModel.has(p,'善交')){score.外交+=9;reasons.外交=(reasons.外交?reasons.外交+'；':'')+'拓展人脉与仕途';}
  if(traitModel.has(p,'果敢'))score.军事+=5;if(traitModel.has(p,'谨慎'))score.行政+=5;
  const d=traitModel.ensure(p);
  // Once all twelve slots are filled, favor a subject with remaining trainable ranks.
  if(Array.isArray(d.traits)&&d.traits.length>=12){
   for(const k of paths){const trainable=d.traits.some(t=>traitModel.catalog[t.id]?.path===k&&(t.level??1)<(traitModel.catalog[t.id]?.maxLevel??3));if(trainable){score[k]+=22;reasons[k]=(reasons[k]?reasons[k]+'；':'')+'已有特性仍可升阶';}}
  }
  const path=paths.slice().sort((x,y)=>score[y]-score[x]||paths.indexOf(x)-paths.indexOf(y))[0];
  return {path,score,reason:reasons[path]||'弥补当前能力短板'};
 }
 function syncNPCStudy(p,allowChange=false){
  if(!traitModel||!p||p.id===playerActor||(!playerActor&&p.id===court('皇帝')?.actor))return false;
  const d=traitModel.ensure(p);if(d.path&&(!allowChange||d.years<3||d.years%3!==0))return false;
  const choice=chooseNPCStudy(p);
  if(d.path&&d.path!==choice.path&&choice.score[choice.path]<choice.score[d.path]+12)return false;
  if(d.path===choice.path){if(!p.npcStudyReason)p.npcStudyReason=choice.reason;return false;}
  const result=traitModel.select(p,choice.path,year);if(result.ok)p.npcStudyReason=choice.reason;return result.ok;
 }
 function initializeNPCStudy(){if(traitModel)for(const p of Object.values(officers))syncNPCStudy(p,false);}
 function contactArea(t){return t?homeOf(t.area):null;}
 function interactionReach(actor,target,seatIndex=null){
  if(actor===target||!officers[actor]||!officers[target])return false;
  const a=seatIndex?(seatIndex.get(actor)||[]):officeSeats(actor),b=seatIndex?(seatIndex.get(target)||[]):officeSeats(target);
  if(!a.length)return false;
  return a.some(x=>{const aa=contactArea(x),ar=realm(aa);if(!ar)return false;
   if(!b.length){const h=officers[target].home||officers[target].origin_location;return aa===EMPIRE?ar===EMPIRE:!!h&&h===prov(aa)&&ar===realm(h);}
   return b.some(y=>{const bb=contactArea(y);if(!bb||realm(bb)!==ar)return false;
    return aa===EMPIRE||bb===EMPIRE&&scope(aa)==='州'||aa===bb||parent(aa)===bb||parent(bb)===aa||
       aa!==EMPIRE&&bb!==EMPIRE&&prov(aa)===prov(bb)&&scope(aa)==='州';
   });
  });
 }
 function interactionContacts(actor=playerActor){if(!actor)return [];const index=new Map();for(const [area,t] of allSeatRefs()){if(!index.has(t.actor))index.set(t.actor,[]);index.get(t.actor).push({area,office:t.office});}return Object.values(officers).filter(p=>interactionReach(actor,p.id,index)).map(p=>({id:p.id,name:p.name,office:p.office||'在野',area:p.area||p.home||''}));}
 function transferPrivate(actor,target,amount,kind){
  if(actor===target||!officers[actor]||!officers[target]||!Number.isSafeInteger(amount)||amount<=0||!['gift','bribe'].includes(kind))return false;
  const a=officers[actor],b=officers[target],aw=a.personalCash,bw=b.personalCash;
  if(!aw||aw.balance<amount||!Number.isSafeInteger((bw?.balance||0)+amount))return false;
  b.personalCash??={balance:0,entries:[]};
  const transferId=[clockTick(),actor,target,aw.entries.length].join('|'),label=kind==='bribe'?'贿赂':'送礼';
  const base={year,quarter,tick:clockTick(),area:null,payer:null,office:null,category:'人情往来',transferId};
  aw.balance-=amount;aw.entries.push({...base,kind:label+'支出',counterparty:target,amount:-amount});
  b.personalCash.balance+=amount;b.personalCash.entries.push({...base,kind:label+'收入',counterparty:actor,amount});
  return true;
 }
 function impeachmentEvidence(actor,target){const rs=career?.profile?.(target)?.records||[];return rs.filter(r=>r.score!==null&&r.score<45&&!r.legacy&&(actor===court('皇帝')?.actor||r.reviewers?.some(v=>v.actor===actor))).slice(-4).map(r=>({key:'exam:'+r.id,detail:r.year+'年 '+r.office+' 已考定 '+r.score+' 分',weight:r.score<25?65:40}));}
 function canCharacterImpeach(actor,target){const source=primarySeat(actor),dest=primarySeat(target);return !!source&&!!dest&&target!==court('皇帝')?.actor&&realm(contactArea(source))===EMPIRE&&realm(contactArea(dest))===EMPIRE&&interactionReach(actor,target);}
 function interactionProfile(){return playerActor&&interactions?interactions.profile(playerActor):{sway:null,logs:[],cases:[],pendingImpeachments:0};}
 function interact(target,kind,options={}){if(!playerActor||!interactions)return fail('先选择扮演人物');const r=interactions.act(playerActor,target,kind,options);if(r.ok)playerLocked=true;return r;}
 function stopSway(){if(!playerActor||!interactions)return fail('先选择扮演人物');const r=interactions.stopSway(playerActor);if(r.ok)playerLocked=true;return r;}
 function reviewInteraction(caseId,approve){if(!playerActor||!interactions)return fail('先选择扮演人物');const r=interactions.review(playerActor,caseId,approve);if(r.ok)playerLocked=true;return r;}
 function validateWallets(people,y,q){
  const pairs=new Map(),ids=new Set(people.map(p=>p.id));if(ids.size!==people.length)return false;
  for(const p of people){const w=p.personalCash;if(w===undefined)continue;
   if(!w||!Number.isSafeInteger(w.balance)||w.balance<0||!Array.isArray(w.entries))return false;
   let running=0;
   for(const e of w.entries){
    if(!e||!Number.isSafeInteger(e.amount)||e.amount===0||!Number.isInteger(e.year)||e.year<1||e.year>y||!Number.isInteger(e.quarter)||e.quarter<1||e.quarter>4||e.year===y&&e.quarter>q)return false;
    if(e.category==='人情往来'){
     if(typeof e.transferId!=='string'||!ids.has(e.counterparty)||e.counterparty===p.id||!['送礼','贿赂'].some(k=>e.kind===k+(e.amount>0?'收入':'支出')))return false;
     const list=pairs.get(e.transferId)||[];list.push({id:p.id,e});pairs.set(e.transferId,list);
    }else if(e.category==='装备打造'){
     if(e.amount>=0||!books[e.area]||e.payer!==null||e.kind!=='工坊打造'||!/^EQ[1-9]\d*$/.test(e.jobId||''))return false;
    }else if(e.amount<0||!books[e.payer]||!['实职俸','散阶俸','爵禄'].includes(e.category)||!['实际发俸','补发欠俸'].includes(e.kind))return false;
    running+=e.amount;if(!Number.isSafeInteger(running)||running<0)return false;
   }
   if(running!==w.balance)return false;
  }
  for(const list of pairs.values()){if(list.length!==2)return false;const [a,b]=list;if(a.id!==b.e.counterparty||b.id!==a.e.counterparty||a.e.amount!==-b.e.amount||a.e.year!==b.e.year||a.e.quarter!==b.e.quarter||a.e.kind.slice(0,2)!==b.e.kind.slice(0,2))return false;}
  return true;
 }
 function refreshSeatStats(){
  const sync=o=>{if(!o||typeof o!=='object')return;if(o.actor&&officers[o.actor]){o.name=officers[o.actor].name;o.admin=officers[o.actor].admin;return;}Object.values(o).forEach(sync);};sync(seats);
 }
 let equipment=null;
 const military=makeMilitary(seats,officers,{capital:world.capital_commandery,commandReform:armyReform,tick:clockTick,realm:a=>realm(a),equipmentBonus:(key,u)=>equipment?.unitBonus(key,u)||{combatBonus:0,coverage:{weapon:0,armor:0,mount:0},equipment:[]}});
 const initialMilitary=military.saveState();
 // Rates belong to the paying jurisdiction, not the receiving parent.
 const defaultRate=a=>({money:provinceNames.includes(a)?.4:.3,grain:provinceNames.includes(a)?.4:.3});
 const rates=Object.fromEntries([...provinceNames,...areaKeys].map(a=>[a,defaultRate(a)]));
 const pendingRates={},grants=[],history={},current={},archives={},groupArchives={};
 const sumObj=o=>Object.values(o||{}).reduce((n,x)=>n+x,0), add=(obj,label,n)=>{if(n)obj[label]=(obj[label]||0)+n};
 const populations=Object.fromEntries(areaKeys.map(k=>[k,LAND_DATA[k].population])),lastGrowth={};
 const ownIndependentCounty=a=>scope(a)==='郡'&&books[a]?.status==='独立';
 function realm(a){if(a===EMPIRE)return EMPIRE;if(!scope(a))return null;if(books[a]?.status==='独立')return a;return scope(a)==='郡'&&books[prov(a)]?.status==='独立'?prov(a):EMPIRE;}
 const parent=a=>a===EMPIRE||books[a]?.status==='独立'?null:scope(a)==='州'?EMPIRE:prov(a);
 if(hasPeople)relationships=PEOPLE_V04.makeRelationships({people:Object.values(officers),appointments:seats,realm:a=>realm(a),parent:a=>parent(a)});
 const subordinates=p=>(plans[p]?.keys||[]).filter(k=>parent(k)===p);
 const memberAreas=a=>a===EMPIRE?areas.filter(k=>realm(k)===EMPIRE):plans[a]?[a,...subordinates(a)]:[a];
 const localAgency=a=>ownIndependentCounty(a)?'太守':'州牧';
 const localActor=a=>ownIndependentCounty(a)?house(a,'太守')?.actor:house(prov(a),'州牧')?.actor;
 const sameRealm=(a,b)=>realm(a)!==null&&realm(a)===realm(b);
 const directChildren=a=>(a===EMPIRE?provinceNames:subordinates(a)).filter(k=>parent(k)===a&&sameRealm(a,k));
 const rateFor=a=>rates[a]||defaultRate(a);
 const nextRate=a=>pendingRates[a]&&pendingRates[a].parent===parent(a)&&sameRealm(a,pendingRates[a].parent)?pendingRates[a]:rateFor(a);
 const rateValue=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=.8&&Math.abs(v*100-Math.round(v*100))<1e-7;
 const validPair=r=>!!r&&rateValue(r.money)&&rateValue(r.grain);
 const remitBusy=a=>requests.some(r=>r.kind==='remit'&&r.area===a&&['待审核','待生效'].includes(r.status))||directChildren(a).some(k=>pendingRates[k]?.parent===a);
 function verifyRemitRows(a,rows){
  if(![EMPIRE,...provinceNames].includes(a)||!Array.isArray(rows)||!rows.length)return false;
  const kids=new Set(directChildren(a)),seen=new Set();
  for(const r of rows){
   if(!r||!kids.has(r.area)||seen.has(r.area)||!validPair(r))return false;seen.add(r.area);
   const old=rateFor(r.area);if(Math.abs(Math.round(r.money*100)-Math.round(old.money*100))>15||Math.abs(Math.round(r.grain*100)-Math.round(old.grain*100))>15)return false;
  }
  return true;
 }
 function syncPopulation(){
  for(const k of areaKeys)counties[k].population=String(populations[k]);
  for(const p of world.provinces){p.population=plans[p.name].keys.reduce((n,k)=>n+populations[k],0);seats.provinces[p.name].population=p.population;}
 }
 function reconcileJurisdictions(){
  for(const req of requests)if(['待审核','待资金','待生效'].includes(req.status)&&(req.realm??EMPIRE)!==realm(req.area)){req.status='撤销';req.message='辖区政权已改变，原审批链失效；当地可按新权限办理';}
  for(const g of grants)if(['待审核','部分拨付','待款'].includes(g.status)&&(parent(g.area)!==g.parent||!sameRealm(g.area,g.parent))){g.status='撤销';}
  for(const p of provinceNames)if(plans[p].audit&&plans[p].audit!=='州府'&&!subordinates(p).includes(plans[p].audit))plans[p].audit='';
 }

 const specialOwners={'萧关':'雍州','大散关':'直隶','武关':'直隶','潼关':'直隶','剑门关':'益州','井陉关':'冀州','雁门关':'并州','玉门关':'凉州','夔门':'益州','榆关':'幽州','蒲津渡':'直隶','风陵渡':'直隶','孟津渡':'豫州','白马津':'兖州','沙市渡':'荆州','城陵矶渡':'荆州','采石渡':'扬州','瓜洲渡':'扬州'};
 // Local treasuries pay once for raising a field unit. Central payroll
 // follows that unit wherever it marches; the garrison stays in the local book.
 const fieldKeys=()=>Object.keys(military.units).filter(k=>military.units[k].mobile);
 const ownedUnits=a=>armyReform?[...(a===EMPIRE?[]:[a,...Object.keys(specialOwners).filter(k=>specialOwners[k]===a&&military.units[k])]),...fieldKeys().filter(k=>(military.units[k].owner||EMPIRE)===a&&!military.units[k].faction)]:a===EMPIRE?fieldKeys():[a,...Object.keys(specialOwners).filter(k=>specialOwners[k]===a&&military.units[k])];
 const homeOf=k=>specialOwners[k]||k;
 const armyOwner=k=>military.units[k]?.mobile?military.units[k].owner||EMPIRE:homeOf(k);
 function equipmentActor(a){return a===EMPIRE?court('兵部尚书')?.actor:scope(a)==='州'?house(a,'都督')?.actor:scope(a)==='郡'?house(a,'都尉')?.actor:null;}
 function equipmentSeatOwn(a,actor,internal=false){
  if(!books[a]||!officers[actor])return false;
  const role=a===EMPIRE?'兵部尚书':scope(a)==='州'?'都督':'都尉';
  const held=actor===playerActor&&!internal?[playerSeat()].filter(Boolean):officeSeats(actor);
  return held.some(t=>t.area===a&&(t.office===role&&actor===equipmentActor(a)||a===EMPIRE&&t.office==='皇帝'&&actor===court('皇帝')?.actor));
 }
 function equipmentCraftArea(id){const seat=id===playerActor?playerSeat():primarySeat(id),area=seat?homeOf(seat.area):payArea(officers[id]||{},null);return books[area]?area:null;}
 function equipmentManaged(a,t){
  if(!t||!books[a])return false;if(t.office==='皇帝')return true;
  const own=homeOf(t.area);if(t.area===EMPIRE)return realm(a)===EMPIRE;
  return sameRealm(own,a)&&(own===a||scope(own)==='州'&&parent(a)===own);
 }
 function canReadEquipmentArsenal(a){if(!playerActor)return !!books[a];const t=playerSeat();return equipmentManaged(a,t)&&['皇帝','中书令','尚书令','侍中','兵部尚书','州牧','都督','太守','都尉','关将','渡将','渡尉'].includes(t.office);}
 function canReadEquipmentWorkshop(a){if(canReadEquipmentArsenal(a))return true;const t=playerSeat();return equipmentManaged(a,t)&&['工部尚书','州别驾','郡丞'].includes(t.office);}
 function canSeeEquipmentPerson(id){return !playerActor||id===playerActor||playerSeat()?.office==='皇帝'||interactionReach(playerActor,id);}
 function equipmentPublicAvailable(a){const available=buildingFundsAvailable(a);return a===EMPIRE?Math.min(available,Math.max(0,threshold('兵部','money')-1)):available;}
 function equipmentDebitPublic(a,cost,label,jobId){
  if(!Number.isSafeInteger(cost)||cost<=0||equipmentPublicAvailable(a)<cost)return false;
  books[a].money-=cost;fiscalRecord(a,'money','expense','军器造作 · '+label,cost);log('军器造作',a,jobId,cost,'money',label);return true;
 }
 function equipmentDebitPrivate(actor,a,cost,label,jobId){
  const p=officers[actor],w=p?.personalCash;if(!w||!Number.isSafeInteger(cost)||cost<=0||w.balance<cost||equipmentCraftArea(actor)!==a)return false;
  w.balance-=cost;w.entries.push({year,quarter,tick:clockTick(),area:a,payer:null,office:null,category:'装备打造',kind:'工坊打造',jobId,itemName:label,amount:-cost});return true;
 }
 function canSetArmyFlag(key){const seat=playerSeat(),unit=military.units[key];return !!playerActor&&(armyReform&&unit?.kind==='field'?unit.commander===playerActor&&military.commandActive(key):seat?.area===EMPIRE&&((seat.office==='皇帝'&&playerActor===court('皇帝')?.actor)||(seat.office==='兵部尚书'&&playerActor===court('兵部尚书')?.actor)))&&!!military.canSetFlag?.(key,playerActor);}
 function setArmyFlag(key,flag){if(!canSetArmyFlag(key))return fail('非有权旗籍主官或该部队不可改旗');const r=military.setFlag(key,flag,playerActor);if(r?.ok)playerLocked=true;return r;}
 function equipmentChange(method,...args){if(!equipment)return fail('装备系统未启用');const r=equipment[method](...args);if(r?.ok&&armyReform&&method==='transferArmy')ensureArmyComposition(args[1]);if(r?.ok&&playerActor)playerLocked=true;return r;}

 const militaryKinds=['armyFormation','armyMarch','armyMandate','armyDisband','armyBattle'];
 function armyActor(a){return a===EMPIRE?court('兵部尚书')?.actor:scope(a)==='州'?house(a,'都督')?.actor:null;}
 function armyActorInput(actor){return actor||playerActor;}
 function armyActorBound(actor){return !!actor&&!!officers[actor]&&(!playerActor||inAI||armyInternal||actor===playerActor);}
 function armyOwnerCommand(a,actor){return armyActorBound(actor)&&actor===armyActor(a)&&(!playerActor||inAI||armyInternal||playerSeat()?.area===a&&playerSeat()?.office===(a===EMPIRE?'兵部尚书':'都督'));}
 function armyFullVisible(a){if(!playerActor||inAI||armyInternal)return !!books[a];const t=playerSeat();return !!t&&(equipmentManaged(a,t)&&['皇帝','中书令','尚书令','侍中','兵部尚书','州牧','都督','太守','都尉','关将','渡将','渡尉'].includes(t.office));}
 function armyVisible(a){return armyFullVisible(a)||fieldKeys().some(k=>military.units[k].commander===playerActor&&armyOwner(k)===a);}
 function armyLocation(k){const u=military.units[k],a=u?.location;if(!a)return null;if(counties[a]||specialOwners[a]||a==='长安')return a;const p=plans[a];return p?.keys.find(k=>sameRealm(a,k))||plans[homeOf(a)]?.keys.find(k=>sameRealm(homeOf(a),k))||null;}
 function armyHome(a){return a===EMPIRE?world.capital_commandery:plans[a]?.keys.find(k=>sameRealm(a,k))||null;}
 function commandUnits(){return Object.entries(military.units).map(([id,u])=>({id,commander:military.commanderOf(id),troops:u.troops,area:u.location,owner:armyOwner(id),mobile:u.mobile,mutiny:u.mutiny,active:armyReform?military.commandActive(id):!u.mutiny,mandateExpiresTick:u.mandate?.expiresTick??null}));}
 function armyQuota(a){
  if(scope(a)!=='州')return 0;
  const ids=[a,...subordinates(a)],home=ids.reduce((n,k)=>n+(military.units[k]?.troops||0),0);
  const attached=fieldKeys().filter(k=>military.units[k].kind==='field').reduce((n,k)=>n+(military.units[k].origin||[]).filter(r=>!r.recruited&&ids.includes(r.unit)).reduce((x,r)=>x+r.troops,0),0);
  return Math.max(0,Math.floor((home+attached)*ARMY_RULES_V029.provinceDraftShare)-attached);
 }
 function armyFormationSources(a){if(!armyReform||scope(a)!=='州'||!armyFullVisible(a))return [];const quota=armyQuota(a);return [a,...subordinates(a)].flatMap(k=>{const u=military.units[k];return u&&!u.mobile?[{id:k,unit:k,name:u.name,area:k,troops:u.troops,horses:u.horses,available:u.mutiny?0:Math.min(quota,u.troops),maxAvailable:u.mutiny?0:Math.min(quota,u.troops)}]:[];});}
 function recruitEligibleArea(owner,k){return !!counties[k]&&sameRealm(owner,k)&&(owner===EMPIRE||prov(k)===owner&&parent(k)===owner);}
 function armyRecruitAreas(a){if(!armyReform||!armyFullVisible(a))return [];return areaKeys.filter(k=>recruitEligibleArea(a,k)).map(k=>({id:k,area:k,name:counties[k].name,population:populations[k],available:armyRecruitRoom(a,k)}));}
 function armyRecruitRoom(a,k){
  if(!recruitEligibleArea(a,k))return 0;const population=populations[k]||0,garrison=military.units[k]?.troops||0;
  const deployed=fieldKeys().reduce((n,id)=>n+(military.units[id].origin||[]).filter(x=>x.unit===k).reduce((sum,r)=>sum+r.troops,0),0);
  const thisYear=requests.filter(r=>r.kind==='armyFormation'&&r.status==='已完成'&&r.data.recruitArea===k&&Math.floor((r.completedTick??-4)/4)+1===year).reduce((n,r)=>n+(r.data.recruits||0),0);
  return Math.max(0,Math.min(Math.floor(population*.01)-thisYear,Math.floor(population*.08)-garrison-deployed));
 }
 function armyCommanderAllowed(a,id,except=null){
  const p=officers[id];if(!p||id===court('皇帝')?.actor||id===court('兵部尚书')?.actor)return false;
  const offices=officeSeats(id),belongs=offices.some(t=>{const h=homeOf(t.area);return books[h]&&sameRealm(a,h)&&(a===EMPIRE||h===a||prov(h)===a);});
  const origin=[p.home,p.origin_location].find(k=>books[k]);if(!belongs&&(offices.length||!origin||!sameRealm(a,origin)||a!==EMPIRE&&origin!==a&&prov(origin)!==a))return false;
  return !fieldKeys().some(k=>k!==except&&military.units[k].commander===id&&military.commandActive(k));
 }
 function armyCommanderCandidates(a,except=null){if(!armyReform||!armyFullVisible(a))return [];return Object.values(officers).filter(p=>armyCommanderAllowed(a,p.id,except)).map(p=>({id:p.id,name:p.name,office:p.office||'候任',military:stat(p,'军事',50),commandLevel:commandProgression(p.id)?.level??null,aptitude:tacticsCatalog?.mainByActor[p.id]?.aptitude??null})).sort((x,y)=>y.military-x.military||x.id.localeCompare(y.id));}
 function armyBudgetAvailable(a,res){if(!books[a])return 0;const f=ownForecast(a),essential=res==='money'?f.essentialCash:f.essentialGrain,reserve=Math.ceil(Math.max(essential*.25,essential+(books[a].arrears[res]||0)+(res==='money'?f.maintenance:0)-f.statement[res].totalIncome,0));return Math.max(0,Math.floor(books[a][res]-reserve));}
 function armyFunding(a,money,grain){
  const local={money:0,grain:0},central={money:0,grain:0},unfunded={money:0,grain:0};for(const [res,cost] of Object.entries({money,grain})){
   // The treasury shown as the payer is the one that actually releases its funds.
   if(a===EMPIRE){central[res]=Math.min(cost,armyBudgetAvailable(a,res));unfunded[res]=cost-central[res];continue;}
   local[res]=Math.min(cost,armyBudgetAvailable(a,res));let missing=cost-local[res];if(missing&&realm(a)===EMPIRE){const p=aidPreview(a,res,missing);if(p.connected)central[res]=Math.min(missing,p.available,p.capacityRoom);missing-=central[res];}unfunded[res]=missing;
  }return {local,central,unfunded};
 }
 function armyChain(a,actor,cross=false,funding=null,formation=false){
  let chain=realm(a)!==EMPIRE?['州牧']:a===EMPIRE&&formation?['户部','尚书令']:cross?ARMY_RULES_V029.crossApproval.slice():['兵部'];
  if(a!==EMPIRE&&realm(a)===EMPIRE&&funding&&(funding.central.money||funding.central.grain||funding.unfunded.money||funding.unfunded.grain)){
   if(!chain.includes('户部'))chain.push('户部');
   if(isLarge('兵部','money',funding.central.money+funding.unfunded.money)||isLarge('兵部','grain',funding.central.grain+funding.unfunded.grain))for(const s of ['中书令','尚书令','皇帝'])if(!chain.includes(s))chain.push(s);
  }
  chain=chain.filter(s=>actorFor(a,s)!==actor);if(!chain.length)chain=[realm(a)===EMPIRE?'尚书令':'州牧'];return chain;
 }
 function formationGear(a,troops,horses,composition){
  const comp=composition??{militia:troops},draft=BATTLE_V029.formation({troops,horses},comp,[]);
  if(!draft.ok&&!draft.requirements)return {...draft,allocation:[],stock:[],shortages:{}};
  if((comp.imperial||0)>0&&a!==EMPIRE)return fail('羽林精锐编制仅中央军可用');
  const stock=equipment?.stockRows(a)||[],requirements=draft.requirements||{},need={...requirements},allocation=[],shortages={};
  for(const row of stock){const group=BATTLE_V029.gameGear[row.templateId],n=Math.min(row.quantity,Math.max(0,need[group]||0));if(n>0){allocation.push({templateId:row.templateId,quality:row.quality,quantity:n});need[group]-=n;}}
  if((need.horses||0)>horses)shortages.horses=need.horses-horses;
  for(const [k,n] of Object.entries(need))if(k!=='horses'&&n>0)shortages[k]=n;
  const checked=BATTLE_V029.formation({troops,horses},comp,allocation);
  return {...checked,stock,requirements,availability:checked.availability||{},allocation,shortages};
 }
 function armyFormationPlan(a,spec={},actor,except=null){
  actor=armyActorInput(actor);if(!armyReform||!armyOwnerCommand(a,actor))return fail('仅本州都督或中央兵部尚书可呈军案');
  if(![EMPIRE,...provinceNames].includes(a))return fail('只能由州府或中央成军');
  const name=typeof spec.name==='string'?spec.name.trim():'',commander=spec.commander,recruits=spec.recruits??0,sources=spec.sources||[];
  const home=spec.home||armyHome(a),recruitArea=spec.recruitArea||home,quota=a===EMPIRE?0:armyQuota(a),limit=a===EMPIRE?ARMY_RULES_V029.imperialUnitCap:ARMY_RULES_V029.provinceUnitCap;
  if(!name||name.length>24||!armyCommanderAllowed(a,commander)||!Number.isSafeInteger(recruits)||recruits<0||!Array.isArray(sources)||!recruitEligibleArea(a,home)||recruits&&!recruitEligibleArea(a,recruitArea))return fail('军号、统帅或实际招募/归建地不合法');
  if(requests.some(r=>r.id!==except&&r.kind==='armyFormation'&&['待审核','待资金','待生效'].includes(r.status)&&(r.area===a||r.data.commander===commander)))return fail('同辖或同统帅已有在办成军案');
  const unique=new Set(),sourceRows=[];let extracted=0,horses=0;
  for(const r of sources){const k=r.unit,u=military.units[k],n=r.troops;if(a===EMPIRE||unique.has(k)||!u||u.mobile||u.mutiny||!(k===a||counties[k]&&parent(k)===a&&sameRealm(k,a))||!Number.isSafeInteger(n)||n<=0||n>u.troops)return fail('抽调兵员超过实有兵力或越过本州辖域');unique.add(k);const h=Math.floor(u.horses*n/Math.max(1,u.troops));sourceRows.push({unit:k,name:u.name,troops:n,horses:h,remaining:u.troops-n});extracted+=n;horses+=h;}
  const troops=extracted+recruits,recruitHorses=Math.round(recruits*.15);horses+=recruitHorses;
  if(troops<ARMY_RULES_V029.minUnitSize||troops>limit||extracted>quota||recruits>armyRecruitRoom(a,recruitArea))return {...fail('兵员须在单军上限、30%抽调额度及当地可募人口之内'),troops,horses,limit,quota};
  const gear=formationGear(a,troops,horses,spec.composition);if(!gear.ok)return {...gear,troops,horses,limit,quota};
  const money=extracted*ARMY_RULES_V029.formationMoneyEach+recruits*ARMY_RULES_V029.recruitMoneyEach,grain=extracted*ARMY_RULES_V029.formationGrainEach+recruits*ARMY_RULES_V029.recruitGrainEach;
  const funding=armyFunding(a,money,grain),chain=armyChain(a,actor,false,funding,true);
  return {ok:true,message:funding.unfunded.money||funding.unfunded.grain?'可呈请，钱粮缺额须在合法拨款后才执行':'成军须待法定批复后实际扣兵与付费',area:a,owner:a,realm:realm(a),name,commander,home,recruitArea,recruits,recruitHorses,troops,horses,limit,quota,sourceRows,money,grain,funding,chain,...gear};
 }
 function armyMandate(id){
  const u=military.units[id];if(!u?.mobile)return null;const owner=armyOwner(id),commander=military.commanderOf(id),active=military.commandActive(id),standing=!!u.standing,startTick=u.mandate?.startTick??null,expiresTick=u.mandate?.expiresTick??null;
  const own=armyOwnerCommand(owner,playerActor),canAct=canArmyAct(id,playerActor),canRenew=own&&!standing&&!u.faction&&u.troops>0,canDisband=own&&!standing&&!u.faction;
  return {unit:id,owner,grainCargo:u.grainCargo||0,grainCapacity:u.troops*8,ministryMobilizationAllowed:u.ministryMobilizationAllowed!==false,canSetMinistryMobilization:canSetMinistryMobilization(id),home:u.home||armyLocation(id),commander,startTick,expiresTick,active,standing,remaining:standing?null:Math.max(0,(expiresTick??clockTick())-clockTick()),canAct,canRenew,canDisband,status:u.status||'常备',message:active?'现有合法统帅授权':'原授权已失效或军队未处于可行动状态'};
 }
 function armyRoyal(id,actor){const u=military.units[id];return armyActorBound(actor)&&actor===court('皇帝')?.actor&&!!u?.mobile&&u.troops>0&&!u.faction&&!u.mutiny&&realm(armyOwner(id))===EMPIRE;}
 function armyMinister(id,actor){return armyActorBound(actor)&&actor===court('兵部尚书')?.actor&&realm(armyOwner(id))===EMPIRE&&military.units[id]?.ministryMobilizationAllowed!==false;}
 function canArmyAct(id,actor){const u=military.units[id];return armyActorBound(actor)&&!!u?.mobile&&(armyRoyal(id,actor)||military.commandActive(id)&&(armyMinister(id,actor)||military.commanderOf(id)===actor&&actor!==court('兵部尚书')?.actor));}
 function canDirectArmyMarch(id){return armyRoyal(id,playerActor);}
 function canSetMinistryMobilization(id){return armyRoyal(id,playerActor);}
 function setArmyMobilizationAllowed(id,on){if(typeof on!=='boolean'||!canSetMinistryMobilization(id))return fail('仅天子可定此军调令权限');military.units[id].ministryMobilizationAllowed=on;playerLocked=true;return ok();}
 function armyMovement(id){const r=requests.find(r=>['move','armyMarch','armyBattle'].includes(r.kind)&&activeCampaignStatus.includes(r.status)&&(r.data?.unit===id||r.data?.members?.includes(id)));if(!r)return null;const m=r.data.campaign?r.campaignMembers?.[id]:r,t=m?.travel;return {id:r.id,status:r.status,campaign:r.data.campaign===true,destination:r.data.destination||r.quote?.destination||armyLocation(r.data?.defender),travel:t?copy(t):null,memberStatus:m?.status||null,message:r.message||''};}
 function armySupplyWarehouse(id){const u=military.units[id],owner=armyOwner(id),source=u?.location==='长安'?EMPIRE:homeOf(u?.location);const travel=armyMovement(id)?.travel;return u?.mobile&&!(travel&&travel.progress>0&&travel.progress<travel.total)&&!u.faction&&!u.mutiny&&books[source]&&sameRealm(owner,source)?source:null;}
 function armySupplyPlan(id,amount,actor){actor=armyActorInput(actor);const u=military.units[id],source=armySupplyWarehouse(id),carried=u?.grainCargo||0,capacity=(u?.troops||0)*8,available=source?armyBudgetAvailable(source,'grain'):0;const q={source,warehouse:source,amount,carried,capacity,available};return canArmyAct(id,actor)&&source&&Number.isSafeInteger(amount)&&amount>0&&amount<=capacity-carried&&amount<=available?{ok:true,...q}:{ok:false,message:'无权拨粮、当前驻地不能补给或实存余粮不足',...q};}
 function armyLoadGrain(id,amount,source){if(!amount)return true;const u=military.units[id];if(source!==armySupplyWarehouse(id)||amount>armyBudgetAvailable(source,'grain')||amount>u.troops*8-(u.grainCargo||0))return false;books[source].grain-=amount;u.grainCargo=(u.grainCargo||0)+amount;fiscalRecord(source,'grain','expense','军务 · 随军粮转拨',amount);log('军务',source,id,amount,'grain','随军粮转拨');return true;}
 function supplyArmy(id,amount,actor){const q=armySupplyPlan(id,amount,actor);if(!q.ok||!armyLoadGrain(id,amount,q.source))return fail(q.message||'粮拨失败');if(playerActor)playerLocked=true;return {...q,ok:true,carried:military.units[id].grainCargo};}
 function autoSupplyArmies(){for(const id of fieldKeys()){const u=military.units[id],source=armySupplyWarehouse(id);if(!source||!military.commandActive(id))continue;const n=Math.max(0,Math.min(u.troops*4-(u.grainCargo||0),armyBudgetAvailable(source,'grain')));if(n)armyLoadGrain(id,n,source);}}
 function armyCaseBusy(id,except){return requests.some(r=>r.id!==except&&militaryKinds.includes(r.kind)&&(r.data?.unit===id||r.data?.members?.includes(id))&&['待审核','待资金','待生效'].includes(r.status));}
 function armyMoveSpeed(id){const u=military.units[id],person=officers[military.commanderOf(id)];return u&&tacticsModel?.speedSummary?tacticsModel.speedSummary({unit:u,composition:u.composition||{militia:u.troops},commander:{military:military.militaryQuality(id),administration:stat(person,'行政',50)},person}):{quarterBudget:1000,quarterMiles:1000,score:100};}
 function armyMoveBase(id,target,actor,except=null,battle=false,campaign=false){
  const u=military.units[id],owner=armyOwner(id),from=armyLocation(id);actor=armyActorInput(actor);
  if(!armyReform||!(campaign?campaignUnitAuthority(id,actor):canArmyAct(id,actor))||battle&&!military.commandActive(id)||!from||armyCaseBusy(id,except))return fail('无有效统帅授权或已有在办军令');
  const physical=counties[target]||specialOwners[target]||target==='长安'?target:plans[target]?armyHome(target):null;
  if(!physical||!battle&&(!sameRealm(owner,target==='长安'?EMPIRE:homeOf(target))||u.location===target))return fail('移驻地点无效或越过本政权');
  const mappedProv=k=>k==='长安'?world.capital_province:prov(homeOf(k));const cross=mappedProv(from)!==mappedProv(physical),path=from===physical?[from]:geo.route(from,physical);if(!Array.isArray(path)||path.length<(from===physical?1:2))return fail('当前游戏道路不通');
  const remainingEdges=path.length-1,stepDestination=remainingEdges<=1?target:geo.nodeArea?.(path[1]);if(!stepDestination||remainingEdges>1&&!counties[stepDestination]&&!specialOwners[stepDestination]&&stepDestination!=='长安')return fail('下一地图节点未接入游戏状态');const stepRealm=realm(stepDestination==='长安'?EMPIRE:homeOf(stepDestination)),targetRealm=realm(target==='长安'?EMPIRE:homeOf(target));if(stepRealm!==realm(owner)&&!(battle&&stepRealm===targetRealm))return fail('下一游戏节点不属于授权政权');const distance=from===physical?0:geo.routeCost(path.slice(0,2));if(!Number.isFinite(distance)||distance<0)return fail('当前游戏路线无效');
  const speed=armyMoveSpeed(id),routeGameMiles=Math.max(1,Math.ceil(geo.routeCost(path)*10));const money=u.location===target?0:Math.ceil(u.troops*2+distance*10),grain=u.location===target?0:u.troops*2,avail=armyBudgetAvailable(owner,'money');
  const funding={local:{money:owner===EMPIRE?0:Math.min(money,avail),grain:0},central:{money:owner===EMPIRE?Math.min(money,avail):0,grain:0},unfunded:{money:Math.max(0,money-avail),grain:0}};
  const chain=!battle&&armyRoyal(id,actor)?[]:realm(owner)!==EMPIRE?['州牧']:armyMinister(id,actor)?cross?['中书令','侍中','尚书令']:[]:cross?ARMY_RULES_V029.crossApproval.slice():['兵部'];
  const source=armySupplyWarehouse(id),carried=u.grainCargo||0,available=source?armyBudgetAvailable(source,'grain'):0,supply={source,carried,needed:grain,available,unfunded:Math.max(0,grain-carried-available)};
  return {ok:true,message:chain.length?'军令须批准并在季度结算执行':'已具直接调令权，下一季度执行',unit:id,area:owner,owner,from,destination:target,stepDestination,remainingEdges,path,gameMiles:Math.max(1,Math.ceil(distance*10)),routeGameMiles,speed,estimatedQuarters:Math.max(1,Math.ceil(routeGameMiles/speed.quarterBudget)),cross,money,grain,funding,chain,supply};
 }
 function armyMarchPlan(id,destination,actor,except=null){return armyMoveBase(id,destination,actor,except,false);}
 function armyMandatePlan(id,commander,actor,except=null){
  const u=military.units[id],owner=armyOwner(id);actor=armyActorInput(actor);
  if(!armyReform||!u?.mobile||u.standing||u.faction||!armyOwnerCommand(owner,actor)||!armyCommanderAllowed(owner,commander,id)||!u.troops||armyCaseBusy(id,except))return fail('非军籍主官、统帅不合资格或已有在办军案');
  return {ok:true,message:'经批准重新授予八季统帅权',unit:id,owner,area:owner,commander,chain:armyChain(owner,actor,false,null,true),money:0,grain:0};
 }
 function armyDisbandPlan(id,actor,except=null){
  const u=military.units[id],owner=armyOwner(id);actor=armyActorInput(actor);
  if(!armyReform||!u?.mobile||u.standing||u.faction||!armyOwnerCommand(owner,actor)||armyCaseBusy(id,except))return fail('非军籍主官或该军当前不可归建');
  const fallback=owner===EMPIRE?world.capital_commandery:owner,targets=(u.origin||[]).map(r=>({unit:military.units[r.unit]&&!military.units[r.unit].mobile&&sameRealm(owner,r.unit)?r.unit:fallback,troops:r.troops,horses:r.horses}));
  if(targets.some(r=>!military.units[r.unit]||military.units[r.unit].mobile||!sameRealm(owner,r.unit))||targets.reduce((n,r)=>n+r.troops,0)!==u.troops||targets.reduce((n,r)=>n+r.horses,0)!==u.horses)return fail('目前无法合法归建全部幸存兵员');
  return {ok:true,message:'经批准将全部幸存兵马归建，已配发军器返回实际付款武库',unit:id,area:owner,owner,targets,chain:armyChain(owner,actor,false,null,true),money:0,grain:0};
 }
 function armyFaction(k){const u=military.units[k];return u?.faction||realm(armyOwner(k));}
 function opposed(a,b){return !!armyFaction(a)&&!!armyFaction(b)&&armyFaction(a)!==armyFaction(b);}
 function battleSide(id){const u=military.units[id],a=armyOwner(id);const view=military.forecast(id,books[a]?.army??1,books[a]?administration(a).value:100,books[a]?trainingEffect(a):0,books[a]?defenseEffect(a):0);return {unit:view,composition:u.composition||{militia:u.troops},equipment:equipment?.unitBonus(id).equipment||[],commander:{military:military.militaryQuality(id),administration:stat(officers[military.commanderOf(id)],'行政',50)},person:officers[military.commanderOf(id)],profile:commandProgression(military.commanderOf(id))};}
 function armyBattlePlan(id,defender,actor,except=null){
  const t=military.units[defender];if(!t||id===defender||!t.troops||!opposed(id,defender)||armyCampaignActive(defender,except))return fail('只能对游戏中实际不同政权或叛军编制呈请战斗');
  const destination=armyLocation(defender);if(!destination)return fail('目标没有有效游戏位置');
  const plan=armyMoveBase(id,destination,actor,except,true);if(!plan.ok)return plan;
  const a=BATTLE_V029.summarize(battleSide(id).unit,battleSide(id)),b=BATTLE_V029.summarize(battleSide(defender).unit,battleSide(defender));if(!a.ok||!b.ok)return fail('双方现有兵种与实配装备不符');
  return {...plan,defender,target:defender,terrain:'city',attacker:a,defenderSummary:b,message:'抽象游戏战斗须先获军令核准；胜负及损失由实有部队一次结算'};
 }
 function armyBattleTargets(id,actor=playerActor){if(!armyReform||!canArmyAct(id,actor))return [];return Object.values(military.units).filter(u=>u.area!==id&&u.troops>0&&opposed(id,u.area)&&armyLocation(u.area)).map(u=>({id:u.area,name:u.name,owner:armyOwner(u.area),location:armyLocation(u.area),troops:u.troops}));}
 function armyCompositionPlan(id,composition,actor){actor=armyActorInput(actor);const u=military.units[id];if(!armyReform||!u||!armyActorBound(actor)||military.commanderOf(id)!==actor||!military.commandActive(id))return fail('非现有合法统兵者');
  const gear=equipment?.unitBonus(id).equipment||[],q=BATTLE_V029.formation(u,composition,gear);if((composition?.imperial||0)>0&&armyOwner(id)!==EMPIRE)return fail('羽林精锐仅中央军可编');
  return {...q,stock:gear,shortages:Object.fromEntries(Object.entries(q.requirements||{}).map(([k,n])=>[k,Math.max(0,n-(q.availability?.[k]||0))]).filter(([,n])=>n))};
 }
 function setArmyComposition(id,composition,actor){const q=armyCompositionPlan(id,composition,actor);if(!q.ok)return q;if(!military.setComposition(id,q.composition))return fail('兵员已变化');if(playerActor)playerLocked=true;return ok({message:'已按真实配发军器调整编制'});}
 function ensureArmyComposition(id){const u=military.units[id];if(!armyReform||!u)return;const gear=equipment?.unitBonus(id).equipment||[];if(!BATTLE_V029.formation(u,u.composition,gear).ok)military.setComposition(id,{militia:u.troops});}
 const CAMPAIGN_RULES_V030=Object.freeze({localMaxTroops:5000,baseGameMiles:1000,gameMilesPerGraphUnit:10});
 const activeCampaignStatus=['待审核','待资金','待生效'];
 function campaignRegion(target){const u=military.units[target];return u?.faction||realm(armyOwner(target));}
 function armyCampaignActive(target,except=null){const key=campaignRegion(target);return requests.find(r=>r.id!==except&&r.kind==='armyBattle'&&activeCampaignStatus.includes(r.status)&&campaignRegion(r.data?.defender)===key);}
 function campaignUnitAuthority(id,actor){const u=military.units[id],owner=armyOwner(id);if(!armyActorBound(actor)||!u?.mobile||!military.commandActive(id)||realm(owner)!==EMPIRE)return false;if(inAI&&military.commanderOf(id)===playerActor)return false;return armyRoyal(id,actor)||armyMinister(id,actor)||armyOwnerCommand(owner,actor);}
 function campaignClassification(target,except=null){const u=military.units[target],physical=armyLocation(target),owner=armyOwner(target);if(!u||!physical||!u.troops||campaignRegion(target)===EMPIRE)return null;
  const state=physical==='长安'?world.capital_province:prov(homeOf(physical)),local=fieldKeys().filter(id=>armyOwner(id)===state&&military.commandActive(id)&&realm(state)===EMPIRE&&!armyCaseBusy(id,except));
  const localTroops=local.reduce((n,id)=>n+military.units[id].troops,0),kind=u.troops<=CAMPAIGN_RULES_V030.localMaxTroops&&localTroops>=u.troops?'local':'central';return {kind,state,local,localTroops,region:campaignRegion(target),physical,owner,troops:u.troops};
 }
 function campaignActorFor(c,actor){return c&&armyActorBound(actor)&&(actor===court('皇帝')?.actor||c.kind==='central'&&actor===court('兵部尚书')?.actor||c.kind==='local'&&actor===house(c.state,'都督')?.actor);}
 function armyCampaignPlan(target,actor,except=null,members=null){actor=armyActorInput(actor);const old=except==null?null:requests.find(x=>x.id===except),current=campaignClassification(target,except),c=old?.data?.campaignKind&&current?{...current,kind:old.data.campaignKind}:current;
  if(!armyReform||!campaignActorFor(c,actor)||armyCampaignActive(target,except))return fail('目标已有在办游戏军案，或不属当前法定主责');
  const ids=members||((c.kind==='local'?c.local:fieldKeys()).filter(id=>campaignUnitAuthority(id,actor)&&!armyCaseBusy(id,except)&&id!==target).sort()).slice(0,6);
  if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.length>6||ids.some(id=>!campaignUnitAuthority(id,actor)||armyCaseBusy(id,except)||c.kind==='local'&&armyOwner(id)!==c.state))return fail('无合法且可调动的游戏编组');
  const area=c.kind==='local'?c.state:EMPIRE,chain=actor===court('皇帝')?.actor?[]:c.kind==='local'?['兵部']:['中书令','侍中','尚书令'];
  const rows=ids.map(id=>({unit:id,location:military.units[id].location,destination:c.physical,troops:military.units[id].troops,status:armyLocation(id)===c.physical?'已抵达':'在途'}));
  return {ok:true,kind:c.kind,region:c.region,state:c.state,area,owner:area,unit:ids[0],defender:target,destination:c.physical,members:ids.slice(),rows,chain,localTroops:c.localTroops,targetTroops:c.troops,funding:{local:{money:0,grain:0},central:{money:0,grain:0},unfunded:{money:0,grain:0}},supply:{unfunded:0},message:'统一游戏军案，实有成员分季抵达后方可共同结算'};
 }
 function armyCampaignTargets(actor){actor=armyActorInput(actor);if(!armyActorBound(actor))return [];const seen=new Set(),out=[];for(const u of Object.values(military.units)){const c=campaignClassification(u.area);if(!c||seen.has(c.region)||!campaignActorFor(c,actor)||armyCampaignActive(u.area))continue;const q=armyCampaignPlan(u.area,actor);if(!q.ok)continue;seen.add(c.region);out.push({id:u.area,name:u.name,owner:armyOwner(u.area),location:c.physical,troops:u.troops,kind:q.kind,region:q.region});}return out;}
 function requestArmyCampaign(target,actor){actor=armyActorInput(actor);const q=armyCampaignPlan(target,actor);if(!q.ok)return q;return armySubmit('armyBattle',q.area,{unit:q.unit,defender:target,campaign:true,campaignKind:q.kind,members:q.members},actor);}
 function armyCampaigns(){return copy(requests.filter(r=>r.kind==='armyBattle'&&r.data?.campaign&&(!playerActor||inAI||armyFullVisible(r.area)||r.actor===playerActor)).map(r=>({id:r.id,kind:r.data.campaignKind,region:r.quote?.region||campaignRegion(r.data.defender),target:r.data.defender,status:r.status,actor:r.actor,members:r.data.members.map(id=>{const saved=r.campaignMembers?.[id]||{},u=military.units[id];return {unit:id,status:saved.status||'待命',location:u?.location||null,destination:r.quote?.destination||null,progress:saved.travel?.progress||0,total:saved.travel?.total||0};})})));}
 function armyCommandPlan(kind,a,d,actor,except=null){if(kind==='armyFormation')return armyFormationPlan(a,d,actor,except);if(kind==='armyMarch')return armyMarchPlan(d.unit,d.destination,actor,except);if(kind==='armyMandate')return armyMandatePlan(d.unit,d.commander,actor,except);if(kind==='armyDisband')return armyDisbandPlan(d.unit,actor,except);if(kind==='armyBattle')return d.campaign?armyCampaignPlan(d.defender,actor,except,d.members):armyBattlePlan(d.unit,d.defender,actor,except);return fail('未知军令');}
 function armySubmit(kind,a,d,actor){actor=armyActorInput(actor);if(!armyActorBound(actor))return fail('无权代其他官员发军令');const r=request(kind,a,d,actor);if(r.ok&&playerActor)playerLocked=true;return r;}
 function requestArmyFormation(a,spec,actor){return armySubmit('armyFormation',a,spec,actor);}
 function requestArmyMarch(id,destination,actor){return armySubmit('armyMarch',armyOwner(id),{unit:id,destination},actor);}
 function requestArmyMandate(id,commander,actor){return armySubmit('armyMandate',armyOwner(id),{unit:id,commander},actor);}
 function requestArmyDisband(id,actor){return armySubmit('armyDisband',armyOwner(id),{unit:id},actor);}
 function requestArmyBattle(id,defender,actor){return armySubmit('armyBattle',armyOwner(id),{unit:id,defender},actor);}
 function armiesForArea(a){if(!armyReform||!armyVisible(a))return [];const keys=a===EMPIRE?[...fieldKeys().filter(k=>armyOwner(k)===EMPIRE)]:[a,...(scope(a)==='州'?subordinates(a):[]),...fieldKeys().filter(k=>armyOwner(k)===a)];return [...new Set(keys)].filter(k=>armyFullVisible(a)||military.commanderOf(k)===playerActor&&military.units[k]?.mobile).map(k=>militaryInfo(k)).filter(Boolean);}
 function armyAIView(a,actor){if(!inAI||!armyOwnerCommand(a,actor))return null;return {units:armiesForArea(a),sources:armyFormationSources(a),recruitAreas:armyRecruitAreas(a),candidates:armyCommanderCandidates(a),stock:equipment?.stockRows(a)||[]};}
 function armyAITargets(id,actor){if(!inAI||!canArmyAct(id,actor))return [];return armyBattleTargets(id,actor);}
 function armyBattleReports(area=null,unit=null){return copy(armyReports.filter(r=>{const parts=[r.attacker,r.defender,...(r.attacker.members||[])],visible=!playerActor||parts.some(p=>armyFullVisible(p.owner)||p.commander===playerActor),imperialList=area===EMPIRE&&armyFullVisible(EMPIRE);return visible&&(!area||imperialList||parts.some(p=>p.owner===area)||r.destination===area)&&(!unit||parts.some(p=>p.id===unit));}));}
 function getArmyPoliticalEvents(area=null){return copy(armyPoliticalEvents.filter(r=>(!area||r.area===area)&&(!playerActor||armyVisible(r.area))));}
 function internalArmy(fn){const old=armyInternal;armyInternal=true;try{return fn();}finally{armyInternal=old;}}
 function armyCanFund(r){return internalArmy(()=>{const q=armyCommandPlan(r.kind,r.area,r.data,r.actor,r.id);return !!q.ok&&!(q.funding?.unfunded.money||q.funding?.unfunded.grain)&&!(q.supply?.unfunded)&&q.chain.every(x=>r.chain.includes(x));});}
 function armyCommitCost(r,q,label){
  const a=r.area,m=q.money||0,g=q.grain||0;if(!m&&!g)return true;
  const f=q.funding;if(!f||f.unfunded.money||f.unfunded.grain||!q.chain.every(x=>r.chain.includes(x)))return false;
  const cm=a===EMPIRE?0:f.central.money,cg=a===EMPIRE?0:f.central.grain;
  if(books[a].money+cm<m||books[a].grain+cg<g||books[EMPIRE].money<cm||books[EMPIRE].grain<cg||(cm||cg)&&realm(a)!==EMPIRE)return false;
  if(cm&&!transfer(EMPIRE,a,cm,'money','军务专项拨付 #'+r.id))throw Error('军务拨款复核异常');
  if(cg&&!transfer(EMPIRE,a,cg,'grain','军务专项拨付 #'+r.id))throw Error('军务粮拨复核异常');
  books[a].money-=m;books[a].grain-=g;
  if(m){fiscalRecord(a,'money','expense','军务 · '+label,m);log('军务',a,String(r.id),m,'money',label);}if(g){fiscalRecord(a,'grain','expense','军务 · '+label,g);log('军务',a,String(r.id),g,'grain',label);}
  r.executedFunding=copy(f);return true;
 }
 function armyCommitOperation(r,q,label){if(q.supply?.unfunded||q.funding.unfunded.money||!q.chain.every(x=>r.chain.includes(x)))return false;const u=military.units[q.unit],need=Math.max(0,q.grain-(u.grainCargo||0));if(need&&!armyLoadGrain(q.unit,need,q.supply.source))return false;if(!armyCommitCost(r,{...q,grain:0},label))return false;u.grainCargo-=q.grain;return true;}
 function completeArmyCase(r,message){r.status='已完成';r.completedTick=clockTick();r.message=message;}
 function finishArmyCase(r){
  const q=internalArmy(()=>armyCommandPlan(r.kind,r.area,r.data,r.actor,r.id));
  if(!q.ok){r.status='撤销';r.message=q.message;return;}
  if(!q.chain.every(x=>r.chain.includes(x))){r.status='待资金';r.message='现有资金方案需要追加未获批机关，请撤回重呈';return;}
  if(r.kind==='armyMarch'||r.kind==='armyBattle'){if(r.data?.campaign)r.campaignMembers=Object.fromEntries(q.members.map(id=>[id,{status:'待命'}]));r.quote=q;r.status='待生效';r.message='军令已批准，下一季度结算前须再次校验授权、地理及实存钱粮';return;}
  if(r.kind==='armyFormation'){
   if(!armyCommitCost(r,q,'成军筹备')){r.status='待资金';r.message='已批军案尚未获得完整实拨钱粮；保持原守军、库银及兵械不动';return;}
   for(const src of q.sourceRows){const u=military.units[src.unit];if(equipment&&!equipment.reconcileUnit(src.unit,u.troops-src.troops,u.horses-src.horses))throw Error('原军武库装备清点失败');}
   const result=military.createField(q,clockTick());if(!result.ok)throw Error('成军最终核验失败：'+result.reason);
   if(q.allocation?.length&&(!equipment||!equipment.allocateFormation(q.owner,result.key,q.allocation)))throw Error('成军待拨军械复核失败');
   if(!military.setComposition(result.key,q.composition))throw Error('成军编制复核失败');
   r.data.unit=result.key;r.quote=q;completeArmyCase(r,q.name+'已实编'+q.troops+'人，统帅获八季授权');return;
  }
  if(r.kind==='armyMandate'){if(!military.renew(q.unit,q.commander,clockTick())){r.status='撤销';r.message='统帅或部队已变更';return;}completeArmyCase(r,'统帅八季授权已生效');return;}
  if(r.kind==='armyDisband'){
   if(equipment&&!equipment.releaseUnit(q.unit))throw Error('归建前武库清点失败');
   const retiring=military.units[q.unit],returned=retiring.grainCargo||0;if(returned){books[q.owner].grain+=returned;fiscalRecord(q.owner,'grain','income','军务 · 归建返还军粮',returned);retiring.grainCargo=0;}
   const result=military.disband(q.unit,q.targets);if(!result.ok)throw Error('归建核验失败');
   completeArmyCase(r,'已归建实有兵员 '+result.troops+' 人、军马 '+result.horses+' 匹；军器归还本级武库');return;
  }
 }
 function validateBattleSide(id,result){
  const u=military.units[id],gear=equipment?.unitBonus(id).equipment||[];if(!u||!result||u.troops!==result.before||u.horses!==result.horsesBefore||result.after<0||result.after>u.troops||result.horsesAfter<0||result.horsesAfter>u.horses)return false;
  const old=new Map(gear.map(x=>[x.templateId+'|'+x.quality,x.quantity]));if(result.equipment.some(x=>x.quantity>(old.get(x.templateId+'|'+x.quality)||0)))return false;
  return BATTLE_V029.formation({troops:result.after,horses:result.horsesAfter},result.composition,result.equipment).ok;
 }
 function executeArmyBattle(r,q){
  const id=q.unit,target=q.defender,attacker=military.units[id],defender=military.units[target];if(!attacker||!defender||armyReports.some(x=>x.id===r.id))return false;
  const a=battleSide(id),b=battleSide(target),input={attacker:a,defender:b,seed:'dynasty|'+r.id+'|'+clockTick(),terrain:q.terrain||'city',catalog:tacticsCatalog},res=tacticsModel?.resolve?tacticsModel.resolve(input):BATTLE_V029.resolve(input);
  if(!res.ok||!validateBattleSide(id,res.attacker)||!validateBattleSide(target,res.defender)){r.status='撤销';r.message=res.message||'战报与现有实兵装备核验失败';return true;}
  if(!armyCommitOperation(r,q,'战斗调运'))return false;
  if(armyLocation(id)!==q.destination)throw Error('游戏双方未在同一地图节点');
  // Both result sides were checked against the same genuine roster before any write.
  if(equipment&&(!equipment.applyBattleEquipment(id,res.attacker.equipment,res.attacker.after,res.attacker.horsesAfter)||!equipment.applyBattleEquipment(target,res.defender.equipment,res.defender.after,res.defender.horsesAfter)))throw Error('战后军器损耗复核失败');
  if(!military.applyBattleSide(id,res.attacker)||!military.applyBattleSide(target,res.defender))throw Error('战报实有兵员复核失败');
  let restored=null,subdued=null;
  if(res.winner==='attacker'&&realm(q.owner)===EMPIRE&&defender.kind==='garrison'&&books[target]?.status==='独立'){books[target].status='安定';books[target].risk=Math.min(books[target].risk||0,35);restored=target;}
  if(res.winner==='attacker'&&defender.faction){defender.faction=null;defender.mandate=null;defender.status='降伏';subdued=target;}
  if(res.winner==='defender'&&attacker.faction){attacker.faction=null;attacker.mandate=null;attacker.status='降伏';subdued=id;}
  const report={id:r.id,title:attacker.name+' · '+defender.name+' 军阵战报',tick:clockTick(),year,quarter,destination:q.destination,terrain:q.terrain,winner:res.winner,
   attacker:{...res.attacker,id,name:attacker.name,owner:q.owner,commander:military.commanderOf(id)},defender:{...res.defender,id:target,name:defender.name,owner:armyOwner(target),commander:military.commanderOf(target)},restored,subdued};
  if(tacticsModel&&res.tactics){report.rounds=copy(res.tactics.rounds);report.events=copy(res.tactics.events||[]);report.tactics=copy(res.tactics);report.settled=true;}armyReports.push(report);r.reportId=report.id;if(report.settled)for(const actor of new Set([report.attacker.commander,report.defender.commander].filter(Boolean)))progression?.recordBattle(actor,String(report.id));for(const [side,s,opposite] of [['attacker',report.attacker,report.defender],['defender',report.defender,report.attacker]])if(s.commander)career?.recordBattlePrestige?.({actor:s.commander,eventId:'battle:'+report.id+':'+side,points:res.winner===side?Math.min(30,5+Math.floor(opposite.losses/100)):Math.min(5,Math.floor(opposite.losses/100))});
  completeArmyCase(r,report.title+'；'+({attacker:'攻方获胜',defender:'守方获胜',draw:'相持'})[res.winner]+(restored?'；仅恢复 '+restored+' 的朝廷辖属':'')+(subdued?'；叛军已降伏':''));
  reconcileJurisdictions();return true;
 }
 function armyTravelQuote(q,budget,travel){
  const same=travel?.from===q.from&&travel?.to===q.stepDestination,total=same?travel.total:q.gameMiles,old=same?travel.progress:0,amount=Math.min(budget,total-old);
  if(!(amount>0))return null;
  const cost=(n)=>Math.ceil(n*(old+amount)/total)-Math.ceil(n*old/total),moneyCost=same?(travel.moneyCost??q.money):q.money,grainCost=same?(travel.grainCost??q.grain):q.grain,money=cost(moneyCost),grain=cost(grainCost),avail=armyBudgetAvailable(q.owner,'money'),f={local:{money:q.owner===EMPIRE?0:Math.min(money,avail),grain:0},central:{money:q.owner===EMPIRE?Math.min(money,avail):0,grain:0},unfunded:{money:Math.max(0,money-avail),grain:0}};
  return {...q,money,grain,funding:f,supply:{...q.supply,needed:grain,unfunded:Math.max(0,grain-q.supply.carried-q.supply.available)},travel:{from:q.from,to:q.stepDestination,progress:old+amount,total,moneyCost,grainCost},amount,arrive:old+amount===total};
 }
 function advanceGameRoute(r,id,target,actor,battle,travelHolder,planFn){
  let budget=armyMoveSpeed(id).quarterBudget,steps=0;const u=military.units[id];if(!u?.mobile)return {ok:false,message:'部队不存在'};
  if(travelHolder.lastTravelTick===clockTick())return {ok:true,arrived:armyLocation(id)===target};
  travelHolder.lastTravelTick=clockTick();
  while(budget>0&&steps++<64){
   if(battle?armyLocation(id)===target:u.location===target)return {ok:true,arrived:true};
   const q=internalArmy(planFn);if(!q.ok)return {ok:false,message:q.message};
   if(!q.chain.every(x=>r.chain.includes(x)))return {ok:false,message:'需要新的合法审批'};
   if(travelHolder.travel&&travelHolder.travel.progress<travelHolder.travel.total&&(travelHolder.travel.from!==q.from||travelHolder.travel.to!==q.stepDestination))return {ok:true,arrived:false,message:'在途地图节点已改变，本季停止'};
   const next=armyTravelQuote(q,budget,travelHolder.travel);
   if(!next)return {ok:true,arrived:false,message:'本季游戏行程已耗尽'};
   // Loading at the last actual node is a transfer, not extra consumption.
   // A full virtual edge is reserved before any partial advancement; a
   // unit cannot depart with only the current quarter's fraction and strand
   // itself where no real game storehouse is reachable.
   if(!travelHolder.travel?.progress){
    const full=next.travel.grainCost,capacity=u.troops*8,need=Math.max(0,full-(u.grainCargo||0));
    if(full>capacity)return {ok:true,arrived:false,message:'完整游戏路段所需军粮超过当前携带上限，未离开节点'};
    if(next.funding.unfunded.money)return {ok:true,arrived:false,message:'实存游戏经费不足，未离开节点'};
    if(need&&(!q.supply.source||need>q.supply.available||!armyLoadGrain(id,need,q.supply.source)))return {ok:true,arrived:false,message:'当前实际粮仓不能拨足完整游戏路段，未离开节点'};
   }
   // Expense uses each actual unit owner, not the central campaign sponsor.
   if(!armyCommitOperation({...r,area:q.owner},next,'移驻调运'))return {ok:true,arrived:false,message:'实存游戏钱粮不足，本季停驻'};
   budget-=next.amount;travelHolder.travel=next.travel;r.quote=q;
   if(!next.arrive)return {ok:true,arrived:false,message:'在途游戏里程 '+next.travel.progress+'/'+next.travel.total};
   if(!military.moveField(id,q.stepDestination,internalArmy(()=>armyRoyal(id,actor))))throw Error('军令执行授权复核失败');
   travelHolder.travel=null;
   if(q.remainingEdges<=1)return {ok:true,arrived:true};
  }
  return {ok:true,arrived:false,message:'已抵达本季地图节点，继续待命'};
 }
 function groupGameSnapshot(ids){
  const parts=ids.map(battleSide),lead=parts[0],troops=parts.reduce((n,p)=>n+p.unit.troops,0),horses=parts.reduce((n,p)=>n+p.unit.horses,0),composition={},gear=new Map();
  for(const p of parts){for(const [k,n] of Object.entries(p.composition))composition[k]=(composition[k]||0)+n;for(const g of p.equipment){const k=g.templateId+'|'+g.quality,v=gear.get(k)||{templateId:g.templateId,quality:g.quality,quantity:0};v.quantity+=g.quantity;gear.set(k,v);}}
  const unit={...lead.unit,troops,horses};for(const k of ['training','experience','morale','receivedRate','grainRate'])unit[k]=parts.reduce((n,p)=>n+(p.unit[k]??70)*p.unit.troops,0)/Math.max(1,troops);
  return {...lead,unit,composition,equipment:[...gear.values()]};
 }
 function splitGameLosses(ids,total){
  const n=ids.reduce((z,id)=>z+military.units[id].troops,0),rows=ids.map(id=>{const exact=total*military.units[id].troops/n;return {id,loss:Math.floor(exact),rest:exact-Math.floor(exact)};});
  let remaining=total-rows.reduce((z,r)=>z+r.loss,0);for(const row of rows.slice().sort((a,b)=>b.rest-a.rest||a.id.localeCompare(b.id)))if(remaining>0){row.loss++;remaining--;}return rows;
 }
 function executeGameCampaign(r,q){
  if(armyReports.some(x=>x.id===r.id)||q.members.some(id=>armyLocation(id)!==q.destination)||armyLocation(q.defender)!==q.destination)return false;
  const aggregate=groupGameSnapshot(q.members),def=battleSide(q.defender),input={attacker:aggregate,defender:def,seed:'dynasty|'+r.id+'|'+clockTick(),terrain:'city',catalog:tacticsCatalog},res=tacticsModel?.resolve?tacticsModel.resolve(input):BATTLE_V029.resolve(input);
  if(!res.ok||!validateBattleSide(q.defender,res.defender))return false;
  const parts=splitGameLosses(q.members,res.attacker.losses).map(row=>{const side=battleSide(row.id),summary=BATTLE_V029.summarize(side.unit,side);const p=BATTLE_V029.projectSide?.(summary,row.loss/Math.max(1,side.unit.troops),res.attacker.experienceGain,res.attacker.score);return p?{...p,id:row.id,commander:military.commanderOf(row.id),owner:armyOwner(row.id),name:military.units[row.id].name}:null;});
  if(parts.some(p=>!p||!validateBattleSide(p.id,p))||parts.reduce((n,p)=>n+p.losses,0)!==res.attacker.losses)return false;
  for(const p of [...parts,{...res.defender,id:q.defender}]){if(equipment&&!equipment.applyBattleEquipment(p.id,p.equipment,p.after,p.horsesAfter))throw Error('统一游戏军报军器守恒异常');if(!military.applyBattleSide(p.id,p))throw Error('统一游戏军报兵员守恒异常');}
  const actual={...res.attacker,members:parts,horsesAfter:parts.reduce((n,p)=>n+p.horsesAfter,0),composition:{},equipment:[]};const gm=new Map();for(const p of parts){for(const [k,n] of Object.entries(p.composition))actual.composition[k]=(actual.composition[k]||0)+n;for(const g of p.equipment){const k=g.templateId+'|'+g.quality,v=gm.get(k)||{templateId:g.templateId,quality:g.quality,quantity:0};v.quantity+=g.quantity;gm.set(k,v);}}actual.equipment=[...gm.values()];
  let restored=null,subdued=null;const defender=military.units[q.defender];if(res.winner==='attacker'&&defender.kind==='garrison'&&books[q.defender]?.status==='独立'){books[q.defender].status='安定';books[q.defender].risk=Math.min(books[q.defender].risk||0,35);restored=q.defender;}if(res.winner==='attacker'&&defender.faction){defender.faction=null;defender.mandate=null;defender.status='降伏';subdued=q.defender;}
  const report={id:r.id,title:'统一游戏军案 · '+defender.name+' 军阵战报',tick:clockTick(),year,quarter,destination:q.destination,terrain:'city',winner:res.winner,campaign:true,attacker:{...actual,id:q.unit,name:'统一编组',owner:q.area,commander:parts[0].commander},defender:{...res.defender,id:q.defender,name:defender.name,owner:armyOwner(q.defender),commander:military.commanderOf(q.defender)},restored,subdued};
  if(res.tactics){report.rounds=copy(res.tactics.rounds);report.events=copy(res.tactics.events);report.tactics=copy(res.tactics);report.settled=true;}
  armyReports.push(report);r.reportId=report.id;for(const actor of new Set([...parts.map(p=>p.commander),report.defender.commander].filter(Boolean)))if(report.settled)progression?.recordBattle(actor,String(report.id));
  for(const p of [...parts,report.defender])if(p.commander)career?.recordBattlePrestige?.({actor:p.commander,eventId:'campaign:'+r.id+':'+p.id,points:res.winner==='draw'?3:res.winner==='attacker'&&p.id!==q.defender||res.winner==='defender'&&p.id===q.defender?10:2});
  completeArmyCase(r,'统一编组抵达同一地图节点，已一次结算 '+report.title);reconcileJurisdictions();return true;
 }
 function processGameCampaign(r){
  const q=internalArmy(()=>armyCampaignPlan(r.data.defender,r.actor,r.id,r.data.members));if(!q.ok){r.status='撤销';r.message=q.message;return;}
  r.quote=q;r.campaignMembers=r.campaignMembers||{};
  for(const id of q.members){const member=r.campaignMembers[id]??={status:'待命'},u=military.units[id];if(armyLocation(id)===q.destination){member.status='已抵达';continue;}
   const result=advanceGameRoute(r,id,q.destination,r.actor,true,member,()=>{const p=armyMoveBase(id,q.destination,r.actor,r.id,true,true);return p.ok?{...p,chain:q.chain}:p;});
   member.status=result.arrived?'已抵达':result.ok?'在途':'待命';member.message=result.message||'';if(!result.ok){r.status='撤销';r.message='统一任务资格改变：'+result.message;return;}
  }
  r.quote=q;if(q.members.every(id=>armyLocation(id)===q.destination)){if(!executeGameCampaign(r,q)){r.status='撤销';r.message='共同结算未通过真实库存核验';}}else r.message='统一编组 '+q.members.filter(id=>armyLocation(id)===q.destination).length+'/'+q.members.length+' 已抵达，等待全员';
 }
 function processArmyQuarter(){if(!armyReform)return;military.expire(clockTick());autoSupplyArmies();
  for(const r of requests.filter(x=>['armyMarch','armyBattle'].includes(x.kind)&&x.status==='待生效')){
   if(r.data?.campaign){processGameCampaign(r);continue;}
   const q=internalArmy(()=>armyCommandPlan(r.kind,r.area,r.data,r.actor,r.id));
   if(!q.ok){r.status='撤销';r.message=q.message;continue;}
   if(!q.chain.every(x=>r.chain.includes(x))){r.status='待资金';r.message='需要新的合法审批才能拨款或跨辖行动';continue;}
   const outcome=advanceGameRoute(r,q.unit,q.destination,r.actor,r.kind==='armyBattle',r,()=>armyCommandPlan(r.kind,r.area,r.data,r.actor,r.id));
   if(!outcome.ok){r.status='撤销';r.message=outcome.message;continue;}
   if(!outcome.arrived){r.message=outcome.message;continue;}
   if(r.kind==='armyBattle'){if(!executeArmyBattle(r,{...q,money:0,grain:0})){r.status='待资金';r.message='实存钱粮尚未足额，不结算战斗';}}
   else completeArmyCase(r,'军队已在本季合法移驻 '+nameOfArmyArea(q.destination));
  }
 }
 function nameOfArmyArea(a){return counties[a]?.name||a;}
 function processArmyPoliticalRisk(){
  if(!armyReform||typeof COMMAND_PRESTIGE_V029==='undefined'||!career||!aiEnabled||lastArmyPoliticalTick===clockTick())return;
  lastArmyPoliticalTick=clockTick();const emperor=court('皇帝')?.actor,emperorPower=career.power(emperor),candidates=[];
  const facts=(actor,area,kind,units=[],commandTroops=0)=>{const p=officers[actor];if(!p||actor===playerActor||actor===emperor||realm(area)!==EMPIRE)return;const mods=traitModel?.modifiers(p)||{};
   candidates.push({actor,area,kind,units,commandTroops,realm:realm(area),power:career.power(actor),emperorPower,ambition:p.stats?.野心??50,loyalty:relationships?.courtLoyalty(actor)??100,traits:{loyalty:mods.loyalty||0,bold:!!traitModel?.has(p,'果敢'),caution:!!traitModel?.has(p,'谨慎')}});};
  for(const a of [...provinceNames,...areaKeys])if(realm(a)===EMPIRE){const role=scope(a)==='州'?'州牧':'太守';facts(house(a,role)?.actor,a,'territorial');}
  const groups=new Map();for(const r of commandUnits().filter(r=>r.mobile&&r.active&&military.units[r.id].kind==='field'&&!military.units[r.id].faction)){const g=groups.get(r.commander)||{owner:r.owner,ids:[],troops:0};g.ids.push(r.id);g.troops+=r.troops;groups.set(r.commander,g);}
  for(const [actor,g] of groups)facts(actor,g.owner,'field',g.ids,g.troops);
  const events=COMMAND_PRESTIGE_V029.evaluate({tick:clockTick(),candidates});
  for(const e of events){if(e.kind==='territorial'){if(books[e.area]&&realm(e.area)===EMPIRE){books[e.area].status='独立';armyPoliticalEvents.push({...e,message:'地方主官宣布独立'});reconcileJurisdictions();}}
   else{const units=military.markRebel(e.actor,e.units);if(units.length)armyPoliticalEvents.push({...e,units,message:'统帅所属独立军哗变为叛军；未改变地方官府辖属'});}}
 }
 function mobileArmies(){
  return fieldKeys().map(k=>{
   const owner=armyReform?armyOwner(k):EMPIRE,b=books[owner]||books[EMPIRE],mode=armyReform&&!military.commandActive(k)?0:b.army;const u=military.forecast(k,mode,administration(owner).value,trainingEffect(owner));
   const order=armyReform?armyMovement(k):requests.find(r=>r.kind==='move'&&(r.data.unit||EMPIRE)===k&&['待审核','待生效'].includes(r.status));
   return {...u,speed:armyReform?armyMoveSpeed(k):null,owner:armyReform?armyOwner(k):EMPIRE,mandate:armyReform?armyMandate(k):null,battleSummary:armyReform?BATTLE_V029.summarize(u,{composition:u.composition,equipment:u.equipment,commander:u.militaryQuality}):null,order:order?(armyReform?order:{id:order.id,status:order.status,destination:order.data.destination}):null};
  });
 }
 function recruitPlan(a,base,n){
  if(!books[a]||a===EMPIRE||homeOf(base)!==a||realm(a)!==EMPIRE||
     military.units[base]?.kind!=='garrison')return fail('兵部只能在朝廷直辖州郡及所属关渡招募，费用由驻地承担');
  if(!Number.isSafeInteger(n)||n<500||n>20000)return fail('单次招募须在 500 至 20000 之间');
  const horses=Math.round(n*.15),money=n*20,grain=n*8;
  const funded=books[a].money>=money&&books[a].grain>=grain;
  return {ok:funded,money,grain,horses,pay:n*16+horses*9,supply:Math.round((n*12+horses*20)*(books[EMPIRE].army===2?1.1:1)),
    message:funded?'':'本辖钱粮不足以招募'};
 }
 function marchPlan(key,destination){
  const u=military.units[key];
  if(!u?.mobile)return fail('守军本体不得调动，须先招募拆建为独立军');
  if(u.mutiny)return fail('该军正在哗变，不能调动');
  if(!counties[destination]||destination===(plans[u.location]?.keys[0]||u.location)||disconnected(destination))return fail('请选择其他朝廷辖郡');
  if(u.pending||requests.some(r=>r.kind==='move'&&(r.data.unit||EMPIRE)===key&&['待审核','待生效'].includes(r.status)))return fail('已有调令');
  const path=geo.route(u.location,destination);
  if(!path||path.length<2)return fail('道路不通');
  const same=prov(homeOf(u.location))===prov(destination),big=key===EMPIRE||u.troops>=5000;
  const distance=geo.routeCost(path);
  return ok({chain:big?['尚书令','皇帝']:same?[]:['尚书令'],
    money:Math.ceil(u.troops*2+distance*10),grain:u.troops*2});
 }
 const blankSide=(a,resource)=>({opening:books[a][resource]+(resource==='money'?reserved(a):0),income:{},expense:{},totalIncome:0,totalExpense:0,closing:0,unpaid:0,arrears:0});
 const blankYear=a=>({year,money:blankSide(a,'money'),grain:blankSide(a,'grain')});
 function fiscalRecord(a,resource,side,label,amount){if(current[a]&&Number.isFinite(amount)){const x=current[a][resource][side];x[label]=(x[label]||0)+amount;}}
 const transferLabels=(detail)=>detail==='盈余上解'?['上解上级','下级上解']:['向下拨款','上级拨款'];
 function planned(a,resource,inc,exp){return {income:inc,expense:exp,totalIncome:sumObj(inc),totalExpense:sumObj(exp),balance:sumObj(inc)-sumObj(exp)};}
 function initAccount(a){const b=books[a];b.arrears??={money:0,grain:0};b.financeHealth??=100;b.militaryHealth??=100;b.crisisYears??=0;b.risk??=0;b.status??='安定';}
 for(const a of areas){initAccount(a);current[a]=blankYear(a);}
 const tiers={帝国:'imperial',州:'province',郡:'county'};
 const buffKeys={admin:'academy',yield:'seeds',tax:'register',drill:'instructors',storage:'granary'};
 function sources(a){
  const path=[];
  for(let k=a;k;k=parent(k))path.unshift(k);
  return path;
 }
 function extra(a,id,key,l=null){
  const def=BUILDING_BY[id],o=getBuilding(a,id);
  return !def?0:buildingExtra(def,key,l??o.level)*(l===null?operating(a,id):1);
 }
 const northWall=a=>a!==EMPIRE&&['雍州','凉州','并州','幽州'].includes(prov(a));
 const canalRegion=a=>a!==EMPIRE&&['兖州','冀州','徐州','扬州','豫州'].includes(prov(a));
 const regionalByTarget=new Map();
 for(const def of BUILDINGS.filter(b=>b.special&&b.scope==='郡'))for(const target of def.beneficiaries){
  if(!books[target])continue;const arr=regionalByTarget.get(target)||[];arr.push({area:def.areas[0],def});regionalByTarget.set(target,arr);
 }
 function wonderBeneficiaries(host,id,phase){
  const def=BUILDING_BY[id];if(!def?.special||!item(host,id))return [];
  if(def.scope==='帝国'){
   const matches=id==='specialty_greatwall'?a=>northWall(a):a=>scope(a)==='郡'&&canalRegion(a);
   if(phase===0)return [];return [...(id==='specialty_canal'?[EMPIRE]:[]),...areas.filter(a=>a!==EMPIRE&&realm(a)===EMPIRE&&matches(a))];
  }
  return def.beneficiaries.filter(a=>books[a]&&sameRealm(host,a)&&(phase===undefined||buildingWonderWeight(def,a,phase)>0));
 }
 function regionalAmount(host,def,stat,target){
  const b=getBuilding(host,def.id);if(!b.level||!sameRealm(host,target))return 0;
  return buildingWonderValue(def,stat,b.level)*buildingWonderWeight(def,target,b.level)*operating(host,def.id);
 }
 function regionalBonus(target,stat){
  return (regionalByTarget.get(target)||[]).reduce((n,{area,def})=>n+regionalAmount(area,def,stat,target),0);
 }
 function wonderSources(target){
  if(!books[target])return [];
  return [
   ...(regionalByTarget.get(target)||[]).filter(({area,def})=>getBuilding(area,def.id).level>0&&operating(area,def.id)>0&&sameRealm(area,target)&&buildingWonderWeight(def,target,getBuilding(area,def.id).level)>0).map(({area,def})=>({area,id:def.id,name:def.name,level:level(area,def.id),operating:operating(area,def.id),weight:buildingWonderWeight(def,target,level(area,def.id)),beneficiaries:wonderBeneficiaries(area,def.id,level(area,def.id)),effect:buildingEffectText(def,level(area,def.id),operating(area,def.id)*buildingWonderWeight(def,target,level(area,def.id))).replace('工程本址标准：','本地折算：')})),
   ...['specialty_greatwall','specialty_canal'].filter(id=>level(EMPIRE,id)>0&&operating(EMPIRE,id)>0&&wonderBeneficiaries(EMPIRE,id).includes(target)).map(id=>({area:EMPIRE,id,name:BUILDING_BY[id].name,level:level(EMPIRE,id),operating:operating(EMPIRE,id),weight:1,beneficiaries:wonderBeneficiaries(EMPIRE,id),effect:buildingEffects(EMPIRE,id)}))
  ];
 }
 function buildingContribution(k,id,stat,target){
  const def=BUILDING_BY[id];if(!def?.enabled)return 0;
  if(def.buff===stat)return value(k,id);
  if(stat==='storage'&&id.endsWith('_granary'))return extra(k,id,'storage');
  if(stat==='tax'&&(id.endsWith('_office')||id==='specialty_canal'&&canalRegion(target)))return extra(k,id,'tax');
  if(stat==='yield'&&id==='province_water'&&scope(target)==='郡'&&geo.arable(target)&&geo.water(target))return value(k,id);
  return 0;
 }
 function contribution(k,stat,target=k){
  const prefix=tiers[scope(k)],baseId=prefix+'_'+buffKeys[stat];
  let n=buildingContribution(k,baseId,stat,target);
  if(stat==='admin'||stat==='tax')n+=buildingContribution(k,prefix+'_office',stat,target);
  if(stat==='tax'&&k===EMPIRE)n+=buildingContribution(k,'specialty_canal',stat,target);
  if(stat==='yield'&&scope(k)==='州')n+=buildingContribution(k,'province_water',stat,target);

  return n;
 }
 function bonus(a,stat){
  let n=regionalBonus(a,stat);for(let k=a;k;k=parent(k))n+=contribution(k,stat,a);
  return Math.round(n*100)/100;
 }
 function operating(a,id){
  const b=getBuilding(a,id);
  return b.condition>=40?b.operating:0;
 }
 function buildingEffects(a,id,l){
  const b=BUILDING_BY[id];if(!item(a,id))return '不在地域适用范围内';
  const o=getBuilding(a,id);return buildingEffectText(b,l??o.level,l===undefined?operating(a,id):1);
 }
 function worksDiscount(){return extra(EMPIRE,'imperial_works','discount');}
 function buffs(a){
  const totals=Object.fromEntries(Object.keys(buffKeys).map(stat=>[stat,bonus(a,stat)]));
  const path=sources(a),peerSources=wonderSources(a).filter(row=>!path.includes(row.area));
  const groups=[...path,...new Set(peerSources.map(x=>x.area))].map(area=>{
   const list=Object.entries(buildings[area]).flatMap(([id,b])=>{
    const def=BUILDING_BY[id];if(!def||!def.enabled)return [];
    const isRegional=!!def.wonderPrimary,weight=isRegional&&sameRealm(area,a)?buildingWonderWeight(def,a,b.level):0;
    if(!path.includes(area)&&!weight)return [];
    if(isRegional&&!weight)return [];
    const stats=Object.keys(buffKeys).map(stat=>[stat,isRegional?regionalAmount(area,def,stat,a):buildingContribution(area,id,stat,a)]).filter(([,n])=>n!==0);
    const stat=stats[0]?.[0]??null;
    if(area!==a&&!stats.length&&!isRegional&&!(id.endsWith('_academy')||id==='imperial_works'||id==='specialty_greatwall'&&northWall(a)||id==='province_market'&&marketTargets(area).includes(a)))return [];
    let effect=isRegional?buildingEffectText(def,b.level,weight*operating(area,id)).replace('工程本址标准：','本地折算：'):buildingEffects(area,id);
    if(id==='province_market'&&area!==a){
     if(!marketTargets(area).includes(a)||!geo.hasTrade(a))return [];
     effect='本郡钱税征收 +'+Number((value(area,id)*administration(a).value/100).toFixed(2))+' 点，与本郡商路合计上限 15 点';
    }
    const names={admin:'行政效率',yield:'土地肥力',tax:'钱粮税效',drill:'强化操练',storage:'仓容'};
    const details=stats.slice(1).map(([k,n])=>names[k]+' +'+Number(n.toFixed(2))+(['yield','storage'].includes(k)?'%':'点'));
    if(id.endsWith('_granary')&&area===a)details.push('本级扩容 +'+round(value(area,id)*10000).toLocaleString('zh-CN')+' 石');
    return [{id,name:def.name,level:b.level,operating:operating(area,id),stat,amount:stats[0]?.[1]??0,effect,extra:details.join(' · ')}];
   });return {area,list};
  });
  return {totals,groups};
 }
 function administration(a){
  const c=a===EMPIRE?court('皇帝'):scope(a)==='州'?house(a,'州牧'):house(a,'太守'),b=books[a];
  const score=FISCAL_RULES.assessment({chief:stat(officers[c.actor],'行政',c.admin??50),finance:b.financeHealth,military:b.militaryHealth});
  score.value=Math.min(100,score.value+bonus(a,'admin'));return score;
 }
 function land(a){
  const d=LAND_DATA[a];if(!d)return null;
  const farm=value(a,'county_farm'),water=value(a,'county_water'),factor=administration(a).value/100;
  const population=populations[a],cultivated=Math.min(d.arableCap,population*6,round(d.cultivated*(1+farm*factor/100)));
  const fertilityCap=Math.round((1.65+regionalBonus(a,'fertilityCap'))*1000)/1000;
  const fertility=Math.round(Math.min(fertilityCap,d.fertility*((1+water*factor/100)*(1+bonus(a,'yield')/100)))*1000)/1000;
  const p=prov(a),civil=stat(officers[house(a,'郡丞').actor],'行政',officers[house(a,'郡丞').actor].admin),provCivil=stat(officers[house(p,'州别驾').actor],'行政',officers[house(p,'州别驾').actor].admin);
  const quality=ownIndependentCounty(a)?civil:Math.round(.75*civil+.25*provCivil);
  const growthBenefits={farm:d.cultivated?Math.max(0,(cultivated/d.cultivated-1)*100):0,water:d.fertility?Math.max(0,(fertility/d.fertility-1)*100):0,market:geo.hasTrade(a)?(value(a,'county_market')+(marketTargets(p).includes(a)?value(p,'province_market'):0))*factor:0};
  const growthRate=POPULATION_RULES.rate(quality,growthBenefits),annualGrowth=POPULATION_RULES.advance(population,growthRate).delta;
  return {...d,population,cultivated,fertility,fertilityCap,grainPotential:Math.floor(cultivated*fertility*1.2),growthCivilQuality:quality,growthBenefits,growthRate,annualGrowth,lastGrowth:lastGrowth[a]??null};
 }
 function disconnected(a){return realm(a)!==EMPIRE;}
 function trainingEffect(a){
  const prefix=tiers[scope(a)];return bonus(a,'drill')+value(a,prefix+'_armory')+(a===EMPIRE?value(a,'imperial_camp'):scope(a)==='州'?value(a,'province_camp')/1000:value(a,'county_drill')+value(a,'county_camp'));
 }
 function defenseEffect(a){return Math.min(100,value(a,'county_wall')+regionalBonus(a,'defense')+(!disconnected(a)&&northWall(a)?value(EMPIRE,'specialty_greatwall'):0));
 }
 function militaryInfo(a){
  if(!books[a])return mobileArmies().find(u=>u.area===a)||null;
  const mode=books[a]?.army??1,bonus=trainingEffect(a);
  const info=military.forecast(a,mode,administration(a).value,bonus,defenseEffect(a));
  return {...info,order:armyReform?armyMovement(a):null,speed:armyReform?armyMoveSpeed(a):null,owner:armyReform?armyOwner(a):a,mandate:armyReform&&info.mobile?armyMandate(a):null,battleSummary:armyReform?BATTLE_V029.summarize(info,{composition:info.composition,equipment:info.equipment,commander:info.militaryQuality}):null,mode,paid:info.hasSettlement?info.expectedPay-info.unpaid:0};
 }
 function requestRemit(a,rows,actor){return request('remit',a,{rates:rows},actor);}
 function setRemit(a,money,grain,actor){return requestRemit(a,directChildren(a).map(area=>({area,money,grain})),actor);}
 function requestAid(a,resource,amount,purpose,actor,category='relief'){
  return request('aid',a,{resource,amount,purpose,category},actor);
 }
 function aidPath(a){
  const up=parent(a);if(!up||!sameRealm(a,up))return [];
  return realm(a)===EMPIRE&&scope(a)==='郡'?[EMPIRE,up,a]:[up,a];
 }
 function aidPreview(a,resource,amount){
  const path=aidPath(a),source=path[0];if(!source||!['money','grain'].includes(resource)||!Number.isSafeInteger(amount)||amount<=0)
   return {source:null,path,reserve:0,available:0,capacityRoom:0,connected:false,canPay:false,reason:'请拨参数或辖域无效'};
  const f=ownForecast(source),b=books[source],essential=resource==='money'?f.essentialCash:f.essentialGrain;
  const reserve=Math.ceil(Math.max(essential*.25,essential+b.arrears[resource]+(resource==='money'?f.maintenance:0)-f.statement[resource].totalIncome,0));
  const available=Math.max(0,b[resource]-reserve),capacityRoom=resource==='grain'?Math.max(0,capacity(a)-books[a].grain):Number.MAX_SAFE_INTEGER;
  const connected=path.every((p,i)=>!i||sameRealm(path[i-1],p)&&geo.connected(path[i-1],p));
  const canPay=connected&&available>=amount&&capacityRoom>=amount;
  const reason=!connected?'拨款路线不通或政权改变':available<amount?'实存钱粮不足或需保留本级经费及应急储备':capacityRoom<amount?'受拨方粮仓容量不足':'实存资金与路线可用';
  return {source,path,reserve,available,capacityRoom,connected,canPay,reason,amount,resource};
 }
 // Only actual receipts from a combined grant can be passed on. This is
 // a spending limit inside the provincial balance, never additional income.
 function countyShare(p,res){
  return Math.min(books[p][res],Math.max(0,current[p][res].countyShare||0));
 }
 function shareRelief(p,res,amount){
  if(!plans[p]||parent(p)!==EMPIRE)return;
  const row=provinceDemand(p,res,planningContext().get);
  const outstanding=Math.max(0,row.demand-row.direct-countyShare(p,res));
  const own=Math.max(0,amount-row.free+countyShare(p,res));
  if(!outstanding)return;
  const share=Math.min(outstanding,Math.floor(amount*(outstanding/(outstanding+own))));
  current[p][res].countyShare=countyShare(p,res)+share;
 }
 function decideGrant(id,amount,actor){
  const r=grants.find(r=>r.id===id);if(!r||!['待审核','部分拨付','待款'].includes(r.status)||!Number.isSafeInteger(amount)||amount<0||amount>r.amount-r.paid)return fail('拨款额度或状态无效');
  const auth=r.parent===EMPIRE?court('户部尚书')?.actor:house(r.parent,'州牧')?.actor;
  if(actor!==auth||parent(r.area)!==r.parent||!sameRealm(r.area,r.parent))return fail('无权拨款或辖区脱离');
  if(!caseTiming(r).ready)return fail(caseTiming(r).overdue?'请拨审核已逾期':'请拨尚在传递途中，至少等待一季度');
  if(!amount){r.status='驳回';r.decidedTick=clockTick();mark('grant',id);return ok({message:'已驳回请拨疏'});}
  // A large relief grant needs the same signatures as a formal aid petition.
  // Carry the provincial filing date and the current minister's decision forward.
  if(r.parent===EMPIRE&&isLarge('户部',r.resource,r.paid+amount)){

   const out=requestAid(r.area,r.resource,amount,'财政缺口请拨 #'+r.id,proposalActor('aid',r.area,{}));
   if(!out.ok)return out;
   const bill=requests.at(-1);
   // A second partial payment can itself be small but put the same case over its limit.
   bill.chain=aidChain(r.area,r.resource,r.paid+amount);
   bill.tierByStep=approvalTiers(bill.chain,bill.originLevel);
   Object.assign(bill,{source:'户部转奏',grantId:r.id,submittedTick:r.submittedTick,
    year:r.submittedYear,submittedYear:r.submittedYear,submittedQuarter:r.submittedQuarter,deadlineTick:r.deadlineTick,
    readyTick:clockTick(),step:1,tier:1});
   bill.reviews.push({agency:'户部',actor,approve:true,year,quarter,tick:clockTick(),tier:1});
   mark('grant',id);r.status='已转呈';r.requestId=bill.id;r.message='转入大额请拨案 #'+bill.id+'，尚未拨付';
   return ok({id:bill.id,message:r.message});
  }
  if(books[r.parent][r.resource]<amount||!geo.connected(r.parent,r.area)||(r.resource==='grain'&&books[r.area].grain+amount>capacity(r.area))){r.status='待款';return fail('上级库存、交通或粮仓容量不足');}
  if(!transfer(r.parent,r.area,amount,r.resource,'财政请拨实付'))return fail('实付失败');
  if(r.parent===EMPIRE)shareRelief(r.area,r.resource,amount);
  else if(current[r.parent][r.resource].countyShare)
   current[r.parent][r.resource].countyShare=Math.max(0,current[r.parent][r.resource].countyShare-amount);
  r.paid+=amount;r.status=r.paid===r.amount?'已拨足':'部分拨付';r.decidedTick=clockTick();(r.payments??=[]).push({tick:clockTick(),year,quarter,actor,amount,source:inAI?'官员自主':'玩家'});mark('grant',id);if(relationships){const chief=house(r.area,scope(r.area)==='州'?'州牧':'太守')?.actor;if(chief&&chief!==actor){relationships.adjustFavor(chief,actor,2);relationships.adjustLoyalty(chief,actor,2);if(r.parent===EMPIRE)relationships.adjustCourtLoyalty(chief,2);}}return ok({message:'已实际下拨 '+amount});
 }
 function petition(a,resource,amount){
  if(!parent(a)||!amount||!sameRealm(a,parent(a)))return;
  if(requests.some(r=>r.kind==='aid'&&r.area===a&&r.data.resource===resource&&['待审核','待资金'].includes(r.status)))return;
  const prev=grants.find(r=>r.area===a&&r.parent===parent(a)&&r.resource===resource&&['待审核','部分拨付','待款'].includes(r.status));
  if(prev){prev.amount=prev.paid+amount;prev.year=year;return;}
  const g={id:++seq,year,area:a,parent:parent(a),resource,amount,paid:0,status:'待审核'};initializeTiming(g);grants.push(g);
 }
 function log(type,from,to,amount,resource='money',detail=''){journal.push({year,quarter,tick:clockTick(),type,from,to,amount,resource,detail});}
 function transfer(from,to,amount,resource='money',detail=''){
  if(!books[from]||!books[to]||from===to||!sameRealm(from,to)||!Number.isSafeInteger(amount)||amount<0||books[from][resource]<amount)return false;
  books[from][resource]-=amount;books[to][resource]+=amount;if(amount){log('调拨',from,to,amount,resource,detail);const [out,inc]=transferLabels(detail);fiscalRecord(from,resource,'expense',out,amount);fiscalRecord(to,resource,'income',inc,amount);}return true;
 }
 function slots(a){return (scope(a)==='帝国'?3:scope(a)==='州'?2:1)+Math.floor(value(a,scope(a)==='帝国'?'imperial_works':'province_works'));}
 // A proposed wonder budget is earmarked in approval, but no public money moves
 // until the legal chain finishes. Reserve the essential cash buffer at each funding
 // level, including prior pending wonder commitments. The actual transfer is recorded.
 function buildingFundsAvailable(a,exclude=null){
  if(!books[a])return 0;
  const f=ownForecast(a),essential=f.essentialCash,b=books[a];
  const reserve=Math.max(Math.ceil(essential*.25),Math.ceil(essential+(b.arrears?.money||0)+f.maintenance-f.statement.money.totalIncome+essential*.20),0);
  const pledged=requests.reduce((n,r)=>n+(r.id!==exclude&&r.kind==='build'&&['待审核','待资金'].includes(r.status)&&r.quote?.funding?.sources?.find(x=>x.area===a)?.amount||0),0);
  return Math.max(0,b.money-reserve-pledged);
 }
 function wonderFunding(a,id,cost,exclude=null){
  const def=BUILDING_BY[id];if(!def?.special||!item(a,id))return null;
  let remaining=cost,local=0,province=0,central=0;const sources=[];
  function take(from,limit=Infinity){
   const amount=Math.min(remaining,limit,buildingFundsAvailable(from,exclude));if(amount>0){sources.push({area:from,amount});remaining-=amount;}return amount;
  }
  if(a===EMPIRE){central=take(EMPIRE);}
  else{
   local=take(a,Math.floor(books[a].money*.60));
   const p=parent(a);
   if(p&&sameRealm(a,p)){province=take(p,Math.floor(buildingFundsAvailable(p,exclude)*.35));}
   if(remaining&&realm(a)===EMPIRE&&p&&sameRealm(a,p))central=take(EMPIRE,Math.floor(buildingFundsAvailable(EMPIRE,exclude)*.25));
  }
  return {kind:def.funding,local,province,central,sources,unfunded:remaining,total:cost};
 }
 function validateBuildFunding(r){
  const q=r?.quote,f=q?.funding,a=r?.area,def=BUILDING_BY[r?.data?.building];if(!q||!f||!def?.special||!item(a,def.id)||!Array.isArray(f.sources))return false;
  if(!Number.isSafeInteger(q.cost)||q.cost<=0||f.total!==q.cost||f.unfunded!==0||![f.local,f.province,f.central].every(x=>Number.isSafeInteger(x)&&x>=0)||f.local+f.province+f.central!==q.cost)return false;
  const p=parent(a),wanted=a===EMPIRE?[[EMPIRE,f.central]]:[[a,f.local],[p,f.province],[EMPIRE,f.central]];
  const expected=wanted.filter(([,amount])=>amount>0);
  if(a===EMPIRE&&(f.local||f.province||f.central!==q.cost)||a!==EMPIRE&&(f.province&&(!p||!sameRealm(a,p))||f.central&&(realm(a)!==EMPIRE||!p||!sameRealm(a,p))))return false;
  if(f.sources.length!==expected.length||expected.some(([area,amount],i)=>f.sources[i]?.area!==area||f.sources[i]?.amount!==amount||buildingFundsAvailable(area,r.id)<amount))return false;
  // Only the relevant approvers may release a different government's cash.
  if(a!==EMPIRE&&(f.province&&!r.chain.includes('州牧')||f.central&&(!r.chain.includes('工部')||!r.chain.includes('户部')||isLarge('工部','money',f.central)&&!r.chain.includes('皇帝'))))return false;
  if(a===EMPIRE&&(!r.chain.includes('户部')||!r.chain.includes('皇帝')))return false;
  return true;
 }
 function quote(a,id){
  const b=BUILDING_BY[id],l=level(a,id)+1;
  if(!item(a,id)||l>b.maxLevel)return null;
  let discount=(!disconnected(a)&&(a===EMPIRE||books[a].money<buildingCost(b,l)))?worksDiscount()/100:0;
  const years=buildingYears(b,l),cost=round(buildingCost(b,l)*(1-discount));return {level:l,cost,years,quarters:years*4,upkeep:buildingUpkeep(b,l),...(b.special?{funding:wonderFunding(a,id,cost)}:{})};
 }
 function marketTargets(p){
  const l=level(p,'province_market');if(!l||!value(p,'province_market'))return [];
  const cap=buildingExtra(BUILDING_BY.province_market,'targets',l),start=plans[p].keys[0];
  return subordinates(p).filter(k=>value(k,'county_market')>0&&geo.connected(start,k)).sort((a,b)=>+counties[b].population-+counties[a].population).slice(0,cap);
 }
 const edgeKey=(a,b)=>[Number(a),Number(b)].sort((a,b)=>a-b).join('/');
 let roadEffects={};
 function rebuildRoadEffects(){
  roadEffects={};
  for(const area of [EMPIRE,...areaKeys])for(const id of ['imperial_road','county_road']){
   const obj=getBuilding(area,id);if(obj.level)for(const edge of obj.edges||[])roadEffects[edge]=Math.min(.7,Math.max(roadEffects[edge]||0,value(area,id)/100));
  }
 }
 function roadDiscount(a,b){return roadEffects[edgeKey(a,b)]||0;}
 function validEdges(a,id,edges,l){
  if(!Array.isArray(edges)||!edges.length||edges.some(e=>typeof e!=='string'))return false;
  const allowed=geo.roadEdges(a);
  if(edges.some(e=>!allowed.includes(e))||new Set(edges).size!==edges.length)return false;
  if(id==='county_road'){
   // The same physical local road cannot be assigned to two county projects.
   if(edges.length!==1)return false;
   if(areaKeys.some(k=>k!==a&&getBuilding(k,'county_road').level&&getBuilding(k,'county_road').edges.includes(edges[0])))return false;
   if(orders.some(o=>o.area!==a&&o.building==='county_road'&&(o.status==='施工中'||awaitingActivation(o))&&o.edges.includes(edges[0])))return false;
   const current=getBuilding(a,id);return !current.level||current.edges.every(e=>edges.includes(e));
  }
  if(edges.length>buildingRoadLimit(BUILDING_BY[id],l))return false;
  // A non-branching contiguous chain of actual existing road segments.
  const adj={};for(const e of edges){const [u,v]=e.split('/');(adj[u]??=[]).push(v);(adj[v]??=[]).push(u);}
  if(Object.values(adj).some(v=>v.length>2))return false;
  const seen=new Set(),q=[Object.keys(adj)[0]];while(q.length){const n=q.pop();if(seen.has(n))continue;seen.add(n);q.push(...adj[n]);}
  const current=getBuilding(a,id);return seen.size===Object.keys(adj).length&&(!current.level||current.edges.every(e=>edges.includes(e)));
 }
 function eligible(a,id,edges){
  const b=BUILDING_BY[id],q=quote(a,id);
  if(!item(a,id))return '本地不适用该营造（层级或地域不符）';
  if(!q)return '已达到最高等级';
  if(!b.enabled)return b.locked;
  if(requests.some(r=>r.kind==='build'&&r.area===a&&r.data.building===id&&['待审核','待资金'].includes(r.status)))return '已有营造申请';
  if(activeOrders(a).some(o=>o.building===id))return '该工程已在营造';
  if(pendingBuilding(a,id))return '工程已竣工，下一财政年度投运后可升级';
  if(activeOrders(a).length>=slots(a))return '本级营造槽位已满';
  if(id==='county_farm'&&(!land(a)||land(a).cultivated>=Math.min(land(a).arableCap,land(a).population*6)))return '可耕地已达上限';
  if(id==='county_water'&&(!geo.arable(a)||!geo.water(a)))return '需可耕地且邻近水源';
  if(id==='province_water'&&!subordinates(a).some(k=>geo.arable(k)&&geo.water(k)))return '辖内无可灌溉郡';
  if(id==='county_market'&&!geo.hasTrade(a))return '无通畅商路';
  if(['imperial_road','county_road'].includes(id)&&!validEdges(a,id,edges,q.level))return '请选择相连、符合层级的现有道路';
  return '';
 }
 function proposalActor(kind,a,data){
  if(armyReform&&['armyFormation','armyMandate','armyDisband'].includes(kind))return armyActor(a);
  if(armyReform&&['armyMarch','armyBattle'].includes(kind))return military.commanderOf(data.unit);
  if(kind==='build'){
   const b=BUILDING_BY[data.building];if(!b)return null;
   if(scope(a)==='帝国')return court(b.category==='军事'?'兵部尚书':'工部尚书')?.actor;
   return house(a,scope(a)==='州'?(b.category==='军事'?'都督':'州别驾'):(b.category==='军事'?'都尉':'郡丞'))?.actor;
  }
  if(kind==='tax')return scope(a)==='郡'?house(a,'郡丞')?.actor:house(a,'州别驾')?.actor;
  if(kind==='remit')return a===EMPIRE?court('户部尚书')?.actor:scope(a)==='州'?house(a,'州牧')?.actor:null;
  if(kind==='aid')return scope(a)==='州'?house(a,'州牧')?.actor:scope(a)==='郡'?house(a,'太守')?.actor:null;
  if(kind==='taxCap')return court('户部尚书')?.actor;
  if(kind==='rite')return court('礼部尚书')?.actor;
  if(kind==='recruit')return court('兵部尚书')?.actor;
  if(kind==='appointment')return data.role==='州牧'?scope(a)==='州'&&parent(a)===EMPIRE?court('皇帝')?.actor:null:localActor(a);
  if(kind==='impeachment'&&a!==EMPIRE&&realm(a)===EMPIRE)return house(prov(a),'刺史')?.actor;
  if(kind==='move')return a===EMPIRE?court('兵部尚书')?.actor:null;
  if(kind==='grain')return scope(a)==='帝国'?court('户部尚书')?.actor:house(prov(a),'州牧')?.actor;
  return null;
 }
 // Take one annual snapshot so a payment cannot change the review path of a pending case.
 let annualBase=null;
 const budgetBase=()=>({money:books[EMPIRE].money,grain:books[EMPIRE].grain});
 function envelope(m){
  // 年度部银：随国库规模核定的自主支配额度（户部钱粮下拨、工部营造用）
  const rate=m==='工部'?0.12:0.15,base=annualBase||budgetBase();
  return {money:Math.max(50000,Math.round(Math.max(0,base.money)*rate)),
   grain:Math.max(10000,Math.round(Math.max(0,base.grain)*rate))};
 }
 function threshold(m,res){
  return Math.max(1,Math.ceil((annualBase||budgetBase())[res]/10));
 }
 function ministryBudget(){
  return {base:{...(annualBase||budgetBase())},finance:envelope('户部'),works:envelope('工部'),
   money:threshold('户部','money'),grain:threshold('户部','grain')};
 }
 function isLarge(m,res,amount){return amount>=threshold(m,res);}
 function aidChain(a,resource,amount,category='relief'){
  const path=scope(a)==='郡'?['州牧']:[];
  if(realm(a)===EMPIRE){
   if(category==='military')path.push('兵部');
   if(category==='works')path.push('工部');
   path.push('户部');
   if(isLarge('户部',resource,amount)){
    path.push('中书令','尚书令');
    if(category==='military'||category==='works')path.push('皇帝');
   }
  }
  return path;
 }
 function targetSeat(a,role){return role==='州牧'?(scope(a)==='州'&&parent(a)===EMPIRE?house(a,role):null):ownIndependentCounty(a)&&role==='太守'?null:house(a,role);}
 function appointmentCheck(a,d,actor){
   const t=targetSeat(a,d.role),p=officers[d.candidate],ss=p?officeSeats(p.id):[];
   if(!t||!p||t.actor===p.id||p.id===actor)return '职位无效、不可自荐或重复兼领';
   if(d.concurrent){if(!ss.length||ss.length>=3||ss.some(x=>x.level==='帝国'||realm(x.area)!==realm(a))||!career||career.power(p.id)<(officialOrder?150:80))return officialOrder?'兼领须累积权势至少150，同一政权且至多三职；中枢不得兼领地方':'兼领须权势至少80，同一政权且至多三职；中枢不得兼领地方';}
   else if(ss.length){
    if(ss.length!==1||!d.replacement||!seats.unassigned.includes(d.replacement)||officeSeats(d.replacement).length||!officers[d.replacement]||d.replacement===actor||d.replacement===t.actor||ss[0].level==='帝国'||realm(ss[0].area)!==realm(a))return '转任须指定真实候任者接任原职，且不得跨政权或中枢';
    const old=ss[0];if(!officialOrder&&proposalActor('appointment',old.area,{role:old.office})!==actor)return '无权安排原职的接任人';
   }else if(!seats.unassigned.includes(p.id))return '人选不在候任名单';return '';
  }
  function replacementFor(a,role,excluded){const actor=proposalActor('impeachment',a,{role}),ids=seats.unassigned.filter(id=>id!==excluded&&id!==actor&&officers[id]&&!officeSeats(id).length);return ids.sort((x,y)=>((career?.power(y)||0)-(career?.power(x)||0))||((relationships?.appointmentScore(y,actor,role)||0)-(relationships?.appointmentScore(x,actor,role)||0))||x.localeCompare(y))[0];}
  function appointInto(t,id){const previous=t.actor,p=officers[id];Object.assign(t,{actor:id,name:p.name,admin:p.admin});syncPerson(previous);syncPerson(id);initOfficialRank(id);}
  function registerRecommendation(a,d,actor,reason){
  if(rotationState.recommendations.some(r=>r.status==='候铨'&&r.area===a&&r.data.role===d.role&&r.data.candidate===d.candidate))return fail('已有相同荐举，等待六年铨选');
  const r={id:'J'+(++rotationState.next),area:a,actor,year,data:copy(d),reason:String(reason||'').slice(0,300),status:'候铨'};
  rotationState.recommendations.push(r);
  return ok({id:r.id,status:r.status,message:'荐举 '+r.id+' 已入吏部名册；等待下一轮六年铨调，未直接任免'});
 }
 function rotationPlan(){return copy({cycle:rotationState.cycle,available:rotationState.rows.some(r=>['待吏部','待御批'].includes(r.status)),rows:rotationState.rows,recommendations:rotationState.recommendations});}
 function rotationScore(id){const p=career?.profile(id);return career?.rotationScore?.(id)??p?.personalPower??p?.power??0;}
  function prepareRotation(cycle){
  if(!officialOrder||!career?.rotationEligible||cycle%6||cycle<=rotationState.cycle)return;
  for(const r of rotationState.rows)if(['待吏部','待御批'].includes(r.status)){r.status='已失效';r.reason+='；新一轮铨调已开始。';}
  const candidates=allSeatRefs().filter(([a,t])=>['州','郡'].includes(scope(a))&&realm(a)===EMPIRE&&officeSeats(t.actor).length===1&&career.rotationEligible(a,t.office,cycle)).map(([area,t])=>{
   const p=career.profile(t.actor),records=p.records.filter(r=>!r.legacy&&r.area===area&&r.office===t.office&&r.actor===t.actor&&r.year>=cycle-3&&r.year<=cycle&&Number.isFinite(r.score??r.recommended));
   const score=records.length===2?Math.round(records.reduce((n,r)=>n+(r.score??r.recommended),0)/2):null;
   return {area,office:t.office,actor:t.actor,score,power:p.power,personalPower:rotationScore(t.actor),basis:records.map(r=>r.id)};
  });
  const rows=officialOrder.plan(cycle,candidates);for(const r of rows)r.basis=[...candidates.find(c=>c.actor===r.actor).basis,...candidates.find(c=>c.actor===r.replacement).basis];const used=new Set(rows.flatMap(r=>[r.actor,r.replacement]));
  const requestsToUse=rotationState.recommendations.filter(r=>r.status==='候铨').sort((x,y)=>rotationScore(y.data.candidate)-rotationScore(x.data.candidate)||x.id.localeCompare(y.id));
  for(const j of requestsToUse){
   const d=j.data,t=targetSeat(j.area,d.role);
   if(!t||realm(j.area)!==EMPIRE||appointmentCheck(j.area,d,j.actor)){j.status='已失效';continue;}
   if(used.has(t.actor)||used.has(d.candidate)||d.replacement&&used.has(d.replacement)){j.status='本轮冲突';continue;}
   const prior=officeSeats(d.candidate),current=candidates.find(c=>c.actor===t.actor);
   if(!d.concurrent&&current?.score==null){j.status='考成不足';continue;}
   if(!d.concurrent&&current.score>=75&&rotationScore(d.candidate)<=rotationScore(t.actor)){j.status='未列入本轮';continue;}
   const r={id:'R'+cycle+'-J'+j.id,cycle,area:j.area,office:d.role,actor:d.candidate,score:career.profile(d.candidate).performance,power:career.power(d.candidate),personalPower:rotationScore(d.candidate),kind:d.concurrent?'兼领':'荐举任用',targetArea:j.area,targetOffice:d.role,replacement:t.actor,sourceArea:prior[0]?.area,sourceOffice:prior[0]?.office,sourceReplacement:d.replacement||null,requiresEmperor:d.role==='州牧'||(!d.concurrent&&prior.some(t=>t.office==='州牧')),reason:'具名荐举 '+j.id+'；'+(j.reason||'按权势、考成与任职资格列入吏部铨选'),status:'待吏部',recommendation:j.id,basis:d.concurrent?[]:current.basis};
   rows.push(r);used.add(t.actor);used.add(d.candidate);if(d.replacement)used.add(d.replacement);j.status='已列铨案';
  }
  rotationState.cycle=cycle;rotationState.rows.push(...rows);
  if(rotationState.rows.length>3000)rotationState.rows=rotationState.rows.slice(-3000);
 }
 function swapSeats(a,b){
  const x=a.actor,y=b.actor,p=officers[x],q=officers[y];if(!p||!q)return false;
  Object.assign(a,{actor:y,name:q.name,admin:q.admin});Object.assign(b,{actor:x,name:p.name,admin:p.admin});
  syncPerson(x);syncPerson(y);
  const ax=officialOrder.gradeOrder.indexOf(officialOrder.gradeOf(a.office)),bx=officialOrder.gradeOrder.indexOf(officialOrder.gradeOf(b.office));
  initOfficialRank(x,bx>ax?'demote':'retain');initOfficialRank(y,ax>bx?'demote':'retain');return true;
 }
 function applyRotation(r){
  const target=targetSeat(r.targetArea,r.targetOffice);
  if(!target||realm(r.targetArea)!==EMPIRE||target.actor!==r.replacement||!officers[r.actor])return fail('职位或现任已改变，铨案失效');
  if(r.kind==='平调'||r.kind==='升迁与贬谪'){
   const source=targetSeat(r.area,r.office);
   if(!source||source.actor!==r.actor||realm(r.area)!==EMPIRE||officeSeats(r.actor).length!==1||officeSeats(r.replacement).length!==1)return fail('原任或兼领情况已改变');
   if(!swapSeats(source,target))return fail('无法换任');
  }else{
   const prior=officeSeats(r.actor);
   if(r.kind==='兼领'){if(!prior.length||prior.length>=3||prior.some(t=>t.level==='帝国'||realm(t.area)!==EMPIRE)||career.power(r.actor)<150)return fail('兼领资格已变化');}
   else if(prior.length){
    if(prior.length!==1||prior[0].area!==r.sourceArea||prior[0].office!==r.sourceOffice||!r.sourceReplacement||!seats.unassigned.includes(r.sourceReplacement)||officeSeats(r.sourceReplacement).length)return fail('原缺接任者或原职已改变');
    const old=targetSeat(r.sourceArea,r.sourceOffice);if(!old||old.actor!==r.actor)return fail('原职已改变');appointInto(old,r.sourceReplacement);
   }else if(!seats.unassigned.includes(r.actor))return fail('候任资格已变化');
   appointInto(target,r.actor);
  }
  refreshSeatStats();if(relationships)relationships.onAppointment(r.actor,court('吏部尚书')?.actor);return ok();
 }
 function decideRotation(id,approve,actor){
  const r=rotationState.rows.find(x=>x.id===id);
  if(!r||!['待吏部','待御批'].includes(r.status))return fail('铨案不存在或已结案');
  if(r.status==='待吏部'?actor!==court('吏部尚书')?.actor:actor!==court('皇帝')?.actor)return fail('非本职铨案，不得代批');
  if(r.status==='待御批'&&clockTick()<(r.readyTick||0))return fail('御批尚未到案，下一季度可办理');
  if(!approve){r.status='已驳回';return ok({message:'铨案已驳回，原任保留'});}
  if(r.basis?.length){
   const records=[...career.profile(r.actor).records,...career.profile(r.replacement).records].filter(x=>r.basis.includes(x.id));
   if(records.length!==r.basis.length||records.some(x=>!Number.isFinite(x.score)))return fail('三年考课尚未由法定考官核定，请先核定考课');
   const avg=id=>{const a=records.filter(x=>x.actor===id);return a.length?a.reduce((n,x)=>n+x.score,0)/a.length:null;};
   const sa=avg(r.actor),sb=avg(r.replacement);
   if(r.kind==='升迁与贬谪'&&!(sa>=75&&sb<45)||r.kind==='平调'&&!(sa>=45&&sa<75&&sb>=45&&sb<75)){r.status='已失效';return fail('考课最终核定后已不满足原铨案条件');}
  }
  if(r.status==='待吏部'&&r.requiresEmperor){r.status='待御批';r.readyTick=clockTick()+1;r.departmentTick=clockTick();return ok({message:'吏部核准，州牧升贬报天子御批'});}
  const result=applyRotation(r);r.status=result.ok?'已执行':'已失效';r.completedTick=clockTick();r.outcome=result.message||'铨调已执行';
  return result.ok?ok({message:'铨调已执行，所有实际职任已更新'}):result;
 }
 function processRotationNPC(){
  if(!aiEnabled||!officialOrder||!career?.rotationEligible)return;
  for(const r of rotationState.rows.filter(x=>x.status==='待吏部')){const actor=court('吏部尚书')?.actor;if(actor&&actor!==playerActor)decideRotation(r.id,true,actor);}
  for(const r of rotationState.rows.filter(x=>x.status==='待御批'&&clockTick()>=(x.readyTick||0))){const actor=court('皇帝')?.actor;if(actor&&actor!==playerActor)decideRotation(r.id,true,actor);}
 }
 function request(kind,a,data,actor,filingReason=''){
  if(!scope(a)||!data||!actor||actor!==proposalActor(kind,a,data)&&!(kind==='armyBattle'&&data.campaign&&campaignActorFor(campaignClassification(data.defender),actor))&&!(['armyMarch','armyBattle'].includes(kind)&&canArmyAct(data.unit,actor))&&!(kind==='tax'&&scope(a)==='郡'&&!ownIndependentCounty(a)&&actor===house(prov(a),'州别驾')?.actor))return fail('发起人无此职权');
  const duplicate=requests.find(r=>r.kind===kind&&r.area===a&&['待审核','待资金'].includes(r.status)&&JSON.stringify(r.data)===JSON.stringify(data));if(duplicate)return fail('已有相同申请');
  let chain=[],q=null;
  if(armyReform&&['recruit','move'].includes(kind))return fail('请使用新军令系统，不允许旧招募或调令旁路');
  if(armyReform&&militaryKinds.includes(kind)){const plan=armyCommandPlan(kind,a,data,actor);if(!plan.ok)return plan;chain=plan.chain;q=plan;if(kind==='armyFormation')data={name:plan.name,commander:plan.commander,home:plan.home,recruitArea:plan.recruitArea,recruits:plan.recruits,sources:plan.sourceRows.map(r=>({unit:r.unit,troops:r.troops})),composition:plan.composition};}
  else if(kind==='build'){
   const why=eligible(a,data.building,data.edges);if(why)return fail(why);
   q=quote(a,data.building);const b=BUILDING_BY[data.building];
   if(q.funding?.unfunded)return fail('名胜专项营造须保障各级必需储备，目前仍缺 '+q.funding.unfunded.toLocaleString('zh-CN')+' 贯');
   if(disconnected(a))chain.push(localAgency(a));
   else if(a===EMPIRE){
    // 工部自拟民政工程不能自签；兵部自拟军务工程亦不能自签。
    if(b.category==='军事')chain.push('工部');chain.push('户部');
    if(isLarge('工部','money',q.cost)||b.special)chain.push('中书令','尚书令','皇帝');
   }else{
    chain.push('州牧');if(b.category==='军事')chain.push('兵部');
    const subsidy=q.funding?q.funding.central:Math.max(0,q.cost-books[a].money);
    if(subsidy){chain.push('工部','户部');if(isLarge('工部','money',subsidy))chain.push('中书令','尚书令','皇帝');}
   }
  }else if(kind==='tax'){
   if(scope(a)!=='郡'||![0,1,2].includes(data.value)||data.value===books[a].tax)return fail('税案无效');
   if(!disconnected(a)&&data.value>taxCap)return fail('超出全国税负上限（当前上限 '+taxCap+' 级）');
   if(requests.some(r=>r.kind==='tax'&&r.area===a&&['待审核','待生效'].includes(r.status)))return fail('已有待处理税案');
   chain=disconnected(a)?[localAgency(a)]:['州牧','户部'];
  }else if(kind==='remit'){
   if(!verifyRemitRows(a,data.rates))return fail('上解比例必须按直接辖区逐项填写，0–80%且一次调整不超15个百分点');
   if(remitBusy(a))return fail('本辖已有在审或已批准待生效的上解方案');
   if(!data.rates.some(r=>r.money!==rateFor(r.area).money||r.grain!==rateFor(r.area).grain))return fail('比例未改变');
   chain=a===EMPIRE?['皇帝']:disconnected(a)?['州牧']:['户部','中书令'];
   const rows=data.rates.map(r=>({area:r.area,money:r.money,grain:r.grain}));
   data={rates:rows,plan:remittancePlan(a,rows)};
  }else if(kind==='aid'){
   const path=aidPath(a),purpose=typeof data.purpose==='string'?data.purpose.trim():'';
   if(!path.length||!['money','grain'].includes(data.resource)||!Number.isSafeInteger(data.amount)||data.amount<=0||!purpose||purpose.length>160)return fail('请拨必须填写钱粮、正整数金额、用途且有合法上级');
   if(requests.some(r=>r.kind==='aid'&&r.area===a&&r.data.resource===data.resource&&['待审核','待资金'].includes(r.status)))return fail('本辖已有同类钱粮请拨案');
   const category=data.category??'relief';
   if(!['relief','works','military'].includes(category))return fail('请指定请拨类别');
   chain=aidChain(a,data.resource,data.amount,category);
   data={category,resource:data.resource,amount:data.amount,purpose,source:path[0],path};
  }else if(kind==='appointment'){
   const why=appointmentCheck(a,data,actor);if(why)return fail(why);
    if(officialOrder&&career?.rotationEligible&&realm(a)===EMPIRE)return registerRecommendation(a,data,actor,filingReason);
    if(requests.some(r=>['appointment','impeachment'].includes(r.kind)&&['待审核','待资金'].includes(r.status)&&(r.data.candidate===data.candidate||r.area===a&&r.data.role===data.role)))return fail('人选或职位正在审核');
    data={...data,expected:targetSeat(a,data.role).actor};
    const high=scope(a)==='州';chain=disconnected(a)?[localAgency(a)]:['吏部','中书令',...(high?['皇帝']:[])];
   }else if(kind==='impeachment'){
    const t=targetSeat(a,data.role),verdict=career?.canImpeach(a,data.role,actor);
    if(!t||t.actor===actor||!verdict?.ok)return fail(verdict?.reason||verdict?.message||'弹劾条件尚未满足');
    const replacement=data.replacement||replacementFor(a,data.role,t.actor);
    if(!replacement||replacement===actor||!seats.unassigned.includes(replacement)||officeSeats(replacement).length||!officers[replacement])return fail('须有有效候任接替者');
    if(requests.some(r=>['appointment','impeachment'].includes(r.kind)&&['待审核','待资金'].includes(r.status)&&r.area===a&&r.data.role===data.role))return fail('职位正在审核');
    data={role:data.role,candidate:replacement,expected:t.actor};chain=['吏部','中书令',...(scope(a)==='州'?['皇帝']:[])];
   }else if(kind==='move'){
   const plan=marchPlan(data.unit||EMPIRE,data.destination);if(!plan.ok)return plan;
   chain=plan.chain;
  }else if(kind==='recruit'){
   const plan=recruitPlan(a,data.area,data.troops);if(!plan.ok)return plan;
  }else if(kind==='grain'){
   if(!books[data.to]||data.to===a||scope(a)==='州'&&!plans[a].keys.includes(data.to)||a===EMPIRE&&!plans[data.to]||scope(a)==='郡'||!sameRealm(a,data.to)||parent(data.to)!==a||!Number.isSafeInteger(data.amount)||data.amount<=0)return fail('调粮参数无效');
   chain=disconnected(a)?[localAgency(a)]:['户部'];
   if(a===EMPIRE&&isLarge('户部','grain',data.amount))chain.push('中书令','尚书令');
  }else if(kind==='taxCap'){
   if(a!==EMPIRE||![0,1,2].includes(data.value)||data.value===taxCap)return fail('税负上限无效或未改变');
   if(requests.some(r=>r.kind==='taxCap'&&r.status==='待审核'))return fail('税负上限已有在审奏案');
   chain=['中书令'];
  }else if(kind==='rite'){
   if(!seats.provinces[a]||realm(a)!==EMPIRE)return fail('礼遇仅适用于朝廷辖州');
   if(requests.some(r=>r.kind==='rite'&&r.area===a&&['待审核','待生效','已完成'].includes(r.status)&&r.year===year))return fail('本年已行礼制');
   chain=['中书令'];
  }else return fail('未知政令');
  // With deputies removed, a minister who proposed a case cannot review it.
  if(a===EMPIRE&&['build','grain'].includes(kind)){
   chain=chain.filter(agency=>actorFor(a,agency)!==actor);
   if(!chain.length)chain=['尚书令'];
  }
  if(!annualBase)annualBase=budgetBase();
  const req={id:++seq,kind,area:a,realm:realm(a),actor,data:copy(data),chain,step:0,reviews:[],status:'待审核',year,quote:q,message:''};
  req.source=inAI?'官员自主':'玩家';req.applicantOffice=officers[actor]?.office||null;if(typeof filingReason==='string'&&filingReason.trim())req.filingReason=filingReason.trim().slice(0,300);initializeTiming(req);requests.push(req);mark(kind,a);
  if(!chain.length)finish(req);
  return ok({id:req.id,status:req.status,message:req.message||('案牍 #'+req.id+' 已递交 · '+chain.join(' → '))});
 }
 function finish(r){
  const a=r.area,d=r.data;
  if(armyReform&&militaryKinds.includes(r.kind)){finishArmyCase(r);return;}
  if(r.kind==='build'){
   const q=r.quote;
   if(!item(a,d.building)||!BUILDING_BY[d.building].enabled||q.level>BUILDING_BY[d.building].maxLevel||level(a,d.building)!==q.level-1||activeOrders(a).length>=slots(a)){r.status='撤销';r.message='等级或营造槽位已经变化';return;}
   if(['county_road','imperial_road'].includes(d.building)&&!validEdges(a,d.building,d.edges,q.level)){r.status='撤销';r.message='道路目标变更';return;}
   if(q.funding){
    if(!validateBuildFunding(r)){r.status='待资金';r.message='原专项拨款来源或必需储备已变化；不予支取，待原计划恢复后重试，或撤回重呈。';return;}
    const {province,central}=q.funding,p=parent(a);
    if(province&&!transfer(p,a,province,'money','州府名胜专项拨付'))throw Error('名胜州库拨付预核异常');
    if(a!==EMPIRE&&central){
     if(!transfer(EMPIRE,p,central,'money','工部名胜专项拨付')||!transfer(p,a,central,'money','工部名胜专项拨付'))throw Error('名胜国库拨付预核异常');
    }
   }
   const missing=Math.max(0,q.cost-books[a].money);
   // Imported V0.25 pending wonders keep their approved funding route and quote;
   // do not silently drain essential reserves or invent a new subsidy.
   if(!q.funding&&BUILDING_BY[d.building].special&&(buildingFundsAvailable(a,r.id)<q.cost-missing||a!==EMPIRE&&missing>buildingFundsAvailable(EMPIRE,r.id))){
    r.status='待资金';r.message='旧专项款需保留必需支出；原资金方案尚不满足储备。可待足额或撤回应按新专项方案呈请。';return;
   }
   if(missing&&!q.funding){
    if(disconnected(a)){r.status='待资金';r.message='自治政权须用本地库银；可由本政权内上级拨款后重试';return;}
    if(a===EMPIRE||!r.chain.includes('户部')){r.status='待资金';r.message='需补足资金并追加工部、户部审批';return;}
    if(isLarge('工部','money',missing)&&!r.chain.includes('皇帝')){
     r.status='待资金';r.message='国库补款已达御批线，须追加审核';return;
    }
    if(books[EMPIRE].money<missing){r.status='待资金';r.message='国库无足够现银';return;}
    if(scope(a)==='郡'){const p=prov(a);if(!transfer(EMPIRE,p,missing,'money','工部工程专项拨付')||!transfer(p,a,missing,'money','工部工程专项拨付')){r.status='待资金';return;}}
    else if(!transfer(EMPIRE,a,missing,'money','工部工程专项拨付')){r.status='待资金';return;}
   }
   books[a].money-=q.cost;
   orders.push({id:r.id,area:a,building:d.building,target:q.level,cost:q.cost,remaining:q.cost,years:q.years,progress:0,status:'施工中',startedTick:clockTick(),lastWorkTick:null,edges:d.edges||[]});
   r.status='执行中';r.message='已全额预留，每季度按进度实付，竣工次年投运';log('预留',a,'工程'+r.id,q.cost);
  }else if(r.kind==='remit'){
   if(!verifyRemitRows(a,d.rates)){r.status='撤销';r.message='辖区或现行率已改变，须按新法重新呈请';return;}
   for(const row of d.rates)if(row.money!==rateFor(row.area).money||row.grain!==rateFor(row.area).grain){
    pendingRates[row.area]={money:row.money,grain:row.grain,parent:a,requestId:r.id,effectiveYear:year+1};
   }
   r.status='待生效';r.message='已核准分辖上解率，下一财政年度生效';
  }else if(r.kind==='aid'){
   const preview=aidPreview(a,d.resource,d.amount);
   if(!preview.source||preview.source!==d.source||!Array.isArray(d.path)||preview.path.join('/')!==d.path.join('/')){r.status='撤销';r.message='原请拨路径或政权已改变，须重新呈请';return;}
   if(!preview.canPay){r.status='待资金';r.message=preview.reason+'；批准不等于拨付，待实存充足后方可重试';return;}
   // Synchronous preflight verifies the complete route and reserve before
   // any debit. The intermediary receives precisely what it passes on.
   for(let i=1;i<preview.path.length;i++)if(!transfer(preview.path[i-1],preview.path[i],d.amount,d.resource,'财政专项请拨 #'+r.id))throw Error('专项请拨路径账务异常');
   const origin=grants.find(g=>g.requestId===r.id);
   if(origin){shareRelief(a,d.resource,d.amount);origin.paid+=d.amount;origin.status=origin.paid===origin.amount?'已拨足':'已结案（部分拨付）';origin.message='经案牍 #'+r.id+' 实付 '+d.amount;}
   r.paid=d.amount;r.paymentPath=preview.path;r.completedTick=clockTick();r.status='已完成';r.message='已实拨 '+d.amount+(d.resource==='money'?'贯':'石')+'，逐级过账';
   if(relationships){const sourceActor=preview.source===EMPIRE?court('户部尚书')?.actor:house(preview.source,'州牧')?.actor;if(sourceActor&&r.actor!==sourceActor){relationships.adjustFavor(r.actor,sourceActor,2);relationships.adjustLoyalty(r.actor,sourceActor,2);}}
  }else if(r.kind==='tax'){r.status='待生效';r.message='下一年起施行';}
  else if(r.kind==='appointment'){
   const t=targetSeat(a,d.role),why=appointmentCheck(a,d,r.actor);
    if(why||!t||d.expected&&t.actor!==d.expected){r.status='撤销';r.message=why||'职位现任已变更';return;}
    if(!d.concurrent&&d.replacement&&officeSeats(d.candidate).length){const old=officeSeats(d.candidate)[0],ref=allSeatRefs().find(([a,t])=>a===old.area&&t.office===old.office)?.[1];appointInto(ref,d.replacement);}
    appointInto(t,d.candidate);
    if(relationships)relationships.onAppointment(d.candidate,r.actor);r.status='已完成';r.message='任命已生效；前任其他职务保留';
   }else if(r.kind==='impeachment'){
    const t=targetSeat(a,d.role),v=career?.canImpeach(a,d.role,r.actor);
    if(!t||t.actor!==d.expected||!v?.ok||!seats.unassigned.includes(d.candidate)||officeSeats(d.candidate).length){r.status='撤销';r.message='弹劾依据、原任或接任者已变更';return;}
    appointInto(t,d.candidate);r.status='已完成';r.completedTick=clockTick();r.message='弹劾获准，原职解除，候任者接任；原任其他职务保留';
   }else if(r.kind==='move'){
   const x=military.requestMove(d.destination,court('兵部尚书').actor,geo.route,d.unit||EMPIRE);if(!x.ok){r.status='撤销';r.message=x.reason;return;}
   r.status='待生效';r.message=(d.unit&&d.unit!==EMPIRE?'部队':'羽林卫')+'已获批，年末执行';
  }else if(r.kind==='recruit'){
   const cost=d.troops*20,food=d.troops*8;
   if(books[a].money<cost||books[a].grain<food){r.status='待资金';r.message='本辖钱粮不足以招募';return;}
   const x=military.recruit(d.area,d.troops,court('兵部尚书').actor);
   if(!x.ok){r.status='撤销';r.message=x.reason;return;}
   books[a].money-=cost;books[a].grain-=food;
   fiscalRecord(a,'money','expense','招募军费',cost);fiscalRecord(a,'grain','expense','招募军粮',food);
   log('招募',a,d.area,cost,'money','招募 '+d.troops+' 人');
   r.status='已完成';r.completedTick=clockTick();r.unitKey=x.key;
   r.message=military.units[x.key].name+' 已成军 · '+d.troops+' 人，原守军留防。';
  }else if(r.kind==='grain'){
   const allowed=grainLimit(a);
   if(d.amount>allowed||books[a].grain<d.amount||!geo.connected(a===EMPIRE?world.capital_commandery:plans[a]?.keys[0]||a,d.to===EMPIRE?world.capital_commandery:plans[d.to]?.keys[0]||d.to)||books[d.to].grain+d.amount>capacity(d.to)){
    r.status='待资金';r.message='库存、仓容、连通或调粮额度不足';return;
   }
   transfer(a,d.to,d.amount,'grain','已核准救济调拨');r.status='已完成';r.completedTick=clockTick();r.message='实粮已拨付';
  }else if(r.kind==='taxCap'){
   taxCap=d.value;
   for(const k of areaKeys)if(realm(k)===EMPIRE)books[k].tax=Math.min(books[k].tax,taxCap);
   for(const tax of requests)if(tax.kind==='tax'&&realm(tax.area)===EMPIRE&&
    ['待审核','待生效'].includes(tax.status)&&tax.data.value>taxCap){
     tax.status='撤销';tax.message='已超出新核定税负上限';tax.completedTick=clockTick();
   }
   r.status='已完成';r.completedTick=clockTick();r.message='全国税负上限定为 '+d.value+' 级，即时生效';
  }else if(r.kind==='rite'){
   const chief=house(a,'州牧')?.actor;
   if(relationships&&chief){relationships.adjustCourtLoyalty(chief,3);relationships.adjustFavor(chief,r.actor,2);}
   r.status='已完成';r.completedTick=clockTick();
   r.message='礼制已行'+(chief?'，'+(officers[chief]?.name||chief)+' 对朝廷忠诚提升':'');
  }
 }
 function review(id,agency,approve,actor){
  const r=requests.find(x=>x.id===id);
  if(!r||(r.realm??EMPIRE)!==realm(r.area)||r.status!=='待审核'||r.chain[r.step]!==agency||!actor||actor!==actorFor(r.area,agency)||actor===r.actor&&!['州牧','太守'].includes(agency)&&!(agency==='皇帝'&&r.kind==='appointment'&&r.data.role==='州牧'&&scope(r.area)==='州'&&parent(r.area)===EMPIRE))return fail('并非当前审核机关或无权限');
  const timing=caseTiming(r);if(!timing.ready)return fail(timing.overdue?'审核时限届满':'政令尚在传递，待第 '+(timing.readyTick+1)+' 个季度到达');
  if(approve&&agency==='皇帝'&&!r.vetoes){
   const veto=imperialVeto(r);
   if(veto){
    r.vetoes=1;r.vetoReason=veto;r.message='门下封驳：'+veto;
    r.reviews.push({agency:'门下省',actor:court('侍中').actor,result:'封驳',year,quarter,tick:clockTick(),tier:timing.tier});
    return ok({vetoed:true,status:r.status,message:r.message});
   }
  }
  r.reviews.push({agency,actor,approve:!!approve,year,quarter,tick:clockTick(),tier:timing.tier,source:inAI?'官员自主':'玩家'});mark('review',id);if(relationships&&actor!==r.actor){relationships.adjustFavor(r.actor,actor,approve?2:-3);relationships.adjustFavor(actor,r.actor,approve?1:-1);relationships.adjustLoyalty(r.actor,actor,approve?1:-1);if(!['州牧','太守'].includes(agency)&&realm(r.area)===EMPIRE)relationships.adjustCourtLoyalty(r.actor,approve?1:-1);}
  if(!approve){r.status='驳回';r.decidedTick=clockTick();r.message='审核未通过';return ok();}
  if(agency==='皇帝'&&r.vetoes>0&&relationships){
   // 违谏强推：门下主官对皇帝的忠诚受损
   const shi=court('侍中')?.actor,emperorActor=court('皇帝')?.actor;
   if(shi&&emperorActor){relationships.adjustLoyalty(shi,emperorActor,-3);relationships.adjustCourtLoyalty(shi,-3);}
   r.message='门下已封驳仍强行批红（违谏）';
  }
  r.step++;timingAfterReview(r,timing.tier);if(r.step===r.chain.length)finish(r);return ok({status:r.status});
 }
 function vetoRisk(r){
  if(!r||r.vetoes||r.status!=='待审核'||r.chain[r.step]!=='皇帝')return null;
  const v=imperialVeto(r);
  return v?{reason:v}:null;
 }
 function imperialVeto(r){
  // 门下省封驳：侍中以廉洁与识见审核御批，程序违规、超支与大额虚耗可驳回一次
  const shi=court('侍中')?.actor;
  if(!shi||shi===court('皇帝')?.actor)return null;
  const p=officers[shi]||{},dims=p.stats||p.dims||{};
  const probity=stat(p,'廉洁',Number.isFinite(dims.廉洁)?dims.廉洁:(p.admin??50)),wisdom=Number.isFinite(dims.悟性)?dims.悟性:(p.admin??50);
  let score=0;const why=[];
  if(r.quote&&books[r.area]&&books[r.area].money<r.quote.cost){score+=30;why.push('府库不足以覆盖工程预留');}
  const large=['aid','build','grain'].includes(r.kind)&&r.chain.includes('皇帝');
  if(large){score+=25;why.push('钱粮达到年初国库一成');}
  if(books[r.area]&&books[r.area].risk>=45){score+=15;why.push('辖区风险高企');}
  if(r.kind==='move'){score+=10;why.push('军马移驻');}
  score+=(probity-50)*.6+(wisdom-50)*.2;
  return score>=55?why.join('、')+'；侍中'+(p.name||shi)+'依律封驳':null;
 }
 function retry(id,actor){
  const r=requests.find(x=>x.id===id);if(!r||(r.realm??EMPIRE)!==realm(r.area)||r.status!=='待资金'||actor!==r.actor)return fail('无权重提');
  mark('review',id);mark(r.kind,r.area);
  if(r.kind==='build'&&r.quote?.funding){finish(r);return ok({status:r.status});}
  if(r.kind==='build'&&!disconnected(r.area)&&r.area!==EMPIRE&&books[r.area].money<r.quote.cost&&
     (!r.chain.includes('户部')||!r.chain.includes('皇帝')&&isLarge('工部','money',r.quote.cost-books[r.area].money))){
   const at=clockTick();if(at>=r.deadlineTick){r.status='逾期';r.expiredTick=at;r.message='追加审核将超三季度，需重新呈请';return fail(r.message);}
   const extra=r.chain.includes('户部')?[]:['工部','户部'];
   if(isLarge('工部','money',r.quote.cost-books[r.area].money))extra.push('中书令','尚书令','皇帝');
   if(extra.includes('皇帝')&&at+2>r.deadlineTick){r.status='逾期';return fail('追加御批将超三季度，需重新呈请');}
   r.chain.push(...extra);r.tierByStep=approvalTiers(r.chain,r.originLevel);
   r.tier=r.tierByStep[r.step];r.readyTick=Math.max(r.submittedTick+r.tier,at+1);r.status='待审核';return ok();
  }finish(r);return ok({status:r.status});
 }
 function cancel(id,actor){
  const r=requests.find(x=>x.id===id);if(!r||actor!==r.actor||!['待审核','待资金','执行中'].includes(r.status))return fail('不可撤销');
  mark('review',id);mark(r.kind,r.area);const o=orders.find(x=>x.id===id&&x.status==='施工中');if(o){books[o.area].money+=o.remaining;log('释放预留','工程'+id,o.area,o.remaining);o.remaining=0;o.status='撤销';}
  r.status='撤销';r.message='已返还未支出的预留款';return ok();
 }
 function budget(p,to,amount,actor){
  if(!sameRealm(p,to)||parent(to)!==p||!plans[p]||!plans[p].keys.includes(to)||actor!==house(p,'州牧').actor||!Number.isSafeInteger(amount)||amount<=0)return fail('仅州牧可向所属郡拨付');
  if(!transfer(p,to,amount,'money','州牧预算下拨'))return fail('州库可用钱不足');mark('budget',p);return ok();
 }
 function setArmy(a,mode,actor){
  const auth=a===EMPIRE?court('兵部尚书')?.actor:house(a,scope(a)==='州'?'都督':'都尉')?.actor;
  if(!scope(a)||![0,1,2].includes(mode)||actor!==auth||military.units[a].mutiny)return fail('军务命令无权或军队已哗变');
  books[a].army=mode;mark('army',a);return ok();
 }
 function audit(p,target,actor){
  if(!plans[p]||actor!==house(p,'刺史').actor||!(target===''||target==='州府'||subordinates(p).includes(target)))return fail('刺史监察范围无效');
  plans[p].audit=target;mark('audit',p);return ok();
 }
 function capacity(a){
  const store=value(a,tiers[scope(a)]+'_granary')*10000;
  const base=a===EMPIRE?1000000:plans[a]?
   Math.max(200000,subordinates(a).reduce((n,k)=>n+populations[k],0)*.05,
    ownedUnits(a).reduce((n,k)=>n+military.forecast(k,1,100,0).expectedGrain,0)*2):
   Math.max(50000,populations[a]*.24,military.forecast(a,1,100,0).expectedGrain*2);
  return round((base+store)*(1+bonus(a,'storage')/100));
 }
 function grainLimit(a){
  const base=round((extra(a,tiers[scope(a)]+'_granary','relief')+value(a,tiers[scope(a)]+'_transport')+(a===EMPIRE?value(a,'specialty_canal'):0))*10000);
  const used=requests.filter(r=>r.kind==='grain'&&r.area===a&&(Number.isInteger(r.completedTick)?Math.floor(r.completedTick/4)+1:r.year)===year&&r.status==='已完成').reduce((n,r)=>n+r.data.amount,0);
  return Math.max(0,base-used);
 }
 const maintenance=a=>Object.entries(buildings[a]).reduce((n,[id,b])=>n+buildingUpkeep(BUILDING_BY[id],b.level),0);
 function ownForecast(a){
  const sc=scope(a),b=books[a],admin=administration(a),isCounty=sc==='郡',isState=sc==='州',pop=isCounty?populations[a]:isState?subordinates(a).reduce((n,k)=>n+populations[k],0):areaKeys.filter(k=>realm(k)===EMPIRE).reduce((n,k)=>n+populations[k],0);
  const units=ownedUnits(a).map(k=>{const mode=armyReform&&military.units[k]?.mobile&&!military.commandActive(k)?0:k===a||a===EMPIRE||armyReform&&military.units[k]?.mobile?b.army:1,bonus=trainingEffect(a),defense=defenseEffect(a);return {key:k,mode,bonus,defense,...military.forecast(k,mode,admin.value,bonus,defense)}});
  const troops=units.reduce((n,u)=>n+u.troops,0),horses=units.reduce((n,u)=>n+u.horses,0),pay=units.reduce((n,u)=>n+u.expectedPay,0),supply=units.reduce((n,u)=>n+u.expectedGrain,0);
  const offices={},officeGrain={};
  const scale=isCounty?clamp(.7+pop/1250000,.7,1.6):isState?clamp(.8+pop/12000000,.8,1.5):1;
  const officeBase=isCounty?{'太守署':6000,'郡丞署':5000,'都尉署':3000}:isState?{'州牧署':30000,'别驾署':24000,'都督署':18000,'刺史署':12000}:Object.fromEntries(seats.court.map(x=>[x.office+'署',officeBudgetBase(x.office)]));
  const payrollScale=1+extra(a,tiers[sc]+'_office','payroll')/100;
  for(const [name,cost] of Object.entries(officeBase)){offices[name]=round(cost*scale*payrollScale);officeGrain[name]=round(cost*scale*.0857*payrollScale);}
  const inspector=isState?officers[house(a,'刺史').actor]:null;
  const auditSaving=isState&&plans[a].audit==='州府'?round(offices['都督署']*clamp((inspector?.stats?(.65*stat(inspector,'行政')+.35*stat(inspector,'廉洁')):(inspector?.dims.洞察||0)),0,100)/700):0;
  if(auditSaving)offices['都督署']-=auditSaving;
  if(career||officialOrder)for(const t of Object.values(seats.posts||{}))if(homeOf(t.area)===a)offices["要津俸 · "+t.area]=roleSalary(t.office);
  const entitlements=officialOrder?personalPayRoster(a):[];
   if(officialOrder){for(const row of entitlements)offices[row.office]=(offices[row.office]||0)+row.due;}
   else if(a===EMPIRE){const total=Object.values(officers).reduce((n,p)=>n+(nobleCatalog[p.nobleLevel||0]?.salary||0),0);if(total)offices['爵禄']=total;}
   const civil=sumObj(offices),civilGrain=sumObj(officeGrain),maint=maintenance(a);
  let tax=null,baseRevenue=0,baseFood=0,buildingRevenue=0,tradeLoss=0,affected=[],risk=0,relief=0;
  if(isCounty){
    const c=house(a,'郡丞'),p=prov(a),civilQuality=stat(officers[c.actor],'行政',officers[c.actor]?.admin??c.admin),integrity=stat(officers[c.actor],'廉洁',civilQuality),nominal=officers[c.actor]?.stats?.廉洁===undefined?.5+.5*civilQuality/100:.50+.30*civilQuality/100+.20*integrity/100;
    const ins=officers[house(p,'刺史').actor],auditSkill=ins?.stats?(.65*stat(ins,'行政')+.35*stat(ins,'廉洁')):(ins?.dims.洞察||0);
    const oversight=parent(a)===p&&plans[p].audit===a?Math.min(.04,auditSkill/2000):0;
    const standard=clamp(nominal*(.65+.35*admin.value/100)+oversight+bonus(a,'tax')/100,.25,1);
    const road=getBuilding(a,'county_road'),roadBenefit=road.condition>=40&&road.level&&road.edges?.some(geo.edgeOpen)?extra(a,'county_road','market'):0;
    const market=geo.hasTrade(a)?clamp((value(a,'county_market')+roadBenefit+(marketTargets(p).includes(a)?value(p,'province_market'):0))*admin.value/100/100,0,.15):0;
    affected=geographyReady?closedFerries(a):[];const blockedLoss=Math.min(.15,affected.length*.05);
    const moneyEff=clamp(standard+market-blockedLoss,0,1);
    tax=FISCAL_RULES.taxReceipt(land(a),b.tax,standard,moneyEff);
    const base=FISCAL_RULES.taxReceipt({...LAND_DATA[a],population:populations[a]},b.tax,standard,standard);
    baseRevenue=base.money;baseFood=base.grain;buildingRevenue=tax.money-FISCAL_RULES.taxReceipt({...LAND_DATA[a],population:populations[a]},b.tax,standard,moneyEff-market).money;
    tradeLoss=FISCAL_RULES.taxReceipt(land(a),b.tax,standard,clamp(moneyEff+blockedLoss,0,1)).money-tax.money;
    risk=100-tax.moneyEfficiency;relief=round(oversight*100);
  }
  // Public military farms remain optional, and are not allowed to create a second harvest from civilian land.
  let farm=0;
  if(isState&&b.army===0&&value(a,'province_farm')){const room=subordinates(a).map(k=>{const d=land(k);return {d,free:Math.max(0,d.arableCap-d.cultivated)};}).sort((x,y)=>y.free-x.free)[0];if(room){const acres=Math.min(room.free,6*Math.min(military.units[a].troops,Math.floor(value(a,'province_farm'))));farm=Math.floor(acres*room.d.fertility*1.2*admin.value/100);}}
  // Year forecast includes actual engineering payments to date and the work
  // still available in this year's remaining quarters. No double payment.
  const projectSpent=Object.entries(current[a]?.money?.expense||{}).filter(([k])=>k.startsWith('工程 · ')).reduce((n,[,v])=>n+v,0);
  const quartersLeft=4-quarter+(engineeringThroughTick===clockTick()?0:1);
  const project=projectSpent+activeOrders(a).reduce((n,o)=>{
   const work=Math.min(o.years,o.progress+(0.5+0.5*admin.value/100)*quartersLeft/4);return n+Math.min(o.remaining,Math.max(0,Math.floor(o.cost*work/o.years)-(o.cost-o.remaining)));
  },0);
  let moneyIn=tax?{'田赋折钱':tax.cash,'人头税':tax.head}:{},grainIn=tax?{'田赋实物':tax.grain}:farm?{'官营军屯':farm}:{};
  const equipmentExpense=Object.fromEntries(Object.entries(current[a]?.money?.expense||{}).filter(([k])=>k.startsWith('军器造作 · ')||k.startsWith('军务 · ')));
  const armyGrainExpense=Object.fromEntries(Object.entries(current[a]?.grain?.expense||{}).filter(([k])=>k.startsWith('军务 · ')));
  const moneyOut={...offices,'军饷预算':pay,'建筑维护':maint,'工程实付':project,...equipmentExpense},grainOut={...officeGrain,'军粮及马料':supply,...armyGrainExpense};
  const money=planned(a,'money',moneyIn,moneyOut),grainPlan=planned(a,'grain',grainIn,grainOut);
  const revenue=money.totalIncome,food=grainPlan.totalIncome-farm,expense=money.totalExpense,use=grainPlan.totalExpense;
  const essentialCash=civil+pay,essentialGrain=civilGrain+supply;
  const unpaid=b.money+revenue<essentialCash+b.arrears.money,hungry=b.grain+food<essentialGrain+b.arrears.grain;
  return {key:a,pop,troops,horses,treasury:b.money,store:b.grain,revenue,food,farm,expense,use,cash:revenue-expense,grain:food+farm-use,civil,civilGrain,pay,supply,maintenance:maint,project,manufacturing:sumObj(equipmentExpense),
    baseRevenue,baseFood,buildingRevenue,tradeLoss,affected,risk,relief,support:b.support,readiness:militaryInfo(a).training,unpaid,hungry,savings:auditSaving,provincePay:0,provinceGrain:0,
    tax,taxEfficiency:tax?{money:tax.moneyEfficiency,grain:tax.grainEfficiency}:null,admin,units,offices,officeGrain,entitlements,essentialCash,essentialGrain,statement:{money,grain:grainPlan}};
 }
 function forecast(k){return ownForecast(k);}
 // Count overlapping shortfalls and petitions once. Formal county aid passes
 // through the province but is funded directly by the imperial treasury.
 function countyDemand(k,res,gap){
  const manual=requests.find(r=>r.kind==='aid'&&r.area===k&&r.data.resource===res&&
    (r.realm??EMPIRE)===realm(k)&&['待审核','待资金'].includes(r.status));
  const grant=grants.find(g=>g.area===k&&g.parent===parent(k)&&g.resource===res&&openGrantStatus(g));
  const unpaid=grant?Math.max(0,grant.amount-grant.paid):0;
  const amount=manual?.data.amount||0;
  const pending=Math.max(unpaid,manual?.chain[manual.step]==='州牧'?amount:0);
  const direct=realm(k)===EMPIRE?amount:0;
  const demand=Math.max(gap,unpaid,amount);
  return {pending,direct,demand};
 }
 function projectedChildSupport(a,res){
  if(!plans[a])return 0;
  return directChildren(a).reduce((n,k)=>{
   const f=ownForecast(k),due=res==='money'?f.essentialCash:f.essentialGrain;
   return n+countyDemand(k,res,Math.max(0,due+books[k].arrears[res]-books[k][res]-f.statement[res].totalIncome)).demand;
  },0);
 }
 function projectedSurplus(a,resource,f=ownForecast(a),inbound=0,childSupport=null){
  if(!parent(a)||!sameRealm(a,parent(a)))return 0;
  const x=f.statement[resource],b=books[a],essential=resource==='money'?f.essentialCash:f.essentialGrain,income=x.totalIncome+inbound;
  const support=scope(a)==='郡'?countyDemand(a,resource,0).pending:(childSupport??projectedChildSupport(a,resource));
  const expense=x.totalExpense+support;
  const plannedBalance=b[resource]+income-expense-b.arrears[resource]+(resource==='money'?f.project:0);
  return FISCAL_RULES.eligibleSurplus({income,expense,priorArrears:b.arrears[resource],balance:plannedBalance,reserve:essential*.25});
 }
 function projectedRemit(a,resource,f=ownForecast(a)){
  return FISCAL_RULES.rateReceipt(projectedSurplus(a,resource,f),rateFor(a)[resource]);
 }
 function planningContext(){
  const cache=new Map(),metrics=new Map(),national={};
  const get=a=>{if(!cache.has(a))cache.set(a,ownForecast(a));return cache.get(a);};
  const essential=(a,res)=>res==='money'?get(a).essentialCash:get(a).essentialGrain;
  const ownIncome=(a,res)=>get(a).statement[res].totalIncome;
  const localGap=(a,res)=>Math.max(0,essential(a,res)+books[a].arrears[res]-books[a][res]-ownIncome(a,res));
  const countyPool=(p,res)=>directChildren(p).reduce((n,k)=>n+projectedSurplus(k,res,get(k)),0);
  function inbound(a,res,maximum=false){
   if(!plans[a])return 0;
   return directChildren(a).reduce((n,k)=>{const rate=maximum?Math.min(.8,rateFor(k)[res]+.15):nextRate(k)[res];return n+FISCAL_RULES.rateReceipt(projectedSurplus(k,res,get(k)),rate);},0);
  }
  function raw(a,res,childNeed=0,upperProvision=0){
   const f=get(a),x=f.statement[res],opening=books[a][res],arrears=books[a].arrears[res],reserve=Math.ceil(essential(a,res)*.25);
   const ownExpense=x.totalExpense,ownRev=x.totalIncome;
   const obligations=ownExpense+arrears+childNeed+upperProvision;
   // Sustainable annual operating target plus a liquidity floor. Already
   // escrowed engineering is included in expense, but is not double-deducted
   // from currently available cash when checking reserve headroom.
   const required=Math.max(0,Math.ceil(obligations-ownRev),Math.ceil(obligations+reserve-ownRev-opening-(res==='money'?f.project:0)));
   return {opening,ownIncome:ownRev,ownExpense,reserve,arrears,childNeed,upperProvision,required};
  }
  function manualAidNeed(a,res){
   return requests.filter(r=>r.kind==='aid'&&r.area===a&&r.data.resource===res&&['待审核','待资金'].includes(r.status)).reduce((n,r)=>n+r.data.amount,0);
  }
  function childrenNeed(a,res){
   if(a!==EMPIRE)return directChildren(a).reduce((n,k)=>n+countyDemand(k,res,localGap(k,res)).demand,0);
   return directChildren(a).reduce((n,p)=>{
    const row=provinceDemand(p,res,get,true);
    // Plan next year's levy against recurring expenses, even where a
    // province can temporarily cover a structural deficit from its stock.
    return n+row.direct+Math.max(row.net,row.recurring,manualAidNeed(p,res));
   },0);
  }
  function coord(a,res){
   if(a===EMPIRE||realm(a)!==EMPIRE||!plans[a])return {upperContribution:0,upperProvision:0};
   if(!national[res])national[res]={pool:directChildren(EMPIRE).reduce((n,p)=>n+countyPool(p,res),0),coreNeed:raw(EMPIRE,res,childrenNeed(EMPIRE,res)).required};
   const f=get(a),active=nextRate(a)[res],reference=Math.max(.15,active);
   const support=childrenNeed(a,res),baseline=FISCAL_RULES.rateReceipt(projectedSurplus(a,res,f,inbound(a,res),support),active);
   const target=Math.floor(national[res].coreNeed*countyPool(a,res)/Math.max(1,national[res].pool));
   const maximum=FISCAL_RULES.rateReceipt(projectedSurplus(a,res,f,inbound(a,res,true),support),reference);
   const upperContribution=Math.max(baseline,Math.min(target,maximum));
   return {upperContribution,upperProvision:upperContribution?Math.ceil(upperContribution/reference):0};
  }
  return {get,essential,ownIncome,localGap,inbound,raw,childrenNeed,coord};
 }
 function remittancePlan(a,draftRows=null,context=null){
  const ctx=context||planningContext(),kids=directChildren(a);
  if(![EMPIRE,...provinceNames].includes(a)||!kids.length)return {parent:a,year,children:[],rates:[],resources:{},changed:false,valid:false};
  const draft=new Map((Array.isArray(draftRows)?draftRows:[]).filter(Boolean).map(r=>[r.area,r]));
  const valid=!draftRows||verifyRemitRows(a,draftRows);
  const rows=kids.map(k=>({area:k,name:counties[k]?.name||k,current:copy(rateFor(k)),pending:pendingRates[k]?.parent===a?copy(pendingRates[k]):null,proposed:{},surplus:{},expectedCurrent:{},expectedProposed:{},weight:{}}));
  const resources={};
  for(const res of ['money','grain']){
   const {upperContribution,upperProvision}=ctx.coord(a,res),childNeed=ctx.childrenNeed(a,res),basis=ctx.raw(a,res,childNeed,upperProvision);
   const input=rows.map(row=>{
    const f=ctx.get(row.area),inbound=plans[row.area]?ctx.inbound(row.area,res):0;
    row.surplus[res]=projectedSurplus(row.area,res,f,inbound,plans[row.area]?ctx.childrenNeed(row.area,res):0);
    const strength=row.surplus[res]/Math.max(1,f.statement[res].totalExpense+books[row.area].arrears[res]);
    row.weight[res]=.75+.5*clamp(strength,0,1);
    return {area:row.area,surplus:row.surplus[res],current:row.current[res],weight:row.weight[res]};
   });
   const allocation=FISCAL_RULES.allocateRates({required:basis.required,children:input}),recommend=new Map(allocation.rows.map(r=>[r.area,r.rate]));
   for(const row of rows){
    const requested=draft.get(row.area)?.[res],change=valid&&rateValue(requested)?requested:draftRows?row.current[res]:recommend.get(row.area);
    row.proposed[res]=change;row.expectedCurrent[res]=FISCAL_RULES.rateReceipt(row.surplus[res],row.current[res]);row.expectedProposed[res]=FISCAL_RULES.rateReceipt(row.surplus[res],change);
   }
   const expectedCurrent=rows.reduce((n,row)=>n+row.expectedCurrent[res],0),expectedProposed=rows.reduce((n,row)=>n+row.expectedProposed[res],0);
   resources[res]={...basis,upperContribution,eligibleTotal:allocation.eligibleTotal,expectedCurrent,expectedProposed,unfunded:Math.max(0,basis.required-expectedProposed),overfunded:Math.max(0,expectedProposed-basis.required)};
  }
  const proposed=rows.map(r=>({area:r.area,money:r.proposed.money,grain:r.proposed.grain}));
  return {parent:a,year,effectiveYear:year+1,basis:'现年预算、已核准次年下级率；预测不等于到账',children:rows,rates:proposed,resources,changed:rows.some(r=>r.proposed.money!==r.current.money||r.proposed.grain!==r.current.grain),valid,busy:remitBusy(a)};
 }
 function remittancePlans(parents=[...provinceNames,EMPIRE]){const ctx=planningContext();return parents.map(a=>remittancePlan(a,null,ctx));}
 function provinceForecast(p){return ownForecast(p);}
 function total(p){
  const rows=subordinates(p).map(forecast),r={rows};
  for(const col of ['pop','troops','horses','revenue','expense','food','farm','use','cash','grain','tradeLoss','buildingRevenue','treasury','store','maintenance'])r[col]=rows.reduce((n,x)=>n+(x[col]||0),0);
  const pf=provinceForecast(p);for(const c of ['troops','horses','revenue','expense','food','farm','use','cash','grain','maintenance'])r[c]+=pf[c]||0;
  r.treasury+=books[p].money;r.store+=books[p].grain;r.own=pf;r.savings=pf.savings;return r;
 }
 function sumStatements(list){
  const sides={};
  for(const res of ['money','grain']){
   const out={income:{},expense:{},opening:0,closing:0,unpaid:0,arrears:0};
   for(const view of list){const v=view?.[res];if(!v)continue;for(const key of ['income','expense'])for(const [label,n] of Object.entries(v[key]||{}))add(out[key],label,n);
    for(const key of ['opening','closing','unpaid','arrears'])out[key]+=v[key]||0;}
   out.totalIncome=sumObj(out.income);out.totalExpense=sumObj(out.expense);out.balance=out.totalIncome-out.totalExpense;sides[res]=out;
  }return sides;
 }
 function actualGroup(group){
  if(!group.every(a=>history[a]))return null;
  const h=sumStatements(group.map(a=>history[a])),y=history[group[0]].year;
  for(const j of journal.filter(j=>j.year===y&&j.type==='调拨'&&group.includes(j.from)&&group.includes(j.to))){
   const [out,inc]=transferLabels(j.detail),s=h[j.resource];s.expense[out]=(s.expense[out]||0)-j.amount;s.income[inc]=(s.income[inc]||0)-j.amount;
  }
  for(const r of ['money','grain']){const s=h[r];s.totalIncome=sumObj(s.income);s.totalExpense=sumObj(s.expense);s.balance=s.totalIncome-s.totalExpense;}
  return {year:y,...h};
 }
 function viewForecast(a){
  const f=ownForecast(a),z=copy(f.statement),kids=a===EMPIRE?provinceNames.filter(p=>realm(p)===EMPIRE):subordinates(a);
  for(const r of ['money','grain']){
   let inbound=0;
   for(const k of kids){
    let kf=ownForecast(k);
    if(a===EMPIRE){
     const km=copy(kf.statement[r]),sub=subordinates(k).reduce((n,c)=>n+projectedRemit(c,r),0);km.totalIncome+=sub;
     kf={...kf,statement:{...kf.statement,[r]:km}};
    }
    inbound+=projectedRemit(k,r,kf);
   }
   if(inbound)add(z[r].income,'下级预计上解',inbound);
   const tmp={...f,statement:{...f.statement,[r]:{...z[r],totalIncome:sumObj(z[r].income)}}};
   if(parent(a))add(z[r].expense,'预计上解上级',projectedRemit(a,r,tmp));
   z[r].totalIncome=sumObj(z[r].income);z[r].totalExpense=sumObj(z[r].expense);z[r].balance=z[r].totalIncome-z[r].totalExpense;
  }
  return z;
 }
 function provinceDemand(p,res,get,planned=false){
  const essential=a=>res==='money'?get(a).essentialCash:get(a).essentialGrain;
  const balance=a=>books[a][res]+get(a).statement[res].totalIncome-essential(a)-books[a].arrears[res];
  let incoming=0,pending=0,direct=0,demand=0;
  for(const k of subordinates(p)){
   const x=countyDemand(k,res,Math.max(0,-balance(k)));
   pending+=x.pending;direct+=x.direct;demand+=x.demand;
   const levy=FISCAL_RULES.rateReceipt(projectedSurplus(k,res,get(k)),(planned?nextRate(k):rateFor(k))[res]);
   incoming+=levy;
  }
  const free=balance(p)+incoming;
  const recurring=Math.max(0,essential(p)-get(p).statement[res].totalIncome-incoming);
  return {pending,direct,demand,incoming,free,recurring,earmarked:countyShare(p,res),net:Math.max(0,demand-direct-free)};
 }
 function reliefReport(a=EMPIRE){
  const {get}=planningContext();
  return (a===EMPIRE?directChildren(a):plans[a]?[a]:[]).map(p=>({
   area:p,money:provinceDemand(p,'money',get),grain:provinceDemand(p,'grain',get)
  }));
 }
 function prepareFiscalRequests(quarterly=false){
  const {get,localGap}=planningContext();
  function refresh(a,res,n){
   if(!parent(a))return;
   if(!n){
    const old=grants.find(g=>g.area===a&&g.parent===parent(a)&&g.resource===res&&openGrantStatus(g));
    if(old)old.status='已结清（无缺口）';
    return;
   }
   // Do not reopen an explicit refusal, or reset the three-quarter deadline.
   if(quarterly&&(grants.some(g=>g.area===a&&g.resource===res&&g.year===year&&g.status==='驳回')||
     requests.some(r=>r.grantId&&r.area===a&&r.data.resource===res&&r.year===year&&['驳回','撤销'].includes(r.status))))return;
   petition(a,res,n);
  }
  for(const k of areaKeys)for(const res of ['money','grain'])refresh(k,res,localGap(k,res));
  const needs={};
  for(const p of provinceNames){
   needs[p]={};
   for(const res of ['money','grain']){
    const x=provinceDemand(p,res,get);
    needs[p][res]=x.net;
    refresh(p,res,x.net);
   }
  }
  return needs;
 }
 function statementAt(a,y,group=false){return copy((group?groupArchives[a]:archives[a])?.find(x=>x?.year===y)||null);}
 function fiscal(a){
  const f=ownForecast(a),b=books[a],group=memberAreas(a),consolidated=group.length>1?{forecast:sumStatements(group.map(k=>ownForecast(k).statement)),last:actualGroup(group)}:null;
  if(consolidated&&parent(a)){
   const aa=viewForecast(a);
   for(const res of ['money','grain']){const n=aa[res].expense['预计上解上级']||0;add(consolidated.forecast[res].expense,'预计上解上级',n);consolidated.forecast[res].totalExpense+=n;consolidated.forecast[res].balance-=n;}
  }
  const kids=directChildren(a),childRates=kids.length?remittancePlan(a).children:[];
  const childRate=kids.length?{money:round(kids.reduce((n,k)=>n+rateFor(k).money,0)/kids.length*100)/100,grain:round(kids.reduce((n,k)=>n+rateFor(k).grain,0)/kids.length*100)/100}:null;
  return {area:a,realm:realm(a),independent:books[a].status==='独立',year,quarter,tick:clockTick(),dateLabel:calendarLabel(),forecast:viewForecast(a),last:history[a]||null,years:(archives[a]||[]).map(h=>h.year),rate:parent(a)&&sameRealm(a,parent(a))?copy(rateFor(a)):null,childRate,childRates,pendingRate:pendingRates[a]?.parent===parent(a)?copy(pendingRates[a]):null,admin:f.admin,taxEfficiency:f.taxEfficiency,tax:f.tax,taxAssessment:f.tax,status:b.status,risk:b.risk,arrears:copy(b.arrears),grants:grants.filter(g=>g.area===a||g.parent===a),consolidated};
 }
 function upkeep(a,amount,actual){
  const ratio=amount?clamp(actual/amount,0,1):1;
  for(const b of Object.values(buildings[a])){b.operating=ratio;if(ratio<.5){b.missed=(b.missed||0)+1;b.condition=clamp(b.condition-30,0,100);if(b.missed>=2)b.condition=0;}
   else if(ratio===1){b.missed=0;b.condition=Math.min(100,b.condition+40);}}
 }
 function expireMemoranda(){
  for(const m of aiState.memoranda||[]){
   if(m.status!=='new'||clockTick()-m.tick<8)continue;
   m.status='expired';m.closedTick=clockTick();
   const superior=relationships?.superiorOf(m.actor);
   if(superior&&superior!==m.actor){
    relationships.adjustLoyalty(m.actor,superior,-1);
    m.superior=superior;
   }
  }
 }
 function runAnnualAI(reviewOnly=false){
  if(!aiEnabled||typeof runOfficerAI!=='function')return [];
  inAI=true;
  try{
   const rows=runOfficerAI({year,quarter,tick:clockTick(),reviewOnly,playerActor,seats,officers,areas,provinceNames,areaKeys,rotationManaged:!!(officialOrder&&career?.rotationEligible),power:career?.power,canImpeach:career?.canImpeach,state:aiState,locks:(kind,area)=>manualLocks.has(kind+':'+area),
    relation:(a,b)=>2*((relationships?.favor(a,b)??50)-50),loyalty:(a,b)=>relationships?.loyalty(a,b)??50,courtLoyalty:a=>relationships?.courtLoyalty(a)??50,interaction:interactions?{act:(actor,target,kind,opt)=>actor!==playerActor?interactions.act(actor,target,kind,opt):fail('玩家自主'),contacts:actor=>interactionContacts(actor),profile:actor=>interactions.profile(actor),balance:actor=>officers[actor]?.personalCash?.balance||0}:null,
    api:{books,plans,buildings,requests,orders,grants,countyShare,realm,parent,subordinates,scope,prov,forecast:ownForecast,quote,validateBuildFunding,armyCanFund,tacticsCatalog,armyCampaignTargets,armyCampaignPlan,requestArmyCampaign,armyCampaigns,armyAIView,armyAITargets,armyFormationSources,armyRecruitAreas,armyCommanderCandidates,armyFormationPlan,requestArmyFormation,armyMandate,armyMandatePlan,requestArmyMandate,armyDisbandPlan,requestArmyDisband,armyMarchPlan,requestArmyMarch,armyBattlePlan,requestArmyBattle,armiesForArea,commandUnits,wonderBeneficiaries,eligible,proposalActor,actorFor,request,review,retry,decideGrant,budget,setArmy,audit,militaryInfo,postInfo:n=>military.forecast(n),postOwner:n=>specialOwners[n],land,getBuilding,value,capacity,caseTiming,remittancePlan,remittancePlans,requestRemit,aidPreview,refreshPetitions:()=>prepareFiscalRequests(true),adjustLoyalty:(x,y,d)=>{relationships?.adjustLoyalty(x,y,d);}}});
   if(aiState.history.length>8000)aiState.history.splice(0,aiState.history.length-8000);return Array.isArray(rows)?rows:[];
  }finally{inAI=false;}
 }
 function completeOrder(o){
  const r=requests.find(x=>x.id===o.id);
  o.status='已完成';o.completedTick=clockTick();o.activationYear=year+1;o.activated=false;if(r){r.status='已完成';r.completedTick=clockTick();r.message='工程竣工，下一财政年度投运';}
 }
 function activateCompletedOrders(){
  for(const o of orders.filter(awaitingActivation)){
   if(o.activationYear>year)continue;
   const prev=getBuilding(o.area,o.building);
   buildings[o.area][o.building]={level:o.target,condition:100,operating:1,missed:0,edges:o.edges.length?o.edges:prev.edges||[]};
   o.activated=true;const r=requests.find(x=>x.id===o.id);if(r)r.message='已竣工并投运';
  }
 }
 function processQuarterConstruction(){
  const at=clockTick();if(engineeringThroughTick===at)return 0;
  const oldMoney=balanceTotal('money');let built=0;
  for(const o of orders.filter(o=>o.status==='施工中')){
   if(o.startedTick>at||o.lastWorkTick===at)continue;
   const effort=(.5+.5*administration(o.area).value/100)/4;
   o.progress=Math.min(o.years,o.progress+effort);
   if(o.years-o.progress<1e-9)o.progress=o.years;
   const target=o.progress>=o.years?o.cost:Math.floor(o.cost*o.progress/o.years);
   const amt=Math.min(o.remaining,Math.max(0,target-(o.cost-o.remaining)));
   o.remaining-=amt;o.lastWorkTick=at;built+=amt;fiscalRecord(o.area,'money','expense','工程 · '+BUILDING_BY[o.building].name,amt);
   if(amt)log('施工支付','工程'+o.id,'营造',amt,'money',BUILDING_BY[o.building].name);
   if(o.progress>=o.years)completeOrder(o);
  }
  if(oldMoney-built!==balanceTotal('money'))throw Error('季度工程预留款不守恒');
  quarterEngineering+=built;engineeringThroughTick=at;return built;
 }
 function settleAnnual(){
  const decisions=aiState.history.filter(r=>r.year===year);
  const initialMoney=balanceTotal('money'),initialGrain=balanceTotal('grain'),initialPersonal=personalSum();personalInSettlement=0;
  let income=0,production=0,paid=0,consumed=0,spoiled=0;const constructed=quarterEngineering;
  reconcileJurisdictions();const forecasts=Object.fromEntries(areas.map(a=>[a,ownForecast(a)])),growthBefore=Object.fromEntries(areaKeys.map(k=>[k,land(k).growthRate]));
  const careerProjection=career?Object.fromEntries(areas.filter(a=>parent(a)).map(a=>{const v=viewForecast(a);return [a,{money:v.money.expense["预计上解上级"]||0,grain:v.grain.expense["预计上解上级"]||0}]})):null;
  const careerMilitary=()=>Object.fromEntries([...areas,...Object.keys(seats.posts||{})].map(a=>[a,books[a]?militaryInfo(a):military.forecast(a)]));
  const careerBefore=career?careerMilitary():null;
  const oldArrears=Object.fromEntries(areas.map(a=>[a,copy(books[a].arrears)]));
  const pay=(a,amount,resource,detail)=>{
   const n=Math.min(books[a][resource],Math.max(0,round(amount)));books[a][resource]-=n;
   if(resource==='money')paid+=n;else consumed+=n;fiscalRecord(a,resource,'expense',detail,n);if(n)log('支出',a,'消耗',n,resource,detail);return n;
  };
  for(const k of areaKeys){
   const r=forecasts[k],b=books[k];b.money+=r.revenue;income+=r.revenue;b.grain+=r.food;production+=r.food;
   for(const [label,n] of Object.entries(r.statement.money.income))fiscalRecord(k,'money','income',label,n);
   for(const [label,n] of Object.entries(r.statement.grain.income))fiscalRecord(k,'grain','income',label,n);
   current[k].tax=copy(r.tax);
   if(r.tax.moneyLost||r.tax.grainLost)log('征收损耗',k,'未入库',r.tax.moneyLost,'money','田赋与人头税损耗');
   if(r.tax.grainLost)log('征收损耗',k,'未入库',r.tax.grainLost,'grain','实物税征收损耗');
  }
  function settleArea(a){
   const r=forecasts[a],b=books[a];let actualCash=0,actualGrain=0,unitMutiny=false,health=0,weight=0;
   // Military appropriation is a paid treasury outflow even when a commander skims part of it.
   for(const u of r.units){
    const alloc=Math.min(b.money,u.expectedPay),ration=Math.min(b.grain,u.expectedGrain);
    b.money-=alloc;paid+=alloc;actualCash+=alloc;
    const g=pay(a,ration,'grain',u.name+' · 军粮马料');actualGrain+=g;
    const result=military.settle(u.key,{paid:alloc,grainPaid:g,mode:u.mode,adminEfficiency:r.admin.value,trainingBonus:u.bonus,fortificationBonus:u.defense});
    fiscalRecord(a,'money','expense',u.name+' · 军饷实发',result.receivedPay);
    fiscalRecord(a,'money','expense',u.name+' · 军饷侵蚀',result.leakage);
    if(alloc){
     log('支出',a,'消耗',result.receivedPay,'money',u.name+' · 军饷实发');
     if(result.leakage)log('支出',a,'消耗',result.leakage,'money',u.name+' · 军饷侵蚀');
    }
    unitMutiny ||= !!result.mutiny;health+=(.55*result.receivedRate+.25*result.grainRate+.2*result.training)*u.troops;weight+=u.troops;
   }
   const oldStaffArrears=Math.max(0,Math.min(b.officeStaffArrears||0,oldArrears[a].money));let newStaffArrears=0;
    const pastSalary=Object.values(officers).flatMap(p=>Object.values(p.salaryLedger||{}).filter(l=>homeOf(l.area)===a&&l.arrears>0).map(l=>({id:p.id,l,old:l.arrears})));
    if(officialOrder){
     const amounts=Object.fromEntries(Object.entries(r.offices).filter(([label])=>!['爵禄','散阶俸'].includes(label)));
     for(const [label,budget] of Object.entries(amounts)){
      const isPost=label.startsWith('要津俸 · '),post=isPost?label.slice('要津俸 · '.length):null,role=label==='别驾署'?'州别驾':label.slice(0,-1);
      const seat=isPost?Object.values(seats.posts).find(t=>t.area===post):a===EMPIRE?court(role):house(a,role);
      const alloc=officialOrder.institutionDistribute(budget,books[a].money,officialOrder.officeNetSalary(isPost?seat?.office||'':role));
      const received=pay(a,alloc.funded,'money',label+(isPost?'':'经费'));actualCash+=received;
      if(received!==alloc.funded)throw Error('官署实拨与分俸不一致');
      newStaffArrears+=alloc.staffArrears;
      if(seat?.actor)noteSalary(seat.actor,post||a,isPost?seat.office:role,alloc.personalDue,alloc.retained,{payer:a,isPrincipal:true,receivedBudget:received,paidToStaff:alloc.staff,retained:alloc.retained,lastYear:year,payrollScheme:'institution-fixed-v5'});
     }
     for(const e of r.entitlements){const received=pay(a,e.due,'money',e.office+'经费');actualCash+=received;noteSalary(e.id,a,e.office,e.due,received,{payer:a,lastYear:year,receivedBudget:received,retained:received,payrollScheme:'entitlement-v4',kind:e.kind});}
    }else for(const [label,n] of Object.entries(r.offices)){
     if(label==='爵禄'){for(const p of Object.values(officers)){const due=nobleCatalog[p.nobleLevel||0]?.salary||0;if(due){const received=pay(a,due,'money','爵禄经费');actualCash+=received;noteSalary(p.id,a,'爵禄',due,received);}}continue;}
     if(label.startsWith('要津俸 · ')){const post=label.slice('要津俸 · '.length),seat=seats.posts[post]||Object.values(seats.posts).find(x=>x.area===post),received=pay(a,n,'money',label);actualCash+=received;if(seat?.actor)noteSalary(seat.actor,post,seat.office,n,received);continue;}
     const role=label==='别驾署'?'州别驾':label.slice(0,-1),seat=a===EMPIRE?court(role):house(a,role),due=Math.min(n,roleSalary(role));
     const received=pay(a,n,'money',label+'经费');actualCash+=received;
     if(seat?.actor&&due)noteSalary(seat.actor,a,role,due,Math.min(received,due));
    }
   for(const [label,n] of Object.entries(r.officeGrain))actualGrain+=pay(a,n,'grain',label+'俸粮');
   const missingMoney=Math.max(0,r.essentialCash-actualCash),missingGrain=Math.max(0,r.essentialGrain-actualGrain);
   const old=oldArrears[a];
   const am=pay(a,old.money,'money','补发历年欠款'),ag=pay(a,old.grain,'grain','补给历年欠粮');
   const staffRecovered=Math.min(oldStaffArrears,am);b.officeStaffArrears=oldStaffArrears-staffRecovered+newStaffArrears;
   let recovered=am-staffRecovered;for(const {id,l,old} of pastSalary){const n=Math.min(recovered,old);l.paid+=n;l.arrears-=n;recovered-=n;creditPersonal(id,l.area,l.office,n,true,a);if(!recovered)break;}
    b.arrears={money:old.money-am+missingMoney,grain:old.grain-ag+missingGrain};
   const mm=pay(a,r.maintenance,'money','建筑维护');upkeep(a,r.maintenance,mm);
   const shortage=Math.max(missingMoney/Math.max(1,r.essentialCash),missingGrain/Math.max(1,r.essentialGrain));
   b.financeHealth=clamp(round(100*(1-shortage)-Math.min(25,(b.arrears.money/Math.max(1,r.essentialCash)+b.arrears.grain/Math.max(1,r.essentialGrain))*10)),0,100);
   b.militaryHealth=weight?clamp(round(health/weight),0,100):100;
   if(scope(a)==='郡'&&b.status!=='独立')b.support=clamp(b.support+[2,0,-4][b.tax],0,100);
   const chief=scope(a)==='帝国'?court('皇帝')?.actor:house(a,scope(a)==='州'?'州牧':'太守')?.actor;
   const political=chief&&relationships&&realm(a)===EMPIRE&&a!==EMPIRE?clamp((50-((relationships.courtLoyalty(chief)??50)+(relationships.superiorLoyalty(chief)??50))/2)/10,-4,5):0;
   FISCAL_RULES.discipline(b,shortage,unitMutiny,political);if(a===EMPIRE&&b.status==='独立')b.status='朝廷失序';b.readiness=militaryInfo(a).training;
   current[a].money.unpaid=missingMoney;current[a].grain.unpaid=missingGrain;
   if(parent(a)&&sameRealm(a,parent(a))){
    for(const res of ['money','grain']){
     const f=r.statement[res],essential=res==='money'?r.essentialCash:r.essentialGrain;
     const ordinaryIncome=f.totalIncome+(current[a][res].income['下级上解']||0);
     // Include essential, annual operation and actual escrow construction; exclude grants.
     // Counties have already settled. Preserve genuine unmet subordinate
     // essential arrears before a state's upward levy; reserve is a real
     // retained balance, not an invented transfer or second expenditure.
     const childSupport=scope(a)==='州'?subordinates(a).reduce((n,k)=>n+books[k].arrears[res],0):0;
     const annualDue=f.totalExpense+childSupport;
     const remit=b.arrears[res]>0?0:FISCAL_RULES.remittance({income:ordinaryIncome,expense:annualDue,priorArrears:old[res],balance:b[res],reserve:essential*.25+childSupport,rate:rateFor(a)[res]});
     if(remit)transfer(a,parent(a),remit,res,'盈余上解');
    }
   }
   if(a!==EMPIRE){for(const res of ['money','grain'])petition(a,res,b.arrears[res]);}
  }
  for(const k of areaKeys)settleArea(k);
  for(const p of provinceNames){
   const f=forecasts[p];if(f.farm){books[p].grain+=f.farm;production+=f.farm;fiscalRecord(p,'grain','income','官营军屯',f.farm);}
   settleArea(p);const b=books[p];
   if(parent(p))for(const res of ['money','grain']){
    const sub=subordinates(p).reduce((n,k)=>n+books[k].arrears[res],0),own=b.arrears[res];
    const need=own+Math.max(0,sub-b[res]);if(need)petition(p,res,need);
   }
   plans[p].report=b.status==='安定'?'州府钱粮已核算':'州府 '+b.status+'；请处理待拨钱粮';
  }
  settleArea(EMPIRE);
  for(const moveReq of requests.filter(r=>r.kind==='move'&&r.area===EMPIRE&&r.status==='待生效')){
   const unitKey=moveReq.data.unit||EMPIRE,u=military.units[unitKey];
   if(!u||!u.pending){moveReq.status='撤销';moveReq.message='原编制或调令已失效';continue;}
   if(disconnected(moveReq.data.destination)){moveReq.status='撤销';moveReq.message='目的地脱离朝廷，调令撤销';military.cancelMove(court('兵部尚书').actor,unitKey);continue;}
   const before=u.location;
   const result=military.advanceMove({unit:unitKey,route:geo.route,routeCost:geo.routeCost,
    canPay:(m,g)=>books[EMPIRE].money>=m&&books[EMPIRE].grain>=g,
    pay:(m,g)=>{if(books[EMPIRE].money<m||books[EMPIRE].grain<g)return false;pay(EMPIRE,m,'money','行军运输');pay(EMPIRE,g,'grain','行军军粮');return true;}});
   if(result.moved&&u.location!==before){moveReq.status='已完成';moveReq.message=(unitKey===EMPIRE?'羽林卫':'部队')+'已抵达指定郡';}
   else moveReq.message=result.reason||'道路或钱粮不足，部队待命';
  }
  for(const a of areas){
   const b=books[a];const loss=Math.min(b.grain,scope(a)==='郡'?round(b.grain*Math.max(0,.03-extra(a,'county_granary','spoil')/100)):0);
   b.grain-=loss;const overflow=Math.max(0,b.grain-capacity(a));b.grain-=overflow;spoiled+=loss+overflow;
   if(loss){fiscalRecord(a,'grain','expense','仓储损耗',loss);log('存粮损耗',a,'损耗',loss,'grain','仓储损耗');}
   if(overflow){fiscalRecord(a,'grain','expense','超仓损耗',overflow);log('存粮损耗',a,'损耗',overflow,'grain','超仓损耗');}
   for(const r of ['money','grain']){
    const x=current[a][r];x.totalIncome=sumObj(x.income);x.totalExpense=sumObj(x.expense);x.closing=b[r]+(r==='money'?reserved(a):0);x.arrears=b.arrears[r];
    if(x.opening+x.totalIncome-x.totalExpense!==x.closing)throw Error(a+' '+r+' 年账不守恒 '+[x.opening,x.totalIncome,x.totalExpense,x.closing].join('/'));
   }
   history[a]=copy(current[a]);(archives[a]??=[]).push(copy(history[a]));
  }
  for(const a of [EMPIRE,...provinceNames]){const group=memberAreas(a);(groupArchives[a]??=[]).push(actualGroup(group));}
  reconcileJurisdictions();
  // Mark superseded petitions once the arrears have actually cleared; rejected requests remain in history.
  for(const g of grants)if(['待审核','待款','部分拨付'].includes(g.status)&&books[g.area].arrears[g.resource]===0&&!(scope(g.area)==='州'&&plans[g.area].keys.some(k=>books[k].arrears[g.resource]>0)))g.status='已结清（无缺口）';
  for(const r of requests.filter(x=>x.kind==='tax'&&x.status==='待生效'&&(x.realm??EMPIRE)===realm(x.area))){books[r.area].tax=r.data.value;r.status='已完成';r.message='新年度生效';}
  const activation={};
  for(const [a,r] of Object.entries(pendingRates)){
   if(r.effectiveYear>year+1)continue;
   const proposal=r.requestId!=null?requests.find(x=>x.id===r.requestId):null;
   const applied=parent(a)===r.parent&&sameRealm(a,r.parent)&&(r.requestId==null||proposal?.status==='待生效');
   if(applied)rates[a]={money:r.money,grain:r.grain};
   if(r.requestId!=null){const m=activation[r.requestId]??={applied:[],skipped:[]};m[applied?'applied':'skipped'].push(a);}
   delete pendingRates[a];
  }
  for(const r of requests.filter(r=>r.kind==='remit'&&r.status==='待生效')){
   const result=activation[r.id];if(!result)continue;
   r.activation=result;r.status=result.applied.length?'已完成':'撤销';r.completedTick=clockTick();
   r.message='新财政年度实际生效 '+result.applied.length+' 辖；辖域改变未执行 '+result.skipped.length+' 辖';
  }
  const openingPopulation=areaKeys.reduce((n,k)=>n+populations[k],0);for(const k of areaKeys){const growth=POPULATION_RULES.advance(populations[k],growthBefore[k]);populations[k]=growth.next;lastGrowth[k]=growth.delta;}syncPopulation();
  lastSettlement={year,quarter:4,tick:clockTick(),personalOpening:initialPersonal,personalIncome:personalInSettlement,personalClosing:personalSum(),personalResidual:personalSum()-initialPersonal-personalInSettlement,aiDecisions:decisions.length,population:areaKeys.reduce((n,k)=>n+populations[k],0),populationGrowth:areaKeys.reduce((n,k)=>n+lastGrowth[k],0),openingPopulation,income,production,paid,consumed,spoiled,constructed,moneyResidual:balanceTotal('money')-(initialMoney+income-paid),grainResidual:balanceTotal('grain')-(initialGrain+production-consumed-spoiled)};
  if(lastSettlement.moneyResidual||lastSettlement.grainResidual)throw Error('年度统一钱粮不守恒');
  if(career?.assessAnnual)career.assessAnnual(year,{archives,forecasts,settlement:lastSettlement,decisions,beforeMilitary:careerBefore,afterMilitary:careerMilitary(),expectedRemit:careerProjection,playerActor,eligibleSeats:careerService?.seats||[],tenureActors:careerService?.actors||[],impeachmentPenalty:(id,y)=>interactions?.penalty(id,y)||0});
  prepareRotation(year);
  // Learning follows actual successful duties, never combat experience. Limit to one improvement attempt per official/year.
  if(traitModel){
   for(const p of Object.values(officers)){syncNPCStudy(p,false);const result=traitModel.annual(p,year,schoolBonus(p));settleCommandStudy(p,result);}
   refreshSeatStats();
  }else if(hasPeople){
   const learned=new Set();
   for(const d of decisions){const p=officers[d.actor];if(!p||learned.has(p.id)||d.advisory||d.ok!==true||d.result?.ok===false)continue;
    const dim=['army','military'].includes(d.kind)?'军事':['appointment','review'].includes(d.kind)?'外交':['grant','budget','tax','build','audit','remit','aid'].includes(d.kind)?'行政':null;
    if(dim){PEOPLE_V04.learn(p,dim,1);learned.add(p.id);}
   }
   refreshSeatStats();
  }
  manualLocks.clear();year++;quarter=1;careerService=null;if(traitModel)for(const p of Object.values(officers))syncNPCStudy(p,true);annualBase=budgetBase();quarterEngineering=0;activateCompletedOrders();rebuildRoadEffects();for(const p of provinceNames){plans[p].year=year;plans[p].audit='';}for(const a of areas)current[a]=blankYear(a);
  expireCases();prepareFiscalRequests();return lastSettlement;
 }
 function advanceQuarter(){
  // Full AI proposals only once per fiscal year; review work runs whenever
  // documents reach the current quarter's stage, without bypassing deadlines.
  reconcileJurisdictions();expireCases();processRotationNPC();
  const careerSlots=()=>allSeatRefs().map(([a,t])=>[a,t.office,t.actor].join('|'));
  if(career&&quarter===1&&!careerService)careerService={seats:careerSlots(),actors:[...new Set(allSeatRefs().map(([,t])=>t.actor))]};
  const decisions=[...runAnnualAI(false),...runAnnualAI(true)];
  if(armyReform||quarter===1)equipment?.autonomous();
  const engineeringPaid=processQuarterConstruction(),annual=quarter===4;processArmyQuarter();
  if(careerService){const live=new Set(careerSlots()),actors=new Set(allSeatRefs().map(([,t])=>t.actor));careerService.seats=careerService.seats.filter(k=>live.has(k));careerService.actors=careerService.actors.filter(k=>actors.has(k));}
  const settlement=annual?settleAnnual():null;
  if(!annual){quarter++;for(const key of [...manualLocks])if(key.startsWith('review:')||key.startsWith('grant:'))manualLocks.delete(key);}
  equipment?.advance();if(armyReform){military.expire(clockTick());processArmyPoliticalRisk();}expireCases();expireMemoranda();reconcileJurisdictions();if(interactions)interactions.advance(clockTick(),playerActor,aiEnabled);decisions.push(...runAnnualAI(true));
  return {year,quarter,tick:clockTick(),dateLabel:calendarLabel(),annual,settlement,engineeringPaid,decisions};
 }
 function settle(){
  const old=year;let result=null;while(year===old)result=advanceQuarter();return result.settlement;
 }
 function saveState(){
  return copy({version:6,...(progression?{commandProgression:progression.save(),commandStudies}:{}),...(armyReform?{armyReports,armyPoliticalEvents,lastArmyPoliticalTick}:{}),equipment:equipment?.save(),interactions:interactions?.save(),career:career?.save?.(),careerService,rotationState,playerActor,playerSeat:playerSeat(),playerLocked,annualBase,taxCap,quarter,tick:clockTick(),engineeringThroughTick,quarterEngineering,autonomy:aiEnabled,aiState,manualLocks:[...manualLocks],relationships:relationships?.save(),year,seq,populations,lastGrowth,books,plans,buildings,requests,orders,journal,movements,people:Object.values(officers),seats,lastSettlement,rates,pendingRates,grants,history,current,archives,groupArchives,military:military.saveState()});
 }
 function loadState(s){
  if(s?.playerActor!=null&&!officers[s.playerActor])return false;
  if(!s||![2,3,4,5,6].includes(s.version)||!Number.isInteger(s.year)||s.year<1||!areas.every(a=>s.books[a]&&Number.isSafeInteger(s.books[a].money)&&s.books[a].money>=0&&Number.isSafeInteger(s.books[a].grain)&&s.books[a].grain>=0&&s.buildings[a]))return false;
  if(s.version>=5&&(!Number.isInteger(s.quarter)||s.quarter<1||s.quarter>4||s.tick!==4*(s.year-1)+s.quarter-1||!Number.isSafeInteger(s.quarterEngineering)||s.quarterEngineering<0))return false;
  if(!Array.isArray(s.people)||s.people.length!==Object.keys(officers).length||!Array.isArray(s.orders)||!Array.isArray(s.requests)||s.orders.some(o=>!books[o.area]||!BUILDING_BY[o.building]||!Number.isSafeInteger(o.remaining)||o.remaining<0)||s.people.some(p=>!officers[p.id]))return false;
  if(areas.some(a=>Object.entries(s.buildings[a]).some(([id,b])=>!item(a,id)||!b||!Number.isInteger(b.level)||b.level<0||b.level>BUILDING_BY[id].maxLevel||!Number.isFinite(b.operating)||b.operating<0||b.operating>1||!Number.isFinite(b.condition)||b.condition<0||b.condition>100)))return false;
  if(s.orders.some(o=>!item(o.area,o.building)||!Number.isInteger(o.target)||o.target<1||o.target>BUILDING_BY[o.building].maxLevel))return false;
  if(s.requests.some(r=>r.kind==='build'&&r.quote?.funding&&(!Array.isArray(r.quote.funding.sources)||r.quote.funding.sources.some(x=>!books[x.area]||!Number.isSafeInteger(x.amount)||x.amount<=0))))return false;
  if(!validateWallets(s.people,s.year,s.version>=5?s.quarter:1))return false;
  if(s.equipment!=null&&(!equipment||!equipment.validate(s.equipment,s.people,s.military?.units||{})))return false;
  if(s.armyReports!==undefined&&(!armyReform||!Array.isArray(s.armyReports)||new Set(s.armyReports.map(x=>x?.id)).size!==s.armyReports.length||s.armyReports.some(x=>!Number.isSafeInteger(x?.id)||!['attacker','defender','draw'].includes(x.winner)||!s.requests.some(r=>r.id===x.id&&r.kind==='armyBattle'&&r.status==='已完成'))))return false;
  const travelValid=x=>x==null||x&&typeof x.from==='string'&&typeof x.to==='string'&&Number.isSafeInteger(x.progress)&&Number.isSafeInteger(x.total)&&x.progress>=0&&x.total>0&&x.progress<=x.total&&['moneyCost','grainCost'].every(k=>x[k]===undefined||Number.isSafeInteger(x[k])&&x[k]>=0);
  if(s.requests.some(r=>!travelValid(r.travel)||r.lastTravelTick!==undefined&&(!Number.isSafeInteger(r.lastTravelTick)||r.lastTravelTick>(s.tick??4*(s.year-1)))||r.data?.campaign&&(!Array.isArray(r.data.members)||r.data.members.length<1||r.data.members.length>6||new Set(r.data.members).size!==r.data.members.length||activeCampaignStatus.includes(r.status)&&r.data.members.some(id=>!s.military?.units?.[id]?.mobile)||!['local','central'].includes(r.data.campaignKind)||r.campaignMembers&&Object.entries(r.campaignMembers).some(([id,m])=>!r.data.members.includes(id)||!travelValid(m.travel)||m.lastTravelTick!==undefined&&(!Number.isSafeInteger(m.lastTravelTick)||m.lastTravelTick>(s.tick??4*(s.year-1)))))))return false;
  if(s.commandProgression!==undefined||s.commandStudies!==undefined){
   if(!progression||!s.commandProgression||!Array.isArray(s.commandStudies)||new Set(s.commandStudies.map(x=>x?.id)).size!==s.commandStudies.length||s.commandStudies.some(x=>!x||!officers[x.actor]||!Number.isInteger(x.year)||x.year<1||x.year>=s.year||x.id!=='study:'+x.actor+':'+x.year||x.path!=='军事'||x.completed!==true||!Number.isFinite(x.schoolLevel)||x.schoolLevel<0||x.schoolLevel>12||!Number.isFinite(x.insight)||x.insight<0||!s.people.find(p=>p.id===x.actor&&p.development?.lastYear>=x.year&&(!p.development.events?.length||p.development.events[0].year>x.year||p.development.events.some(e=>e.year===x.year&&e.path==='军事')))))return false;
   const verify=tacticsModel.makeProgression({catalog:tacticsCatalog,people:s.people,lookupBattle:id=>(s.armyReports||[]).find(r=>String(r.id)===id&&r.settled===true),lookupStudy:id=>s.commandStudies.find(r=>r.id===id)});if(!verify.load(s.commandProgression))return false;
  }
  if(s.equipment==null&&s.people.some(p=>(p.personalCash?.entries||[]).some(e=>e.category==='装备打造')))return false;
  if(traitModel&&s.people.some(p=>p.development!==undefined&&(!traitModel.validateDevelopment(p.development)||p.development.lastYear>=s.year)))return false;
  if(interactions&&s.interactions!=null&&!interactions.validate(s.interactions))return false;
  if(s.version>=5){
   if(!Array.isArray(s.grants))return false;
   for(const r of [...s.requests,...s.grants]){
    const grant=isGrant(r),active=grant?openGrantStatus(r):r.status==='待审核';
    if(!active)continue;
    const tier=grant?1:r.tierByStep?.[r.step];
    if(!Number.isSafeInteger(r.submittedTick)||r.submittedTick<0||r.submittedTick>s.tick||!Number.isSafeInteger(r.deadlineTick)||r.deadlineTick!==r.submittedTick+3
       ||!Number.isSafeInteger(r.readyTick)||!Number.isInteger(tier)||tier<1||tier>3||r.readyTick<r.submittedTick+tier||r.readyTick>r.deadlineTick||!Array.isArray(r.tierByStep))return false;
    if(!grant){
     if(r.tierByStep.length!==r.chain.length||r.tierByStep.some(t=>!Number.isInteger(t)||t<0||t>3))return false;
     const prev=r.reviews?.at(-1);if(Number.isInteger(prev?.tick)&&Number.isInteger(prev?.tier)&&tier>prev.tier&&r.readyTick<=prev.tick)return false;
    }
   }
  }
  if(s.version===6){
   if(!s.rates||![...provinceNames,...areaKeys].every(a=>validPair(s.rates[a]))||Object.keys(s.rates).length!==provinceNames.length+areaKeys.length)return false;
   if(Object.entries(s.pendingRates||{}).some(([a,r])=>!Object.hasOwn(s.rates,a)||!validPair(r)||typeof r.parent!=='string'||!areas.includes(r.parent)||!Number.isInteger(r.effectiveYear)||r.effectiveYear<=s.year))return false;
  }
  if(s.populations&&!areaKeys.every(k=>Number.isSafeInteger(s.populations[k])&&s.populations[k]>0))return false;
  if(s.lastGrowth&&!areaKeys.every(k=>s.lastGrowth[k]===undefined||Number.isSafeInteger(s.lastGrowth[k])&&s.lastGrowth[k]>=0))return false;
  const legacy=s.version===2;
  s=copy(s);if(legacy){for(const p of provinceNames){const old=s.seats.provinces[p]['护州中郎将'];if(old){old.office='都督';s.seats.provinces[p].都督=old;delete s.seats.provinces[p]['护州中郎将'];}s.seats.provinces[p].population=plans[p].keys.reduce((n,k)=>n+LAND_DATA[k].population,0);}
   for(const p of s.people)if(p.office==='护州中郎将')p.office='都督';for(const r of s.requests){if(r.data?.role==='护州中郎将')r.data.role='都督';if(r.kind==='move'&&['待审核','待生效','待资金'].includes(r.status)){r.status='撤销';r.message='V0.3 州军固定守备，旧调令撤销';}}}
  // Preserve identities and local appointments from the old 22-seat court.
  const heads=new Set(['皇帝',...Object.values(ministry),'侍中']);
  const incoming=s.seats?.court;
  if(!Array.isArray(incoming)||!Array.isArray(s.seats.unassigned)||
     ![...heads].every(role=>incoming.filter(o=>o.office===role&&officers[o.actor]).length===1))return false;
  for(const o of incoming.filter(o=>!heads.has(o.office))){
   const p=s.people.find(x=>x.id===o.actor);
   if(p){p.office=null;p.area=null;if(!s.seats.unassigned.includes(p.id))s.seats.unassigned.push(p.id);}
  }
  s.seats.court=incoming.filter(o=>heads.has(o.office));
  // V0.8 had no appropriation category. Keep prior signatures and return
  // pending ordinary cases to the council without silently executing them.
  for(const r of s.requests){
   if(r.status!=='待审核'||!['aid','grain'].includes(r.kind)||r.chain.length<2||r.chain.at(-1)!=='皇帝'||
      ['works','military'].includes(r.data?.category))continue;
   r.chain.pop();r.tierByStep?.pop();
   if(r.step===r.chain.length){
    r.step--;r.tier=r.tierByStep?.[r.step]??1;r.message='常规拨付改由尚书令复核';
   }
  }
  for(const r of s.requests){
   if(r.status!=='待审核'||r.area!==EMPIRE||!['build','grain'].includes(r.kind))continue;
   const role=ministry[r.chain[r.step]];
   if(s.seats.court.find(o=>o.office===role)?.actor===r.actor){
    if(r.step+1<r.chain.length){r.chain.splice(r.step,1);r.tierByStep?.splice(r.step,1);}
    else r.chain[r.step]='尚书令';
   }
  }
  if(!legacy&&(!s.military||!military.loadState(s.military,s.tick??4*(s.year-1))||!s.rates||!s.current||!s.history||!Array.isArray(s.grants)))return false;
  year=s.year;quarter=s.version>=5?s.quarter:1;engineeringThroughTick=s.version>=5?(s.engineeringThroughTick??clockTick()-1):clockTick()-1;quarterEngineering=s.version>=5?s.quarterEngineering:0;seq=s.seq;lastSettlement=s.lastSettlement;
  for(const a of areas){Object.assign(books[a],s.books[a]);books[a].officeStaffArrears=Number.isSafeInteger(s.books[a].officeStaffArrears)&&s.books[a].officeStaffArrears>=0?Math.min(s.books[a].officeStaffArrears,s.books[a].arrears?.money||0):0;if(legacy){books[a].arrears={money:0,grain:0};books[a].financeHealth=100;books[a].militaryHealth=100;books[a].crisisYears=0;books[a].risk=0;books[a].status='安定';}initAccount(a);buildings[a]=copy(s.buildings[a]);}
  for(const p of provinceNames){Object.assign(plans[p],s.plans[p]);movements[p]={location:plans[p].keys[0],pending:null};}
  requests.splice(0,requests.length,...s.requests);if(armyReform){const seen=new Set();for(const r of requests.filter(r=>r.kind==='armyBattle'&&activeCampaignStatus.includes(r.status)).sort((a,b)=>a.id-b.id)){const region=campaignRegion(r.data?.defender);if(region&&seen.has(region)){r.status='撤销';r.message='旧军案合并迁移：同一叛乱区域仅保留一个在办任务';}else if(region)seen.add(region);}}if(armyReform)for(const r of requests.filter(r=>['recruit','move'].includes(r.kind)&&['待审核','待资金'].includes(r.status))){r.status='撤销';r.message='旧军案迁移：请按本版实际成军与授权制度重呈';}orders.splice(0,orders.length,...s.orders);journal.splice(0,journal.length,...s.journal);
  for(const p of s.people){if(hasPeople)PEOPLE_V04.migratePerson(p,{preserveIdentity:true});
   if(traitModel&&p.development===undefined){const d=traitModel.ensure(p);d.lastYear=year-1;}
   for(const key of Object.keys(officers[p.id]))if(!(key in p))delete officers[p.id][key];Object.assign(officers[p.id],p);
  }
  for(const k of Object.keys(seats))delete seats[k];Object.assign(seats,copy(s.seats));for(const k of areaKeys){populations[k]=s.populations?.[k]??LAND_DATA[k].population;delete lastGrowth[k];if(s.lastGrowth?.[k]!==undefined)lastGrowth[k]=s.lastGrowth[k];}syncPopulation();
  for(const a of Object.keys(history))delete history[a];for(const a of Object.keys(archives))delete archives[a];for(const a of Object.keys(groupArchives))delete groupArchives[a];for(const a of Object.keys(pendingRates))delete pendingRates[a];grants.splice(0);
  if(!legacy){
   for(const a of [...provinceNames,...areaKeys]){
    const oldParent=provinceNames.includes(a)?EMPIRE:prov(a);
    const r=s.version===6?s.rates[a]:s.rates[oldParent];
    rates[a]=validPair(r)?{money:r.money,grain:r.grain}:defaultRate(a);
    const pending=s.version===6?s.pendingRates?.[a]:s.pendingRates?.[oldParent];
    if(validPair(pending))pendingRates[a]=s.version===6?copy(pending):{money:pending.money,grain:pending.grain,parent:oldParent,effectiveYear:year+1,requestId:null,legacy:true};
   }
   grants.push(...s.grants);Object.assign(history,s.history);Object.assign(archives,s.archives||Object.fromEntries(Object.entries(s.history).map(([a,h])=>[a,[h]])));Object.assign(groupArchives,s.groupArchives||{});for(const a of areas)current[a]=copy(s.current[a]);}
  else{for(const a of Object.keys(rates))rates[a]=defaultRate(a);military.loadState(initialMilitary);for(const a of areas)current[a]=blankYear(a);}
  if(s.version<5){
   for(const r of [...requests,...grants])if(r.status==='待审核'||r.status==='待资金'||isGrant(r)&&openGrantStatus(r))initializeTiming(r,true);
   for(const o of orders.filter(o=>o.status==='施工中')){o.startedTick=clockTick();o.lastWorkTick=null;}
  }else{
   // Timing-less historical, terminal V2–4 cases remain visible; live cases
   // cannot become instant approvals even if a V5 import omitted metadata.
   for(const r of [...requests,...grants])if((r.status==='待审核'||isGrant(r)&&openGrantStatus(r))&&(!Number.isInteger(r.submittedTick)||!Number.isInteger(r.readyTick)||!Number.isInteger(r.deadlineTick)||!Array.isArray(r.tierByStep)))initializeTiming(r,true);
  }
  if(equipment&&!equipment.load(s.equipment??null))return false;
  armyReports=Array.isArray(s.armyReports)?copy(s.armyReports):[];commandStudies=Array.isArray(s.commandStudies)?copy(s.commandStudies):[];if(progression&&!progression.load(s.commandProgression||{}))return false;armyPoliticalEvents=Array.isArray(s.armyPoliticalEvents)?copy(s.armyPoliticalEvents):[];lastArmyPoliticalTick=Number.isInteger(s.lastArmyPoliticalTick)&&s.lastArmyPoliticalTick<=clockTick()?s.lastArmyPoliticalTick:-1;
  if(armyReform){military.expire(clockTick());for(const id of Object.keys(military.units))ensureArmyComposition(id);}
  if(relationships){relationships.load(s.relationships||{});refreshSeatStats();}
  aiEnabled=hasPeople&&(s.version>=4?s.autonomy!==false:true)&&typeof runOfficerAI==='function';
  aiState.lastYear=Number.isInteger(s.aiState?.lastYear)&&s.aiState.lastYear<=year?s.aiState.lastYear:0;
  aiState.lastReviewTick=s.version>=5&&Number.isInteger(s.aiState?.lastReviewTick)&&s.aiState.lastReviewTick<=clockTick()?s.aiState.lastReviewTick:-1;
  aiState.history=Array.isArray(s.aiState?.history)?copy(s.aiState.history).slice(-8000):[];
  aiState.memoranda=Array.isArray(s.aiState?.memoranda)?copy(s.aiState.memoranda).slice(-200):[];
  annualBase=s.annualBase&&['money','grain'].every(k=>Number.isSafeInteger(s.annualBase[k])&&s.annualBase[k]>=0)?copy(s.annualBase):{money:current[EMPIRE].money.opening,grain:current[EMPIRE].grain.opening};
  taxCap=[0,1,2].includes(s.taxCap)?s.taxCap:2;
  aiState.memoSeq=Math.max(Number.isSafeInteger(s.aiState?.memoSeq)?s.aiState.memoSeq:0,...aiState.memoranda.map(m=>/^M[0-9]+$/.test(m.id)?Number(m.id.slice(1)):0));
  manualLocks.clear();for(const k of (Array.isArray(s.manualLocks)?s.manualLocks:[]))if(typeof k==='string')manualLocks.add(k);
  if(career?.load&&!career.load(s.career??null))return false;rotationState=s.rotationState&&Number.isInteger(s.rotationState.cycle)&&Array.isArray(s.rotationState.rows)&&Array.isArray(s.rotationState.recommendations)?copy(s.rotationState):{cycle:0,rows:[],recommendations:[],next:0};if(officialOrder)for(const id of Object.keys(officers))initOfficialRank(id);careerService=s.careerService&&Array.isArray(s.careerService.seats)&&Array.isArray(s.careerService.actors)?copy(s.careerService):null;
  if(interactions&&!interactions.load(s.interactions??null))return false;playerActor=s.playerActor??null;selectedSeat=s.playerSeat??null;initializeNPCStudy();playerLocked=s.playerLocked===true||!!playerActor&&clockTick()>0;reconcileJurisdictions();expireCases();expireMemoranda();rebuildRoadEffects();return true;
 }
 if(typeof makeEquipmentV027==='function')equipment=makeEquipmentV027({areas,officers,scope,realm,getBuilding,tick:clockTick,player:()=>playerActor,autonomy:()=>aiEnabled,
  units:()=>military.units,armoryUnits:ownedUnits,unitCommander:id=>military.commanderOf(id),pendingGear:a=>requests.filter(r=>r.area===a&&r.kind==='armyFormation'&&['待审核','待资金','待生效'].includes(r.status)).flatMap(r=>r.quote?.allocation||[]),unitOwner:(key,u)=>u?.mobile?(armyReform?u.owner||EMPIRE:EMPIRE):homeOf(key),
  canPublic:equipmentSeatOwn,publicActor:equipmentActor,canReadArsenal:canReadEquipmentArsenal,canReadWorkshop:canReadEquipmentWorkshop,canSeePerson:canSeeEquipmentPerson,
  craftArea:equipmentCraftArea,canGift:(a,b)=>interactionReach(a,b)&&!!equipmentCraftArea(a)&&!!equipmentCraftArea(b)&&sameRealm(equipmentCraftArea(a),equipmentCraftArea(b)),
  publicAvailable:equipmentPublicAvailable,privateAvailable:id=>officers[id]?.personalCash?.balance||0,debitPublic:equipmentDebitPublic,debitPrivate:equipmentDebitPrivate});
 for(const a of areas){const units=ownedUnits(a).map(k=>military.forecast(k));const n=units.reduce((x,u)=>x+u.troops,0);books[a].militaryHealth=n?round(units.reduce((x,u)=>x+u.troops*(.55*u.receivedRate+.25*u.grainRate+.2*u.training),0)/n):100;}
 const initialForecasts=Object.fromEntries(areas.map(a=>[a,ownForecast(a)]));
 for(const res of ['money','grain']){
  const total=res==='money'?8250000:6000000,metric=res==='money'?'essentialCash':'essentialGrain';
  const need=areas.reduce((n,a)=>n+initialForecasts[a][metric],0);let left=total;
  const gaps=Object.fromEntries(areas.map(a=>[a,Math.max(0,initialForecasts[a][metric]-initialForecasts[a].statement[res].totalIncome)])),gapTotal=sumObj(gaps),gapScale=Math.min(1,total/Math.max(1,gapTotal)),extra=Math.max(0,total-gapTotal);
  for(const a of areas){const n=Math.floor(gaps[a]*gapScale+extra*initialForecasts[a][metric]/need);books[a][res]=res==='grain'?Math.min(n,capacity(a)):n;left-=books[a][res];}
  if(res==='money')books[EMPIRE].money+=left;else{for(const a of [EMPIRE,...provinceNames,...areaKeys]){const n=Math.min(left,Math.max(0,capacity(a)-books[a].grain));books[a].grain+=n;left-=n;if(!left)break;}if(left)throw Error('开局仓容不足');}
 }
 for(const a of areas)current[a]=blankYear(a);
 annualBase=budgetBase();
 const memoranda=()=>copy(aiState.memoranda||[]);
 function dismissMemoranda(id){
  const m=(aiState.memoranda||[]).find(x=>x.id===id);
  if(!m||m.status!=='new')return fail('奏议不存在或已处理');
  m.status='dismissed';m.closedTick=clockTick();return ok({message:'该奏议已不再提醒'});
 }
 function convertMemoranda(id){
  const m=(aiState.memoranda||[]).find(x=>x.id===id);
  if(!m||m.status!=='new')return fail('奏议不存在或已处理');
  if(m.suggest&&(m.suggest.kind!=='aid'||m.suggest.area!==m.area||!parent(m.area)))return fail('此奏议已无有效请拨路径');
  if(!m.suggest)return fail('此奏议无具体呈请事项，仅供阅览');
  const r=request(m.suggest.kind,m.suggest.area,m.suggest.data,m.actor);
  if(r&&r.ok){
   m.status='converted';m.requestId=r.id;m.closedTick=clockTick();
   const req=requests.find(x=>x.id===r.id);if(req)req.source='奏议转呈';
   return ok({id:r.id,message:'已转为正式呈请 #'+r.id});
  }
  return r||fail('转呈请失败');
 }
 function isOfficial(id){return seats.court.some(o=>o.actor===id)||Object.values(seats.provinces).some(p=>Object.values(p).some(o=>o?.actor===id))||Object.values(seats.commanderies).some(o=>o.actor===id)||Object.values(seats.staff).some(p=>Object.values(p).some(o=>o?.actor===id))||Object.values(seats.posts).some(o=>o.actor===id);}
 function selectPlayerActor(id){
  if(id===playerActor)return ok();
  if(!officers[id]||!isOfficial(id))return fail('只能扮演现任官员');
  // Perspective is a player choice, not an appointment. Switching never alters the world or the clock.
  const previous=playerActor;playerActor=id;selectedSeat=primarySeat(id);if(previous&&previous!==id)syncNPCStudy(officers[previous],false);return ok({message:'已切换扮演 '+officers[id].name});
 }
 // Only the public player surface is bound to the selected actor. Internal NPC actions
 // use the original law-checked functions and cannot impersonate the player.
 function playerCall(fn,actorIndex){return (...args)=>{
  if(playerActor&&args[actorIndex]!==playerActor)return fail('无权代其他官员办理政务');
  const r=fn(...args);if(playerActor&&r?.ok)playerLocked=true;return r;
 };}
 function playerMemo(id,convert){
  if(!playerActor)return (convert?convertMemoranda:dismissMemoranda)(id);
  const m=(aiState.memoranda||[]).find(x=>x.id===id);
  if(!m||m.actor!==playerActor&&relationships?.superiorOf(m.actor)!==playerActor)return fail('非本人或直属上报奏议');
  if(convert&&m.actor!==playerActor)return fail('不能替呈报人发起请拨，请由本人办理');
  const r=(convert?convertMemoranda:dismissMemoranda)(id);if(r?.ok)playerLocked=true;return r;
 }
 if(officialOrder)for(const id of Object.keys(officers))initOfficialRank(id);
 if(typeof makeCareerV011==="function")career=makeCareerV011({seats,officers,relationships,realm,parent,scope,prov,books,plans,orders,requests,grants,commandUnits:()=>commandUnits()});
 if(traitModel){for(const p of Object.values(officers))traitModel.ensure(p);initializeNPCStudy();}
 if(typeof makeInteractionsV018==='function'&&relationships)interactions=makeInteractionsV018({officers,relationships,year:()=>year,tick:clockTick,canReach:interactionReach,transfer:transferPrivate,minister:()=>court('吏部尚书')?.actor,canImpeachTarget:canCharacterImpeach,evidence:impeachmentEvidence,canAfford:(id,amount)=>Number.isSafeInteger(amount)&&amount>0&&(officers[id]?.personalCash?.balance||0)>=amount,traits:p=>({'行政':stat(p,'行政',p.admin??50),'军事':stat(p,'军事'),'廉洁':stat(p,'廉洁'),'外交':stat(p,'外交')})});
 return {campaignRules:CAMPAIGN_RULES_V030,armyCampaignTargets,armyCampaignPlan,requestArmyCampaign,armyCampaigns,armyMoveSpeed,armyMovement,tacticsCatalog,commandProgression,commandSchool:id=>officers[id]?commandSchoolLevel(officers[id]):null,canDirectArmyMarch,canSetMinistryMobilization,setArmyMobilizationAllowed,armySupplyPlan,supplyArmy,armyFormationSources,armyRecruitAreas,armyCommanderCandidates,armyFormationPlan,requestArmyFormation,armyMandate,armyMandatePlan,requestArmyMandate,armyDisbandPlan,requestArmyDisband,armyMarchPlan,requestArmyMarch,armyBattlePlan,armyBattleTargets,requestArmyBattle,armyBattleReports,armyPoliticalEvents:getArmyPoliticalEvents,armyCompositionPlan,setArmyComposition,armiesForArea,commandUnits,armyTotals:()=>military.totaled(),equipmentCatalog:typeof EQUIPMENT_V027!=='undefined'?EQUIPMENT_V027.catalog:null,equipmentProfile:id=>equipment?.profile(id)??null,equipmentArsenal:a=>equipment?.arsenal(a)??null,equipmentQuote:(a,id,options)=>equipment?.quote(a,id,options)??fail('装备系统未启用'),orderEquipment:(a,id,options,actor)=>equipmentChange('order',a,id,options,actor),transferArmyEquipment:(a,unit,id,quality,n,action,actor)=>equipmentChange('transferArmy',a,unit,id,quality,n,action,actor),equipItem:(id,actor)=>equipmentChange('equip',id,actor),unequipItem:(slot,actor)=>equipmentChange('unequip',slot,actor),giftEquipment:(id,target,actor)=>equipmentChange('gift',id,target,actor),canSetArmyFlag,setArmyFlag,developmentProfile,chooseStudy,interactionProfile,interactionContacts:()=>interactionContacts(),interactionReachable:target=>interactionReach(playerActor,target),interact,stopSway,reviewInteraction,officeSeats,get playerSeat(){return playerSeat()},selectPlayerSeat,conclusion,officialStyle,rotationPlan,decideRotation:playerCall(decideRotation,2),nobleCatalog,officialPayRule,personalTreasury,grantNoble:playerCall(grantNoble,2),compensation,setCareer:c=>{career=c},get career(){return career},get playerActor(){return playerActor},get playerLocked(){return playerLocked||clockTick()>0},selectPlayerActor,lockPlayerActor:()=>{if(playerActor)playerLocked=true;},relationships,buffs,autonomyEnabled:()=>aiEnabled,setAutonomy:on=>{if(playerActor&&officers[playerActor]?.office!=='皇帝')return fail('只有开局设置可调节全局自治');aiEnabled=!!on&&hasPeople&&typeof runOfficerAI==='function';return ok()},aiHistory:()=>copy(aiState.history),memoranda,dismissMemoranda:id=>playerMemo(id,false),convertMemoranda:id=>playerMemo(id,true),runAnnualAI,vetoRisk,get taxCap(){return taxCap;},envelope,threshold,ministryBudget,reliefReport,aidChain,mobileArmies,recruitPlan,recruitPayer:armyReform?armyOwner:homeOf,marchPlan,books,plans,buildings,requests,orders,journal,movements,realm,parent,subordinates,refreshPetitions:prepareFiscalRequests,militaryInfo,administration,land,fiscal,statementAt,setRemit:playerCall(setRemit,3),requestRemit:playerCall(requestRemit,2),remittancePlan,remittancePlans,requestAid:playerCall(requestAid,4),aidPreview,decideGrant:playerCall(decideGrant,2),grants,scope,prov,quote,getBuilding,value,buildingEffects,wonderBeneficiaries,wonderSources,validateBuildFunding,eligible,actorFor,proposalActor,request:playerCall(request,3),review:playerCall(review,3),retry:playerCall(retry,1),cancel:playerCall(cancel,1),budget:playerCall(budget,3),setArmy:playerCall(setArmy,2),audit:playerCall(audit,2),forecast,total,provinceForecast,settle:()=>{if(playerActor)playerLocked=true;return settle()},advanceQuarter:()=>{if(playerActor)playerLocked=true;return advanceQuarter()},caseTiming,pendingBuilding,capacity,grainLimit,reserved,slots,maintenance,balanceTotal,roadDiscount,saveState,loadState,marketTargets,
  setGeography:g=>{geo={...geo,...g};geographyReady=true;prepareFiscalRequests()},get year(){return year},get quarter(){return quarter},get tick(){return clockTick()},get dateLabel(){return calendarLabel()},get lastSettlement(){return lastSettlement}};
}
if(typeof module!=='undefined')module.exports={makeTreasury,approvalTiers};
