// Audio stays in this origin's IndexedDB, separately from the offline UI cache.
let dbPromise;
function database(){
  if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
    const req=indexedDB.open('reverie.tracks',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('tracks',{keyPath:'key'});
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
  return dbPromise;
}
async function transaction(mode,fn){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('tracks',mode);
    tx.onabort=()=>reject(tx.error);
    const req=fn(tx.objectStore('tracks'));
    tx.oncomplete=()=>resolve(req?.result);
  });
}
export const allSaved=()=>transaction('readonly',s=>s.getAll());
export const forget=key=>transaction('readwrite',s=>s.delete(key));
export const saveTracks=tracks=>transaction('readwrite',s=>{
  for(const {key,file,raw} of tracks)s.put({key,file,raw});
});
export function identity(file){
  return [file.name,file.size,file.lastModified,file.webkitRelativePath||''].join('|');
}
export function related(song,lyrics){
  const stem=f=>(f.webkitRelativePath||f.name).replace(/\.[^.]+$/,'').trim().toLowerCase();
  return stem(song)===stem(lyrics);
}
export function resumeList(library,session){
  const order=(session.order||[]).map(key=>library.get(key)).filter(Boolean);
  const list=order.length?order:[...library.values()];
  const current=list.find(t=>t.key===session.key);
  return {list,current:current||list[0],at:current?Number(session.at)||0:0};
}
export function filtered(tracks,q){
  const words=q.trim().toLowerCase().split(/\s+/);
  return tracks.filter(t=>{
    const text=[t.title,t.artist,t.album,t.file.name].join(' ').toLowerCase();
    return words.every(word=>text.includes(word));
  });
}
export function moveNext(list,now,item){
  if(now===item)return [...list];
  const next=list.filter(track=>track!==item);
  next.splice(next.indexOf(now)+1,0,item);
  return next;
}
export function albumGroups(tracks){
  const groups=new Map();
  for(const t of tracks){
    const album=t.album||t.file.webkitRelativePath?.split('/').at(-2)||'Unknown album';
    if(!groups.has(album))groups.set(album,[]);
    groups.get(album).push(t);
  }
  return groups;
}
