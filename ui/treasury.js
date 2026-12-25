/* Unified annual simulation. Monetary transfers/reservations are ledger entries, not revenue. */
function makeTreasury(world,counties,seats,officers,closedFerries) {
 const EMPIRE='帝国', books={},plans={},buildings={},requests=[],orders=[],journal=[],movements={};
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), round=Math.round, copy=o=>JSON.parse(JSON.stringify(o));
 const areaKeys=Object.keys(counties), provinceNames=world.provinces.map(p=>p.name), areas=[EMPIRE,...provinceNames,...areaKeys];
 const scope=a=>a===EMPIRE?'帝国':counties[a]?'郡':seats.provinces[a]?'州':null;
 const prov=a=>scope(a)==='郡'?a.split('/')[0]:a;
 const account=(money=0,grain=0)=>({money,grain,support:70,readiness:65,tax:1,army:1});
 let year=1,seq=0,lastSettlement=null,geo={connected:()=>true,hasTrade:()=>true,arable:k=>['稻','麦','粟','黍','豆'].some(x=>[1,2,3].some(i=>counties[k]?.['product'+i]===x)),water:()=>false,roadEdges:()=>[],route:()=>[],routeCost:()=>0,edgeOpen:()=>true};
 books[EMPIRE]=account();
 for(const p of world.provinces){
  books[p.name]=account();plans[p.name]={keys:areaKeys.filter(k=>prov(k)===p.name),year,audit:'',report:''};
  movements[p.name]={location:plans[p.name].keys[0],pending:null};
  for(const k of plans[p.name].keys){
   const money=round(+counties[k].population*.055), part=Math.floor(money*.10);
   books[k]=account(money-2*part,round(+counties[k].population*.04));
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
 const actorFor=(a,gov)=>gov==='州牧'?house(prov(a),'州牧')?.actor:ministry[gov]?court(ministry[gov])?.actor:null;
 const officerFactor=(a,dim='admin')=>{
  let s=scope(a)==='郡'?house(a,'郡丞'):scope(a)==='州'?house(a,'州别驾'):court('工部尚书');
  let o=officers[s.actor];return .8+(dim==='admin'?o.admin:o.dims[dim])/250;
 };
 const militaryFactor=a=>.8+officers[house(a,scope(a)==='州'?'护州中郎将':'都尉').actor].dims.意志/250;
 const ok=(extra={})=>({ok:true,...extra}),fail=message=>({ok:false,message});
 const activeOrders=a=>orders.filter(o=>o.area===a&&o.status==='施工中');
 const reserved=a=>activeOrders(a).reduce((n,o)=>n+o.remaining,0);
 const balanceTotal=resource=>Object.values(books).reduce((n,b)=>n+b[resource],0)+(resource==='money'?orders.filter(o=>o.status==='施工中').reduce((n,o)=>n+o.remaining,0):0);
 function log(type,from,to,amount,resource='money',detail=''){journal.push({year,type,from,to,amount,resource,detail});}
 function transfer(from,to,amount,resource='money',detail=''){
  if(!books[from]||!books[to]||from===to||!Number.isSafeInteger(amount)||amount<0||books[from][resource]<amount)return false;
  books[from][resource]-=amount;books[to][resource]+=amount;if(amount)log('调拨',from,to,amount,resource,detail);return true;
 }
 function slots(a){return (scope(a)==='帝国'?3:scope(a)==='州'?2:1)+Math.floor(value(a,scope(a)==='帝国'?'imperial_works':'province_works'));}
 function quote(a,id){
  const b=BUILDING_BY[id],l=level(a,id)+1;
  if(!item(a,id)||l>3)return null;
  let discount=(a===EMPIRE||books[a].money<buildingCost(b,l))?[0,.04,.07,.10][level(EMPIRE,'imperial_works')]*getBuilding(EMPIRE,'imperial_works').operating:0;
  return {level:l,cost:round(buildingCost(b,l)*(1-discount)),years:l,upkeep:buildingUpkeep(b,l)};
 }
 function marketTargets(p){
  const l=level(p,'province_market');if(!l||!value(p,'province_market'))return [];
  const cap=[0,3,5,8][l],start=plans[p].keys[0];
  return plans[p].keys.filter(k=>value(k,'county_market')>0&&geo.connected(start,k)).sort((a,b)=>+counties[b].population-+counties[a].population).slice(0,cap);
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
   if(orders.some(o=>o.area!==a&&o.building==='county_road'&&o.status==='施工中'&&o.edges.includes(edges[0])))return false;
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
  if(activeOrders(a).length>=slots(a))return '本级营造槽位已满';
  if(id==='county_farm'&&!geo.arable(a))return '缺少适宜耕地';
  if(id==='county_water'&&(!geo.arable(a)||!geo.water(a)))return '需可耕地且邻近水源';
  if(id==='county_market'&&!geo.hasTrade(a))return '无通畅商路';
  if(['imperial_road','county_road'].includes(id)&&!validEdges(a,id,edges,q.level))return '请选择相连、符合层级的现有道路';
  return '';
 }
 function proposalActor(kind,a,data){
  if(kind==='build'){
   const b=BUILDING_BY[data.building];if(!b)return null;
   if(scope(a)==='帝国')return court(b.category==='军事'?'兵部侍郎':'工部侍郎')?.actor;
   return house(a,scope(a)==='州'?(b.category==='军事'?'护州中郎将':'州别驾'):(b.category==='军事'?'都尉':'郡丞'))?.actor;
  }
  if(kind==='tax')return scope(a)==='郡'?house(a,'郡丞')?.actor:house(a,'州别驾')?.actor;
  if(kind==='appointment'||kind==='move')return house(prov(a),'州牧')?.actor;
  if(kind==='grain')return scope(a)==='帝国'?court('户部侍郎')?.actor:house(prov(a),'州牧')?.actor;
  return null;
 }
 function targetSeat(a,role){return role==='州牧'?null:house(a,role);}
 function request(kind,a,data,actor){
  if(!scope(a)||!data||!actor||actor!==proposalActor(kind,a,data)&&!(kind==='tax'&&scope(a)==='郡'&&actor===house(prov(a),'州别驾')?.actor))return fail('发起人无此职权');
  const duplicate=requests.find(r=>r.kind===kind&&r.area===a&&['待审核','待资金'].includes(r.status)&&JSON.stringify(r.data)===JSON.stringify(data));if(duplicate)return fail('已有相同申请');
  let chain=[],q=null;
  if(kind==='build'){
   const why=eligible(a,data.building,data.edges);if(why)return fail(why);
   q=quote(a,data.building);const b=BUILDING_BY[data.building];
   if(a!==EMPIRE)chain.push('州牧');
   if(b.category==='军事')chain.push('兵部');
   if(a===EMPIRE||books[a].money<q.cost)chain.push('工部');
   if(a!==EMPIRE&&books[a].money<q.cost)chain.push('户部');
  }else if(kind==='tax'){
   if(scope(a)!=='郡'||![0,1,2].includes(data.value)||data.value===books[a].tax)return fail('税案无效');
   if(requests.some(r=>r.kind==='tax'&&r.area===a&&['待审核','待生效'].includes(r.status)))return fail('已有待处理税案');
   chain=['州牧','户部'];
  }else if(kind==='appointment'){
   const t=targetSeat(a,data.role),person=officers[data.candidate];
   if(!t||!person||person.office||!seats.unassigned.includes(data.candidate))return fail('非辖区职位或候选人不可任');
   if(requests.some(r=>r.kind==='appointment'&&['待审核','待资金'].includes(r.status)&&(r.data.candidate===data.candidate||r.area===a&&r.data.role===data.role)))return fail('人选或职位正在审核');
   const high=scope(a)==='州';chain=['吏部',...(high?['皇帝']:[])];
  }else if(kind==='move'){
   if(scope(a)!=='州'||!counties[data.destination]||data.destination===movements[a].location||movements[a].pending||requests.some(r=>r.kind==='move'&&r.area===a&&['待审核','待生效'].includes(r.status)))return fail('调动目的地无效或已有调令');
   if(!geo.route(movements[a].location,data.destination).length)return fail('道路不通');
   chain=['兵部'];
  }else if(kind==='grain'){
   if(!books[data.to]||data.to===a||scope(a)==='州'&&!plans[a].keys.includes(data.to)||scope(a)==='郡'||!Number.isSafeInteger(data.amount)||data.amount<=0)return fail('调粮参数无效');
   chain=['户部'];
  }else return fail('未知政令');
  const req={id:++seq,kind,area:a,actor,data:copy(data),chain,step:0,reviews:[],status:'待审核',year,quote:q,message:''};
  requests.push(req);return ok({id:req.id});
 }
 function finish(r){
  const a=r.area,d=r.data;
  if(r.kind==='build'){
   const q=r.quote;
   if(level(a,d.building)!==q.level-1||activeOrders(a).length>=slots(a)){r.status='撤销';r.message='等级或营造槽位已经变化';return;}
   if(['county_road','imperial_road'].includes(d.building)&&!validEdges(a,d.building,d.edges,q.level)){r.status='撤销';r.message='道路目标变更';return;}
   const missing=Math.max(0,q.cost-books[a].money);
   if(missing){
    if(a===EMPIRE||!r.chain.includes('户部')){r.status='待资金';r.message='需补足资金并追加工部、户部审批';return;}
    if(books[EMPIRE].money<missing){r.status='待资金';r.message='国库无足够现银';return;}
    if(!transfer(EMPIRE,a,missing,'money','工部工程专项拨付')){r.status='待资金';return;}
   }
   books[a].money-=q.cost;
   orders.push({id:r.id,area:a,building:d.building,target:q.level,cost:q.cost,remaining:q.cost,years:q.years,progress:0,status:'施工中',edges:d.edges||[]});
   r.status='执行中';r.message='已全额预留，年末按工期付款';log('预留',a,'工程'+r.id,q.cost);
  }else if(r.kind==='tax'){r.status='待生效';r.message='下一年起施行';}
  else if(r.kind==='appointment'){
   const t=targetSeat(a,d.role),p=officers[d.candidate],old=officers[t?.actor];
   if(!t||!p||p.office){r.status='撤销';r.message='人选已任其他职位';return;}
   old.office=null;old.area=null;delete old.troops;delete old.horses;
   p.office=t.office;p.area=t.area;if(t.troops){p.troops=t.troops;p.horses=t.horses;}
   seats.unassigned=seats.unassigned.filter(x=>x!==p.id);seats.unassigned.push(old.id);
   Object.assign(t,{actor:p.id,name:p.name,admin:p.admin});
   r.status='已完成';r.message='任命已生效；前任列候任';
  }else if(r.kind==='move'){
   if(movements[a].pending){r.status='撤销';return;}
   movements[a].pending={id:r.id,to:d.destination};r.status='待生效';r.message='已获兵部同意，年末执行';
  }else if(r.kind==='grain'){
   const allowed=grainLimit(a);
   if(d.amount>allowed||books[a].grain<d.amount||!geo.connected(a===EMPIRE?world.capital_commandery:plans[a]?.keys[0]||a,d.to===EMPIRE?world.capital_commandery:plans[d.to]?.keys[0]||d.to)||books[d.to].grain+d.amount>capacity(d.to)){
    r.status='待资金';r.message='库存、仓容、连通或调粮额度不足';return;
   }
   transfer(a,d.to,d.amount,'grain','已核准救济调拨');r.status='已完成';r.message='实粮已拨付';
  }
 }
 function review(id,agency,approve,actor){
  const r=requests.find(x=>x.id===id);
  if(!r||r.status!=='待审核'||r.chain[r.step]!==agency||actor!==actorFor(r.area,agency)||actor===r.actor&&agency!=='州牧')return fail('并非当前审核机关或无权限');
  r.reviews.push({agency,actor,approve:!!approve,year});
  if(!approve){r.status='驳回';r.message='审核未通过';return ok();}
  r.step++;if(r.step===r.chain.length)finish(r);return ok({status:r.status});
 }
 function retry(id,actor){
  const r=requests.find(x=>x.id===id);if(!r||r.status!=='待资金'||actor!==r.actor)return fail('无权重提');
  if(r.kind==='build'&&r.area!==EMPIRE&&books[r.area].money<r.quote.cost&&!r.chain.includes('户部')){
   r.chain.push('工部','户部');r.status='待审核';return ok();
  }finish(r);return ok({status:r.status});
 }
 function cancel(id,actor){
  const r=requests.find(x=>x.id===id);if(!r||actor!==r.actor||!['待审核','待资金','执行中'].includes(r.status))return fail('不可撤销');
  const o=orders.find(x=>x.id===id&&x.status==='施工中');if(o){books[o.area].money+=o.remaining;log('释放预留','工程'+id,o.area,o.remaining);o.remaining=0;o.status='撤销';}
  r.status='撤销';r.message='已返还未支出的预留款';return ok();
 }
 function budget(p,to,amount,actor){
  if(!plans[p]||!plans[p].keys.includes(to)||actor!==house(p,'州牧').actor||!Number.isSafeInteger(amount)||amount<=0)return fail('仅州牧可向所属郡拨付');
  return transfer(p,to,amount,'money','州牧预算下拨')?ok():fail('州库可用钱不足');
 }
 function setArmy(a,mode,actor){
  if(!['郡','州'].includes(scope(a))||![0,1,2].includes(mode)||actor!==house(a,scope(a)==='州'?'护州中郎将':'都尉').actor)return fail('军务命令无权');
  books[a].army=mode;return ok();
 }
 function audit(p,target,actor){
  if(!plans[p]||actor!==house(p,'刺史').actor||!(target===''||target==='州府'||plans[p].keys.includes(target)))return fail('刺史监察范围无效');
  plans[p].audit=target;return ok();
 }
 function capacity(a){
  if(a===EMPIRE)return 200000+round(value(a,'imperial_granary')*10000);
  if(scope(a)==='州')return round(seats.provinces[a].population*.02)+round(value(a,'province_granary')*10000);
  return round(+counties[a].population*.12)+round(value(a,'county_granary')*10000);
 }
 function grainLimit(a){
  const base=a===EMPIRE?round([0,50000,100000,200000][level(a,'imperial_granary')]*getBuilding(a,'imperial_granary').operating)+round(value(a,'imperial_transport')*10000):
   scope(a)==='州'?round([0,10000,20000,40000][level(a,'province_granary')]*getBuilding(a,'province_granary').operating):0;
  const used=requests.filter(r=>r.kind==='grain'&&r.area===a&&r.year===year&&r.status==='已完成').reduce((n,r)=>n+r.data.amount,0);
  return Math.max(0,base-used);
 }
 const maintenance=a=>Object.entries(buildings[a]).reduce((n,[id,b])=>n+buildingUpkeep(BUILDING_BY[id],b.level),0);
 function forecast(k){
  const p=prov(k),plan=plans[p],b=books[k],r=counties[k],s=seats.staff[k],g=seats.provinces[p],chief=seats.commanderies[k];
  const pop=+r.population,{troops,horses}=s.都尉,levy=[.78,1,1.26][b.tax],drill=[.7,1,1.45][b.army];
  const inspector=officers[g.刺史.actor].dims.洞察,risk=clamp(round(34-(chief.admin+s.郡丞.admin+g.州别驾.admin)/9+b.tax*3),4,32);
  const relief=plan.audit===k?Math.min(risk,round(inspector/6)):0;
  const collected=levy*(1-(risk-relief)/100)*(.68+b.support/200);
  const harvest=[1,2,3].reduce((n,i)=>n+(['稻','麦','粟','黍','豆'].includes(r['product'+i])?+r['annual'+i]:0),0);
  const base=round(pop*.143*collected*(.83+s.郡丞.admin/380));
  const factor=officerFactor(k), ag=clamp((value(k,'county_farm')+value(k,'county_water'))*factor,0,30)/100;
  const open=geo.hasTrade(k), road=getBuilding(k,'county_road');
  const roadBenefit=road.level&&road.edges?.some(geo.edgeOpen)?[0,3,5,8][road.level]*road.operating:0;
  const trade=open?clamp((value(k,'county_market')+roadBenefit)*factor+(marketTargets(p).includes(k)?value(p,'province_market')*officerFactor(p):0),0,35)/100:0;
  const industry=clamp(value(k,'county_workshop')*factor,0,45)/100;
  const buildingRevenue=round(base*Math.min(.30,.55*ag+.30*trade+.15*industry)),gross=base+buildingRevenue;
  const affected=closedFerries(k),tradeLoss=round(gross*Math.min(.3,affected.length*.15)),revenue=gross-tradeLoss;
  const baseFood=round((pop*.045+harvest*.19)*collected*(.87+g.州别驾.admin/450));
  const food=round(baseFood*(1+ag)),farm=b.army===0?troops*8:0;
  const civil=round(pop*(.082-g.州牧.admin/4000)),pay=round((troops*22+horses*12)*drill),supply=round((troops*16+horses*24)*drill),maint=maintenance(k);
  const expense=civil+pay+maint,use=supply+round(pop*.025),cash=revenue-expense,grain=food+farm-use;
  const unpaid=b.money+cash<0,hungry=b.grain+grain<0;
  const capacityTrain=Math.min(troops,round(troops*.6)),train=b.army===2?value(k,'county_drill')*militaryFactor(k)*capacityTrain/Math.max(1,troops):0;
  const support=clamp(b.support+[8,1,-10][b.tax]+Math.floor((chief.admin-60)/12)-(hungry?15:0)-(unpaid?6:0),10,100);
  const readiness=clamp(b.readiness+[-10,0,10][b.army]+round((officers[s.都尉.actor].dims.意志+g.护州中郎将.admin-140)/22)+round(Math.min(10,train))-(hungry?18:0)-(unpaid?18:0),10,100);
  return {key:k,pop,troops,horses,treasury:b.money,store:b.grain,revenue,baseRevenue:base,buildingRevenue,food,baseFood,farm,expense,use,cash,grain,civil,pay,supply,maintenance:maint,tradeLoss,affected,risk,relief,support,readiness,unpaid,hungry,savings:0,provincePay:0,provinceGrain:0};
 }
 function provinceForecast(p){
  const b=books[p],army=seats.provinces[p].护州中郎将,ins=officers[seats.provinces[p].刺史.actor].dims.洞察,mode=b.army;
  const audit=plans[p].audit==='州府',cost=round((army.troops*18+army.horses*4)*[.7,1,1.45][mode]),savings=audit?round(cost*ins/700):0;
  const use=round((army.troops*15+army.horses*20)*[.7,1,1.45][mode]*(audit?1-ins/700:1)),maint=maintenance(p);
  const f=getBuilding(p,'province_farm'),farm=mode===0?Math.min(army.troops,round(value(p,'province_farm')))*[0,9,10,11][f.level]:0;
  const train=mode===2?[0,3,5,7][level(p,'province_camp')]*getBuilding(p,'province_camp').operating*militaryFactor(p)*Math.min(army.troops,round(army.troops*.6+value(p,'province_camp')))/Math.max(1,army.troops):0;
  return {troops:army.troops,horses:army.horses,expense:cost-savings+maint,savings,use,maintenance:maint,farm,readiness:clamp(b.readiness+[-10,0,10][mode]+round(Math.min(10,train)),10,100)};
 }
 function total(p){
  const rows=plans[p].keys.map(forecast),r={rows};
  for(const col of ['pop','troops','horses','revenue','expense','food','farm','use','cash','grain','tradeLoss','buildingRevenue','treasury','store','maintenance'])r[col]=rows.reduce((n,x)=>n+x[col],0);
  const pf=provinceForecast(p);r.troops+=pf.troops;r.horses+=pf.horses;r.expense+=pf.expense;r.use+=pf.use;r.farm+=pf.farm;r.cash-=pf.expense;r.grain+=pf.farm-pf.use;r.treasury+=books[p].money;r.store+=books[p].grain;r.own=pf;r.savings=pf.savings;
  r.maintenance+=pf.maintenance;return r;
 }
 function upkeep(a,amount,actual){
  const ratio=amount?clamp(actual/amount,0,1):1;
  for(const b of Object.values(buildings[a])){b.operating=ratio;if(ratio<.5){b.missed=(b.missed||0)+1;b.condition=clamp(b.condition-30,0,100);if(b.missed>=2)b.condition=0;}
   else if(ratio===1){b.missed=0;b.condition=Math.min(100,b.condition+40);}}
 }
 function settle(){
  const initialMoney=balanceTotal('money'),initialGrain=balanceTotal('grain');
  let income=0,production=0,paid=0,consumed=0,spoiled=0,constructed=0;
  const forecasts=Object.fromEntries(areaKeys.map(k=>[k,forecast(k)])),pf=Object.fromEntries(provinceNames.map(p=>[p,provinceForecast(p)]));
  const pay=(a,amount,resource,detail)=>{const n=Math.min(books[a][resource],Math.max(0,round(amount)));books[a][resource]-=n;if(resource==='money')paid+=n;else consumed+=n;if(n)log('支出',a,'消耗',n,resource,detail);return n;};
  for(const k of areaKeys){
   const r=forecasts[k],b=books[k];b.money+=r.revenue;income+=r.revenue;b.grain+=r.food+r.farm;production+=r.food+r.farm;
   const essentials=r.expense-r.maintenance,actual=pay(k,essentials,'money','郡民政及军饷'),gr=pay(k,r.use,'grain','郡民用及军粮');
   const m=pay(k,r.maintenance,'money','营造维护');upkeep(k,r.maintenance,m);
   b.support=clamp(r.support-(actual<essentials&&!r.unpaid?6:0)-(gr<r.use&&!r.hungry?15:0),10,100);b.readiness=clamp(r.readiness-(actual<essentials&&!r.unpaid?18:0)-(gr<r.use&&!r.hungry?18:0),10,100);
  }
  for(const p of provinceNames){
   const r=pf[p],b=books[p];b.grain+=r.farm;production+=r.farm;
   const baseCash=Math.max(0,r.expense-b.money),baseGrain=Math.max(0,r.use-b.grain);
   let wantCash=baseCash,wantGrain=baseGrain;
   for(const k of plans[p].keys){
    const f=forecasts[k],bk=books[k];
    // County contributes only actual current-year positive surplus, never principal as a compulsory levy.
    const remit=Math.min(wantCash,Math.max(0,f.cash),bk.money);transfer(k,p,remit,'money','州军必要经费');wantCash-=remit;
    const grainRemit=Math.min(wantGrain,Math.max(0,f.grain),bk.grain);transfer(k,p,grainRemit,'grain','州军必要军粮');wantGrain-=grainRemit;
    const surplus=Math.min(Math.max(0,f.cash-remit),bk.money),grainSurplus=Math.min(Math.max(0,f.grain-grainRemit),bk.grain);
    const toState=Math.floor(surplus*.25),toEmpire=Math.floor(surplus*.15);
    transfer(k,p,toState,'money','年盈余分成');transfer(k,EMPIRE,toEmpire,'money','年盈余分成');
    transfer(k,p,Math.floor(grainSurplus*.25),'grain','粮盈余分成');transfer(k,EMPIRE,Math.floor(grainSurplus*.15),'grain','粮盈余分成');
   }
   const actual=pay(p,r.expense-r.maintenance,'money','州军军饷'),gr=pay(p,r.use,'grain','州军军粮'),m=pay(p,r.maintenance,'money','营造维护');
   upkeep(p,r.maintenance,m);b.readiness=clamp(r.readiness-(actual<r.expense-r.maintenance?18:0)-(gr<r.use?18:0),10,100);
   plans[p].report='州军 '+(actual<r.expense-r.maintenance||gr<r.use?'钱粮不足，战备下降':'钱粮已核算')+'；辖郡同步结算';
  }
  const m=maintenance(EMPIRE);upkeep(EMPIRE,m,pay(EMPIRE,m,'money','中央营造维护'));
  for(const a of areas){let b=books[a],loss=0;
   if(scope(a)==='郡')loss=round(b.grain*Math.max(0,.03-[0,.01,.02,.03][level(a,'county_granary')]*getBuilding(a,'county_granary').operating));
   loss=Math.min(b.grain,loss);b.grain-=loss;spoiled+=loss;
   const overflow=Math.max(0,b.grain-capacity(a));b.grain-=overflow;spoiled+=overflow;if(loss+overflow)log('存粮损耗',a,'损耗',loss+overflow,'grain');
  }
  function completeOrder(o){
   const r=requests.find(x=>x.id===o.id);
   const prev=getBuilding(o.area,o.building);
   buildings[o.area][o.building]={level:o.target,condition:100,operating:1,missed:0,edges:o.edges.length?o.edges:prev.edges||[]};
   o.status='已完成';r.status='已完成';r.message='竣工，次年投运';
  }
  for(const o of orders.filter(o=>o.status==='施工中')){
   const amt=o.progress+1===o.years?o.remaining:Math.floor(o.cost/o.years);
   o.remaining-=amt;constructed+=amt;o.progress++;log('施工支付','工程'+o.id,'营造',amt,'money',BUILDING_BY[o.building].name);
   if(o.progress===o.years)completeOrder(o);
  }
  for(const p of provinceNames){const move=movements[p];if(move.pending){
   const r=requests.find(x=>x.id===move.pending.id),route=geo.route(move.location,move.pending.to),army=seats.provinces[p].护州中郎将;
   const cost=route.length?round(army.troops*2+geo.routeCost(route)*10):0,grain=army.troops*2;
   if(route.length&&books[p].money>=cost&&books[p].grain>=grain){pay(p,cost,'money','调兵运输');pay(p,grain,'grain','调兵军粮');move.location=move.pending.to;move.pending=null;r.status='已完成';r.message='部队抵达指定郡';}
   else r.message='道路阻断或州库钱粮不足，调令待执行';
  }}
  for(const r of requests.filter(x=>x.kind==='tax'&&x.status==='待生效')){books[r.area].tax=r.data.value;r.status='已完成';r.message='新年度生效';}
  lastSettlement={year,income,production,paid,consumed,spoiled,constructed,moneyResidual:balanceTotal('money')-(initialMoney+income-paid-constructed),grainResidual:balanceTotal('grain')-(initialGrain+production-consumed-spoiled)};
  if(lastSettlement.moneyResidual||lastSettlement.grainResidual)throw Error('年度资金/粮食不守恒');
  rebuildRoadEffects();year++;for(const p of provinceNames){plans[p].year=year;plans[p].audit='';}return lastSettlement;
 }
 function saveState(){
  return copy({version:2,year,seq,books,plans,buildings,requests,orders,journal,movements,people:Object.values(officers),seats,lastSettlement});
 }
 function loadState(s){
  if(!s||s.version!==2||!Number.isInteger(s.year)||s.year<1||!areas.every(a=>s.books[a]&&Number.isSafeInteger(s.books[a].money)&&s.books[a].money>=0&&Number.isSafeInteger(s.books[a].grain)&&s.books[a].grain>=0&&s.buildings[a]))return false;
  if(!Array.isArray(s.people)||s.people.length!==Object.keys(officers).length||!Array.isArray(s.orders)||!Array.isArray(s.requests)||s.orders.some(o=>!books[o.area]||!BUILDING_BY[o.building]||!Number.isSafeInteger(o.remaining)||o.remaining<0)||s.people.some(p=>!officers[p.id]))return false;
  year=s.year;seq=s.seq;lastSettlement=s.lastSettlement;
  for(const a of areas){Object.assign(books[a],s.books[a]);buildings[a]=copy(s.buildings[a]);}
  for(const p of provinceNames){Object.assign(plans[p],s.plans[p]);movements[p]=copy(s.movements[p]);}
  requests.splice(0,requests.length,...s.requests);orders.splice(0,orders.length,...s.orders);journal.splice(0,journal.length,...s.journal);
  for(const p of s.people){for(const key of ['troops','horses'])delete officers[p.id][key];Object.assign(officers[p.id],p);}
  for(const k of Object.keys(seats))delete seats[k];Object.assign(seats,copy(s.seats));rebuildRoadEffects();return true;
 }
 return {books,plans,buildings,requests,orders,journal,movements,scope,prov,quote,getBuilding,value,eligible,actorFor,proposalActor,request,review,retry,cancel,budget,setArmy,audit,forecast,total,provinceForecast,settle,capacity,grainLimit,reserved,slots,maintenance,balanceTotal,roadDiscount,saveState,loadState,marketTargets,
  setGeography:g=>{geo={...geo,...g}},get year(){return year},get lastSettlement(){return lastSettlement}};
}
if(typeof module!=='undefined')module.exports={makeTreasury};
