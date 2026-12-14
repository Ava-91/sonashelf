const QUEUE_KEY = "sonashelf.download-queue.v1";
const api = globalThis.browser ?? globalThis.chrome;
export async function readQueue() {
  const value = await api.storage.local.get(QUEUE_KEY);
  return Array.isArray(value[QUEUE_KEY]) ? value[QUEUE_KEY] : [];
}
async function writeQueue(queue) { await api.storage.local.set({[QUEUE_KEY]:queue}); }
export async function enqueueDownload(url, filename) {
  const queue = await readQueue();
  const existing = queue.find(item =>
    item.url === url && ["queued", "downloading", "paused", "interrupted"].includes(item.status)
  );
  if (existing) return existing.id;
  const id = crypto.randomUUID();
  queue.unshift({id,url,filename,status:"queued",createdAt:Date.now(),downloadId:null,error:""});
  await writeQueue(queue);
  await api.runtime.sendMessage({type:"SONASHELF_QUEUE_START",id}).catch(()=>{});
  return id;
}
export async function controlDownload(id, action) {
  const queue=await readQueue(), item=queue.find(entry=>entry.id===id);
  if (!item) return;
  await api.runtime.sendMessage({type:"SONASHELF_QUEUE_CONTROL",id,action});
}
export async function clearFinishedDownloads() {
  await writeQueue((await readQueue()).filter(item=>!["completed","cancelled","failed"].includes(item.status)));
}
