'use strict';
const assert=require('node:assert/strict');
global.window=global;require('../ui/map-data.js');require('../ui/land-data.js');
Object.assign(global,require('../ui/building-catalog.js'));Object.assign(global,require('../ui/military.js'));
global.FISCAL_RULES=require('../ui/fiscal-v03.js');global.POPULATION_RULES=require('../ui/population-v031.js');global.PEOPLE_V04=require('../ui/people-v04.js');
const {makeTreasury}=require('../ui/treasury.js'),{makeRoleAccess}=require('../ui/role-access-v010.js');
const d=structuredClone(LITE_DATA);PEOPLE_V04.apply(d);
const people=Object.fromEntries(d.people.map(p=>[p.id,p])),l=makeTreasury(d.world,d.commanderies,d.appointments,people,()=>[]),r=makeRoleAccess(l,d.appointments,people);
const posts=d.appointments.posts,keys=Object.keys(posts);
for(const [key,seat] of Object.entries(posts)){
 assert(l.selectPlayerActor(seat.actor).ok);
 assert(l.selectPlayerSeat(seat.area,seat.office).ok);
 assert(r.managed(key)&&r.canRead(key,'military'),'Actual own post must be viewable: '+key);
 assert(!r.canRead(key,'fiscal'),'Post guard has no fiscal authority: '+key);
 for(const another of keys.filter(k=>k!==key))assert(!r.managed(another)&&!r.canRead(another,'military'),'No authority over other passes/ferries');
 assert(!r.managed(l.recruitPayer(key)),'Post guard cannot view the parent province');
 assert(!r.managed(key,{...seat,actor:'forged'}),'Forged station identity denied');
}
console.log('18 actual station holders may see only own post military; no neighboring or fiscal scope.');
