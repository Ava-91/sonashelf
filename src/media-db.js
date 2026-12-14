const DB_NAME = "sonashelf-media";
const DB_VERSION = 1;
let databasePromise;

function openDatabase() {
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("audio")) db.createObjectStore("audio", { keyPath: "id" });
      if (!db.objectStoreNames.contains("playlists")) db.createObjectStore("playlists", { keyPath: "id" });
      if (!db.objectStoreNames.contains("settings")) db.createObjectStore("settings", { keyPath: "key" });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        databasePromise = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error || new Error("Could not open the SonaShelf media database."));
  }).catch(error => {
    databasePromise = null;
    throw error;
  });
  return databasePromise;
}

async function request(store, mode, action) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    let operation;
    let result;

    try {
      operation = action(tx.objectStore(store));
    } catch (error) {
      reject(error);
      try { tx.abort(); } catch {}
      return;
    }

    operation.onsuccess = () => {
      result = operation.result;
    };
    operation.onerror = () => {
      reject(operation.error || tx.error || new Error("IndexedDB request failed."));
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || operation.error || new Error("IndexedDB transaction was aborted."));
  });
}

export const saveAudio = record => request("audio", "readwrite", store => store.put(record));
export const listAudio = () => request("audio", "readonly", store => store.getAll());
export const getAudio = id => request("audio", "readonly", store => store.get(id));
export const deleteAudio = id => request("audio", "readwrite", store => store.delete(id));
export const savePlaylist = record => request("playlists", "readwrite", store => store.put(record));
export const listPlaylists = () => request("playlists", "readonly", store => store.getAll());
export const saveSetting = (key, value) => request("settings", "readwrite", store => store.put({ key, value }));
export const getSetting = async key => (await request("settings", "readonly", store => store.get(key)))?.value;
