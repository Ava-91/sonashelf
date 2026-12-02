export const STORAGE_KEY = "sonashelf.library.v1";

export function normalizeTrack(input) {
  if (!input || typeof input !== "object") return null;
  const title = clean(input.title);
  const artist = clean(input.artist);
  const source = clean(input.source);
  const pageUrl = safeUrl(input.pageUrl);
  const artworkUrl = safeUrl(input.artworkUrl);
  if (!title || !pageUrl) return null;
  return {
    id: createTrackId({ title, artist, source, pageUrl }),
    title,
    artist,
    source: source || new URL(pageUrl).hostname,
    pageUrl,
    artworkUrl,
    savedAt: Number.isFinite(input.savedAt) ? input.savedAt : Date.now()
  };
}

export function createTrackId(track) {
  const identity = [
    clean(track.title).toLocaleLowerCase(),
    clean(track.artist).toLocaleLowerCase(),
    clean(track.source).toLocaleLowerCase(),
    safeUrl(track.pageUrl) || ""
  ].join("|");
  return "track-" + hashString(identity);
}

export function upsertTrack(library, input) {
  const track = normalizeTrack(input);
  if (!track) throw new Error("This page does not contain enough visible track metadata to save.");
  const current = Array.isArray(library) ? library : [];
  const existing = current.findIndex(item => item.id === track.id);
  if (existing >= 0) {
    const next = current.slice();
    next[existing] = { ...next[existing], ...track, savedAt: next[existing].savedAt };
    return { library: next, added: false, track: next[existing] };
  }
  return { library: [track, ...current], added: true, track };
}

export function filterTracks(library, query) {
  const needle = clean(query).toLocaleLowerCase();
  const tracks = Array.isArray(library) ? library : [];
  if (!needle) return tracks.slice();
  return tracks.filter(track =>
    [track.title, track.artist, track.source].some(value =>
      clean(value).toLocaleLowerCase().includes(needle)
    )
  );
}

export function toCsv(library) {
  const headers = ["title", "artist", "source", "pageUrl", "artworkUrl", "savedAt"];
  const rows = [headers, ...(Array.isArray(library) ? library : []).map(track =>
    headers.map(key => track[key] ?? "")
  )];
  return rows.map(row => row.map(csvCell).join(",")).join("\r\n");
}

export function validateImport(value) {
  if (!Array.isArray(value)) throw new Error("Import file must contain a JSON array.");
  if (value.length > 5000) throw new Error("Import is limited to 5,000 tracks.");
  return value.map(normalizeTrack).filter(Boolean);
}

function clean(value) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 500) : "";
}

function safeUrl(value) {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}

function csvCell(value) {
  const text = String(value ?? "");
  return '"' + text.replace(/"/g, '""') + '"';
}

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}
