export function analyzeLibrary(library) {
  const tracks = Array.isArray(library) ? library : [];
  const issues = [];
  const groups = new Map();
  for (const track of tracks) {
    const title = clean(track?.title), artist = clean(track?.artist);
    if (!title) issues.push({ type: "missing-title", track, message: "Missing title" });
    if (!artist) issues.push({ type: "missing-artist", track, message: "Missing artist" });
    if (!safeHttpUrl(track?.artworkUrl)) issues.push({ type: "missing-artwork", track, message: "Missing or invalid artwork URL" });
    if (!clean(track?.source)) issues.push({ type: "missing-source", track, message: "Missing source label" });
    if (title && artist) {
      const key = [title, artist].map(value => value.toLocaleLowerCase()).join("|");
      const group = groups.get(key) || [];
      group.push(track);
      groups.set(key, group);
    }
  }
  const duplicates = [...groups.values()].filter(group => group.length > 1);
  return {
    total: tracks.length, issueCount: issues.length, issues, duplicates,
    duplicateTrackCount: duplicates.reduce((sum, group) => sum + group.length, 0),
    healthyCount: Math.max(0, tracks.length - new Set(issues.map(issue => issue.track?.id)).size)
  };
}
export function formatTrackFilename(metadata, template = "{artist} - {title}.mp3") {
  const values = {
    artist: clean(metadata?.artist) || "Unknown artist",
    title: clean(metadata?.title) || "Untitled",
    album: clean(metadata?.album) || "Unknown album",
    year: clean(metadata?.year)
  };
  const rendered = String(template).replace(/\{(artist|title|album|year)\}/g, (_match, key) => values[key]);
  const safe = rendered.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/\s+/g, " ").trim();
  return (safe.replace(/\.+$/g, "") || "Untitled.mp3").slice(0, 180);
}
function clean(value) { return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : ""; }
function safeHttpUrl(value) {
  try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; }
  catch { return ""; }
}
