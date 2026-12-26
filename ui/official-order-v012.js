
/* V0.12 个人官阶、实任差遣、署衙分俸与六年铨调。
   名号参照历代文武散官，品级为本游戏架空官秩，不冒充单一朝代原制。 */
(function(root){
'use strict';
const grades={'皇帝':'不入品','中书令':'正二品','侍中':'正二品','尚书令':'正二品','吏部尚书':'正三品','户部尚书':'正三品','礼部尚书':'正三品','兵部尚书':'正三品','刑部尚书':'正三品','工部尚书':'正三品','州牧':'从三品','刺史':'正四品','州别驾':'从四品','都督':'从四品','太守':'正五品','都尉':'正六品','郡丞':'从六品','关将':'正七品','渡将':'正七品','渡尉':'正七品'};
const gradeOf=office=>grades[office]||'未定品';
const gradeOrder=['正一品','从一品','正二品','从二品','正三品','从三品','正四品','从四品','正五品','从五品','正六品','从六品','正七品','从七品','正八品','从八品','正九品','从九品'];
const rankSalaries=[3600,3000,2500,2200,1800,1500,1200,1000,850,700,600,500,400,330,260,200,150,100];
const rankSalary=grade=>rankSalaries[gradeOrder.indexOf(grade)]||0;
const civil=['开府仪同三司','开府仪同三司','特进','光禄大夫','金紫光禄大夫','银青光禄大夫','正议大夫','通议大夫','朝议大夫','朝散大夫','朝奉郎','承直郎','宣德郎','宣义郎','承事郎','承奉郎','儒林郎','将仕郎'];
const military=['骠骑大将军','骠骑大将军','辅国大将军','镇军大将军','冠军大将军','云麾将军','忠武将军','壮武将军','宣威将军','明威将军','定远将军','宁远将军','昭武校尉','振威校尉','翊麾校尉','宣节校尉','仁勇校尉','陪戎校尉'];
const trackFor=office=>['都督','都尉','关将','渡将','渡尉','兵部尚书'].includes(office)?'武':'文';
const idx=office=>gradeOrder.indexOf(gradeOf(office));
function rank(office){const grade=gradeOf(office),track=trackFor(office),i=idx(office);return {grade,track,name:i<0?'无散阶':(track==='武'?military:civil)[i],order:i<0?99:i,salary:rankSalary(grade)};}
function seatTitle(t,namer=a=>a){
 if(!t)return '未任';
 if(t.level==='州'){if(t.office==='州牧')return t.area.endsWith('州')?t.area+'牧':t.area+'州牧';return t.area+(t.office==='州别驾'?'别驾':t.office);}
 if(t.level==='郡'){const area=String(namer(t.area)||t.area).replace(/郡$/,'');return area+t.office;}
 if(t.level==='其他'||t.level==='要津')return t.area+t.office;
 return t.office;
}
function distribute(amounts,principal,funded){
 const due=Object.fromEntries(Object.entries(amounts).map(([k,v])=>[k,Math.max(0,Math.round(v||0))]));
 const total=Object.values(due).reduce((a,b)=>a+b,0);funded=Math.max(0,Math.min(total,Math.floor(funded||0)));
 const staffKeys=Object.keys(due).filter(k=>k!==principal),staffDue=staffKeys.reduce((a,k)=>a+due[k],0),staff=Math.min(staffDue,funded),lines={};
 let spent=0;for(const k of staffKeys){lines[k]=staffDue?Math.floor(staff*due[k]/staffDue):0;spent+=lines[k];}
 for(const k of staffKeys){if(spent>=staff)break;const diff=Math.min(due[k]-lines[k],staff-spent);lines[k]+=diff;spent+=diff;}
 const retained=funded-staff;if(principal in due)lines[principal]=retained;
 return {total,funded,staff,staffDue,retained,lines,due};
}
// Every substantive office is an institution of its own. Anonymous clerks
// and advisers are an operating expense, never a named officer's salary.
// Named officials have a fixed statutory net salary, never a percentage
// of an institution's population-scaled appropriation.
const fixedOfficeSalaries=Object.freeze({'皇帝':12000,'中书令':7000,'尚书令':7000,'侍中':7000,'州牧':2200,'刺史':1700,'州别驾':1500,'都督':1500,'太守':700,'都尉':450,'郡丞':400,'关将':150,'渡将':120,'渡尉':120});
const officeNetSalary=office=>fixedOfficeSalaries[office]??(office.endsWith('尚书')?5000:office.endsWith('侍郎')?3200:0);
function institutionDistribute(total,funded=total,personalFixed=0){
 total=Math.max(0,Math.round(total||0));funded=Math.max(0,Math.min(total,Math.floor(funded||0)));
 const personalDue=Math.min(total,Math.max(0,Math.round(personalFixed||0))),staffDue=total-personalDue;
 const staff=Math.min(staffDue,funded),retained=funded-staff;
 return {total,funded,staffDue,personalDue,staff,retained,staffArrears:staffDue-staff,personalArrears:personalDue-retained};
}
function plan(cycle,candidates){
 if(!Number.isInteger(cycle)||cycle<6||cycle%6)return [];
 const src=candidates.filter(x=>x.actor&&x.area&&Number.isFinite(x.score)&&idx(x.office)>=0), rows=[],used=new Set();
 const comparable=x=>Number.isFinite(x.personalPower)?x.personalPower:x.power;
 const sorted=src.slice().sort((a,b)=>b.score-a.score||comparable(b)-comparable(a)||a.actor.localeCompare(b.actor));
 function add(a,b,kind){used.add(a.actor);used.add(b.actor);rows.push({id:'R'+cycle+'-'+(rows.length+1),cycle,area:a.area,office:a.office,actor:a.actor,score:a.score,power:a.power,personalPower:comparable(a),replacementPersonalPower:comparable(b),kind,targetArea:b.area,targetOffice:b.office,replacement:b.actor,requiresEmperor:kind!=='平调'&&(a.office==='州牧'||b.office==='州牧'),reason:kind==='平调'?'同品同职换任，避免久任一地；两任考成 '+a.score+' / '+b.score:'两任考成 '+a.score+' / '+b.score+'，个人铨选权势 '+comparable(a)+' / '+comparable(b)+'（不含现职权势），按官阶与实际履职升贬互调',status:'待吏部'});}
 for(const a of sorted.filter(x=>x.score>=75)){
  if(used.has(a.actor))continue;
  const lower=src.filter(b=>!used.has(b.actor)&&b.actor!==a.actor&&b.score<45&&idx(b.office)<idx(a.office)&&trackFor(b.office)===trackFor(a.office)&&comparable(a)>comparable(b))
   .sort((x,y)=>idx(y.office)-idx(x.office)||x.score-y.score||comparable(x)-comparable(y)||x.actor.localeCompare(y.actor));
  if(lower.length)add(a,lower[0],'升迁与贬谪');
 }
 for(const a of sorted.filter(x=>x.score>=45&&x.score<75)){
  if(used.has(a.actor))continue;
  const b=sorted.find(t=>!used.has(t.actor)&&t.actor!==a.actor&&t.office===a.office&&t.area!==a.area&&t.score>=45&&t.score<75);
  if(b)add(a,b,'平调');
 }
 return rows;
}
const OFFICIAL_ORDER_V012={gradeOf,gradeOrder,trackFor,rank,seatTitle,distribute,institutionDistribute,officeNetSalary,plan,rankSalary,rankCatalog:()=>gradeOrder.flatMap((grade,i)=>[{grade,track:'文',name:civil[i],salary:rankSalary(grade)},{grade,track:'武',name:military[i],salary:rankSalary(grade)}])};
root.OFFICIAL_ORDER_V012=OFFICIAL_ORDER_V012;if(typeof module!=='undefined')module.exports={OFFICIAL_ORDER_V012};
})(typeof globalThis==='undefined'?this:globalThis);
