/* V0.3.1 · 存档设置：手动档、自动档、重开前备档互不混用。 */
'use strict';
const MANUAL_SETTINGS_KEY='dynasty-lite-han-manual-v010-role';
const RESTART_BACKUP_KEY='dynasty-lite-han-before-restart-v010-role';
const saveDate=s=>'第 '+s.year+' 年 · '+['春','夏','秋','冬'][(s.quarter??1)-1]+'季';
function createSettingsController({storage,ledger,initialState,pack=x=>x,unpack=x=>x,refresh=()=>{},confirm=()=>false}){
 const clone=x=>JSON.parse(JSON.stringify(x));
 const result=(ok,status,message)=>({ok,status,message});
 const err=(message)=>result(false,'error',message);
 const cancel=()=>result(false,'cancelled','已取消，当前游戏未改变。');
 function decode(raw){
  if(typeof raw!=='string'||!raw.trim())throw new Error('没有可用的存档。');
  const obj=JSON.parse(raw);
  if(!obj||typeof obj!=='object'||Array.isArray(obj))throw new Error('存档格式不正确。');
  const wrapped=obj.format==='dynasty-settings-v031',state=unpack(wrapped?obj.state:obj);
  if(!state||!Number.isInteger(state.version)||!Number.isInteger(state.year)||state.year<1||!state.books||typeof state.books!=='object')throw new Error('存档内容不完整。');
  return {state,savedAt:wrapped?obj.savedAt:null};
 }
 async function slotInfo(key){
  try{const raw=await storage.getItem(key);if(raw===null)return {exists:false,valid:false};
   try{const {state,savedAt}=decode(raw);return {exists:true,valid:true,year:state.year,quarter:state.quarter??1,savedAt};}
   catch(e){return {exists:true,valid:false,error:e.message};}
  }catch(e){return {exists:false,valid:false,unavailable:true,error:'浏览器存储不可用。'};}
 }
 async function writeSlot(key,current){
  try{
   const state=pack(clone(current));
   const raw=JSON.stringify({format:'dynasty-settings-v031',savedAt:new Date().toISOString(),state});
   // Verify before writing, then rely on storage's atomic per-key setItem.
   decode(raw);await storage.setItem(key,raw);
   return result(true,'saved',saveDate(current)+'存档已保存。');
  }catch(e){return err('本地存储空间不足或不可用。请先导出 JSON 存档。');}
 }
 function snapshot(){return clone(ledger.saveState());}
 function applyState(state,message){
  let before;
  try{before=snapshot();if(!ledger.loadState(clone(state)))throw new Error('存档与当前版本不兼容，或数据校验失败。');}
  catch(e){
   // The existing ledger loader can fail after touching some submodules; restore all of them.
   if(before){try{if(!ledger.loadState(before))throw new Error('rollback rejected');}
    catch(_){return err('加载失败且未能恢复，请不要继续操作；保留的存档尚未删除。');}}
   return err('载入失败，当前游戏已保留。'+(e?.message?' '+e.message:''));
  }
  try{refresh();}catch(e){return result(true,'warning',message+' 页面未能自动刷新，请重新打开设置。');}
  return result(true,'loaded',message);
 }
 async function saveManual(){
  const info=await slotInfo(MANUAL_SETTINGS_KEY);if(info.unavailable)return err(info.error);
  if(info.exists&&!confirm('覆盖当前手动存档？自动档及重开前备档不受影响。'))return cancel();
  try{return writeSlot(MANUAL_SETTINGS_KEY,snapshot());}catch(e){return err('无法读取当前游戏状态。');}
 }
 async function loadSlot(key,label){
  let parsed;try{parsed=decode(await storage.getItem(key));}catch(e){return err(label+'不可读取：'+e.message);}
  if(!confirm('加载'+label+'（'+saveDate(parsed.state)+'）？当前游戏将被替换。'))return cancel();
  return applyState(parsed.state,'已加载'+label+'：'+saveDate(parsed.state)+'。');
 }
 async function restart(){
  if(!confirm('确定重新开始？天下将回到第 1 年春季。手动档不会删除，当前游戏另存为重开前备档。'))return cancel();
  let current;try{current=snapshot();}catch(e){return err('无法备份当前游戏，已取消重开。');}
  const backup=await writeSlot(RESTART_BACKUP_KEY,current);
  if(!backup.ok)return result(false,'backup_required','浏览器数据库与本地存储均不可用。请导出 JSON 并确认文件已保存，随后选择“已备份后重开”。当前局尚未改变。');
  return applyState(initialState,'已重新开始，第 1 年春季。原手动档及重开前备档均已保留。');
 }
 function restartWithExternalBackup(){
  if(!confirm('确认已将当前局完整导出到 JSON，并核对文件保存成功？这次无法创建浏览器内备档。'))return cancel();
  return applyState(initialState,'已重新开始。已确认由你保留 JSON 文件，本地重开前备档未写入。');
 }
 function importText(raw){
  let parsed;try{parsed=decode(raw);}catch(e){return err('无法解析 JSON 存档：'+e.message);}
  if(!confirm('导入'+saveDate(parsed.state)+'的存档？当前游戏将被替换。'))return cancel();
  return applyState(parsed.state,'已成功导入'+saveDate(parsed.state)+'存档。');
 }
 return {slotInfo,saveManual,loadManual:()=>loadSlot(MANUAL_SETTINGS_KEY,'手动档'),
   restoreBackup:()=>loadSlot(RESTART_BACKUP_KEY,'重开前备档'),loadAuto:key=>loadSlot(key,'自动档'),restart,restartWithExternalBackup,importText};
}
let settingsNotice=null,settingsRenderToken=0;
function getSettingsController(){
 const storage={getItem:async key=>{if(key===SAVE_KEY)await autoSaveQueue;return GAME_SAVE_STORE.getItem(key);},setItem:(key,raw)=>GAME_SAVE_STORE.setItem(key,raw)};
 return createSettingsController({storage,ledger,initialState:initialGame,pack:packArchive,unpack:unpackArchive,refresh:refreshAfterStateChange,confirm:m=>window.confirm(m)});
}
async function showSettings(){
 openPanel('info');document.getElementById('detailTitle').textContent='设置 · 存档与重开';
 const token=++settingsRenderToken;document.getElementById('detail').innerHTML='<div class="gov settings-page"><div class="gov-content settings-body"><div class="settings-feedback">读取游戏存档中…</div></div></div>';
 const ctl=getSettingsController(),[manual,backup,auto]=await Promise.all([ctl.slotInfo(MANUAL_SETTINGS_KEY),ctl.slotInfo(RESTART_BACKUP_KEY),ctl.slotInfo(SAVE_KEY)]);
 if(token!==settingsRenderToken||document.getElementById('detailTitle').textContent!=='设置 · 存档与重开'||document.getElementById('info').hidden)return;
 const subtitle=x=>{
  if(x.unavailable)return '浏览器存储不可用';
  if(!x.exists)return '尚无存档';
  if(!x.valid)return '档案无效';
  const time=x.savedAt?new Date(x.savedAt):null;
  return saveDate(x)+(time&&!isNaN(time.getTime())?' · '+time.toLocaleString('zh-CN',{hour12:false}):'');
 };
 const card=(name,icon,description,info,actions)=>'<div class="settings-slot"><div class="settings-crest" aria-hidden="true">'+icon+'</div><div class="settings-slot-main"><h4>'+name+' <span class="settings-badge '+(info.valid?'available':'empty')+'">'+(info.valid?'可载入':'空 / 不可用')+'</span></h4><small>'+esc(subtitle(info))+'</small><p>'+description+'</p><div class="settings-actions">'+actions+'</div></div></div>';
 const loadButton=(act,label,info)=>'<button data-settings-act="'+act+'" '+(!info.valid?'disabled':'')+'>'+label+'</button>';
 openPanel('info');
 document.getElementById('detailTitle').textContent='设置 · 存档与重开';
 const el=document.getElementById('detail');
 el.innerHTML='<div class="gov settings-page"><div class="gov-hero settings-hero"><div class="hero-seal">策</div><div><div class="eyebrow">典册 · 系统管理</div><h2>游戏设置</h2><small>帝国纪年 · '+saveDate(ledger)+'</small></div><button class="settings-back" data-settings-act="back">回到国政</button></div>'+
 '<div class="gov-content settings-body">'+
 '<div id="settings-feedback" class="settings-feedback'+(settingsNotice?' '+(settingsNotice.ok?'success':settingsNotice.status==='cancelled'?'neutral':'failure'):'')+'" role="status" aria-live="polite">'+(settingsNotice?esc(settingsNotice.message):'每季度推进自动保存；手动档独立于自动档。')+'</div>'+
 '<div class="section-heading"><h3>本地典册</h3><span>本浏览器 · 不与云端同步</span></div>'+
 card('手动存档','录','独立存档槽，保存此刻的国政、钱粮、人物及工程进度。',manual,'<button class="primary" data-settings-act="save">保存存档</button>'+loadButton('load','加载存档',manual))+
 '<div class="section-heading"><h3>新局</h3><span>重开前有二次确认</span></div><div class="settings-restart"><div><strong>重新开始</strong><p>将天下恢复至开局状态。优先使用大容量本地数据库备档；旧手动档不会被删除。</p></div><button class="settings-danger" data-settings-act="restart">重新开始</button></div>'+(settingsNotice?.status==='backup_required'?'<div class="settings-feedback failure"><button data-settings-act="external-restart">已备份后重开</button><button data-settings-act="export">导出 JSON</button></div>':'')+
 '<div class="section-heading"><h3>恢复备档</h3><span>自动与重开前档案</span></div>'+
 card('自动存档','时','正常操作及季度推进自动保存。手动保存不会覆盖此槽。',auto,loadButton('auto','恢复自动档',auto))+
 card('重开前备档','备','重新开始时，旧局会先保存在此；且不会删除手动档。',backup,loadButton('backup','恢复旧局',backup))+
 '<div class="section-heading"><h3>文件存档</h3><span>可跨电脑迁移 · JSON</span></div><div class="settings-file-card"><div><strong>导出与导入</strong><p>把完整存档保存为 JSON 文件，或加载此前导出的档案。</p></div><div class="settings-actions"><button data-settings-act="export">导出 JSON</button><button data-settings-act="import">导入 JSON</button><input id="settings-import" type="file" accept=".json,application/json" hidden></div></div>'+
 '</div></div>';
 const run=async fn=>{el.querySelectorAll('[data-settings-act]').forEach(b=>b.disabled=true);const fb=document.getElementById('settings-feedback');if(fb)fb.textContent='正在安全读写存档…';try{settingsNotice=await fn();}catch(e){settingsNotice={ok:false,status:'error',message:'操作失败：'+e.message};}await showSettings();};
 el.querySelectorAll('[data-settings-act]').forEach(b=>b.onclick=()=>{
  const act=b.dataset.settingsAct;
  if(act==='back'){settingsNotice=null;showEmpire();return;}
  if(act==='export'){exportGame();return;}
  if(act==='import'){document.getElementById('settings-import').click();return;}
  const f={save:ctl.saveManual,load:ctl.loadManual,auto:()=>ctl.loadAuto(SAVE_KEY),backup:ctl.restoreBackup,restart:ctl.restart,'external-restart':ctl.restartWithExternalBackup}[act];if(f)run(f);
 });
 document.getElementById('settings-import').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{const raw=await file.text();run(()=>ctl.importText(raw));}
  catch(err){run(()=>({ok:false,status:'error',message:'存档文件读取失败。'}));}
 };
}
if(typeof module!=='undefined')module.exports={createSettingsController,MANUAL_SETTINGS_KEY,RESTART_BACKUP_KEY};
