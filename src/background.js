const api = globalThis.browser ?? globalThis.chrome;
const KEY = "sonashelf.download-queue.v1";
async function getQueue() { const data=await api.storage.local.get(KEY); return Array.isArray(data[KEY])?data[KEY]:[]; }
async function setQueue(queue) { await api.storage.local.set({[KEY]:queue}); }
async function patch(id,changes) { const queue=await getQueue(); const i=queue.findIndex(x=>x.id===id); if(i<0)return; queue[i]={...queue[i],...changes}; await setQueue(queue); }
async function start(id) {
  const queue=await getQueue(), item=queue.find(x=>x.id===id);
  if(!item || !["queued","interrupted"].includes(item.status)) return;
  try {
    const url=new URL(item.url);
    if(!["https:","http:"].includes(url.protocol) || url.username || url.password) throw new Error("Only public HTTP(S) direct URLs are allowed.");
    if(["open.spotify.com","music.youtube.com","youtube.com","youtu.be","soundcloud.com"].some(host=>url.hostname===host||url.hostname.endsWith("."+host))) throw new Error("Player pages are not direct audio downloads.");
    await patch(id,{status:"downloading",error:""});
    const downloadId=await api.downloads.download({url:url.href,filename:item.filename,saveAs:true,conflictAction:"uniquify"});
    await patch(id,{downloadId,status:"downloading"});
  } catch(error) { await patch(id,{status:"failed",error:String(error?.message||error)}); }
}
api.runtime.onMessage.addListener((message)=>{
  if(message?.type==="SONASHELF_QUEUE_START") return start(message.id);
  if(message?.type==="SONASHELF_QUEUE_CONTROL") return control(message.id,message.action);
});
async function control(id,action) {
  const item=(await getQueue()).find(x=>x.id===id);
  if(!item)return;
  if(action==="pause" && item.downloadId) await api.downloads.pause(item.downloadId);
  else if(action==="resume" && item.downloadId) await api.downloads.resume(item.downloadId);
  else if(action==="cancel" && item.downloadId) { await api.downloads.cancel(item.downloadId); await patch(id,{status:"cancelled"}); }
  else if(action==="retry") { await patch(id,{status:"queued",downloadId:null,error:""}); await start(id); }
}
api.downloads.onChanged.addListener(async delta=>{
  const queue=await getQueue(), item=queue.find(x=>x.downloadId===delta.id);
  if(!item)return;
  if(delta.state?.current==="complete") await patch(item.id,{status:"completed"});
  else if(delta.state?.current==="interrupted") await patch(item.id,{status:"interrupted",error:delta.error?.current||"Download interrupted"});
  if(delta.paused?.current===true) await patch(item.id,{status:"paused"});
  if(delta.paused?.current===false) await patch(item.id,{status:"downloading"});
});
api.runtime.onStartup?.addListener(async()=>{
  for(const item of await getQueue()) if(["queued","interrupted"].includes(item.status)) await start(item.id);
});
api.runtime.onInstalled?.addListener(async()=>{
  for(const item of await getQueue()) if(["queued","interrupted"].includes(item.status)) await start(item.id);
});
