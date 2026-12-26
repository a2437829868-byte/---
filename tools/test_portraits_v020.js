const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),env={window:{}};
vm.createContext(env);vm.runInContext(read('ui/map-data.js'),env);vm.runInContext(read('ui/people-v04.js'),env);
const D=env.window.LITE_DATA;env.window.PEOPLE_V04.apply(D);
const A=D.appointments,by=Object.fromEntries(D.people.map(p=>[p.id,p]));
const {PORTRAITS_V013:manifest,portraitV013}=require('../ui/portraits-v013.js');
const original=Object.freeze({"P0001":"刘秀","P0178":"张居正","P0163":"魏征","P0031":"房玄龄","P0105":"萧何","P0002":"桑弘羊","P0205":"欧阳修","P0214":"郭子仪","P0112":"包拯","P0144":"李冰","P0028":"刘秉忠","P0186":"荀彧","P0228":"曹操","P0050":"马援","P0034":"张轨","P0084":"袁绍","P0019":"孔融","P0179":"陶谦","P0133":"王浑","P0253":"刘虞","P0123":"刘表","P0153":"孙权","P0167":"刘备"});
const seen=new Set(Object.keys(original)),sequence=[...A.court,...Object.values(A.provinces).flatMap(p=>['州牧','州别驾','都督','刺史'].map(k=>p[k])),...Object.values(A.commanderies)];
const additions=sequence.filter(s=>s?.actor&&!seen.has(s.actor)&&(seen.add(s.actor),true)).slice(0,54).map(s=>[s.actor,by[s.actor].name]);
assert.equal(additions.length,54);assert.deepEqual(additions[0],['P0246','裴度']);assert.deepEqual(additions.at(-1),['P0203','桑维翰']);
assert.deepEqual(Object.entries(manifest).slice(0,77),[...Object.entries(original),...additions]);
assert(Object.keys(manifest).length>=77);
for(const [id,name] of Object.entries(manifest)){
 const p=by[id];assert.equal(p.name,name);assert.equal(portraitV013(p),'portraits-v013/'+id+'.webp');
 assert.equal(portraitV013({...p,office:'太守',area:'任意辖区'}),'portraits-v013/'+id+'.webp');
 assert.equal(portraitV013({...p,name:name+'改名'}),null);
 assert.equal(portraitV013({...p,id:'unknown'}),null);
}
const unknown=D.people.find(p=>!manifest[p.id]);assert(unknown);assert.equal(portraitV013(unknown),null);assert.equal(portraitV013(null),null);
console.log('V0.20: 23 original entries immutable + exact 54 ordered roster bindings; ID/name and appointment independence verified (file decode covered by Edge QA).');
