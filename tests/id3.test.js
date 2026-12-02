import test from "node:test";
import assert from "node:assert/strict";
import { buildId3Tag, prependId3Tag } from "../src/id3.js";

function frameIds(tag) {
  const ids = [];
  let offset = 10;
  while (offset + 10 <= tag.length) {
    const id = new TextDecoder().decode(tag.slice(offset, offset + 4));
    const size = new DataView(tag.buffer, tag.byteOffset + offset + 4, 4).getUint32(0, false);
    if (!/^[A-Z0-9]{4}$/.test(id) || !size) break;
    ids.push(id);
    offset += 10 + size;
  }
  return ids;
}

test("creates an ID3v2.3 tag with title, artist, album and date frames", () => {
  const tag = buildId3Tag({
    title: "Blue Monday",
    artist: "New Order",
    album: "Power, Corruption & Lies",
    year: "1983",
    trackNumber: "1"
  });
  assert.equal(new TextDecoder().decode(tag.slice(0, 3)), "ID3");
  assert.deepEqual(frameIds(tag), ["TIT2", "TPE1", "TALB", "TRCK", "TDRC"]);
  const titleSize = new DataView(tag.buffer, tag.byteOffset + 14, 4).getUint32(0, false);
  assert.deepEqual([...tag.slice(20 + titleSize - 2, 20 + titleSize)], [0, 0]);
});

test("embeds JPEG artwork as an APIC frame", () => {
  const tag = buildId3Tag(
    { title: "Artwork test" },
    { mime: "image/jpeg", bytes: new Uint8Array([0xff, 0xd8, 0xff]).buffer }
  );
  assert.ok(frameIds(tag).includes("APIC"));
});

test("ignores unsupported artwork formats", () => {
  const tag = buildId3Tag(
    { title: "Artwork test" },
    { mime: "image/webp", bytes: new Uint8Array([1, 2, 3]).buffer }
  );
  assert.ok(!frameIds(tag).includes("APIC"));
});

test("prepends the ID3 tag before MP3 frame bytes", () => {
  const output = prependId3Tag(new Uint8Array([0xff, 0xfb, 0x90, 0x64]), { title: "Test" });
  assert.equal(new TextDecoder().decode(output.slice(0, 3)), "ID3");
  assert.deepEqual([...output.slice(-4)], [0xff, 0xfb, 0x90, 0x64]);
});

test("preserves Internet Archive licence and source attribution in user text frames", () => {
  const tag = buildId3Tag({
    title: "Archive track",
    licenseLabel: "Creative Commons Attribution",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    sourceUrl: "https://archive.org/details/demo-item"
  });
  assert.equal(frameIds(tag).filter(id => id === "TXXX").length, 2);
});
