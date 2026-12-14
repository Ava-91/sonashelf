import { prependId3Tag } from "./id3.js";

const MAX_AUDIO_BYTES = 100 * 1024 * 1024;
const MAX_ARTWORK_BYTES = 10 * 1024 * 1024;
const MAX_DURATION_SECONDS = 45 * 60;
const BLOCK_SIZE = 1152;
const BLOCKED_HOSTS = [
  "open.spotify.com",
  "spotify.com",
  "music.youtube.com",
  "youtube.com",
  "youtu.be",
  "soundcloud.com"
];

export function validateDirectAudioUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Enter a valid direct audio-file URL.");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Only public HTTP or HTTPS file URLs are supported.");
  }
  const host = url.hostname.toLowerCase();
  if (BLOCKED_HOSTS.some(blocked => host === blocked || host.endsWith("." + blocked))) {
    throw new Error("Streaming-platform pages are not download sources. Use an authorized direct file URL or import a local file.");
  }
  return url;
}

export function originPermissionPattern(value) {
  const url = value instanceof URL ? value : validateDirectAudioUrl(value);
  return url.origin + "/*";
}

export async function fetchAuthorizedAudio(value, onProgress = () => {}) {
  const url = validateDirectAudioUrl(value);
  onProgress("Downloading the direct audio file…");
  const response = await fetch(url.href, {
    credentials: "omit",
    redirect: "follow",
    signal: AbortSignal.timeout(60000)
  });
  if (!response.ok) throw new Error("The audio server returned HTTP " + response.status + ".");
  const finalUrl = new URL(response.url);
  if (!["http:", "https:"].includes(finalUrl.protocol) || finalUrl.username || finalUrl.password ||
      BLOCKED_HOSTS.some(host => finalUrl.hostname === host || finalUrl.hostname.endsWith("." + host))) {
    throw new Error("The download redirected to a blocked streaming-platform URL.");
  }
  const contentType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const length = Number(response.headers.get("content-length") || 0);
  if (Number.isFinite(length) && length > MAX_AUDIO_BYTES) throw new Error("Audio files are limited to 100 MB.");
  if (contentType && !contentType.startsWith("audio/") &&
      !["application/octet-stream", "binary/octet-stream"].includes(contentType)) {
    throw new Error("That URL did not return an audio file.");
  }
  const blob = await readResponseBlob(response, MAX_AUDIO_BYTES, "Audio files");
  if (!blob.size) throw new Error("The downloaded file is empty or larger than 100 MB.");
  const effectiveType = (blob.type || contentType || "").toLowerCase();
  if (!effectiveType.startsWith("audio/") && !["application/octet-stream", "binary/octet-stream"].includes(effectiveType)) {
    throw new Error("The downloaded content is not recognized as audio.");
  }
  return new File([blob], fileNameFromUrl(finalUrl), { type: effectiveType || "audio/*" });
}

export async function fetchArtworkFromUrl(value) {
  let url;
  try { url = new URL(value); }
  catch { throw new Error("Enter a valid artwork URL."); }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new Error("Artwork URL must be a public HTTP or HTTPS URL.");
  }
  const response = await fetch(url.href, {
    credentials: "omit",
    redirect: "follow",
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error("Could not load artwork (HTTP " + response.status + ").");
  const finalUrl = new URL(response.url || url.href);
  if (!["http:", "https:"].includes(finalUrl.protocol) || finalUrl.username || finalUrl.password) {
    throw new Error("Artwork redirected to an invalid URL.");
  }
  const contentType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!["image/jpeg", "image/png"].includes(contentType)) {
    throw new Error("Embedded artwork must be a JPEG or PNG image.");
  }
  const blob = await readResponseBlob(response, MAX_ARTWORK_BYTES, "Artwork");
  return validateArtwork(blob);
}

export async function readResponseBlob(response, maxBytes, label) {
  const contentLength = Number(response.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error(label + " must be " + Math.floor(maxBytes / (1024 * 1024)) + " MB or smaller.");
  }

  if (!response.body?.getReader) {
    const blob = await response.blob();
    if (blob.size > maxBytes) {
      throw new Error(label + " must be " + Math.floor(maxBytes / (1024 * 1024)) + " MB or smaller.");
    }
    return blob;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error(label + " must be " + Math.floor(maxBytes / (1024 * 1024)) + " MB or smaller.");
      }
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  }
  return new Blob(chunks, { type: response.headers.get("content-type") || "" });
}

