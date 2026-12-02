import test from "node:test";
import assert from "node:assert/strict";
import {
  archiveDownloadUrl, getAllowedLicense, getArchiveItem,
  listReusableAudioFiles, searchArchiveAudio
} from "../src/internet-archive.js";

test("allows reuse licences that permit sharing/adaptation and rejects ND or missing licences", () => {
  assert.equal(getAllowedLicense("https://creativecommons.org/publicdomain/zero/1.0/").label, "CC0 1.0 — Public Domain Dedication");
  assert.match(getAllowedLicense("https://creativecommons.org/licenses/by/4.0/").label, /Attribution$/);
  assert.match(getAllowedLicense("https://creativecommons.org/licenses/by-sa/4.0/").label, /ShareAlike$/);
  assert.equal(getAllowedLicense("https://creativecommons.org/licenses/by-nd/4.0/"), null);
  assert.equal(getAllowedLicense(""), null);
});

test("only lists original audio files for items with a supported licence", () => {
  const item = {
    metadata: { licenseurl: "https://creativecommons.org/licenses/by/4.0/" },
    files: [
      { name: "song.mp3", source: "original", size: "2000", format: "MP3" },
      { name: "album.flac", source: "original", size: "3000", format: "FLAC" },
      { name: "preview.mp3", source: "derivative", size: "1000" },
      { name: "private.wav", source: "original", private: "true", size: "1000" },
      { name: "large.wav", source: "original", size: String(101 * 1024 * 1024) },
      { name: "cover.jpg", source: "original", size: "500" }
    ]
  };
  assert.deepEqual(listReusableAudioFiles(item).map(file => file.name), ["song.mp3", "album.flac"]);
  assert.deepEqual(listReusableAudioFiles({ ...item, metadata: { licenseurl: "unknown" } }), []);
});

test("builds safe Internet Archive download URLs", () => {
  assert.equal(
    archiveDownloadUrl("demo-item", "my song.mp3"),
    "https://archive.org/download/demo-item/my%20song.mp3"
  );
  assert.throws(() => archiveDownloadUrl("../bad", "song.mp3"));
  assert.throws(() => archiveDownloadUrl("demo-item", "../song.mp3"));
});

test("searches only audio items and returns declared licence metadata", async () => {
  let requested;
  const fakeFetch = async (url) => {
    requested = new URL(url);
    return {
      ok: true,
      json: async () => ({ response: { docs: [
        { identifier: "demo-item", title: "Demo", creator: "Artist", licenseurl: "https://creativecommons.org/licenses/by/4.0/" },
        { identifier: "../bad", title: "Invalid" }
      ] } })
    };
  };
  const results = await searchArchiveAudio('demo "artist"', fakeFetch);
  assert.match(requested.searchParams.get("q"), /^mediatype:audio AND/);
  assert.equal(results.length, 1);
  assert.equal(results[0].identifier, "demo-item");
  assert.equal(results[0].license.label, "Creative Commons Attribution");
});

test("rejects short queries and items without declared supported licences", async () => {
  await assert.rejects(() => searchArchiveAudio("x", async () => { throw new Error("should not run"); }), /at least two characters/);
  await assert.rejects(
    () => getArchiveItem("demo-item", async () => ({
      ok: true,
      json: async () => ({ metadata: { identifier: "demo-item", licenseurl: "unknown" }, files: [] })
    })),
    /does not declare a supported reuse license/
  );
});
