/* Large durable browser archive. IndexedDB avoids the approximately 5MB localStorage quota.
 * Old localStorage slots remain readable. A write is acknowledged only after transaction commit and read-back.
 */
const GAME_SAVE_STORE=(()=>{
 const NAME='dynasty-lite-durable-saves-v031',STORE='slots';
 let dbPromise=null;
 function open(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   let req;try{req=indexedDB.open(NAME,1);}catch(e){reject(e);return;}
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE);};
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error('存档数据库不可用'));req.onblocked=()=>reject(new Error('存档数据库被占用'));
  }).catch(e=>{dbPromise=null;throw e;});
  return dbPromise;
 }
 async function readDb(key){
  const db=await open();return new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readonly'),request=tx.objectStore(STORE).get(key);
   request.onsuccess=()=>resolve(request.result??null);request.onerror=()=>reject(request.error);
   tx.onabort=()=>reject(tx.error||new Error('读取已中止'));
  });
 }
 async function writeDb(key,raw){
  const db=await open();
  await new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(raw,key);
   tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||new Error('存档写入中止'));tx.onerror=()=>reject(tx.error||new Error('存档写入失败'));
  });
  if(await readDb(key)!==raw)throw new Error('存档回读校验失败');
 }
 function timestamp(raw){try{const x=JSON.parse(raw);return x.__saveStamp||Date.parse(x.savedAt)||0;}catch(e){return 0;}}
 async function getItem(key){
  let db=null,local=null,dberr=null,localerr=null;
  try{db=await readDb(key);}catch(e){dberr=e;}
  try{local=localStorage.getItem(key);}catch(e){localerr=e;}
  if(db!==null&&local!==null)return timestamp(local)>timestamp(db)?local:db;
  if(db!==null)return db;if(local!==null)return local;
  if(dberr&&localerr)throw new Error('浏览器存储不可用');
  return null;
 }
 async function setItem(key,raw){
  try{await writeDb(key,raw);return '数据库';}catch(e){
   try{localStorage.setItem(key,raw);if(localStorage.getItem(key)!==raw)throw Error('存档回读校验失败');return '本地存储';}
   catch(f){throw new Error('浏览器存档空间不足或不可用');}
  }
 }
 return {getItem,setItem,readDb,writeDb};
})();