export async function validateArtwork(blob) {
  if (!blob || blob.size > MAX_ARTWORK_BYTES) throw new Error("Artwork must be 10 MB or smaller.");
  const mime = (blob.type || "").toLowerCase().split(";")[0];
  if (!["image/jpeg", "image/png"].includes(mime)) {
    throw new Error("Embedded artwork must be a JPEG or PNG image.");
  }
  return { mime, bytes: await blob.arrayBuffer() };
}

export async function createTaggedMp3(audioFile, metadata, artwork = null, onProgress = () => {}) {
  if (!(audioFile instanceof Blob) || !audioFile.size) throw new Error("Choose a non-empty audio file.");
  if (audioFile.size > MAX_AUDIO_BYTES) throw new Error("Audio files are limited to 100 MB.");
  if (!String(metadata.title || "").trim()) throw new Error("Track title is required.");

  onProgress("Preparing the MP3 encoder…");
  const Mp3Encoder = await loadMp3Encoder();
  const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioContextClass) throw new Error("This browser does not support local audio decoding.");

  const context = new AudioContextClass();
  try {
    onProgress("Decoding audio locally…");
    const buffer = await context.decodeAudioData(await audioFile.arrayBuffer());
    if (!Number.isFinite(buffer.duration) || buffer.duration <= 0 || buffer.duration > MAX_DURATION_SECONDS) {
      throw new Error("Audio duration must be between 1 second and 45 minutes.");
    }

    const channels = buffer.numberOfChannels > 1 ? 2 : 1;
    const encoder = new Mp3Encoder(channels, buffer.sampleRate, 192);
    const left = floatToInt16(buffer.getChannelData(0));
    const right = channels === 2 ? floatToInt16(buffer.getChannelData(1)) : null;
    const chunks = [];
    const total = left.length;

    onProgress("Encoding MP3 (192 kbps)…");
    for (let offset = 0; offset < total; offset += BLOCK_SIZE) {
      const leftChunk = left.subarray(offset, Math.min(offset + BLOCK_SIZE, total));
      const rightChunk = right?.subarray(offset, Math.min(offset + BLOCK_SIZE, total));
      const encoded = channels === 2
        ? encoder.encodeBuffer(leftChunk, rightChunk)
        : encoder.encodeBuffer(leftChunk);
      if (encoded?.length) chunks.push(new Uint8Array(encoded));
      if (offset === 0 || offset % (BLOCK_SIZE * 128) === 0) {
        onProgress("Encoding MP3… " + Math.min(99, Math.round((offset / total) * 100)) + "%");
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    }
    const finalChunk = encoder.flush();
    if (finalChunk?.length) chunks.push(new Uint8Array(finalChunk));

    const rawMp3 = new Blob(chunks, { type: "audio/mpeg" });
    const taggedBytes = prependId3Tag(await rawMp3.arrayBuffer(), metadata, artwork);
    onProgress("Preparing your tagged MP3…");
    return new Blob([taggedBytes], { type: "audio/mpeg" });
  } finally {
    await context.close().catch(() => {});
  }
}

function floatToInt16(samples) {
  const output = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(1, samples[i]));
    output[i] = value < 0 ? value * 0x8000 : value * 0x7fff;
  }
  return output;
}

async function loadMp3Encoder() {
  if (globalThis.lamejs?.Mp3Encoder) return globalThis.lamejs.Mp3Encoder;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "../vendor/lamejs.iife.js";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Could not load the local MP3 encoder. Run npm install and npm run build again."));
    document.head.append(script);
  });
  if (!globalThis.lamejs?.Mp3Encoder) throw new Error("The MP3 encoder did not initialize correctly.");
  return globalThis.lamejs.Mp3Encoder;
}

function fileNameFromUrl(url) {
  const last = decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || "authorized-audio");
  return last.slice(0, 120) || "authorized-audio";
}
