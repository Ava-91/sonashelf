const MAX_FINGERPRINT_BYTES = 100 * 1024 * 1024;
export async function fingerprintAudio(blob) {
  if (!(blob instanceof Blob) || !blob.size || blob.size > MAX_FINGERPRINT_BYTES) {
    throw new Error("Choose a non-empty audio file up to 100 MB.");
  }
  const bytes = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2,"0")).join("");
}
export async function findExactAudioDuplicates(records, blob) {
  const fingerprint = await fingerprintAudio(blob);
  return {
    fingerprint,
    matches: records.filter(record => record.fingerprint === fingerprint)
  };
}
