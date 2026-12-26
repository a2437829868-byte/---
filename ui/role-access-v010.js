/* Player identity and read scope. Pure rule layer; political authority remains treasury's existing law. */
function makeRoleAccess(ledger,seats,people){
 const centralAll=new Set(['皇帝','中书令','尚书令','侍中']);
 const officeDomain={'户部尚书':['fiscal','land'],'工部尚书':['build'],'兵部尚书':['military','milBuild'],'吏部尚书':['people'],'礼部尚书':['rite'],'刑部尚书':['justice'],
 '州别驾':['fiscal','land','build'],'都督':['military','milBuild'],'刺史':['audit'],'郡丞':['fiscal','land','build'],'都尉':['military','milBuild'],'关将':['military'],'渡尉':['military']};
 const list=()=>[...seats.court,...Object.values(seats.provinces).flatMap(p=>Object.values(p).filter(v=>v?.actor)),...Object.values(seats.commanderies),...Object.values(seats.staff).flatMap(p=>Object.values(p)),...Object.values(seats.posts)];
 const get=(id=ledger.playerActor)=>list().find(s=>s.actor===id)||{office:'未任',area:null,actor:id};
 const isCentral=s=>s.level==='中央'||s.area==='全国';
 const isEmpire=s=>s.office==='皇帝';
 const areaOf=s=>isCentral(s)?'帝国':s.area;
 function managed(a,s=get()){
  if(!a)return false;
  if(isEmpire(s))return true;
  if(isCentral(s))return ledger.realm(a)==='帝国'||(ledger.recruitPayer(a)&&ledger.realm(ledger.recruitPayer(a))==='帝国');
  if(a===s.area)return true;
  if(s.level==='州'){
   if(ledger.parent(a)===s.area)return true;
   const owner=seats.posts[a]&&ledger.recruitPayer(a);
   return !!owner&&(owner===s.area||ledger.parent(owner)===s.area);
  }
  if(s.level==='郡'&&seats.posts[a])return ledger.recruitPayer(a)===s.area;
  return false;
 }
 function domains(s=get()){
  if(centralAll.has(s.office)||['州牧','太守'].includes(s.office))return ['fiscal','land','military','build','milBuild','people','audit','buffs','rite','justice'];
  return officeDomain[s.office]||(s.level==='要津'?['military']:[]);
 }
 function canRead(a,d='summary',s=get()){return managed(a,s)&&(d==='summary'||domains(s).includes(d));}
 function canSeePerson(id,s=get()){
  if(!id||!people[id])return false;
  if(id===s.actor||isEmpire(s))return true;
  const t=get(id);
  if(!t.area)return ['州牧','太守','吏部尚书','中书令','尚书令'].includes(s.office);
  if(!managed(areaOf(t),s))return false;
  if(centralAll.has(s.office)||s.office==='吏部尚书')return true;
  if(s.office==='州牧')return t.level!=='中央';
  if(s.office==='太守')return t.area===s.area||ledger.recruitPayer(t.area)===s.area;
  if(s.office==='州别驾')return t.office==='郡丞'&&t.area!==s.area;
  if(s.office==='都督')return ['都尉','关将','渡尉'].includes(t.office)||t.level==='要津';
  if(s.office==='刺史')return t.level==='郡';
  if(s.office==='户部尚书'||s.office==='工部尚书')return ['州别驾','郡丞'].includes(t.office);
  if(s.office==='兵部尚书')return ['都督','都尉'].includes(t.office)||t.level==='要津';
  return false;
 }
 function canReview(r,s=get()){return !!r&&r.status==='待审核'&&ledger.actorFor(r.area,r.chain[r.step])===s.actor&&s.actor!=null;}
 function canGrant(g,s=get()){return !!g&&['待审核','部分拨付','待款'].includes(g.status)&&ledger.actorFor(g.parent,g.parent==='帝国'?'户部':'州牧')===s.actor&&s.actor!=null;}
 function canSeeCase(r,s=get()){return isEmpire(s)||r.actor===s.actor||canReview(r,s)||r.reviews?.some(x=>x.actor===s.actor)||(['州牧','太守'].includes(s.office)&&managed(r.area,s));}
 function canSeeGrant(g,s=get()){return isEmpire(s)||canGrant(g,s)||(['州牧','太守'].includes(s.office)&&managed(g.area,s));}
 function canPropose(kind,a,data,s=get()){return !!s.actor&&(ledger.proposalActor(kind,a,data)===s.actor||kind==='tax'&&s.office==='州别驾'&&ledger.parent(a)===s.area);}
 return {list,get,areaOf,isEmpire,isCentral,managed,domains,canRead,canSeePerson,canReview,canGrant,canSeeCase,canSeeGrant,canPropose};
}
if(typeof module!=='undefined')module.exports={makeRoleAccess};
