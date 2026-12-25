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
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), round=Math.round, copy=o=>JSON.parse(JSON.stringify(o));
 const areaKeys=Object.keys(counties), provinceNames=world.provinces.map(p=>p.name), areas=[EMPIRE,...provinceNames,...areaKeys];
 const scope=a=>a===EMPIRE?'帝国':counties[a]?'郡':seats.provinces[a]?'州':null;
 const prov=a=>scope(a)==='郡'?a.split('/')[0]:a;
 const account=(money=0,grain=0)=>({money,grain,support:70,readiness:65,tax:1,army:1});
 let year=1,quarter=1,engineeringThroughTick=-1,quarterEngineering=0,seq=0,lastSettlement=null,geographyReady=false,geo={connected:()=>true,hasTrade:()=>true,arable:k=>['稻','麦','粟','黍','豆'].some(x=>[1,2,3].some(i=>counties[k]?.['product'+i]===x)),water:()=>false,roadEdges:()=>[],route:()=>[],routeCost:()=>0,edgeOpen:()=>true};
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
 const value=(a,id)=>{const b=getBuilding(a,id);return b.level&&b.condition>=40?(BUILDING_BY[id].values[b.level-1]*b.operating):0};
 const item=(a,id)=>BUILDING_BY[id]&&BUILDING_BY[id].scope===scope(a);
 const house=(a,role)=>scope(a)==='州'?seats.provinces[a][role]:role==='太守'?seats.commanderies[a]:seats.staff[a]?.[role];
 const court=office=>seats.court.find(s=>s.office===office);
 const ministry={'工部':'工部尚书','户部':'户部尚书','吏部':'吏部尚书','兵部':'兵部尚书','皇帝':'皇帝'};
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
 const balanceTotal=resource=>Object.values(books).reduce((n,b)=>n+b[resource],0)+(resource==='money'?orders.filter(o=>o.status==='施工中').reduce((n,o)=>n+o.remaining,0):0);
 const hasPeople=typeof PEOPLE_V04!=='undefined';
 let relationships=null;
 const aiState={lastYear:0,lastReviewTick:-1,history:[]},manualLocks=new Set();
 let aiEnabled=hasPeople&&typeof runOfficerAI==='function',inAI=false;
 function mark(kind,area){if(!inAI)manualLocks.add(kind+':'+area);}
 const stat=(p,k,d=50)=>p?.stats?.[k]??d;
 function refreshSeatStats(){
  const sync=o=>{if(!o||typeof o!=='object')return;if(o.actor&&officers[o.actor]){o.name=officers[o.actor].name;o.admin=officers[o.actor].admin;return;}Object.values(o).forEach(sync);};sync(seats);
 }
 const military=makeMilitary(seats,officers,{capital:world.capital_commandery});
 const initialMilitary=military.saveState();
 const rates=Object.fromEntries([EMPIRE,...provinceNames].map(a=>[a,{money:a===EMPIRE?.4:.3,grain:a===EMPIRE?.4:.3}]));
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
 const ownedUnits=a=>[a,...Object.keys(specialOwners).filter(k=>specialOwners[k]===a&&military.units[k])];
 const blankSide=(a,resource)=>({opening:books[a][resource]+(resource==='money'?reserved(a):0),income:{},expense:{},totalIncome:0,totalExpense:0,closing:0,unpaid:0,arrears:0});
 const blankYear=a=>({year,money:blankSide(a,'money'),grain:blankSide(a,'grain')});
 function fiscalRecord(a,resource,side,label,amount){if(current[a]&&Number.isFinite(amount)){const x=current[a][resource][side];x[label]=(x[label]||0)+amount;}}
 const transferLabels=(detail)=>detail==='盈余上解'?['上解上级','下级上解']:['向下拨款','上级拨款'];
 function planned(a,resource,inc,exp){return {income:inc,expense:exp,totalIncome:sumObj(inc),totalExpense:sumObj(exp),balance:sumObj(inc)-sumObj(exp)};}
 function initAccount(a){const b=books[a];b.arrears??={money:0,grain:0};b.financeHealth??=100;b.militaryHealth??=100;b.crisisYears??=0;b.risk??=0;b.status??='安定';}
 for(const a of areas){initAccount(a);current[a]=blankYear(a);}
 function administration(a){
  const c=a===EMPIRE?court('皇帝'):scope(a)==='州'?house(a,'州牧'):house(a,'太守'),b=books[a];
  return FISCAL_RULES.assessment({chief:officers[c.actor]?.admin??c.admin??50,finance:b.financeHealth,military:b.militaryHealth});
 }
 function land(a){
  const d=LAND_DATA[a];if(!d)return null;
  const farm=value(a,'county_farm'),water=value(a,'county_water'),factor=administration(a).value/100;
  const population=populations[a],cultivated=Math.min(d.arableCap,population*6,round(d.cultivated*(1+farm*factor/100)));
  const fertility=Math.round(Math.min(1.65,d.fertility*(1+water*factor/100))*1000)/1000;
  const p=prov(a),civil=officers[house(a,'郡丞').actor].admin,provCivil=officers[house(p,'州别驾').actor].admin;
  const quality=ownIndependentCounty(a)?civil:Math.round(.75*civil+.25*provCivil);
  const growthBenefits={farm:d.cultivated?Math.max(0,(cultivated/d.cultivated-1)*100):0,water:d.fertility?Math.max(0,(fertility/d.fertility-1)*100):0,market:geo.hasTrade(a)?(value(a,'county_market')+(marketTargets(p).includes(a)?value(p,'province_market'):0))*factor:0};
  const growthRate=POPULATION_RULES.rate(quality,growthBenefits),annualGrowth=POPULATION_RULES.advance(population,growthRate).delta;
  return {...d,population,cultivated,fertility,grainPotential:Math.floor(cultivated*fertility*1.2),growthCivilQuality:quality,growthBenefits,growthRate,annualGrowth,lastGrowth:lastGrowth[a]??null};
 }
 function disconnected(a){return realm(a)!==EMPIRE;}
 function militaryInfo(a){
  const mode=books[a]?.army??1,bonus=a===EMPIRE?0:scope(a)==='州'?value(a,'province_camp')/1000: value(a,'county_drill');
  const info=military.forecast(a,mode,administration(a).value,bonus);
  return {...info,mode,paid:info.hasSettlement?info.expectedPay-info.unpaid:0};
 }
 function setRemit(a,money,grain,actor){
  const authorized=a===EMPIRE?court('户部尚书')?.actor:house(a,'州牧')?.actor;
  if(!rates[a]||actor!==authorized||!Number.isFinite(money)||!Number.isFinite(grain)||money<0||money>.8||grain<0||grain>.8)return fail('无权或上解率超出0–80%');
  pendingRates[a]={money:Math.round(money*100)/100,grain:Math.round(grain*100)/100};return ok({message:'下年执行新上解率'});
 }
 function decideGrant(id,amount,actor){
  const r=grants.find(r=>r.id===id);if(!r||!['待审核','部分拨付','待款'].includes(r.status)||!Number.isSafeInteger(amount)||amount<0||amount>r.amount-r.paid)return fail('拨款额度或状态无效');
  const auth=r.parent===EMPIRE?court('户部尚书')?.actor:house(r.parent,'州牧')?.actor;
  if(actor!==auth||parent(r.area)!==r.parent||!sameRealm(r.area,r.parent))return fail('无权拨款或辖区脱离');
  if(!caseTiming(r).ready)return fail(caseTiming(r).overdue?'请拨审核已逾期':'请拨尚在传递途中，至少等待一季度');
  if(!amount){r.status='驳回';r.decidedTick=clockTick();mark('grant',id);return ok({message:'已驳回请拨疏'});}
  if(books[r.parent][r.resource]<amount||!geo.connected(r.parent,r.area)||(r.resource==='grain'&&books[r.area].grain+amount>capacity(r.area))){r.status='待款';return fail('上级库存、交通或粮仓容量不足');}
  if(!transfer(r.parent,r.area,amount,r.resource,'财政请拨实付'))return fail('实付失败');
  r.paid+=amount;r.status=r.paid===r.amount?'已拨足':'部分拨付';r.decidedTick=clockTick();(r.payments??=[]).push({tick:clockTick(),year,quarter,actor,amount,source:inAI?'官员自主':'玩家'});mark('grant',id);if(relationships){const chief=house(r.area,scope(r.area)==='州'?'州牧':'太守')?.actor;if(chief&&chief!==actor){relationships.adjustFavor(chief,actor,2);relationships.adjustLoyalty(chief,actor,2);if(r.parent===EMPIRE)relationships.adjustCourtLoyalty(chief,2);}}return ok({message:'已实际下拨 '+amount});
 }
 function petition(a,resource,amount){
  if(!parent(a)||!amount||!sameRealm(a,parent(a)))return;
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
 function quote(a,id){
  const b=BUILDING_BY[id],l=level(a,id)+1;
  if(!item(a,id)||l>3)return null;
  let discount=(!disconnected(a)&&(a===EMPIRE||books[a].money<buildingCost(b,l)))?[0,.04,.07,.10][level(EMPIRE,'imperial_works')]*getBuilding(EMPIRE,'imperial_works').operating:0;
  return {level:l,cost:round(buildingCost(b,l)*(1-discount)),years:l,upkeep:buildingUpkeep(b,l)};
 }
 function marketTargets(p){
  const l=level(p,'province_market');if(!l||!value(p,'province_market'))return [];
  const cap=[0,3,5,8][l],start=plans[p].keys[0];
  return subordinates(p).filter(k=>value(k,'county_market')>0&&geo.connected(start,k)).sort((a,b)=>+counties[b].population-+counties[a].population).slice(0,cap);
 }
 const edgeKey=(a,b)=>[Number(a),Number(b)].sort((a,b)=>a-b).join('/');
 let roadEffects={};
 function rebuildRoadEffects(){
  roadEffects={};
  for(const area of [EMPIRE,...areaKeys])for(const id of ['imperial_road','county_road']){
   const obj=getBuilding(area,id);if(obj.level)for(const edge of obj.edges||[])roadEffects[edge]=Math.max(roadEffects[edge]||0,value(area,id)/100);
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
  if(edges.length>[0,3,5,8][l])return false;
  // A non-branching contiguous chain of actual existing road segments.
  const adj={};for(const e of edges){const [u,v]=e.split('/');(adj[u]??=[]).push(v);(adj[v]??=[]).push(u);}
  if(Object.values(adj).some(v=>v.length>2))return false;
  const seen=new Set(),q=[Object.keys(adj)[0]];while(q.length){const n=q.pop();if(seen.has(n))continue;seen.add(n);q.push(...adj[n]);}
  const current=getBuilding(a,id);return seen.size===Object.keys(adj).length&&(!current.level||current.edges.every(e=>edges.includes(e)));
 }
 function eligible(a,id,edges){
  const b=BUILDING_BY[id],q=quote(a,id);
  if(!q)return '已达到最高等级或层级不符';
  if(!b.enabled)return b.locked;
  if(requests.some(r=>r.kind==='build'&&r.area===a&&r.data.building===id&&['待审核','待资金'].includes(r.status)))return '已有营造申请';
  if(activeOrders(a).some(o=>o.building===id))return '该工程已在营造';
  if(pendingBuilding(a,id))return '工程已竣工，下一财政年度投运后可升级';
  if(activeOrders(a).length>=slots(a))return '本级营造槽位已满';
  if(id==='county_farm'&&(!land(a)||land(a).cultivated>=Math.min(land(a).arableCap,land(a).population*6)))return '可耕地已达上限';
  if(id==='county_water'&&(!geo.arable(a)||!geo.water(a)))return '需可耕地且邻近水源';
  if(id==='county_market'&&!geo.hasTrade(a))return '无通畅商路';
  if(['imperial_road','county_road'].includes(id)&&!validEdges(a,id,edges,q.level))return '请选择相连、符合层级的现有道路';
  return '';
 }
 function proposalActor(kind,a,data){
  if(kind==='build'){
   const b=BUILDING_BY[data.building];if(!b)return null;
   if(scope(a)==='帝国')return court(b.category==='军事'?'兵部侍郎':'工部侍郎')?.actor;
   return house(a,scope(a)==='州'?(b.category==='军事'?'都督':'州别驾'):(b.category==='军事'?'都尉':'郡丞'))?.actor;
  }
  if(kind==='tax')return scope(a)==='郡'?house(a,'郡丞')?.actor:house(a,'州别驾')?.actor;
  if(kind==='appointment')return localActor(a);
  if(kind==='move')return a===EMPIRE?court('兵部侍郎')?.actor:null;
  if(kind==='grain')return scope(a)==='帝国'?court('户部侍郎')?.actor:house(prov(a),'州牧')?.actor;
  return null;
 }
 function targetSeat(a,role){return role==='州牧'||ownIndependentCounty(a)&&role==='太守'?null:house(a,role);}
 function request(kind,a,data,actor){
  if(!scope(a)||!data||!actor||actor!==proposalActor(kind,a,data)&&!(kind==='tax'&&scope(a)==='郡'&&!ownIndependentCounty(a)&&actor===house(prov(a),'州别驾')?.actor))return fail('发起人无此职权');
  const duplicate=requests.find(r=>r.kind===kind&&r.area===a&&['待审核','待资金'].includes(r.status)&&JSON.stringify(r.data)===JSON.stringify(data));if(duplicate)return fail('已有相同申请');
  let chain=[],q=null;
  if(kind==='build'){
   const why=eligible(a,data.building,data.edges);if(why)return fail(why);
   q=quote(a,data.building);const b=BUILDING_BY[data.building];
   if(disconnected(a))chain.push(localAgency(a));
   else{if(a!==EMPIRE)chain.push('州牧');
    if(b.category==='军事')chain.push('兵部');
    if(a===EMPIRE||books[a].money<q.cost)chain.push('工部');
    if(a!==EMPIRE&&books[a].money<q.cost)chain.push('户部');}
  }else if(kind==='tax'){
   if(scope(a)!=='郡'||![0,1,2].includes(data.value)||data.value===books[a].tax)return fail('税案无效');
   if(requests.some(r=>r.kind==='tax'&&r.area===a&&['待审核','待生效'].includes(r.status)))return fail('已有待处理税案');
   chain=disconnected(a)?[localAgency(a)]:['州牧','户部'];
  }else if(kind==='appointment'){
   const t=targetSeat(a,data.role),person=officers[data.candidate];
   if(!t||!person||person.office||!seats.unassigned.includes(data.candidate))return fail('非辖区职位或候选人不可任');
   if(requests.some(r=>r.kind==='appointment'&&['待审核','待资金'].includes(r.status)&&(r.data.candidate===data.candidate||r.area===a&&r.data.role===data.role)))return fail('人选或职位正在审核');
   const high=scope(a)==='州';chain=disconnected(a)?[localAgency(a)]:['吏部',...(high?['皇帝']:[])];
  }else if(kind==='move'){
   if(a!==EMPIRE||!counties[data.destination]||data.destination===military.units[EMPIRE].location||military.units[EMPIRE].pending||disconnected(data.destination)||requests.some(r=>r.kind==='move'&&r.area===a&&['待审核','待生效'].includes(r.status)))return fail('州郡守军不得调动；羽林卫目的地无效或已有调令');
   if(geo.route(military.units[EMPIRE].location,data.destination).length<2)return fail('道路不通');
   chain=['兵部'];
  }else if(kind==='grain'){
   if(!books[data.to]||data.to===a||scope(a)==='州'&&!plans[a].keys.includes(data.to)||a===EMPIRE&&!plans[data.to]||scope(a)==='郡'||!sameRealm(a,data.to)||parent(data.to)!==a||!Number.isSafeInteger(data.amount)||data.amount<=0)return fail('调粮参数无效');
   chain=disconnected(a)?[localAgency(a)]:['户部'];
  }else return fail('未知政令');
  const req={id:++seq,kind,area:a,realm:realm(a),actor,data:copy(data),chain,step:0,reviews:[],status:'待审核',year,quote:q,message:''};
  req.source=inAI?'官员自主':'玩家';initializeTiming(req);requests.push(req);mark(kind,a);return ok({id:req.id});
 }
 function finish(r){
  const a=r.area,d=r.data;
  if(r.kind==='build'){
   const q=r.quote;
   if(level(a,d.building)!==q.level-1||activeOrders(a).length>=slots(a)){r.status='撤销';r.message='等级或营造槽位已经变化';return;}
   if(['county_road','imperial_road'].includes(d.building)&&!validEdges(a,d.building,d.edges,q.level)){r.status='撤销';r.message='道路目标变更';return;}
   const missing=Math.max(0,q.cost-books[a].money);
   if(missing){
    if(disconnected(a)){r.status='待资金';r.message='自治政权须用本地库银；可由本政权内上级拨款后重试';return;}
    if(a===EMPIRE||!r.chain.includes('户部')){r.status='待资金';r.message='需补足资金并追加工部、户部审批';return;}
    if(books[EMPIRE].money<missing){r.status='待资金';r.message='国库无足够现银';return;}
    if(scope(a)==='郡'){const p=prov(a);if(!transfer(EMPIRE,p,missing,'money','工部工程专项拨付')||!transfer(p,a,missing,'money','工部工程专项拨付')){r.status='待资金';return;}}
    else if(!transfer(EMPIRE,a,missing,'money','工部工程专项拨付')){r.status='待资金';return;}
   }
   books[a].money-=q.cost;
   orders.push({id:r.id,area:a,building:d.building,target:q.level,cost:q.cost,remaining:q.cost,years:q.years,progress:0,status:'施工中',startedTick:clockTick(),lastWorkTick:null,edges:d.edges||[]});
   r.status='执行中';r.message='已全额预留，每季度按进度实付，竣工次年投运';log('预留',a,'工程'+r.id,q.cost);
  }else if(r.kind==='tax'){r.status='待生效';r.message='下一年起施行';}
  else if(r.kind==='appointment'){
   const t=targetSeat(a,d.role),p=officers[d.candidate],old=officers[t?.actor];
   if(!t||!p||p.office){r.status='撤销';r.message='人选已任其他职位';return;}
   old.office=null;old.area=null;delete old.troops;delete old.horses;
   p.office=t.office;p.area=t.area;if(t.troops){p.troops=t.troops;p.horses=t.horses;}
   seats.unassigned=seats.unassigned.filter(x=>x!==p.id);seats.unassigned.push(old.id);
   Object.assign(t,{actor:p.id,name:p.name,admin:p.admin});
   if(relationships)relationships.onAppointment(p.id,r.actor);r.status='已完成';r.message='任命已生效；前任列候任';
  }else if(r.kind==='move'){
   const x=military.requestMove(d.destination,court('兵部尚书').actor,geo.route);if(!x.ok){r.status='撤销';r.message=x.reason;return;}
   r.status='待生效';r.message='羽林卫已获兵部同意，年末执行';
  }else if(r.kind==='grain'){
   const allowed=grainLimit(a);
   if(d.amount>allowed||books[a].grain<d.amount||!geo.connected(a===EMPIRE?world.capital_commandery:plans[a]?.keys[0]||a,d.to===EMPIRE?world.capital_commandery:plans[d.to]?.keys[0]||d.to)||books[d.to].grain+d.amount>capacity(d.to)){
    r.status='待资金';r.message='库存、仓容、连通或调粮额度不足';return;
   }
   transfer(a,d.to,d.amount,'grain','已核准救济调拨');r.status='已完成';r.completedTick=clockTick();r.message='实粮已拨付';
  }
 }
 function review(id,agency,approve,actor){
  const r=requests.find(x=>x.id===id);
  if(!r||(r.realm??EMPIRE)!==realm(r.area)||r.status!=='待审核'||r.chain[r.step]!==agency||actor!==actorFor(r.area,agency)||actor===r.actor&&!['州牧','太守'].includes(agency))return fail('并非当前审核机关或无权限');
  const timing=caseTiming(r);if(!timing.ready)return fail(timing.overdue?'审核时限届满':'政令尚在传递，待第 '+(timing.readyTick+1)+' 个季度到达');
  r.reviews.push({agency,actor,approve:!!approve,year,quarter,tick:clockTick(),tier:timing.tier,source:inAI?'官员自主':'玩家'});mark('review',id);if(relationships&&actor!==r.actor){relationships.adjustFavor(r.actor,actor,approve?2:-3);relationships.adjustFavor(actor,r.actor,approve?1:-1);relationships.adjustLoyalty(r.actor,actor,approve?1:-1);if(!['州牧','太守'].includes(agency)&&realm(r.area)===EMPIRE)relationships.adjustCourtLoyalty(r.actor,approve?1:-1);}
  if(!approve){r.status='驳回';r.decidedTick=clockTick();r.message='审核未通过';return ok();}
  r.step++;timingAfterReview(r,timing.tier);if(r.step===r.chain.length)finish(r);return ok({status:r.status});
 }
 function retry(id,actor){
  const r=requests.find(x=>x.id===id);if(!r||(r.realm??EMPIRE)!==realm(r.area)||r.status!=='待资金'||actor!==r.actor)return fail('无权重提');
  mark('review',id);mark(r.kind,r.area);
  if(r.kind==='build'&&!disconnected(r.area)&&r.area!==EMPIRE&&books[r.area].money<r.quote.cost&&!r.chain.includes('户部')){
   const at=clockTick();if(at>=r.deadlineTick){r.status='逾期';r.expiredTick=at;r.message='追加审核将超三季度，需重新呈请';return fail(r.message);}
   const tier=Math.min(3,Math.max(1,at-r.submittedTick+1));r.chain.push('工部','户部');r.tierByStep.push(tier,tier);r.tier=tier;r.readyTick=at+1;r.status='待审核';return ok();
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
  if(a===EMPIRE)return 200000+round(value(a,'imperial_granary')*10000);
  if(scope(a)==='州')return Math.max(round(subordinates(a).reduce((n,k)=>n+populations[k],0)*.02),round(ownedUnits(a).reduce((n,k)=>n+military.forecast(k,1,100,0).expectedGrain,0)*.85))+round(value(a,'province_granary')*10000);
  return Math.max(round(populations[a]*.12),round(military.forecast(a,1,100,0).expectedGrain*.65))+round(value(a,'county_granary')*10000);
 }
 function grainLimit(a){
  const base=a===EMPIRE?round([0,50000,100000,200000][level(a,'imperial_granary')]*getBuilding(a,'imperial_granary').operating)+round(value(a,'imperial_transport')*10000):
   scope(a)==='州'?round([0,10000,20000,40000][level(a,'province_granary')]*getBuilding(a,'province_granary').operating):0;
  const used=requests.filter(r=>r.kind==='grain'&&r.area===a&&(Number.isInteger(r.completedTick)?Math.floor(r.completedTick/4)+1:r.year)===year&&r.status==='已完成').reduce((n,r)=>n+r.data.amount,0);
  return Math.max(0,base-used);
 }
 const maintenance=a=>Object.entries(buildings[a]).reduce((n,[id,b])=>n+buildingUpkeep(BUILDING_BY[id],b.level),0);
 function ownForecast(a){
  const sc=scope(a),b=books[a],admin=administration(a),isCounty=sc==='郡',isState=sc==='州',pop=isCounty?populations[a]:isState?subordinates(a).reduce((n,k)=>n+populations[k],0):areaKeys.filter(k=>realm(k)===EMPIRE).reduce((n,k)=>n+populations[k],0);
  const units=ownedUnits(a).map(k=>{const mode=k===a?b.army:1,bonus=k!==a?0:isCounty?value(a,'county_drill'):isState?value(a,'province_camp')/1000:0;return {key:k,mode,bonus,...military.forecast(k,mode,admin.value,bonus)}});
  const troops=units.reduce((n,u)=>n+u.troops,0),horses=units.reduce((n,u)=>n+u.horses,0),pay=units.reduce((n,u)=>n+u.expectedPay,0),supply=units.reduce((n,u)=>n+u.expectedGrain,0);
  const offices={},officeGrain={};
  const scale=isCounty?clamp(.7+pop/1250000,.7,1.6):isState?clamp(.8+pop/12000000,.8,1.5):1;
  const officeBase=isCounty?{'太守署':6000,'郡丞署':5000,'都尉署':3000}:isState?{'州牧署':30000,'别驾署':24000,'都督署':18000,'刺史署':12000}:Object.fromEntries(seats.court.map(x=>[x.office+'署',x.office==='皇帝'?32000:x.office.endsWith('尚书')?16000:x.office.endsWith('侍郎')?10000:8000]));
  for(const [name,cost] of Object.entries(officeBase)){offices[name]=round(cost*scale);officeGrain[name]=round(cost*scale*.0857);}
  const inspector=isState?officers[house(a,'刺史').actor]:null;
  const auditSaving=isState&&plans[a].audit==='州府'?round(offices['都督署']*(inspector?.stats?(.65*inspector.stats.行政+.35*inspector.stats.廉洁):(inspector?.dims.洞察||0))/700):0;
  if(auditSaving)offices['都督署']-=auditSaving;
  const civil=sumObj(offices),civilGrain=sumObj(officeGrain),maint=maintenance(a);
  let tax=null,baseRevenue=0,baseFood=0,buildingRevenue=0,tradeLoss=0,affected=[],risk=0,relief=0;
  if(isCounty){
    const c=house(a,'郡丞'),p=prov(a),civilQuality=officers[c.actor]?.admin??c.admin,integrity=stat(officers[c.actor],'廉洁',civilQuality),nominal=officers[c.actor]?.stats?.廉洁===undefined?.5+.5*civilQuality/100:.50+.30*civilQuality/100+.20*integrity/100;
    const ins=officers[house(p,'刺史').actor],auditSkill=ins?.stats?(.65*ins.stats.行政+.35*ins.stats.廉洁):(ins?.dims.洞察||0);
    const oversight=parent(a)===p&&plans[p].audit===a?Math.min(.04,auditSkill/2000):0;
    const standard=clamp(nominal*(.65+.35*admin.value/100)+oversight,.25,1);
    const road=getBuilding(a,'county_road'),roadBenefit=road.level&&road.edges?.some(geo.edgeOpen)?[0,3,5,8][road.level]*road.operating:0;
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
  const moneyOut={...offices,'军饷预算':pay,'建筑维护':maint,'工程实付':project},grainOut={...officeGrain,'军粮及马料':supply};
  const money=planned(a,'money',moneyIn,moneyOut),grainPlan=planned(a,'grain',grainIn,grainOut);
  const revenue=money.totalIncome,food=grainPlan.totalIncome-farm,expense=money.totalExpense,use=grainPlan.totalExpense;
  const essentialCash=civil+pay,essentialGrain=civilGrain+supply;
  const unpaid=b.money+revenue<essentialCash+b.arrears.money,hungry=b.grain+food<essentialGrain+b.arrears.grain;
  return {key:a,pop,troops,horses,treasury:b.money,store:b.grain,revenue,food,farm,expense,use,cash:revenue-expense,grain:food+farm-use,civil,civilGrain,pay,supply,maintenance:maint,project,
    baseRevenue,baseFood,buildingRevenue,tradeLoss,affected,risk,relief,support:b.support,readiness:militaryInfo(a).training,unpaid,hungry,savings:auditSaving,provincePay:0,provinceGrain:0,
    tax,taxEfficiency:tax?{money:tax.moneyEfficiency,grain:tax.grainEfficiency}:null,admin,units,offices,officeGrain,essentialCash,essentialGrain,statement:{money,grain:grainPlan}};
 }
 function forecast(k){return ownForecast(k);}
 function projectedRemit(a,resource,f=ownForecast(a)) {
  if(!parent(a)||!sameRealm(a,parent(a)))return 0;
  const x=f.statement[resource],b=books[a],essential=resource==='money'?f.essentialCash:f.essentialGrain;
  const plannedBalance=b[resource]+x.totalIncome-x.totalExpense-b.arrears[resource]+(resource==='money'?f.project:0);
  return FISCAL_RULES.remittance({income:x.totalIncome,expense:x.totalExpense,priorArrears:b.arrears[resource],balance:plannedBalance,reserve:essential*.25,rate:rates[parent(a)][resource]});
 }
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
 function prepareFiscalRequests(){
  const fs=Object.fromEntries(areas.map(a=>[a,ownForecast(a)]));const lack={};
  for(const k of areaKeys){lack[k]={};for(const res of ['money','grain']){const x=fs[k],n=Math.max(0,(res==='money'?x.essentialCash:x.essentialGrain)+books[k].arrears[res]-books[k][res]-x.statement[res].totalIncome);lack[k][res]=n;if(n)petition(k,res,n);}}
  for(const p of provinceNames)for(const res of ['money','grain']){const x=fs[p],incoming=subordinates(p).reduce((n,k)=>n+projectedRemit(k,res,fs[k]),0),req=subordinates(p).reduce((n,k)=>n+lack[k][res],0),available=books[p][res]+incoming+x.statement[res].totalIncome,need=Math.max(0,(res==='money'?x.essentialCash:x.essentialGrain)+books[p].arrears[res]+req-available);if(need)petition(p,res,need);}
 }
 function statementAt(a,y,group=false){return copy((group?groupArchives[a]:archives[a])?.find(x=>x?.year===y)||null);}
 function fiscal(a){
  const f=ownForecast(a),b=books[a],group=memberAreas(a),consolidated=group.length>1?{forecast:sumStatements(group.map(k=>ownForecast(k).statement)),last:actualGroup(group)}:null;
  if(consolidated&&parent(a)){
   const aa=viewForecast(a);
   for(const res of ['money','grain']){const n=aa[res].expense['预计上解上级']||0;add(consolidated.forecast[res].expense,'预计上解上级',n);consolidated.forecast[res].totalExpense+=n;consolidated.forecast[res].balance-=n;}
  }
  return {area:a,realm:realm(a),independent:books[a].status==='独立',year,quarter,tick:clockTick(),dateLabel:calendarLabel(),forecast:viewForecast(a),last:history[a]||null,years:(archives[a]||[]).map(h=>h.year),rate:parent(a)?copy(rates[parent(a)]):null,childRate:rates[a]?copy(rates[a]):null,pendingRate:pendingRates[a]||null,admin:f.admin,taxEfficiency:f.taxEfficiency,tax:f.tax,taxAssessment:f.tax,status:b.status,risk:b.risk,arrears:copy(b.arrears),grants:grants.filter(g=>g.area===a||g.parent===a),consolidated};
 }
 function upkeep(a,amount,actual){
  const ratio=amount?clamp(actual/amount,0,1):1;
  for(const b of Object.values(buildings[a])){b.operating=ratio;if(ratio<.5){b.missed=(b.missed||0)+1;b.condition=clamp(b.condition-30,0,100);if(b.missed>=2)b.condition=0;}
   else if(ratio===1){b.missed=0;b.condition=Math.min(100,b.condition+40);}}
 }
 function runAnnualAI(reviewOnly=false){
  if(!aiEnabled||typeof runOfficerAI!=='function')return [];
  inAI=true;
  try{
   const rows=runOfficerAI({year,quarter,tick:clockTick(),reviewOnly,seats,officers,areas,provinceNames,areaKeys,state:aiState,locks:(kind,area)=>manualLocks.has(kind+':'+area),
    relation:(a,b)=>2*((relationships?.favor(a,b)??50)-50),loyalty:(a,b)=>relationships?.loyalty(a,b)??50,courtLoyalty:a=>relationships?.courtLoyalty(a)??50,
    api:{books,plans,buildings,requests,orders,grants,realm,parent,subordinates,scope,prov,forecast:ownForecast,quote,eligible,proposalActor,actorFor,request,review,retry,decideGrant,budget,setArmy,audit,militaryInfo,postInfo:n=>military.forecast(n),postOwner:n=>specialOwners[n],land,getBuilding,value,capacity,caseTiming,refreshPetitions:prepareFiscalRequests}});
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
  const initialMoney=balanceTotal('money'),initialGrain=balanceTotal('grain');
  let income=0,production=0,paid=0,consumed=0,spoiled=0;const constructed=quarterEngineering;
  reconcileJurisdictions();const forecasts=Object.fromEntries(areas.map(a=>[a,ownForecast(a)])),growthBefore=Object.fromEntries(areaKeys.map(k=>[k,land(k).growthRate]));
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
    const result=military.settle(u.key,{paid:alloc,grainPaid:g,mode:u.mode,adminEfficiency:r.admin.value,trainingBonus:u.bonus});
    fiscalRecord(a,'money','expense',u.name+' · 军饷实发',result.receivedPay);
    fiscalRecord(a,'money','expense',u.name+' · 军饷侵蚀',result.leakage);
    if(alloc){
     log('支出',a,'消耗',result.receivedPay,'money',u.name+' · 军饷实发');
     if(result.leakage)log('支出',a,'消耗',result.leakage,'money',u.name+' · 军饷侵蚀');
    }
    unitMutiny ||= !!result.mutiny;health+=(.55*result.receivedRate+.25*result.grainRate+.2*result.training)*u.troops;weight+=u.troops;
   }
   for(const [label,n] of Object.entries(r.offices))actualCash+=pay(a,n,'money',label+'经费');
   for(const [label,n] of Object.entries(r.officeGrain))actualGrain+=pay(a,n,'grain',label+'俸粮');
   const missingMoney=Math.max(0,r.essentialCash-actualCash),missingGrain=Math.max(0,r.essentialGrain-actualGrain);
   const old=oldArrears[a];
   const am=pay(a,old.money,'money','补发历年欠款'),ag=pay(a,old.grain,'grain','补给历年欠粮');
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
     const annualDue=f.totalExpense;
     const remit=b.arrears[res]>0?0:FISCAL_RULES.remittance({income:ordinaryIncome,expense:annualDue,priorArrears:old[res],balance:b[res],reserve:essential*.25,rate:rates[parent(a)][res]});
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
  const moveReq=requests.find(r=>r.kind==='move'&&r.area===EMPIRE&&r.status==='待生效');
  if(moveReq&&disconnected(moveReq.data.destination)){moveReq.status='撤销';moveReq.message='目的地脱离朝廷，调令撤销';military.cancelMove(court('兵部尚书').actor);}
  else if(moveReq){
   const before=military.units[EMPIRE].location;
   const result=military.advanceMove({route:geo.route,routeCost:geo.routeCost,
    canPay:(m,g)=>books[EMPIRE].money>=m&&books[EMPIRE].grain>=g,
    pay:(m,g)=>{if(books[EMPIRE].money<m||books[EMPIRE].grain<g)return false;pay(EMPIRE,m,'money','羽林卫行军运输');pay(EMPIRE,g,'grain','羽林卫行军军粮');return true;}});
   if(result.moved&&military.units[EMPIRE].location!==before){moveReq.status='已完成';moveReq.message='羽林卫已抵达指定郡';}
   else moveReq.message=result.reason||'道路或钱粮不足，羽林卫待命';
  }
  for(const a of areas){
   const b=books[a];const loss=Math.min(b.grain,scope(a)==='郡'?round(b.grain*Math.max(0,.03-[0,.01,.02,.03][level(a,'county_granary')]*getBuilding(a,'county_granary').operating)):0);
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
  for(const [a,r] of Object.entries(pendingRates)){rates[a]=r;delete pendingRates[a];}
  const openingPopulation=areaKeys.reduce((n,k)=>n+populations[k],0);for(const k of areaKeys){const growth=POPULATION_RULES.advance(populations[k],growthBefore[k]);populations[k]=growth.next;lastGrowth[k]=growth.delta;}syncPopulation();
  lastSettlement={year,quarter:4,tick:clockTick(),aiDecisions:decisions.length,population:areaKeys.reduce((n,k)=>n+populations[k],0),populationGrowth:areaKeys.reduce((n,k)=>n+lastGrowth[k],0),openingPopulation,income,production,paid,consumed,spoiled,constructed,moneyResidual:balanceTotal('money')-(initialMoney+income-paid),grainResidual:balanceTotal('grain')-(initialGrain+production-consumed-spoiled)};
  if(lastSettlement.moneyResidual||lastSettlement.grainResidual)throw Error('年度统一钱粮不守恒');
  // Learning follows actual successful duties, never combat experience. Limit to one improvement attempt per official/year.
  if(hasPeople){
   const learned=new Set();
   for(const d of decisions){const p=officers[d.actor];if(!p||learned.has(p.id)||d.advisory||d.ok!==true||d.result?.ok===false)continue;
    const dim=['army','military'].includes(d.kind)?'军事':['appointment','review'].includes(d.kind)?'外交':['grant','budget','tax','build','audit'].includes(d.kind)?'行政':null;
    if(dim){PEOPLE_V04.learn(p,dim,1);learned.add(p.id);}
   }
   refreshSeatStats();
  }
  manualLocks.clear();year++;quarter=1;quarterEngineering=0;activateCompletedOrders();rebuildRoadEffects();for(const p of provinceNames){plans[p].year=year;plans[p].audit='';}for(const a of areas)current[a]=blankYear(a);
  expireCases();prepareFiscalRequests();return lastSettlement;
 }
 function advanceQuarter(){
  // Full AI proposals only once per fiscal year; review work runs whenever
  // documents reach the current quarter's stage, without bypassing deadlines.
  reconcileJurisdictions();expireCases();
  const decisions=[...runAnnualAI(false),...runAnnualAI(true)];
  const engineeringPaid=processQuarterConstruction(),annual=quarter===4;
  const settlement=annual?settleAnnual():null;
  if(!annual){quarter++;for(const key of [...manualLocks])if(key.startsWith('review:')||key.startsWith('grant:'))manualLocks.delete(key);}
  expireCases();reconcileJurisdictions();decisions.push(...runAnnualAI(true));
  return {year,quarter,tick:clockTick(),dateLabel:calendarLabel(),annual,settlement,engineeringPaid,decisions};
 }
 function settle(){
  const old=year;let result=null;while(year===old)result=advanceQuarter();return result.settlement;
 }
 function saveState(){
  return copy({version:5,quarter,tick:clockTick(),engineeringThroughTick,quarterEngineering,autonomy:aiEnabled,aiState,manualLocks:[...manualLocks],relationships:relationships?.save(),year,seq,populations,lastGrowth,books,plans,buildings,requests,orders,journal,movements,people:Object.values(officers),seats,lastSettlement,rates,pendingRates,grants,history,current,archives,groupArchives,military:military.saveState()});
 }
 function loadState(s){
  if(!s||![2,3,4,5].includes(s.version)||!Number.isInteger(s.year)||s.year<1||!areas.every(a=>s.books[a]&&Number.isSafeInteger(s.books[a].money)&&s.books[a].money>=0&&Number.isSafeInteger(s.books[a].grain)&&s.books[a].grain>=0&&s.buildings[a]))return false;
  if(s.version===5&&(!Number.isInteger(s.quarter)||s.quarter<1||s.quarter>4||s.tick!==4*(s.year-1)+s.quarter-1||!Number.isSafeInteger(s.quarterEngineering)||s.quarterEngineering<0))return false;
  if(!Array.isArray(s.people)||s.people.length!==Object.keys(officers).length||!Array.isArray(s.orders)||!Array.isArray(s.requests)||s.orders.some(o=>!books[o.area]||!BUILDING_BY[o.building]||!Number.isSafeInteger(o.remaining)||o.remaining<0)||s.people.some(p=>!officers[p.id]))return false;
  if(s.version===5){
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
  if(s.populations&&!areaKeys.every(k=>Number.isSafeInteger(s.populations[k])&&s.populations[k]>0))return false;
  if(s.lastGrowth&&!areaKeys.every(k=>s.lastGrowth[k]===undefined||Number.isSafeInteger(s.lastGrowth[k])&&s.lastGrowth[k]>=0))return false;
  const legacy=s.version===2;
  s=copy(s);if(legacy){for(const p of provinceNames){const old=s.seats.provinces[p]['护州中郎将'];if(old){old.office='都督';s.seats.provinces[p].都督=old;delete s.seats.provinces[p]['护州中郎将'];}s.seats.provinces[p].population=plans[p].keys.reduce((n,k)=>n+LAND_DATA[k].population,0);}
   for(const p of s.people)if(p.office==='护州中郎将')p.office='都督';for(const r of s.requests){if(r.data?.role==='护州中郎将')r.data.role='都督';if(r.kind==='move'&&['待审核','待生效','待资金'].includes(r.status)){r.status='撤销';r.message='V0.3 州军固定守备，旧调令撤销';}}}
  if(!legacy&&(!s.military||!military.loadState(s.military)||!s.rates||!s.current||!s.history||!Array.isArray(s.grants)))return false;
  year=s.year;quarter=s.version===5?s.quarter:1;engineeringThroughTick=s.version===5?(s.engineeringThroughTick??clockTick()-1):clockTick()-1;quarterEngineering=s.version===5?s.quarterEngineering:0;seq=s.seq;lastSettlement=s.lastSettlement;
  for(const a of areas){Object.assign(books[a],s.books[a]);if(legacy){books[a].arrears={money:0,grain:0};books[a].financeHealth=100;books[a].militaryHealth=100;books[a].crisisYears=0;books[a].risk=0;books[a].status='安定';}initAccount(a);buildings[a]=copy(s.buildings[a]);}
  for(const p of provinceNames){Object.assign(plans[p],s.plans[p]);movements[p]={location:plans[p].keys[0],pending:null};}
  requests.splice(0,requests.length,...s.requests);orders.splice(0,orders.length,...s.orders);journal.splice(0,journal.length,...s.journal);
  for(const p of s.people){if(hasPeople)PEOPLE_V04.migratePerson(p,{preserveIdentity:true});
   for(const key of Object.keys(officers[p.id]))if(!(key in p))delete officers[p.id][key];Object.assign(officers[p.id],p);
  }
  for(const k of Object.keys(seats))delete seats[k];Object.assign(seats,copy(s.seats));for(const k of areaKeys){populations[k]=s.populations?.[k]??LAND_DATA[k].population;delete lastGrowth[k];if(s.lastGrowth?.[k]!==undefined)lastGrowth[k]=s.lastGrowth[k];}syncPopulation();
  for(const a of Object.keys(history))delete history[a];for(const a of Object.keys(archives))delete archives[a];for(const a of Object.keys(groupArchives))delete groupArchives[a];for(const a of Object.keys(pendingRates))delete pendingRates[a];grants.splice(0);
  if(!legacy){Object.assign(rates,s.rates);Object.assign(pendingRates,s.pendingRates||{});grants.push(...s.grants);Object.assign(history,s.history);Object.assign(archives,s.archives||Object.fromEntries(Object.entries(s.history).map(([a,h])=>[a,[h]])));Object.assign(groupArchives,s.groupArchives||{});for(const a of areas)current[a]=copy(s.current[a]);}
  else{for(const a of Object.keys(rates))rates[a]={money:a===EMPIRE?.4:.3,grain:a===EMPIRE?.4:.3};military.loadState(initialMilitary);for(const a of areas)current[a]=blankYear(a);}
  if(s.version<5){
   for(const r of [...requests,...grants])if(r.status==='待审核'||r.status==='待资金'||isGrant(r)&&openGrantStatus(r))initializeTiming(r,true);
   for(const o of orders.filter(o=>o.status==='施工中')){o.startedTick=clockTick();o.lastWorkTick=null;}
  }else{
   // Timing-less historical, terminal V2–4 cases remain visible; live cases
   // cannot become instant approvals even if a V5 import omitted metadata.
   for(const r of [...requests,...grants])if((r.status==='待审核'||isGrant(r)&&openGrantStatus(r))&&(!Number.isInteger(r.submittedTick)||!Number.isInteger(r.readyTick)||!Number.isInteger(r.deadlineTick)||!Array.isArray(r.tierByStep)))initializeTiming(r,true);
  }
  if(relationships){relationships.load(s.relationships||{});refreshSeatStats();}
  aiEnabled=hasPeople&&(s.version>=4?s.autonomy!==false:true)&&typeof runOfficerAI==='function';
  aiState.lastYear=Number.isInteger(s.aiState?.lastYear)&&s.aiState.lastYear<=year?s.aiState.lastYear:0;
  aiState.lastReviewTick=s.version===5&&Number.isInteger(s.aiState?.lastReviewTick)&&s.aiState.lastReviewTick<=clockTick()?s.aiState.lastReviewTick:-1;
  aiState.history=Array.isArray(s.aiState?.history)?copy(s.aiState.history).slice(-8000):[];
  manualLocks.clear();for(const k of (Array.isArray(s.manualLocks)?s.manualLocks:[]))if(typeof k==='string')manualLocks.add(k);
  reconcileJurisdictions();expireCases();rebuildRoadEffects();return true;
 }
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
 return {relationships,autonomyEnabled:()=>aiEnabled,setAutonomy:on=>{aiEnabled=!!on&&hasPeople&&typeof runOfficerAI==='function';return ok()},aiHistory:()=>copy(aiState.history),books,plans,buildings,requests,orders,journal,movements,realm,parent,subordinates,refreshPetitions:prepareFiscalRequests,militaryInfo,administration,land,fiscal,statementAt,setRemit,decideGrant,grants,scope,prov,quote,getBuilding,value,eligible,actorFor,proposalActor,request,review,retry,cancel,budget,setArmy,audit,forecast,total,provinceForecast,settle,advanceQuarter,caseTiming,pendingBuilding,capacity,grainLimit,reserved,slots,maintenance,balanceTotal,roadDiscount,saveState,loadState,marketTargets,
  setGeography:g=>{geo={...geo,...g};geographyReady=true;prepareFiscalRequests()},get year(){return year},get quarter(){return quarter},get tick(){return clockTick()},get dateLabel(){return calendarLabel()},get lastSettlement(){return lastSettlement}};
}
if(typeof module!=='undefined')module.exports={makeTreasury,approvalTiers};
