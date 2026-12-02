import test from "node:test";
import assert from "node:assert/strict";
import { originPermissionPattern, validateDirectAudioUrl } from "../src/audio.js";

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
