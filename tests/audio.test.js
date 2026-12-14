import test from "node:test";
import assert from "node:assert/strict";
import { originPermissionPattern, readResponseBlob, validateDirectAudioUrl } from "../src/audio.js";

test("accepts a direct HTTPS audio URL and scopes permission to its origin", () => {
  const url = validateDirectAudioUrl("https://downloads.example.net/audio/demo.wav?token=short-lived");
  assert.equal(url.hostname, "downloads.example.net");
  assert.equal(originPermissionPattern(url), "https://downloads.example.net/*");
});

test("rejects streaming platform page URLs", () => {
  for (const url of [
    "https://open.spotify.com/track/example",
    "https://music.youtube.com/watch?v=example",
    "https://soundcloud.com/artist/track"
  ]) assert.throws(() => validateDirectAudioUrl(url), /Streaming-platform pages/);
});

test("rejects non-web protocols and embedded credentials", () => {
  assert.throws(() => validateDirectAudioUrl("file:///C:/music.mp3"));
  assert.throws(() => validateDirectAudioUrl("https://user:pass@example.com/song.mp3"));
});

test("reads a bounded response stream into a Blob", async () => {
  const response = new Response(new Uint8Array([1, 2, 3]), {
    headers: { "content-type": "audio/mpeg" }
  });
  const blob = await readResponseBlob(response, 3, "Audio files");
  assert.equal(blob.size, 3);
  assert.equal(blob.type, "audio/mpeg");
});

test("rejects oversized responses before buffering their complete body", async () => {
  const response = new Response(new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(4));
      controller.close();
    }
  }), { headers: { "content-type": "audio/mpeg" } });
  await assert.rejects(readResponseBlob(response, 3, "Audio files"), /Audio files must be/);
});

test("rejects responses whose declared length exceeds the limit", async () => {
  const response = new Response(new Uint8Array([1]), {
    headers: { "content-length": "500", "content-type": "image/png" }
  });
  await assert.rejects(readResponseBlob(response, 10, "Artwork"), /Artwork must be/);
});
