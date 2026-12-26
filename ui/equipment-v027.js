/* V0.27 abstract game equipment economy. No real-world fabrication instructions:
 * workshop choices are symbolic product categories, game money, time and modifiers.
 * One authoritative equipment state; character bonus fields are derived and rehydrated.
 */
(function(root){
'use strict';
const qualities=Object.freeze([
 {id:'common',name:'粗制',multiplier:1,style:'common'},
 {id:'fine',name:'良制',multiplier:1.25,style:'fine'},
 {id:'rare',name:'精作',multiplier:1.6,style:'rare'},
 {id:'legend',name:'传世',multiplier:2,style:'legend'}
].map(Object.freeze));
const investments=Object.freeze([
 {id:'frugal',name:'节用',multiplier:1,qualityBoost:0,extraTime:0},
 {id:'standard',name:'精制',multiplier:1.5,qualityBoost:1,extraTime:1},
 {id:'lavish',name:'重金',multiplier:2.4,qualityBoost:2,extraTime:2}
].map(Object.freeze));
const slots=Object.freeze([['weapon','武具'],['armor','护具'],['mount','坐骑'],['accessory','随身']].map(([key,label])=>Object.freeze({key,label})));
const Q=Object.fromEntries(qualities.map(q=>[q.id,q])),I=Object.fromEntries(investments.map(q=>[q.id,q]));
const workshopIds=Object.freeze({帝国:'imperial_workshop',州:'province_workshop',郡:'county_workshop'});
const catalog=Object.freeze(Object.fromEntries([
 ['army_blades','长兵','army','weapon','spear',1,8,8,null,'队列兵械的抽象库存；同一兵员只占一份武具名额。'],
 ['army_bows','弓弩','army','weapon','bow',3,12,10,null,'远射军械的抽象库存，与长兵共用兵员武具名额。'],
 ['army_armor','甲胄','army','armor','armor',2,14,7,null,'守备护具库存；按实际配发比例改善军队抽象战力。'],
 ['army_harness','马具','army','mount','harness',4,10,6,null,'军中骑装库存；只按已有军马数量配给，不增加马匹。'],
 ['army_elite','精列兵械','army','weapon','spear',6,18,12,null,'高阶工坊军械库存，与普通长兵和弓弩共用配发名额。'],
 ['army_fine_armor','精良军甲','army','armor','armor',7,25,10,null,'高阶工坊护具库存；只按实发数量计收益。'],
 ['army_fine_harness','仪骑精装','army','mount','harness',8,22,9,null,'高阶骑装库存；不产生额外军马。'],
 ['army_shields','盾卫军具','army','armor','armor',2,12,7,null,'盾卫编制的虚构游戏库存名额，与甲胄同占护具槽。'],
 ['army_crossbows','弩士军具','army','weapon','bow',4,15,10,null,'弩士编制的虚构游戏库存名额，与长兵共用武具槽。'],
 ['army_chariots','车士军具','army','mount','harness',5,18,9,null,'车士编制的虚构游戏库存名额，与骑装共用既有军马名额。'],
 ['army_imperial','羽卫精装','army','weapon','spear',8,28,13,null,'虎贲、羽林精锐编制的高阶虚构游戏库存名额。'],
 ['p_sword','佩剑','personal','weapon','sword',1,300,0,{military:3,diplomacy:1},'佩剑，个人随身宝具；不自动增加兵员。'],
 ['p_spear','长枪','personal','weapon','spear',2,420,0,{military:4},'武职随身兵器的架空抽象。'],
 ['p_bow','雕弓','personal','weapon','bow',3,460,0,{military:4},'名匠雕弓，按游戏属性增益佩戴者。'],
 ['p_armor','护甲','personal','armor','armor',2,600,0,{military:3,integrity:1},'个人护具；佩戴者更加严整。'],
 ['p_mount','骏乘','personal','mount','horse',4,800,0,{military:2,diplomacy:2},'个人坐骑的象征性名物；不作军马库存。'],
 ['p_book','兵策','personal','accessory','book',3,350,0,{military:2,administration:2},'随身兵略书卷，以游戏智谋和政务属性体现。'],
 ['p_seal','印绶','personal','accessory','seal',5,520,0,{administration:3,diplomacy:2},'礼仪佩印，不授予真实职务权限或爵位。'],
 ['p_jade','佩玉','personal','accessory','jade',2,380,0,{diplomacy:3,integrity:1},'随身佩玉，象征礼仪修身；效果为架空游戏数值。'],
 ['p_ceremonial_sword','龙纹佩剑','personal','weapon','sword',6,900,0,{military:5,diplomacy:2},'高阶仪武名物，个人属性为架空设计。'],
 ['p_mingguang','明光铠','personal','armor','armor',7,1200,0,{military:5,integrity:2},'取历史甲胄名称意象的高阶游戏藏品。'],
 ['p_fine_mount','金鞍骏乘','personal','mount','horse',8,1500,0,{military:4,diplomacy:3},'高阶个人名物；不添加军马库存。'],
 ['p_scroll','经国秘卷','personal','accessory','book',9,1600,0,{administration:4,military:3},'高阶架空经世书卷。'],
 ['p_ritual_jade','苍璧重宝','personal','accessory','jade',12,2400,0,{diplomacy:5,administration:3,integrity:2},'中央最高级工坊的架空礼仪重宝，不授予任何政务权限。']
].map(([id,name,purpose,key,icon,level,base,bonus,modifiers,description])=>[id,Object.freeze({id,name,purpose,slot:purpose==='personal'?key:null,group:purpose==='army'?key:null,icon,level,base,bonus,modifiers:Object.freeze(modifiers||{}),description})])));
const HIST= [
 ['P0001','刘秀','中兴佩玉','p_jade','rare','游戏拟制','以光武中兴与礼制意象拟制，非实物考证。','https://zh.wikisource.org/wiki/後漢書'],
 ['P0005','张良','太公兵法','p_book','legend','史籍叙事','《史记·留侯世家》圯上受书叙事；本局为个人书卷抽象。','https://zh.wikisource.org/wiki/史記/卷055'],
 ['P0153','孙权','江东佩剑','p_sword','rare','游戏拟制','江东人物风貌拟制，不宣称实物传世。','https://zh.wikisource.org/wiki/三國志'],
 ['P0167','刘备','双股剑','p_sword','legend','演义','《三国演义》第一回所述随身兵器。','https://zh.wikisource.org/wiki/三國演義/第001回'],
 ['P0167','刘备','的卢','p_mount','legend','演义及史料意象','《三国演义》跃马檀溪故事；本局坐骑归属为架空设定。','https://zh.wikisource.org/wiki/三國演義'],
 ['P0228','曹操','倚天剑','p_sword','legend','演义','《三国演义》第四十一回提及；非实物史考。','https://zh.wikisource.org/wiki/三國演義/第041回'],
 ['P0262','许褚','虎痴护甲','p_armor','rare','游戏拟制','以虎痴绰号和武将风貌拟制。','https://zh.wikisource.org/wiki/三國志'],
 ['P0266','张郃','巧变甲','p_armor','rare','游戏拟制','以《三国志》人物军略为灵感，不指特定遗物。','https://zh.wikisource.org/wiki/三國志'],
 ['P0269','吕布','方天画戟','p_spear','legend','演义','《三国志通俗演义》吕布兵器意象。','https://zh.wikisource.org/wiki/嘉靖本三國志通俗演義/第006回'],
 ['P0269','吕布','赤兔','p_mount','legend','史籍记名','《三国志·吕布传》记载其良马赤兔；本局唯一，不重复发予其他人物。','https://zh.wikisource.org/wiki/三國志'],
 ['P0271','黄忠','老将雕弓','p_bow','legend','演义意象','演义中黄忠善射的形象，名称为本局拟制。','https://zh.wikisource.org/wiki/三國演義'],
 ['P0273','赵云','青釭剑','p_sword','legend','演义','《三国演义》第四十一回的剑之故事；本局不同时另发曹操同名剑。','https://zh.wikisource.org/wiki/三國演義/第041回'],
 ['P0365','马超','西凉骑枪','p_spear','rare','游戏拟制','西凉骑将形象拟制，非史书记载的专名。','https://zh.wikisource.org/wiki/三國志'],
 ['P0392','陆逊','夷陵兵策','p_book','rare','游戏拟制','参考人物军政经历拟制的随身兵略。','https://zh.wikisource.org/wiki/三國志'],
 ['P0499','祝融','祝融飞刀','p_sword','rare','演义','《三国演义》祝融夫人形象；此为架空游戏随身名物。','https://zh.wikisource.org/wiki/三國演義'],
 ['P0509','张飞','丈八蛇矛','p_spear','legend','演义','《三国演义》第一回兵器故事；非现代器物考证。','https://zh.wikisource.org/wiki/三國演義/第001回'],
 ['P0517','霍去病','骠骑金甲','p_armor','rare','游戏拟制','以骠骑将军身份拟制，不声称实际金甲。','https://zh.wikisource.org/wiki/史記/卷111'],
 ['P0523','杨业','杨门长枪','p_spear','rare','民间演义','根据杨家将文化意象拟制，非历史实物。','https://zh.wikisource.org/wiki/宋史'],
 ['P0525','甘宁','锦帆佩铃','p_jade','rare','史料意象','据人物锦帆及铃饰传统形象拟制，非传世实物。','https://zh.wikisource.org/wiki/三國志'],
 ['P0526','戚继光','纪效新书','p_book','legend','史实著作','戚继光所著兵书；本局为个人书卷属性抽象。','https://zh.wikisource.org/wiki/紀效新書'],
 ['P0531','徐晃','公明大斧','p_spear','rare','演义意象','取三国演义武将形象，专名为架空设计。','https://zh.wikisource.org/wiki/三國演義'],
 ['P0532','关羽','青龙偃月刀','p_spear','legend','演义','《三国演义》第一回所载；并非《三国志》记载的具体兵器。','https://zh.wikisource.org/wiki/三國演義/第001回'],
 ['P0533','韩世忠','中兴战袍','p_armor','rare','游戏拟制','南宋中兴武将风貌拟制。','https://zh.wikisource.org/wiki/宋史'],
 ['P0534','周瑜','周郎古琴','p_jade','rare','史料意象','《三国志》载周瑜精于音乐；古琴名物为本局拟制。','https://zh.wikisource.org/wiki/三國志'],
 ['P0535','韩信','淮阴兵策','p_book','legend','游戏拟制','据淮阴侯统军经历拟制，不声称韩信遗书实存。','https://zh.wikisource.org/wiki/史記/卷092'],
 ['P0540','岳飞','沥泉枪','p_spear','legend','民间演义','《说岳全传》沥泉枪故事；不是正史兵器专名。','https://zh.wikisource.org/wiki/說岳全傳']
].map(([owner,person,name,templateId,quality,basis,note,reference])=>Object.freeze({id:'hist:'+owner+':'+catalog[templateId].slot,owner,person,name,templateId,quality,basis,note,reference}));
const historyBy=Object.fromEntries(HIST.map(h=>[h.id,h]));
const copy=x=>JSON.parse(JSON.stringify(x)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),int=n=>Number.isSafeInteger(n)&&n>=0;
const round2=n=>Math.round(n*100)/100;
function modsFor(templateId,quality){const t=catalog[templateId],q=Q[quality];return !t||!q?{}:Object.fromEntries(Object.entries(t.modifiers).map(([k,n])=>[k,Math.round(n*q.multiplier)]));}
function modifiers(p){const m=p?.equipmentModifiers||{};return Object.fromEntries(['military','administration','diplomacy','integrity'].map(k=>[k,int(m[k])?Math.min(100,m[k]):0]));}
function hash(key){let h=2166136261;for(const c of key){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;return (h>>>0)/4294967296;}
function odds(level,invest,operating=1){
 const l=clamp(Math.floor(level*clamp(operating,0,1)),1,12),n=I[invest]?.qualityBoost??0;
 const fine=Math.min(55,22+2*l+5*n),rare=Math.min(32,Math.max(0,(l-2)*2+4*n)),legend=l>=6?Math.min(12,(l-5)+2*n):0;
 const rates=[100-fine-rare-legend,fine,rare,legend];return qualities.map((q,i)=>({quality:q.id,name:q.name,chance:rates[i]}));
}
const key=(template,quality)=>template+'|'+quality;
const split=k=>k.split('|');
function unitCap(u,group){return group==='mount'?u?.horses||0:u?.troops||0;}
function moneyFor(t,n,investment){return Math.ceil(t.base*n*I[investment].multiplier);}
function makeEquipmentV027(ctx){
 let state=null;
 const fail=message=>({ok:false,message}),ok=extra=>({ok:true,...extra});
 const player=()=>ctx.player?.()||null;
 const actorOf=actor=>actor||player();
 const validActor=(actor,internal=false)=>!!ctx.officers[actor]&&(internal?actor!==player():!player()||actor===player());
 const areas=new Set(ctx.areas);
 function empty(){return {version:1,seq:0,stock:{},army:{},items:{},equipped:{},orders:[],losses:{}};}
 function bag(a,create=false){return state.stock[a]||(create?(state.stock[a]={}):{});}
 function arms(u,create=false){return state.army[u]||(create?(state.army[u]={}):{});}
 function equipOf(id,create=false){return state.equipped[id]||(create?(state.equipped[id]={}):{});}
 function displayItem(i){
  if(!i)return null;const t=catalog[i.templateId],h=historyBy[i.id];
  return {id:i.id,templateId:i.templateId,name:h?.name||t.name,slot:t.slot,quality:i.quality,qualityName:Q[i.quality].name,icon:t.icon,
   modifiers:modsFor(i.templateId,i.quality),owner:i.owner,source:h?'历史开局':'工坊打造',basis:h?.basis||'游戏营造',reference:h?.reference||'',description:h?.note||t.description};
 }
 function sync(id){const p=ctx.officers[id];if(!p)return;const m={military:0,administration:0,diplomacy:0,integrity:0};for(const itemId of Object.values(equipOf(id))){const i=state.items[itemId];if(i?.owner===id)for(const [k,n] of Object.entries(modsFor(i.templateId,i.quality)))m[k]+=n;}p.equipmentModifiers=m;}
 function syncAll(){for(const id of Object.keys(ctx.officers))sync(id);}
 function reset(){
  state=empty();for(const h of HIST){if(ctx.officers[h.owner]?.name!==h.person)continue;
   state.items[h.id]={id:h.id,templateId:h.templateId,quality:h.quality,owner:h.owner};equipOf(h.owner,true)[catalog[h.templateId].slot]=h.id;
  }syncAll();
 }
 function workshop(a){
  const scope=ctx.scope(a),id=workshopIds[scope],b=id&&ctx.getBuilding(a,id),level=b?.level||0,operating=b&&b.condition>=40?clamp(b.operating||0,0,1):0;
  const per=scope==='帝国'?200:scope==='州'?150:100,capacity=Math.min(1000,Math.floor(level*operating*per)),n=capacity>0?Math.max(1,Math.floor((1+Math.floor((level-1)/2))*operating)):0;
  return {id,name:(typeof BUILDING_BY!=='undefined'?BUILDING_BY[id]?.name:root.BUILDING_BY?.[id]?.name)||(scope==='帝国'?'军器监':scope==='州'?'州兵作坊':'郡百工坊'),level,operating,slots:n,occupied:state.orders.filter(j=>j.area===a&&j.status==='打造中').length,capacity};
 }
 function row(k,n){const [templateId,quality]=split(k),t=catalog[templateId];return {templateId,name:t.name,quality,qualityName:Q[quality].name,quantity:n,icon:t.icon,group:t.group,bonus:t.bonus,description:t.description};}
 function rows(b){return Object.entries(b).filter(([,n])=>n>0).sort(([a],[b])=>a.localeCompare(b)).map(([k,n])=>row(k,n));}
 function unitBonus(unitId,u=ctx.units()[unitId]){
  const coverage={weapon:0,armor:0,mount:0},list=rows(arms(unitId));let score=0;
  for(const r of list){const cap=unitCap(u,r.group);if(cap>0)coverage[r.group]+=100*r.quantity/cap;score+=r.quantity/Math.max(1,u?.troops||0)*r.bonus*Q[r.quality].multiplier;}
  for(const k of Object.keys(coverage))coverage[k]=round2(clamp(coverage[k],0,100));
  return {combatBonus:round2(clamp(score,0,50)),coverage,equipment:list};
 }
 function profile(id){
  if(!ctx.officers[id]||!ctx.canSeePerson(id))return null;
  const own=!player()||id===player(),equipped=equipOf(id);
  return {id,slots:slots.map(s=>({...s,item:displayItem(state.items[equipped[s.key]])})),
   inventory:own?Object.values(state.items).filter(i=>i.owner===id).map(i=>({...displayItem(i),equipped:equipped[catalog[i.templateId].slot]===i.id})):[],
   orders:own?copy(state.orders.filter(o=>o.purpose==='personal'&&o.actor===id)):[],modifiers:modifiers(ctx.officers[id]),canManage:own,craftArea:own?ctx.craftArea(id):null};
 }
 function arsenal(a){
  if(!areas.has(a)||!ctx.canReadWorkshop(a))return null;
  const militaryRead=ctx.canReadArsenal(a);
  return {area:a,workshop:workshop(a),stock:militaryRead?rows(bag(a)):[],orders:militaryRead?copy(state.orders.filter(j=>j.area===a&&j.purpose==='army')):[],
   units:(militaryRead?ctx.armoryUnits(a):[]).map(id=>{const u=ctx.units()[id],e=unitBonus(id,u);return {id,name:u.name,troops:u.troops,horses:u.horses,equipment:e.equipment,equipmentBonus:e.combatBonus,coverage:e.coverage};}),canManage:!!player()&&ctx.canPublic(a,player(),false)};
 }
 function quote(a,templateId,options={},internal=false){
  const t=catalog[templateId],actor=actorOf(options.actor),investment=options.investment||'frugal',quantity=options.quantity??1,purpose=options.purpose||t?.purpose;
  if(!t||!areas.has(a)||t.purpose!==purpose||!I[investment]||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000||purpose==='personal'&&quantity!==1)return fail('打造参数无效');
  const w=workshop(a),cost=moneyFor(t,quantity,investment),quarters=purpose==='personal'?1+I[investment].extraTime:Math.max(1,Math.ceil(quantity/Math.max(1,w.capacity/2)))+I[investment].extraTime;
  const info={cost,quantity,investment,purpose,quarters,requiredLevel:t.level,workshopLevel:w.level,odds:odds(w.level,investment,w.operating),capacity:w.capacity};
  const no=message=>({...info,ok:false,message});
  if(!validActor(actor,internal))return no('仅本人可办理装备事宜');
  if(purpose==='army'?!ctx.canPublic(a,actor,internal):ctx.craftArea(actor)!==a)return no(purpose==='army'?'非本级法定军务主官':'只能在本人所属辖区工坊打造');
  if(w.level<t.level)return no('工坊尚未达到所需等级');
  if(!w.operating||w.slots===0)return no('工坊未建成或已停运');
  if(w.occupied>=w.slots)return no('在造订单已占满当前工坊');
  if(purpose==='army'&&quantity>w.capacity)return no('批量超过本级工坊当前产能');
  if((purpose==='army'?ctx.publicAvailable(a):ctx.privateAvailable(actor))<cost)return no(purpose==='army'?'本级库银不足或需保留必需储备':'个人金库不足');
  return {...info,ok:true,message:''};
 }
 function order(a,templateId,options={},explicitActor,internal=false){
  const actor=actorOf(explicitActor||options.actor);
  const q=quote(a,templateId,{...options,actor},internal);if(!q.ok)return q;
  const id='EQ'+(state.seq+1),t=catalog[templateId],at=ctx.tick();
  if(!(q.purpose==='army'?ctx.debitPublic(a,q.cost,t.name,id):ctx.debitPrivate(actor,a,q.cost,t.name,id)))return fail('实际资金校验未通过，未下单');
  state.seq++;state.orders.push({id,area:a,templateId,name:t.name,icon:t.icon,purpose:q.purpose,actor,source:internal?'官员自主':'玩家',quantity:q.quantity,investment:q.investment,cost:q.cost,startedTick:at,dueTick:at+q.quarters,remainingQuarters:q.quarters,status:'打造中',workshopLevel:q.workshopLevel,workshopOperating:workshop(a).operating,odds:copy(q.odds),result:[]});
  return ok({id,message:'已实付打造费用，工坊将在 '+q.quarters+' 季后交付'});
 }
 function qualityPick(job,index){let x=hash(job.id+'|'+job.startedTick+'|'+job.actor+'|'+job.templateId+'|'+index)*100;for(const q of job.odds){x-=q.chance;if(x<0)return q.quality;}return job.odds.at(-1).quality;}
 function advance(){
  const tick=ctx.tick();
  for(const job of state.orders.filter(j=>j.status==='打造中')){
   job.remainingQuarters=Math.max(0,job.dueTick-tick);if(tick<job.dueTick)continue;
   const t=catalog[job.templateId],w=workshop(job.area);
   if(!w.operating||w.level<t.level||job.purpose==='personal'&&ctx.realm(ctx.craftArea(job.actor))!==ctx.realm(job.area)){
    job.dueTick=tick+1;job.remainingQuarters=1;job.message='工坊停运或买主不在本政权，交付顺延';continue;
   }
   const counts={};for(let n=0;n<job.quantity;n++){const quality=qualityPick(job,n);counts[quality]=(counts[quality]||0)+1;}
   if(job.purpose==='army'){
    const inventory=bag(job.area,true);for(const [quality,n] of Object.entries(counts)){const k=key(job.templateId,quality);inventory[k]=(inventory[k]||0)+n;}
    job.result=Object.entries(counts).map(([quality,quantity])=>({quality,name:Q[quality].name,quantity}));
   }else{
    const quality=Object.keys(counts)[0],id='item:'+job.id;
    if(state.items[id])throw Error('重复打造物品');
    state.items[id]={id,templateId:job.templateId,quality,owner:job.actor};
    job.result=[{quality,name:Q[quality].name,quantity:1,itemId:id}];
   }
   job.status='已交付';job.completedTick=tick;job.remainingQuarters=0;job.message='打造交付完毕';
  }
 }
 function transferArmy(a,unit,templateId,quality,quantity,action,actor,internal=false){
  actor=actorOf(actor);const t=catalog[templateId],u=ctx.units()[unit];
  if(!validActor(actor,internal)||!ctx.canPublic(a,actor,internal))return fail('非本级军务主官');
  if(!areas.has(a)||!u||!ctx.armoryUnits(a).includes(unit)||!t||t.purpose!=='army'||!Q[quality]||!int(quantity)||quantity<1||!['issue','return'].includes(action))return fail('配发参数、部队所属或辖区不符');
  if(u.mutiny)return fail('哗变军队不能配发或收回新装备');
  const k=key(templateId,quality),available=bag(a),issued=arms(unit);
  if(action==='issue'){
   const total=rows(issued).filter(r=>r.group===t.group).reduce((n,r)=>n+r.quantity,0);
   if((available[k]||0)<quantity||total+quantity>unitCap(u,t.group))return fail('武库库存不足或已达实际兵员/军马配发上限');
  }else if((issued[k]||0)<quantity)return fail('该部队实配数量不足');
  const inventory=bag(a,true),load=arms(unit,true);
  if(action==='issue'){inventory[k]-=quantity;load[k]=(load[k]||0)+quantity;}
  else{load[k]-=quantity;inventory[k]=(inventory[k]||0)+quantity;}
  if(!inventory[k])delete inventory[k];if(!load[k])delete load[k];
  if(!Object.keys(inventory).length)delete state.stock[a];if(!Object.keys(load).length)delete state.army[unit];
  return ok({message:action==='issue'?'已从本级武库配发':'已原数归还本级武库'});
 }
 // Institutional roster changes never delete issued game inventory. Gear above the
 // remaining personnel ceiling returns to its genuine paying region's armory.
 function reconcileUnit(id,troops,horses){
  const u=ctx.units()[id],a=ctx.unitOwner(id,u);if(!u||!areas.has(a)||!int(troops)||!int(horses))return false;
  const load=arms(id);if(!Object.keys(load).length)return true;const inventory=bag(a,true);
  for(const group of ['weapon','armor','mount']){
   const r=rows(load).filter(x=>x.group===group),cap=group==='mount'?horses:troops;let excess=Math.max(0,r.reduce((n,x)=>n+x.quantity,0)-cap);
   for(const x of r){if(!excess)break;const k=key(x.templateId,x.quality),n=Math.min(excess,load[k]);load[k]-=n;inventory[k]=(inventory[k]||0)+n;excess-=n;if(!load[k])delete load[k];}
  }
  if(!Object.keys(load).length)delete state.army[id];if(!Object.keys(inventory).length)delete state.stock[a];return true;
 }
 function releaseUnit(id){return reconcileUnit(id,0,0);}
 function stockRows(a){return rows(bag(a));}
 function allocateFormation(a,id,allocation){
  const u=ctx.units()[id];if(!u||ctx.unitOwner(id,u)!==a||!areas.has(a)||!Array.isArray(allocation))return false;
  const stock=bag(a),load=arms(id),next={...load},usage={weapon:0,armor:0,mount:0};
  for(const r of allocation){const t=catalog[r.templateId],k=key(r.templateId,r.quality);if(!t||t.purpose!=='army'||!Q[r.quality]||!int(r.quantity)||!r.quantity||r.quantity>(stock[k]||0)||next[k])return false;next[k]=r.quantity;}
  for(const r of rows(next))usage[r.group]+=r.quantity;
  if(Object.entries(usage).some(([g,n])=>n>unitCap(u,g)))return false;
  const inventory=bag(a,true);for(const r of allocation){const k=key(r.templateId,r.quality);inventory[k]-=r.quantity;if(!inventory[k])delete inventory[k];}
  if(Object.keys(next).length)state.army[id]=next;if(!Object.keys(inventory).length)delete state.stock[a];return true;
 }
 function applyBattleEquipment(id,remaining,troops,horses){
  const u=ctx.units()[id],a=ctx.unitOwner(id,u);if(!u||!areas.has(a)||!Array.isArray(remaining)||!int(troops)||!int(horses))return false;
  const original=arms(id),next={},groups={weapon:0,armor:0,mount:0};
  for(const r of remaining){const t=catalog[r.templateId],k=key(r.templateId,r.quality);if(!t||t.purpose!=='army'||!Q[r.quality]||!int(r.quantity)||r.quantity>(original[k]||0)||Object.hasOwn(next,k))return false;next[k]=r.quantity;groups[t.group]+=r.quantity;}
  if(groups.weapon>troops||groups.armor>troops||groups.mount>horses)return false;
  const lost=state.losses[a]??={};for(const [k,n] of Object.entries(original)){const diff=n-(next[k]||0);if(diff)lost[k]=(lost[k]||0)+diff;}
  for(const [k,n] of Object.entries(next))if(!n)delete next[k];
  if(Object.keys(next).length)state.army[id]=next;else delete state.army[id];
  if(!Object.keys(lost).length)delete state.losses[a];return true;
 }
 function equip(id,actor){actor=actorOf(actor);const item=state.items[id];if(!validActor(actor)||!item||item.owner!==actor)return fail('仅可佩戴本人所有装备');equipOf(actor,true)[catalog[item.templateId].slot]=id;sync(actor);return ok({message:'已佩戴 '+displayItem(item).name});}
 function unequip(slot,actor){actor=actorOf(actor);if(!validActor(actor)||!slots.some(s=>s.key===slot)||!equipOf(actor)[slot])return fail('本人该栏位没有可卸装备');delete equipOf(actor)[slot];if(!Object.keys(equipOf(actor)).length)delete state.equipped[actor];sync(actor);return ok({message:'已卸下并保留在个人库存'});}
 function gift(id,target,actor){actor=actorOf(actor);const item=state.items[id];if(!validActor(actor)||!item||item.owner!==actor||!ctx.officers[target]||target===actor||!ctx.canGift(actor,target))return fail('只可在合法交往范围内移交本人装备');if(equipOf(actor)[catalog[item.templateId].slot]===id)return fail('请先卸下装备，再移交');item.owner=target;sync(actor);sync(target);return ok({message:'已移交 '+displayItem(item).name});}
 function validate(s,people=ctx.officers,units=ctx.units()){
  if(!s||s.version!==1||!int(s.seq)||!s.stock||!s.army||!s.items||!s.equipped||!Array.isArray(s.orders))return false;
  const pmap=Array.isArray(people)?Object.fromEntries(people.map(p=>[p.id,p])):people,ids=new Set(),jobMap=new Map();
  const counts={},delivered={};
  function add(out,a,k,n){const compound=a+'::'+k;out[compound]=(out[compound]||0)+n;}
  function checkBag(b,area,u){if(!b||typeof b!=='object'||Array.isArray(b))return false;const groups={weapon:0,armor:0,mount:0};for(const [k,n] of Object.entries(b)){const [tid,q,...extra]=split(k),t=catalog[tid];if(extra.length||!t||t.purpose!=='army'||!Q[q]||!int(n)||n<1)return false;groups[t.group]+=n;add(counts,area,k,n);}return !u||Object.entries(groups).every(([k,n])=>n<=unitCap(u,k));}
  for(const [a,b] of Object.entries(s.stock))if(!areas.has(a)||!checkBag(b,a,null))return false;
  for(const [a,b] of Object.entries(s.losses||{}))if(!areas.has(a)||!checkBag(b,a,null))return false;
  for(const [id,b] of Object.entries(s.army)){const u=units[id];if(!u)return false;const area=ctx.unitOwner(id,u);if(!areas.has(area)||!checkBag(b,area,u))return false;}
  for(const j of s.orders){
   const t=catalog[j?.templateId];if(!j||!/^EQ[1-9]\d*$/.test(j.id)||ids.has(j.id)||Number(j.id.slice(2))>s.seq||!t||!areas.has(j.area)||!pmap[j.actor]||j.purpose!==t.purpose||!I[j.investment]||!int(j.quantity)||j.quantity<1||j.quantity>1000||j.purpose==='personal'&&j.quantity!==1||j.cost!==moneyFor(t,j.quantity,j.investment)||!int(j.startedTick)||!int(j.dueTick)||j.dueTick<=j.startedTick||!int(j.remainingQuarters)||!['打造中','已交付'].includes(j.status)||!Array.isArray(j.odds)||j.odds.length!==qualities.length||!j.odds.every((x,i)=>x?.quality===qualities[i].id&&int(x.chance)&&x.chance<=100)||j.odds.reduce((n,x)=>n+x.chance,0)!==100||!Array.isArray(j.result))return false;
   if(!int(j.workshopLevel)||j.workshopLevel<t.level||j.workshopLevel>12||!Number.isFinite(j.workshopOperating)||j.workshopOperating<=0||j.workshopOperating>1||JSON.stringify(j.odds)!==JSON.stringify(odds(j.workshopLevel,j.investment,j.workshopOperating)))return false;
   ids.add(j.id);jobMap.set(j.id,j);
   if(j.status==='打造中'){if(j.result.length)return false;}
   else{
    if(!int(j.completedTick)||j.completedTick<j.dueTick||j.result.reduce((n,r)=>n+(int(r.quantity)?r.quantity:-100000),0)!==j.quantity||new Set(j.result.map(r=>r.quality)).size!==j.result.length)return false;
    const expected={};for(let n=0;n<j.quantity;n++){const q=qualityPick(j,n);expected[q]=(expected[q]||0)+1;}
    for(const r of j.result){if(!Q[r.quality]||!int(r.quantity)||r.quantity<1||r.quantity!==expected[r.quality])return false;if(j.purpose==='army')add(delivered,j.area,key(j.templateId,r.quality),r.quantity);else if(r.itemId!=='item:'+j.id)return false;}
   }
  }
  for(const k of new Set([...Object.keys(counts),...Object.keys(delivered)]))if((counts[k]||0)!==(delivered[k]||0))return false;
  for(const [id,i] of Object.entries(s.items)){
   if(!i||id!==i.id||!pmap[i.owner]||catalog[i.templateId]?.purpose!=='personal'||!Q[i.quality])return false;
   const h=historyBy[id],j=id.startsWith('item:')?jobMap.get(id.slice(5)):null;
   if(h){if(i.templateId!==h.templateId||i.quality!==h.quality||!pmap[h.owner])return false;}
   else if(!j||j.status!=='已交付'||j.purpose!=='personal'||j.templateId!==i.templateId||j.result[0]?.quality!==i.quality)return false;
  }
  for(const j of s.orders.filter(j=>j.purpose==='personal'&&j.status==='已交付'))if(!s.items['item:'+j.id])return false;
  const privateDebits=new Set();
  for(const p of Object.values(pmap))for(const entry of p.personalCash?.entries||[])if(entry.category==='装备打造'){
   const j=jobMap.get(entry.jobId);if(!j||j.purpose!=='personal'||j.actor!==p.id||j.cost!==-entry.amount||j.area!==entry.area||j.startedTick!==4*(entry.year-1)+entry.quarter-1||privateDebits.has(j.id))return false;privateDebits.add(j.id);
  }
  for(const j of s.orders)if(j.purpose==='personal'&&!privateDebits.has(j.id))return false;
  const seen=new Set();for(const [actor,e] of Object.entries(s.equipped)){if(!pmap[actor]||!e||typeof e!=='object'||Array.isArray(e))return false;for(const [slot,id] of Object.entries(e)){const i=s.items[id];if(!i||i.owner!==actor||catalog[i.templateId].slot!==slot||seen.has(id))return false;seen.add(id);}}
  return true;
 }
 function load(s){if(s==null){reset();return true;}if(!validate(s))return false;state=copy(s);state.losses??={};syncAll();return true;}

 function autonomous(){
  if(!ctx.autonomy())return;
  const tnow=ctx.tick(),trait=globalThis.TRAITS_V018;
  for(const a of ctx.areas){
   const actor=ctx.publicActor(a);if(!actor||actor===player()||!ctx.canPublic(a,actor,true))continue;
   const workshopInfo=workshop(a);if(!workshopInfo.operating||!workshopInfo.level)continue;
   const p=ctx.officers[actor]||{},s=globalThis.PEOPLE_V04?.effectiveStats?.(p)||p.stats||{};
   const has=n=>{try{return !!trait?.has?.(p,n);}catch(_){return false;}};
   const quality=clamp((Number(s.军事)||50)*.60+(Number(s.行政)||50)*.30+(Number(s.廉洁)||50)*.10+(has('勤勉')?7:0)-(has('懈怠')?7:0),0,120);
   // Only the actual legal officer for the public armory may allocate. Never
   // alter stores for the player-controlled commander, an illegal unit or a mutiny.
   const localUnits=ctx.armoryUnits(a).map(id=>({id,u:ctx.units()[id]})).filter(x=>x.u&&!x.u.mutiny&&ctx.unitOwner(x.id,x.u)===a&&(!player()||ctx.unitCommander?.(x.id)!==player()&&(!x.u.commander||x.u.commander!==player())));
   if(!localUnits.length)continue;
   const unit=localUnits.find(x=>x.u.mobile&&x.id!=='帝国')||localUnits.find(x=>x.id===a)||localUnits[0],u=unit.u,id=unit.id;
   const hasField=localUnits.some(x=>x.u.kind==='field');
   const reserve={};for(const r of ctx.pendingGear?.(a)||[]){const k=key(r.templateId,r.quality);reserve[k]=(reserve[k]||0)+(Number(r.quantity)||0);}
   const canReserve=(ctx.scope(a)==='州'||ctx.scope(a)==='帝国')&&!hasField&&typeof globalThis.ARMY_RULES_V029!=='undefined';
   // Existing filed formation stock has absolute priority. A small planned
   // stockpile only helps later virtual formations; all county stock is issued.
   const generalReserve=canReserve?Math.min(500,workshopInfo.capacity):0;let genericLeft=generalReserve;
   for(const r of rows(bag(a))){
    const k=key(r.templateId,r.quality),held=Math.min(r.quantity,reserve[k]||0);
    const specialReserve=canReserve&&catalog[r.templateId].group==='weapon'?Math.min(Math.max(0,r.quantity-held),genericLeft):0;
    genericLeft-=specialReserve;
    const cap=unitCap(u,r.group),used=rows(arms(id)).filter(x=>x.group===r.group).reduce((n,x)=>n+x.quantity,0),amount=Math.max(0,Math.min(r.quantity-held-specialReserve,cap-used));
    if(amount)transferArmy(a,id,r.templateId,r.quality,amount,'issue',actor,true);
   }
   // The ledger state is authoritative: at most one live order per area and
   // one new order per rolling four quarters. Capacity and budget quote still
   // decide whether an actual withdrawal can occur.
   if(state.orders.some(j=>j.area===a&&j.purpose==='army'&&(j.status==='打造中'||tnow-j.startedTick<4)))continue;
   const current=unitBonus(id,u).coverage,stock=rows(bag(a));
   const prepared=stock.filter(r=>r.group==='weapon').reduce((n,r)=>n+r.quantity,0);
   const needStock=canReserve&&prepared<generalReserve;
   const goal=clamp(45+quality*.35,50,83);
   const choose=quality>=75;
   const template=needStock||current.weapon<goal?(choose&&workshopInfo.level>=6?'army_elite':'army_blades'):current.armor<goal-5?(choose&&workshopInfo.level>=7?'army_fine_armor':'army_armor'):u.horses&&current.mount<goal-5?(choose&&workshopInfo.level>=8?'army_fine_harness':'army_harness'):null;
   if(!template||catalog[template].level>workshopInfo.level)continue;
   const t=catalog[template],capacity=unitCap(u,t.group),already=rows(arms(id)).filter(x=>x.group===t.group).reduce((n,x)=>n+x.quantity,0);
   const want=needStock?generalReserve-prepared:Math.max(0,Math.ceil(capacity*goal/100)-already);
   const invest=quality>=82&&workshopInfo.level>=4&&!has('俭朴')?'standard':'frugal';
   const cash=ctx.publicAvailable(a),weight=quality>=82?.10:quality>=50?.07:.04;
   const amount=Math.floor(Math.min(choose?130:70,workshopInfo.capacity,want,cash*weight/(t.base*I[invest].multiplier)));
   if(amount>=10)order(a,template,{quantity:amount,investment:invest,purpose:'army'},actor,true);
  }
 }

 reset();
 return {profile,arsenal,quote,order,transferArmy,equip,unequip,gift,advance,unitBonus,reconcileUnit,releaseUnit,stockRows,allocateFormation,applyBattleEquipment,save:()=>copy(state),validate,load,autonomous};
}
const EQUIPMENT_V027=Object.freeze({catalog,qualities,investments,slots,workshopIds,history:HIST,modifiers,odds,make:makeEquipmentV027});
root.EQUIPMENT_V027=EQUIPMENT_V027;root.makeEquipmentV027=makeEquipmentV027;
if(typeof module!=='undefined')module.exports={EQUIPMENT_V027,makeEquipmentV027};
})(typeof globalThis==='undefined'?this:globalThis);
