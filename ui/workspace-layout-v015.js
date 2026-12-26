/* All management views occupy the same full workspace. Old dock preferences are ignored. */
function workspaceOpen(id){
 const main=document.querySelector('main');if(!main)return;
 try{localStorage.removeItem('dynasty.workspace.dock.v015');}catch{}
 main.querySelectorAll(':scope > aside, :scope > .panel').forEach(panel=>{
  panel.dataset.workspacePanel='true';panel.dataset.workspaceDock='full';
  const header=panel.querySelector(':scope > .row'),close=header?.querySelector('[data-close]');
  if(!header||!close)return;
  header.querySelector('.workspace-dock-controls')?.remove();
  if(!header.querySelector('.workspace-title-tools')){
   const tools=document.createElement('div');tools.className='workspace-title-tools';
   tools.append(close);header.append(tools);
  }
 });
 const active=main.querySelector('#'+CSS.escape(id||'workspace-none')+'[data-workspace-panel]')?id:'';
 main.dataset.workspaceDock='full';main.dataset.workspaceActive=active;
}
