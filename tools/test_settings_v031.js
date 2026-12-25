/* Regression: settings save isolation, validated loads, and restart safety. */
'use strict';
const assert = require('node:assert/strict');
const {createSettingsController,MANUAL_SETTINGS_KEY,RESTART_BACKUP_KEY} = require('../ui/settings-v031.js');
function fixture({
  failWrite=false, confirmAnswer=true
}={}) {
  const values = new Map([['dynasty-lite-han-v03','auto-original'],['other-app','leave me']]);
  let state={version:3,year:8,quarter:3,books:{帝国:{money:70,grain:50}},archives:{}},calls=0,refreshes=0,writes=0;
  const clone=x=>JSON.parse(JSON.stringify(x));
  const storage={getItem:k=>values.get(k)??null,setItem(k,v){writes++;if(failWrite)throw new Error('quota');values.set(k,v);}};
  const ledger={saveState:()=>clone(state),loadState(s){calls++;state.year=-999;if(!s||s.books?.帝国?.money<0||s.version!==3)return false;state=clone(s);return true;}};
  const ctl=createSettingsController({storage,ledger,initialState:{version:3,year:1,books:{帝国:{money:100,grain:100}},archives:{}},pack:s=>{s.packed=true;return s;},unpack:s=>{delete s.packed;return s;},refresh(){refreshes++;},confirm(){return confirmAnswer;}});
  return {ctl,values,ledger,stats:()=>({calls,writes,refreshes})};
}
(async()=>{
{
  const f=fixture();
  assert.ok((await f.ctl.saveManual()).ok);
  assert.equal((await f.ctl.slotInfo(MANUAL_SETTINGS_KEY)).year,8);
  assert.equal((await f.ctl.slotInfo(MANUAL_SETTINGS_KEY)).quarter,3,'quarter must be visible in save slot');
  assert.equal(f.values.get('dynasty-lite-han-v03'),'auto-original');
  const saved=f.values.get(MANUAL_SETTINGS_KEY);
  assert.ok((await f.ctl.restart()).ok);
  assert.equal(f.ledger.saveState().year,1);
  assert.equal(f.values.get(MANUAL_SETTINGS_KEY),saved);
  assert.equal((await f.ctl.slotInfo(RESTART_BACKUP_KEY)).year,8);
  assert.ok((await f.ctl.restoreBackup()).ok);
  assert.equal(f.ledger.saveState().year,8);
  assert.equal(f.ledger.saveState().quarter,3,'backup restores quarter');
  assert.equal(f.values.get('other-app'),'leave me');
  assert.ok((await f.ctl.restart()).ok);
  assert.ok((await f.ctl.loadManual()).ok);
  assert.equal(f.ledger.saveState().year,8);
}
{
  const f=fixture({confirmAnswer:false});assert.ok((await f.ctl.saveManual()).ok);
  assert.equal((await f.ctl.restart()).status,'cancelled');
  assert.equal(f.ledger.saveState().year,8);assert.equal(f.stats().calls,0);
  assert.equal(f.values.has(RESTART_BACKUP_KEY),false);
  const saved=f.values.get(MANUAL_SETTINGS_KEY);
  assert.equal((await f.ctl.saveManual()).status,'cancelled');assert.equal(f.values.get(MANUAL_SETTINGS_KEY),saved);
}
{
  const f=fixture({failWrite:true});
  assert.equal((await f.ctl.restart()).ok,false);
  assert.equal(f.stats().calls,0);assert.equal(f.ledger.saveState().year,8);
  assert.equal((await f.ctl.saveManual()).ok,false);
}
{
  const f=fixture();
  assert.equal((await f.ctl.loadManual()).ok,false);
  assert.equal((await f.ctl.importText('garbage')).ok,false);
  assert.equal(f.stats().calls,0);
  assert.equal((await f.ctl.importText(JSON.stringify({version:3,year:99,books:{帝国:{money:-1,grain:0}}}))).ok,false);
  assert.equal(f.ledger.saveState().year,8,'failed import rolls back partially mutated state');
  assert.equal(f.stats().refreshes,0);
  f.values.set(MANUAL_SETTINGS_KEY,'malformed');assert.equal((await f.ctl.loadManual()).ok,false);
  assert.equal((await f.ctl.slotInfo(MANUAL_SETTINGS_KEY)).valid,false);
  assert.ok((await f.ctl.importText(JSON.stringify({version:3,year:12,books:{帝国:{money:9,grain:5}},archives:{}}))).ok);
  assert.equal(f.ledger.saveState().year,12);
}
{
 const f=fixture({failWrite:true});
 const x=await f.ctl.restart();assert.equal(x.status,'backup_required');assert.equal(f.ledger.saveState().year,8);
 assert.ok(f.ctl.restartWithExternalBackup().ok);assert.equal(f.ledger.saveState().year,1);
}
console.log('V0.3.1 settings save/load/restart isolation and rollback OK.');

})().catch(e=>{console.error(e);process.exitCode=1;});
