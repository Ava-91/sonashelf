import test from "node:test";
import assert from "node:assert/strict";

const stores = new Map();
let abortNextTransaction = false;

const database = {
  objectStoreNames: {
    contains(name) { return stores.has(name); }
  },
  createObjectStore(name, options) {
    stores.set(name, { keyPath: options.keyPath, records: new Map() });
  },
  transaction(name) {
    const tx = {
      error: null,
      objectStore() {
        const store = stores.get(name);
        function schedule(action) {
          const request = {};
          queueMicrotask(() => {
            try {
              request.result = action();
              request.onsuccess?.();
              queueMicrotask(() => {
                if (abortNextTransaction) {
                  abortNextTransaction = false;
                  tx.error = new Error("simulated transaction abort");
                  tx.onabort?.();
                } else {
                  tx.oncomplete?.();
                }
              });
            } catch (error) {
              request.error = error;
              request.onerror?.();
              tx.error = error;
              tx.onabort?.();
            }
          });
          return request;
        }
        return {
          put(record) { return schedule(() => {
            const key = record[store.keyPath];
            store.records.set(key, record);
            return key;
          }); },
          get(key) { return schedule(() => store.records.get(key)); },
          getAll() { return schedule(() => [...store.records.values()]); },
          delete(key) { return schedule(() => store.records.delete(key)); }
        };
      },
      abort() {
        tx.error = new Error("simulated transaction abort");
        tx.onabort?.();
      }
    };
    return tx;
  },
  close() {}
};

globalThis.indexedDB = {
  open() {
    const request = {};
    queueMicrotask(() => {
      request.result = database;
      request.onupgradeneeded?.();
      request.onsuccess?.();
    });
    return request;
  }
};

const mediaDb = await import("../src/media-db.js");

test("persists and retrieves audio, playlists, and settings after transactions complete", async () => {
  await mediaDb.saveAudio({ id: "audio-1", name: "track.mp3" });
  assert.deepEqual(await mediaDb.getAudio("audio-1"), { id: "audio-1", name: "track.mp3" });
  assert.deepEqual(await mediaDb.listAudio(), [{ id: "audio-1", name: "track.mp3" }]);

  await mediaDb.savePlaylist({ id: "playlist-1", name: "Favorites" });
  assert.deepEqual(await mediaDb.listPlaylists(), [{ id: "playlist-1", name: "Favorites" }]);

  await mediaDb.saveSetting("theme", "dark");
  assert.equal(await mediaDb.getSetting("theme"), "dark");

  await mediaDb.deleteAudio("audio-1");
  assert.deepEqual(await mediaDb.listAudio(), []);
});

test("does not report a write as successful when its transaction aborts", async () => {
  abortNextTransaction = true;
  await assert.rejects(
    mediaDb.saveAudio({ id: "audio-aborted", name: "not-committed.mp3" }),
    /simulated transaction abort/
  );
});
