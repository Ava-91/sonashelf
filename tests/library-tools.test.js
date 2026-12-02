import test from "node:test";
import assert from "node:assert/strict";
import { analyzeLibrary, formatTrackFilename } from "../src/library-tools.js";
const track = (id, overrides = {}) => ({
  id, title: "Blue Monday", artist: "New Order", source: "Spotify",
  pageUrl: "https://open.spotify.com/track/" + id,
  artworkUrl: "https://example.com/cover.jpg", ...overrides
});
test("health check reports missing fields and metadata duplicates", () => {
  const result = analyzeLibrary([track("one"), track("two"), track("three", { title: "", artist: "", artworkUrl: "" })]);
  assert.equal(result.total, 3);
  assert.equal(result.duplicates.length, 1);
  assert.equal(result.duplicateTrackCount, 2);
  assert.ok(result.issues.some(issue => issue.type === "missing-title"));
  assert.ok(result.issues.some(issue => issue.type === "missing-artwork"));
});
test("empty library has no issues", () => {
  assert.equal(analyzeLibrary([]).issueCount, 0);
  assert.deepEqual(analyzeLibrary([]).duplicates, []);
});
test("filename templates replace fields and sanitize unsafe characters", () => {
  assert.equal(formatTrackFilename({ artist: "A/B", title: "Song: One" }), "A_B - Song_ One.mp3");
  assert.equal(formatTrackFilename({ title: "Only title" }, "{artist}_{title}.mp3"), "Unknown artist_Only title.mp3");
});
