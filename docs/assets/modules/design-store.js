import {nameKey,validateDesign} from './design-file.js?v=e14ebf2d0bc8';

const DB='future-ecologies-research-lab',STORE='designs';
// Render version for local preview images, independent of the design format.
export const THUMBNAIL_VERSION=2;
const unavailable='This browser cannot save designs here. Download a file to keep your work.';
const conflict='This design changed in another tab. Reopen Designs to see the latest version or save a copy.';
function storageError(error){
  if(error?.name==='ConstraintError')return new Error('That name is already in use. Choose another name.');
  if(error?.name==='QuotaExceededError')return new Error('Browser storage is full. Download a file to keep your work.');
  return new Error(unavailable);
}
function connect(){
  return new Promise((resolve,reject)=>{
    let req,blocked=false;
    try{req=indexedDB.open(DB,1);}
    catch{reject(new Error(unavailable));return;}
    req.onupgradeneeded=()=>{
      const store=req.result.createObjectStore(STORE,{keyPath:'id'});
      store.createIndex('byName','key',{unique:true});
    };
    req.onblocked=()=>{blocked=true;reject(new Error('Close other editor tabs and try again, or download a file.'));};
    req.onerror=()=>reject(storageError(req.error));
    req.onsuccess=()=>{
      if(blocked)req.result.close();
      else resolve(req.result);
    };
  });
}

// Commit the revision check and the write in one transaction. Two open
// tabs can work independently without silently replacing each other's work.
async function transaction(mode,start){
  const db=await connect();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,mode);
      let result,failure;
      tx.oncomplete=()=>resolve(result);
      tx.onabort=()=>reject(failure||storageError(tx.error));
      start(tx.objectStore(STORE),value=>{result=value;},error=>{failure=error;tx.abort();});
    });
  }finally{db.close();}
}
export async function savedDesigns(){
  const records=await transaction('readonly',(store,done)=>{
    const req=store.getAll();
    req.onsuccess=()=>done(req.result);
  });
  return records.sort((a,b)=>b.updatedAt-a.updatedAt);
}
function newId(){
  return Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
}
export function updateDesign(expected,data,thumbnail,thumbnailVersion=THUMBNAIL_VERSION){
  if(data)validateDesign(data);
  return transaction('readwrite',(store,done,fail)=>{
    function change(old){
      if(expected&&(!old||old.revision!==expected.revision)){
        fail(new Error(conflict));return;
      }
      if(!data){store.delete(old.id);return;}
      const stamp=Date.now();
      const entry={
        id:old?.id??newId(),key:nameKey(data.doc.name),
        revision:(old?.revision??0)+1,createdAt:old?.createdAt??stamp,updatedAt:stamp,
        data,thumbnail,thumbnailVersion
      };
      if(old)store.put(entry);
      else store.add(entry);
      done(entry);
    }
    if(!expected)change();
    else{
      const req=store.get(expected.id);
      req.onsuccess=()=>change(req.result);
    }
  });
}
