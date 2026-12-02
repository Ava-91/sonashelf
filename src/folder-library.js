import { fingerprintAudio } from "./fingerprint.js";
import { saveAudio, listAudio, saveSetting, getSetting } from "./media-db.js";
export async function chooseMusicFolder() {
  if (!("showDirectoryPicker" in globalThis)) throw new Error("Folder access is not supported in this browser. Use the local-file importer instead.");
  const handle = await showDirectoryPicker({ mode: "readwrite" });
  await saveSetting("music-folder-handle", handle);
  return handle.name;
}
export async function scanMusicFolder(onProgress = () => {}) {
  const handle = await getSetting("music-folder-handle");
  if (!handle) throw new Error("Choose a music folder first.");
  let permission = await handle.queryPermission({ mode: "read" });
  if (permission !== "granted") permission = await handle.requestPermission({ mode: "read" });
  if (permission !== "granted") throw new Error("Folder permission was not granted.");
  const existing = new Set((await listAudio()).map(item=>item.relativePath));
  let added = 0, skipped = 0;
  for await (const [name, entry] of handle.entries()) {
    if (entry.kind !== "file" || !/\.(mp3|wav|flac|m4a|aac|ogg|opus)$/i.test(name)) continue;
    const relativePath = name;
    if (existing.has(relativePath)) { skipped++; continue; }
    const file = await entry.getFile();
    const fingerprint = await fingerprintAudio(file);
    await saveAudio({ id: crypto.randomUUID(), name, relativePath, type:file.type, size:file.size, blob:file, fingerprint, addedAt:Date.now(), source:"folder" });
    added++;
    onProgress("Imported " + added + " file(s)…");
  }
  return { added, skipped };
}
