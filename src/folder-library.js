import { fingerprintAudio, findAudioDuplicate } from "./fingerprint.js";
import { saveAudio, listAudio, saveSetting, getSetting } from "./media-db.js";
let activeObserver = null;
let scanInProgress = false;

export async function chooseMusicFolder() {
  if (!("showDirectoryPicker" in globalThis)) throw new Error("Folder access is not supported in this browser. Use the local-file importer instead.");
  const handle = await showDirectoryPicker({ mode: "readwrite" });
  await saveSetting("music-folder-handle", handle);
  return handle.name;
}

export async function startFolderWatch(onChange = () => {}) {
  if (typeof globalThis.FileSystemObserver !== "function") {
    throw new Error("Live folder watching is not supported by this browser. Use Scan chosen folder when you want to check for new files.");
  }
  const handle = await getSetting("music-folder-handle");
  if (!handle) throw new Error("Choose a music folder first.");
  let permission = await handle.queryPermission({ mode: "read" });
  if (permission !== "granted") permission = await handle.requestPermission({ mode: "read" });
  if (permission !== "granted") throw new Error("Folder permission was not granted.");
  activeObserver?.disconnect();
  activeObserver = new FileSystemObserver(() => {
    if (scanInProgress) return;
    scanMusicFolder().then(result => onChange(result)).catch(error => onChange({error:error.message}));
  });
  await activeObserver.observe(handle, { recursive: true });
  return handle.name;
}

export async function stopFolderWatch() {
  activeObserver?.disconnect();
  activeObserver = null;
}

export async function scanMusicFolder(onProgress = () => {}) {
  const handle = await getSetting("music-folder-handle");
  if (!handle) throw new Error("Choose a music folder first.");
  let permission = await handle.queryPermission({ mode: "read" });
  if (permission !== "granted") permission = await handle.requestPermission({ mode: "read" });
  if (permission !== "granted") throw new Error("Folder permission was not granted.");
  if (scanInProgress) return {added:0,skipped:0};
  scanInProgress = true;
  try {
    const stored = await listAudio();
    const existing = new Set(stored.map(item=>item.relativePath));
    let added = 0, skipped = 0;
    async function visit(directory, prefix = "") {
      for await (const [name, entry] of directory.entries()) {
        const relativePath = prefix ? prefix + "/" + name : name;
        if (entry.kind === "directory") { await visit(entry, relativePath); continue; }
        if (!/\.(mp3|wav|flac|m4a|aac|ogg|opus)$/i.test(name)) continue;
        if (existing.has(relativePath)) { skipped++; continue; }
        const file = await entry.getFile();
        const fingerprint = await fingerprintAudio(file);
        existing.add(relativePath);
        const duplicate = await findAudioDuplicate(stored, fingerprint);
        if (duplicate) { skipped++; continue; }
        const record = {
          id: crypto.randomUUID(), name, relativePath, type:file.type, size:file.size, blob:file,
          fingerprint: fingerprint.fingerprint, fingerprintRaw: fingerprint.fingerprintRaw,
          fingerprintAlgorithm: fingerprint.algorithm, sha256: fingerprint.sha256,
          duration: fingerprint.duration, addedAt:Date.now(), source:"folder"
        };
        await saveAudio(record);
        stored.push(record);
        added++;
        onProgress("Imported " + added + " file(s)…");
      }
    }
    await visit(handle);
    return { added, skipped };
  } finally { scanInProgress = false; }
}
