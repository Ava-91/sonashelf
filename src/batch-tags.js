import { prependId3Tag } from "./id3.js";
import { getAudio, saveAudio } from "./media-db.js";
export async function updateStoredMp3Tags(id, metadata, artwork = null) {
  const record = await getAudio(id);
  if (!record || !record.blob) throw new Error("Stored audio file was not found.");
  if (!/\.mp3$/i.test(record.name)) throw new Error("Batch tag editing currently supports MP3 files only.");
  const bytes = new Uint8Array(await record.blob.arrayBuffer());
  let offset = 0;
  if (bytes[0]===0x49 && bytes[1]===0x44 && bytes[2]===0x33) {
    offset = 10 + ((bytes[6]&0x7f)<<21) + ((bytes[7]&0x7f)<<14) + ((bytes[8]&0x7f)<<7) + (bytes[9]&0x7f);
  }
  const audioBytes = bytes.slice(Math.min(offset,bytes.length));
  const blob = new Blob([prependId3Tag(audioBytes, metadata, artwork)], {type:"audio/mpeg"});
  await saveAudio({...record, blob, metadata, taggedAt:Date.now(), fingerprint:await hashBlob(blob)});
  return blob;
}
async function hashBlob(blob) {
  const digest=await crypto.subtle.digest("SHA-256",await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
}
