/* Persistent presentation preference; intentionally independent of game saves and actor state. */
const WORKSPACE_KEY='dynasty.workspace.dock.v015';
const WORKSPACE_POSITIONS=['left','full','right'];
function workspaceStored(){
 try{const old=localStorage.getItem(WORKSPACE_KEY);return WORKSPACE_POSITIONS.includes(old)?old:'full';}
 catch{return 'full';}
}
let workspacePreference=workspaceStored();
let workspaceActive=null;
const workspaceNarrow=typeof window!=='undefined'&&typeof window.matchMedia==='function'?window.matchMedia('(max-width: 850px)'):{matches:false,addEventListener(){}};
function workspaceApply(){
 const main=document.querySelector('main');if(!main)return;
 const dock=workspaceNarrow.matches?'full':workspacePreference;
 main.dataset.workspaceDock=dock;
 main.dataset.workspaceActive=workspaceActive||'';
 main.querySelectorAll('[data-workspace-panel]').forEach(panel=>{
  panel.dataset.workspaceDock=dock;
  panel.querySelectorAll('[data-workspace-dock]').forEach(button=>{
   const selected=button.dataset.workspaceDock===dock;
   button.classList.toggle('on',selected);
   button.setAttribute('aria-pressed',String(selected));
   button.disabled=workspaceNarrow.matches&&button.dataset.workspaceDock!=='full';
  });
 });
}
function workspaceSet(dock){
 if(!WORKSPACE_POSITIONS.includes(dock)||workspaceNarrow.matches&&dock!=='full')return;
 workspacePreference=dock;
 try{localStorage.setItem(WORKSPACE_KEY,dock);}catch{}
 workspaceApply();
}
function workspaceOpen(id){
 const main=document.querySelector('main');if(!main)return;
 main.querySelectorAll(':scope > aside, :scope > .panel').forEach(panel=>{
  panel.dataset.workspacePanel='true';
  const header=panel.querySelector(':scope > .row'),close=header?.querySelector('[data-close]');
  if(!header||!close||header.querySelector('.workspace-dock-controls'))return;
  const tools=document.createElement('div');tools.className='workspace-title-tools';
  const group=document.createElement('div');group.className='workspace-dock-controls';group.setAttribute('role','group');group.setAttribute('aria-label','管理窗口停靠位置');
  for(const [position,label] of [['left','左侧'],['full','全幅'],['right','右侧']]){
   const button=document.createElement('button');button.type='button';button.dataset.workspaceDock=position;button.textContent=label;
   button.title='将管理窗口停靠于'+label;button.onclick=()=>workspaceSet(position);group.append(button);
  }
  tools.append(group,close);header.append(tools);
 });
 workspaceActive=main.querySelector('#'+CSS.escape(id||'workspace-none')+'[data-workspace-panel]')?id:null;
 workspaceApply();
}
workspaceNarrow.addEventListener?.('change',workspaceApply);
