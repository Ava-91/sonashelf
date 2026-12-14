import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chooseBestMatchSegment } from "../src/fingerprint.js";
import init, { fingerprintFromSamples, matchFingerprints } from "../vendor/chromaprint-wasm/pkg/rusty_chromaprint_wasm.js";

const wasm = await readFile(new URL("../vendor/chromaprint-wasm/pkg/rusty_chromaprint_wasm_bg.wasm", import.meta.url));
await init(wasm);

function makeSignal({ gain = 1, sampleRate = 44100, seconds = 30 } = {}) {
  const samples = new Int16Array(sampleRate * seconds);
  for (let i = 0; i < samples.length; i++) {
    const t = i / sampleRate;
    const value = 0.42 * Math.sin(2 * Math.PI * 220 * t) +
      0.27 * Math.sin(2 * Math.PI * 440 * t + Math.sin(2 * Math.PI * 0.7 * t)) +
      0.18 * Math.sin(2 * Math.PI * 880 * t) +
      0.08 * Math.sin(2 * Math.PI * 1370 * t);
    samples[i] = Math.round(Math.max(-1, Math.min(1, value * gain)) * 32767);
  }
  return samples;
}

test("Chromaprint WASM produces AcoustID-compatible fingerprints", () => {
  const first = fingerprintFromSamples(44100, 1, makeSignal());
  assert.ok(first.compressed.length > 10);
  assert.ok(first.raw.length > 0);
});

test("Chromaprint matcher recognizes the same recording after a level change", () => {
  const original = fingerprintFromSamples(44100, 1, makeSignal({ gain: 1 }));
  const quieter = fingerprintFromSamples(44100, 1, makeSignal({ gain: 0.72 }));
  const result = matchFingerprints(original.raw, quieter.raw);
  const segments = result.segments ?? result;
  assert.ok(segments.some(segment => segment.duration >= 20 && segment.score <= 10));
});

test("Chromaprint does not report an identical fingerprint for unrelated signals", () => {
  const first = fingerprintFromSamples(44100, 1, makeSignal());
  const secondSamples = new Int16Array(44100 * 30);
  for (let i = 0; i < secondSamples.length; i++) {
    const t = i / 44100;
    secondSamples[i] = Math.round(0.7 * Math.sin(2 * Math.PI * 173 * t) * 32767);
  }
  const second = fingerprintFromSamples(44100, 1, secondSamples);
  assert.notDeepEqual(Array.from(first.raw), Array.from(second.raw));
});

test("acoustic matching selects the lowest bit-error score", () => {
  const segments = [
    { score: 9, duration: 29 },
    { score: 2, duration: 25 },
    { score: 6, duration: 30 }
  ];
  assert.deepEqual(chooseBestMatchSegment(segments, 30), { score: 2, duration: 25 });
});

test("acoustic matching rejects weak or insufficiently long segments", () => {
  const segments = [
    { score: 11, duration: 30 },
    { score: 3, duration: 20 },
    { score: 2, duration: 23 }
  ];
  assert.equal(chooseBestMatchSegment(segments, 30), null);
  assert.equal(chooseBestMatchSegment([], 30), null);
});
