const IA_BASE = "https://archive.org";
const MAX_RESULTS = 12;
const AUDIO_EXTENSIONS = new Set([".mp3", ".wav", ".flac", ".ogg", ".oga", ".m4a", ".aac", ".opus", ".aiff", ".aif"]);

const ALLOWED_LICENSES = [
  { pattern: /creativecommons\.org\/publicdomain\/zero\//i, label: "CC0 1.0 — Public Domain Dedication" },
  { pattern: /creativecommons\.org\/publicdomain\/mark\//i, label: "Public Domain Mark" },
  { pattern: /creativecommons\.org\/licenses\/by\/(?:1\.0|2\.0|2\.5|3\.0|4\.0)\//i, label: "Creative Commons Attribution" },
  { pattern: /creativecommons\.org\/licenses\/by-sa\/(?:1\.0|2\.0|2\.5|3\.0|4\.0)\//i, label: "Creative Commons Attribution-ShareAlike" },
  { pattern: /creativecommons\.org\/licenses\/by-nc\/(?:1\.0|2\.0|2\.5|3\.0|4\.0)\//i, label: "Creative Commons Attribution-NonCommercial" },
  { pattern: /creativecommons\.org\/licenses\/by-nc-sa\/(?:1\.0|2\.0|2\.5|3\.0|4\.0)\//i, label: "Creative Commons Attribution-NonCommercial-ShareAlike" }
];

export function getAllowedLicense(licenseUrl) {
  if (typeof licenseUrl !== "string") return null;
  const match = ALLOWED_LICENSES.find(item => item.pattern.test(licenseUrl));
  return match ? { url: licenseUrl, label: match.label } : null;
}

export function listReusableAudioFiles(itemMetadata, maxBytes = 100 * 1024 * 1024) {
  const license = getAllowedLicense(itemMetadata?.metadata?.licenseurl);
  if (!license || !Array.isArray(itemMetadata?.files)) return [];
  return itemMetadata.files.filter(file => {
    if (!file || typeof file.name !== "string" || file.source !== "original") return false;
    if (file.private === true || file.private === "true") return false;
    const lower = file.name.toLowerCase();
    const extension = lower.slice(lower.lastIndexOf("."));
    if (!AUDIO_EXTENSIONS.has(extension)) return false;
    const size = Number(file.size || 0);
    return !size || size <= maxBytes;
  }).map(file => ({
    name: file.name,
    size: Number(file.size || 0),
    format: file.format || file.name.split(".").pop().toUpperCase()
  }));
}

export async function searchArchiveAudio(searchText, fetchImpl = fetch) {
  const term = String(searchText || "").trim();
  if (term.length < 2) throw new Error("Enter at least two characters to search Internet Archive.");
  if (term.length > 120) throw new Error("Search text must be 120 characters or fewer.");
  const safe = term.replace(/[\\"]/g, " ").replace(/\s+/g, " ").trim();
  const params = new URLSearchParams({
    q: 'mediatype:audio AND (title:"' + safe + '" OR creator:"' + safe + '")',
    rows: String(MAX_RESULTS),
    page: "1",
    output: "json"
  });
  for (const field of ["identifier", "title", "creator", "licenseurl", "year"]) params.append("fl[]", field);
  const response = await fetchImpl(IA_BASE + "/advancedsearch.php?" + params.toString(), {
    credentials: "omit",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error("Internet Archive search returned HTTP " + response.status + ".");
  const data = await response.json();
  const docs = data?.response?.docs;
  if (!Array.isArray(docs)) throw new Error("Internet Archive returned an unexpected search response.");
  return docs.filter(item => typeof item.identifier === "string" && /^[A-Za-z0-9._-]+$/.test(item.identifier))
    .map(item => ({
      identifier: item.identifier,
      title: String(item.title || item.identifier),
      creator: String(item.creator || "Unknown creator"),
      year: String(item.year || ""),
      license: getAllowedLicense(item.licenseurl),
      detailsUrl: IA_BASE + "/details/" + encodeURIComponent(item.identifier)
    }));
}

export async function getArchiveItem(identifier, fetchImpl = fetch) {
  if (typeof identifier !== "string" || !/^[A-Za-z0-9._-]+$/.test(identifier)) {
    throw new Error("Invalid Internet Archive item identifier.");
  }
  const response = await fetchImpl(IA_BASE + "/metadata/" + encodeURIComponent(identifier), {
    credentials: "omit",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error("Could not read Internet Archive item metadata (HTTP " + response.status + ").");
  const data = await response.json();
  if (!data?.metadata || data.metadata.identifier !== identifier) {
    throw new Error("Internet Archive item metadata did not match the requested item.");
  }
  const license = getAllowedLicense(data.metadata.licenseurl);
  if (!license) throw new Error("This item does not declare a supported reuse license, so SonaShelf will not offer its files.");
  const files = listReusableAudioFiles(data);
  if (!files.length) throw new Error("No original, downloadable audio files under 100 MB were found for this licensed item.");
  return {
    identifier,
    title: String(data.metadata.title || identifier),
    creator: String(data.metadata.creator || "Unknown creator"),
    year: String(data.metadata.year || data.metadata.date || ""),
    license,
    rights: String(data.metadata.rights || ""),
    artworkUrl: IA_BASE + "/services/img/" + encodeURIComponent(identifier),
    detailsUrl: IA_BASE + "/details/" + encodeURIComponent(identifier),
    files
  };
}

export function archiveDownloadUrl(identifier, filename) {
  if (!/^[A-Za-z0-9._-]+$/.test(String(identifier || ""))) throw new Error("Invalid Internet Archive identifier.");
  if (typeof filename !== "string" || !filename || filename.includes("/") || filename.includes("\\")) {
    throw new Error("Invalid Internet Archive filename.");
  }
  return IA_BASE + "/download/" + encodeURIComponent(identifier) + "/" + encodeURIComponent(filename);
}
