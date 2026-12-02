const DB_NAME = "sonashelf-media";
const DB_VERSION = 1;
let databasePromise;
function openDatabase() {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve,reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio", { keyPath: "id" });
      if (!db.objectStoreNames.contains("playlists")) db.createObjectStore("playlists", { keyPath: "id" });
      if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings", { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return databasePromise;
}
async function request(store, mode, action) {
  const db = await openDatabase();
  return new Promise((resolve,reject) => {
    const tx = db.transaction(store, mode);
    const req = action(tx.objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.onabort = () => reject(tx.error);
  });
}
export const saveAudio = record => request("audio","readwrite",s=>s.put(record));
export const listAudio = () => request("audio","readonly",s=>s.getAll());
export const getAudio = id => request("audio","readonly",s=>s.get(id));
export const deleteAudio = id => request("audio","readwrite",s=>s.delete(id));
export const savePlaylist = record => request("playlists","readwrite",s=>s.put(record));
export const listPlaylists = () => request("playlists","readonly",s=>s.getAll());
export const saveSetting = (key,value) => request("settings","readwrite",s=>s.put({key,value}));
export const getSetting = async key => (await request("settings","readonly",s=>s.get(key)))?.value;
