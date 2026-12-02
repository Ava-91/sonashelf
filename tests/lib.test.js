import test from "node:test";
import assert from "node:assert/strict";
import { createTrackId, filterTracks, normalizeTrack, toCsv, upsertTrack, validateImport } from "../src/lib.js";

const sample = {
  title: "  Blue   Monday ",
  artist: "New Order",
  source: "Spotify",
  pageUrl: "https://open.spotify.com/track/example",
  artworkUrl: "https://i.scdn.co/image/example"
};

test("normalizes whitespace and accepts safe web URLs", () => {
  const track = normalizeTrack(sample);
  assert.equal(track.title, "Blue Monday");
  assert.equal(track.artist, "New Order");
  assert.match(track.id, /^track-/);
});

test("rejects missing titles and non-http page URLs", () => {
  assert.equal(normalizeTrack({ ...sample, title: "" }), null);
  assert.equal(normalizeTrack({ ...sample, pageUrl: "javascript:alert(1)" }), null);
});

test("stable identity ignores whitespace differences", () => {
  assert.equal(createTrackId(sample), createTrackId({ ...sample, title: "Blue Monday" }));
});

test("upsert adds once and does not duplicate an existing track", () => {
  const first = upsertTrack([], sample);
  const second = upsertTrack(first.library, sample);
  assert.equal(first.added, true);
  assert.equal(second.added, false);
  assert.equal(second.library.length, 1);
});

test("search filters title, artist, and platform case-insensitively", () => {
  const tracks = [normalizeTrack(sample), normalizeTrack({ ...sample, title: "Enjoy the Silence", artist: "Depeche Mode", pageUrl: "https://music.youtube.com/watch?v=1", source: "YouTube Music" })];
  assert.equal(filterTracks(tracks, "new order").length, 1);
  assert.equal(filterTracks(tracks, "YOUTUBE").length, 1);
});

test("CSV output escapes quotes and commas", () => {
  const csv = toCsv([{ ...normalizeTrack(sample), title: 'A "quoted", title' }]);
  assert.match(csv, /""quoted"", title/);
});

test("import validates an array and skips invalid entries", () => {
  assert.equal(validateImport([sample, { title: "bad" }]).length, 1);
  assert.throws(() => validateImport({ title: "not an array" }));
  assert.throws(() => validateImport(Array(5001).fill(sample)));
});
