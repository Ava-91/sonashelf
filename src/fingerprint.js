const MAX_FINGERPRINT_BYTES = 100 * 1024 * 1024;
const MAX_AUDIO_SECONDS = 45 * 60;
const MAX_MATCH_SCORE = 10;
const MATCH_COVERAGE_THRESHOLD = 0.8;

let enginePromise;
async function getChromaprint() {
  if (!enginePromise) {
    enginePromise = (async () => {
      const engine = await import("../vendor/chromaprint/rusty_chromaprint_wasm.js");
      await engine.default(new URL("../vendor/chromaprint/rusty_chromaprint_wasm_bg.wasm", import.meta.url));
      return engine;
    })().catch(error => {
      enginePromise = null;
      throw new Error("Chromaprint could not be loaded. Rebuild SonaShelf and try again. " + (error?.message || ""));
    });
  }
  return enginePromise;
}

function toMonoPcm(audioBuffer) {
  const channels = Array.from({ length: audioBuffer.numberOfChannels }, (_, index) => audioBuffer.getChannelData(index));
  const mono = new Int16Array(audioBuffer.length);
  for (let i = 0; i < audioBuffer.length; i++) {
    let sample = 0;
    for (const channel of channels) sample += channel[i] || 0;
    sample /= channels.length;
    mono[i] = Math.round(Math.max(-1, Math.min(1, sample)) * (sample < 0 ? 32768 : 32767));
  }
  return mono;
}

/**
 * Create a genuine Chromaprint (AcoustID test2 preset) fingerprint.
 * Audio is decoded locally with Web Audio; no audio bytes leave the device.
 */
export async function fingerprintAudio(blob) {
  if (!(blob instanceof Blob) || !blob.size || blob.size > MAX_FINGERPRINT_BYTES) {
    throw new Error("Choose a non-empty audio file up to 100 MB.");
  }
  const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioContextClass) throw new Error("This browser does not support local audio decoding.");
  const context = new AudioContextClass();
  let audioBuffer;
  try {
    audioBuffer = await context.decodeAudioData(await blob.arrayBuffer());
  } catch {
    throw new Error("This audio format cannot be decoded by this browser.");
  } finally {
    if (context.state !== "closed") await context.close();
  }
  if (!audioBuffer.length || audioBuffer.duration > MAX_AUDIO_SECONDS) {
    throw new Error("Audio must be between 0 and 45 minutes long.");
  }

  const [engine, digest] = await Promise.all([
    getChromaprint(),
    crypto.subtle.digest("SHA-256", await blob.arrayBuffer())
  ]);
  const pcm = toMonoPcm(audioBuffer);
  const printer = new engine.Fingerprinter();
  printer.start(audioBuffer.sampleRate, 1);
  const chunkSize = 262144;
  for (let offset = 0; offset < pcm.length; offset += chunkSize) {
    printer.consume(pcm.subarray(offset, Math.min(offset + chunkSize, pcm.length)));
  }
  printer.finish();

  return {
    algorithm: "chromaprint-test2",
    fingerprint: printer.getCompressedFingerprint(),
    fingerprintRaw: Array.from(printer.getFingerprint()),
    duration: audioBuffer.duration,
    sampleRate: audioBuffer.sampleRate,
    sha256: [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("")
  };
}

/**
 * Compare a new fingerprint against managed records. Old SHA-256-only records
 * remain compatible for exact matches while newly fingerprinted files use
 * Chromaprint's segment matcher for re-encoded copies.
 */
export async function findAudioDuplicate(records, candidate) {
  if (!candidate?.fingerprintRaw?.length) throw new Error("A Chromaprint fingerprint is required.");
  const exact = records.find(record =>
    (record.sha256 && record.sha256 === candidate.sha256) ||
    (!record.fingerprintRaw && record.fingerprint === candidate.sha256)
  );
  if (exact) return { match: exact, kind: "exact" };

  const engine = await getChromaprint();
  let bestMatch = null;
  for (const record of records) {
    if (!Array.isArray(record.fingerprintRaw) || !record.fingerprintRaw.length) continue;
    const result = engine.matchFingerprints(candidate.fingerprintRaw, record.fingerprintRaw);
    const segments = result?.segments ?? result ?? [];
    const shorterDuration = Math.min(candidate.duration || 0, record.duration || 0);
    const best = chooseBestMatchSegment(segments, shorterDuration);
    if (!best) continue;
    if (!bestMatch || best.score < bestMatch.score ||
      (best.score === bestMatch.score && best.duration > bestMatch.duration)) {
      bestMatch = { match: record, kind: "acoustic", score: best.score, duration: best.duration };
    }
  }
  return bestMatch;
}

/**
 * Select the strongest sufficiently long Chromaprint segment.
 * Lower bit-error scores mean a closer acoustic match.
 */
export function chooseBestMatchSegment(segments, shorterDuration) {
  if (!Array.isArray(segments) || !Number.isFinite(shorterDuration) || shorterDuration <= 0) return null;
  return segments
    .filter(segment => Number.isFinite(segment.score) && segment.score >= 0 &&
      segment.score <= MAX_MATCH_SCORE && Number.isFinite(segment.duration) &&
      segment.duration >= shorterDuration * MATCH_COVERAGE_THRESHOLD)
    .sort((a, b) => a.score - b.score || b.duration - a.duration)[0] ?? null;
}
