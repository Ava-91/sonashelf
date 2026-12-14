import test from "node:test";
import assert from "node:assert/strict";

const QUEUE_KEY = "sonashelf.download-queue.v1";
let storedQueue = [];
const messages = [];

globalThis.browser = {
  storage: {
    local: {
      async get(key) { return { [key]: storedQueue }; },
      async set(value) { storedQueue = value[QUEUE_KEY]; }
    }
  },
  runtime: {
    async sendMessage(message) { messages.push(message); }
  }
};

const queueApi = await import("../src/download-queue.js");

test("persists a queued download and sends one background start message", async () => {
  const id = await queueApi.enqueueDownload("https://media.example/song.mp3", "song.mp3");
  assert.ok(id);
  assert.equal(storedQueue.length, 1);
  assert.equal(storedQueue[0].id, id);
  assert.equal(storedQueue[0].status, "queued");
  assert.deepEqual(messages, [{ type: "SONASHELF_QUEUE_START", id }]);
  assert.deepEqual(await queueApi.readQueue(), storedQueue);
});

test("does not add a second active queue entry for the same URL", async () => {
  storedQueue[0].status = "downloading";
  const duplicateId = await queueApi.enqueueDownload("https://media.example/song.mp3", "renamed.mp3");
  assert.equal(duplicateId, storedQueue[0].id);
  assert.equal(storedQueue.length, 1);
  assert.equal(messages.length, 1);
});

test("allows a completed URL to be queued again and clears finished entries", async () => {
  const previousId = storedQueue[0].id;
  storedQueue[0].status = "completed";
  const nextId = await queueApi.enqueueDownload("https://media.example/song.mp3", "song.mp3");
  assert.notEqual(nextId, previousId);
  assert.equal(storedQueue.length, 2);

  storedQueue.find(item => item.id === previousId).status = "completed";
  storedQueue.find(item => item.id === nextId).status = "failed";
  await queueApi.clearFinishedDownloads();
  assert.deepEqual(storedQueue, []);
});

test("forwards queue controls to the background worker", async () => {
  const id = await queueApi.enqueueDownload("https://media.example/another.mp3", "another.mp3");
  await queueApi.controlDownload(id, "pause");
  assert.deepEqual(messages.at(-1), { type: "SONASHELF_QUEUE_CONTROL", id, action: "pause" });
});
