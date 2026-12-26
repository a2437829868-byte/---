/* Player-seat read scope. All permissions are evaluated against an actual held seat. */
function makeRoleAccess(ledger,seats,people){
 const centralAll=new Set(['皇帝','中书令','尚书令','侍中']);
 const officeDomain={'户部尚书':['fiscal','land'],'工部尚书':['build'],'兵部尚书':['military','milBuild'],'吏部尚书':['people'],'礼部尚书':['rite'],'刑部尚书':['justice'],
 '州别驾':['fiscal','land','build'],'都督':['military','milBuild'],'刺史':['audit'],'郡丞':['fiscal','land','build'],'都尉':['military','milBuild'],'关将':['military'],'渡尉':['military'],'渡将':['military']};
 const ministries=['户部','工部','兵部','吏部','礼部','刑部'];
 const agencyOffice=a=>ministries.includes(a)?a+'尚书':a;
 const collect=()=>[...seats.court,...Object.values(seats.provinces).flatMap(p=>Object.values(p).filter(v=>v?.actor)),...Object.values(seats.commanderies),...Object.values(seats.staff).flatMap(p=>Object.values(p)),...Object.values(seats.posts)];
 // Snapshot only within a synchronous, read-only rendering callback. No
 // authorization result survives a role switch, appointment, quarter or load.
 let snapshot=null;
 const internalList=()=>snapshot?.all||collect();
 const list=()=>internalList().slice(); // callers may sort their own copy
 function withSnapshot(fn){
  if(snapshot)return fn();
  const all=collect(),byActor=new Map();
  for(const s of all){if(s.actor){if(!byActor.has(s.actor))byActor.set(s.actor,[]);byActor.get(s.actor).push(s);}}
  snapshot={all,byActor,actor:ledger.playerActor,selected:ledger.playerSeat,current:null};
  try{return fn();}finally{snapshot=null;}
 }
 const actorSeats=id=>!id?[]:snapshot?snapshot.byActor.get(id)||[]:collect().filter(s=>s.actor===id);
 function get(id){
  const explicit=arguments.length>0;id=explicit?id:ledger.playerActor;
  if(!explicit&&snapshot&&snapshot.actor===id&&snapshot.current)return snapshot.current;
  const matches=actorSeats(id),p=!explicit?(snapshot&&snapshot.actor===id?snapshot.selected:ledger.playerSeat):null;
  if(p){
   const selected=matches.find(s=>typeof p==='object'?p.office===s.office&&(p.area===s.area||p.area==='帝国'&&isCentral(s)):p===s.id||p===s.key||p===s.office+'|'+s.area||p===s.area+'|'+s.office||p===s.office);
   if(selected){if(snapshot&&snapshot.actor===id)snapshot.current=selected;return selected;}
  }
  const person=people[id],seat=matches.find(s=>s.office===person?.office&&s.area===person?.area)||matches[0]||{office:'未任',area:null,actor:id};if(!explicit&&snapshot&&snapshot.actor===id)snapshot.current=seat;return seat;
 }
 const isCentral=s=>s.level==='中央'||s.area==='全国';
 const isEmpire=s=>s.office==='皇帝';
 const areaOf=s=>isCentral(s)?'帝国':s.area;
 function managed(a,s=get()){
  if(!a||!s.area)return false;
  if(isEmpire(s))return true;
  // A fixed post is attached to its parent's books, not a separate realm.
  if(s.level==='要津')return a===s.area&&seats.posts?.[a]?.actor===s.actor;
  const h=ledger.recruitPayer(a)||a,own=areaOf(s);
  if(isCentral(s))return ledger.realm(h)==='帝国';
  if(ledger.realm(h)!==ledger.realm(own))return false;
  return a===own||(s.level==='州'&&(h===own||ledger.parent(h)===own))||(s.level==='郡'&&h===own);
 }
 function domains(s=get()){
  if(centralAll.has(s.office)||['州牧','太守'].includes(s.office))return ['fiscal','land','military','build','milBuild','people','audit','buffs','rite','justice'];
  return officeDomain[s.office]||(s.level==='要津'?['military']:[]);
 }
 function canRead(a,d='summary',s=get()){return managed(a,s)&&(d==='summary'||domains(s).includes(d));}
 function visibleSeat(id,s=get()){
  if(!id||!people[id])return null;
  if(id===s.actor)return s;
  const t=get(id);
  if(isEmpire(s))return t;
  if(!t.area)return ['州牧','太守','吏部尚书','中书令','尚书令'].includes(s.office)?t:null;
  return canSeeSeat(t,s)?t:actorSeats(id).find(v=>canSeeSeat(v,s))||null;
 }
 function canSeePerson(id,s=get()){return !!visibleSeat(id,s);}
 function canSeeSeat(t,s=get()){
  if(!t?.actor)return false;if(t.actor===s.actor||isEmpire(s))return true;
   if(!managed(areaOf(t),s))return false;
   if(centralAll.has(s.office)||s.office==='吏部尚书')return true;
   if(s.office==='州牧')return t.level!=='中央';
   if(s.office==='太守')return t.area===s.area||ledger.recruitPayer(t.area)===s.area;
   if(s.office==='州别驾')return t.office==='郡丞'&&t.area!==s.area;
   if(s.office==='都督')return ['都尉','关将','渡尉','渡将'].includes(t.office)||t.level==='要津';
   if(s.office==='刺史')return t.level==='郡'||(t.level==='州'&&t.area===s.area);
   if(s.office==='户部尚书'||s.office==='工部尚书')return ['州别驾','郡丞'].includes(t.office);
   if(s.office==='兵部尚书')return ['都督','都尉'].includes(t.office)||t.level==='要津';
   return false;
 }
 function buildDomain(id){let b=typeof BUILDING_BY!=='undefined'?BUILDING_BY[id]:typeof BUILDINGS!=='undefined'?BUILDINGS.find(b=>b.id===id):null;return b?b.category==='军事'?'milBuild':'build':null;}
 function caseDomain(r){
  if(!r)return null;
  if(r.kind==='build')return buildDomain(r.data?.building);
  return ({tax:'fiscal',taxCap:'fiscal',remit:'fiscal',grain:'fiscal',aid:'fiscal',grant:'fiscal',appointment:'people',impeachment:'audit',army:'military',move:'military',recruit:'military',armyFormation:'military',armyMarch:'military',armyMandate:'military',armyDisband:'military',armyBattle:'military',audit:'audit',rite:'rite',justice:'justice'})[r.kind]||null;
 }
 function agencyMatches(a,agency,s){
  return !!s.actor&&agencyOffice(agency)===s.office&&managed(a,s)&&ledger.actorFor(a,agency)===s.actor;
 }
 function canReview(r,s=get()){return !!r&&r.status==='待审核'&&agencyMatches(r.area,r.chain?.[r.step],s);}
 function canGrant(g,s=get()){return !!g&&['待审核','部分拨付','待款'].includes(g.status)&&managed(g.area,s)&&areaOf(s)===g.parent&&agencyMatches(g.parent,g.parent==='帝国'?'户部':'州牧',s);}
 function proposingOffice(kind,a,data){
  const scope=ledger.scope(a),b=buildDomain(data?.building);
  if(kind==='build')return scope==='帝国'?(b==='milBuild'?'兵部尚书':b==='build'?'工部尚书':null):scope==='州'?(b==='milBuild'?'都督':b==='build'?'州别驾':null):(b==='milBuild'?'都尉':b==='build'?'郡丞':null);
  if(kind==='tax')return scope==='郡'?'郡丞':'州别驾';
  if(kind==='remit')return scope==='帝国'?'户部尚书':'州牧';
  if(kind==='aid')return scope==='州'?'州牧':'太守';
  if(kind==='taxCap'||kind==='grain'&&scope==='帝国')return '户部尚书';
  if(kind==='rite')return '礼部尚书';
  if(kind==='recruit'||kind==='move')return '兵部尚书';
  if(kind==='appointment')return data?.role==='州牧'?'皇帝':ledger.realm(a)===a&&scope==='郡'?'太守':'州牧';
  if(kind==='impeachment')return '刺史';
  if(kind==='grain')return '州牧';
  return null;
 }
 function canPropose(kind,a,data={},s=get()){
  if(!s.actor||!managed(a,s))return false;
  if(kind==='tax'&&s.office==='州别驾'&&ledger.parent(a)===s.area)return true;
  return proposingOffice(kind,a,data)===s.office&&ledger.proposalActor(kind,a,data)===s.actor;
 }
 function canSeeCase(r,s=get()){
  if(r&&['armyFormation','armyMarch','armyMandate','armyDisband','armyBattle'].includes(r.kind)&&(r.actor===s.actor||canReview(r,s)))return true;
  if(!r)return false;if(isEmpire(s))return true;if(!managed(r.area,s))return false;
  if(canReview(r,s))return true;
  if(r.reviews?.some(x=>x.actor===s.actor&&agencyOffice(x.agency||x.office)===s.office))return true;
  if(r.actor===s.actor&&canPropose(r.kind,r.area,r.data,s))return true;
  const d=caseDomain(r);return d!=null&&canRead(r.area,d,s);
 }
 function canSeeGrant(g,s=get()){
  if(!g)return false;if(isEmpire(s))return true;if(!canRead(g.area,'fiscal',s))return false;
  return canGrant(g,s)||['州牧','太守','户部尚书','郡丞','州别驾','中书令','尚书令','侍中'].includes(s.office);
 }
 function canSeeDecision(d,s=get()){
  if(!d||!managed(d.area,s))return false;if(isEmpire(s))return true;
  if(d.kind==='review'){
   const r=ledger.requests?.find(r=>r.id===d.requestId);
   return !!r&&canSeeCase(r,s);
  }
  if(d.kind==='memorandum'){
   const author=list().find(t=>t.actor===d.actor&&t.office===d.office&&t.area===d.area)||get(d.actor);
   return d.actor===s.actor&&author.office===s.office&&areaOf(author)===areaOf(s)||superiorForSeat(author)?.actor===s.actor&&superiorForSeat(author)?.office===s.office&&areaOf(superiorForSeat(author))===areaOf(s);
  }
  if(d.kind==='grant')return canRead(d.area,'fiscal',s);
  const req=ledger.requests?.find(r=>r.id===d.requestId&&r.kind===d.kind);
  const domain=caseDomain(req||d)||(d.kind==='build'&&['都尉','都督','兵部尚书'].includes(d.office)?'milBuild':d.kind==='build'&&['郡丞','州别驾','工部尚书'].includes(d.office)?'build':null);
  return !!domain&&canRead(d.area,domain,s);
 }
 function quarterSummary(result,s=get()){
  const base={year:result.year,quarter:result.quarter,tick:result.tick,dateLabel:result.dateLabel,annual:result.annual};
  if(isEmpire(s))return {...base,decisions:(result.decisions||[]).slice(),engineeringPaid:result.engineeringPaid,settlement:result.settlement};
  const paid=(ledger.journal||[]).filter(j=>j.tick===result.tick-1&&j.type==='施工支付'&&j.resource==='money').filter(j=>{
   const o=(ledger.orders||[]).find(o=>'工程'+o.id===j.from);
   const d=o&&buildDomain(o.building);return o&&d&&canRead(o.area,d,s);
  });
  return {...base,decisions:(result.decisions||[]).filter(d=>canSeeDecision(d,s)),engineeringPaid:paid.length?paid.reduce((n,j)=>n+j.amount,0):null,settlement:null};
 }
 const court=office=>seats.court.find(x=>x.office===office);
 function superiorForSeat(s){
  if(!s?.area||isEmpire(s))return null;
  if(isCentral(s)){
   const map={'中书侍郎':'中书令','中书舍人':'中书令','门下侍郎':'侍中','给事中':'侍中','尚书左仆射':'尚书令','尚书右仆射':'尚书令'};
   const o=map[s.office]||(s.office.endsWith('侍郎')?s.office.replace('侍郎','尚书'):s.office.endsWith('尚书')?'尚书令':'皇帝');
   return court(o)||court('皇帝');
  }
  const realm=ledger.realm(s.area);
  if(s.level==='州'){
   if(s.office==='州牧')return realm===s.area?null:court('皇帝');
   if(s.office==='刺史'&&realm==='帝国')return court('皇帝');
   return seats.provinces[s.area]?.州牧||null;
  }
  if(s.level==='郡'){
   if(s.office!=='太守')return seats.commanderies[s.area]||null;
   const up=ledger.parent(s.area);return up?seats.provinces[up]?.州牧||null:null;
  }
  if(s.level==='要津'){
   const home=ledger.recruitPayer(s.area);if(ledger.realm(home)==='帝国')return court('兵部尚书')||court('皇帝');return seats.staff[home]?.都尉||seats.provinces[home]?.都督||seats.commanderies[home]||null;
  }
  const actor=ledger.relationships?.superiorOf(s.actor);return actor?get(actor):null;
 }
 function directSubordinates(s=get()){
  return list().filter(t=>{const up=superiorForSeat(t);return t.actor!==s.actor&&up?.actor===s.actor&&up.office===s.office&&areaOf(up)===areaOf(s)&&canSeeSeat(t,s);});
 }
 return {list,get,withSnapshot,areaOf,isEmpire,isCentral,managed,domains,canRead,canSeePerson,visibleSeat,canReview,canGrant,canSeeCase,canSeeGrant,canPropose,canSeeDecision,quarterSummary,superiorForSeat,directSubordinates,canSeeSeat};
}
if(typeof module!=='undefined')module.exports={makeRoleAccess};
