export function parsePlaylist(text, filename = "playlist.m3u") {
  const input = String(text || "").replace(/^\uFEFF/, "");
  const ext = String(filename).toLowerCase().split(".").pop();
  const entries = [];
  if (ext === "pls") {
    const values = new Map();
    for (const line of input.split(/\r?\n/)) {
      const match = line.match(/^File(\d+)\s*=\s*(.+)$/i);
      if (match) values.set(Number(match[1]), match[2].trim());
    }
    for (const [index, url] of [...values].sort((a,b)=>a[0]-b[0])) {
      if (isSafePlaylistEntry(url)) entries.push({ title: decodeTitle(url), url, index });
    }
  } else {
    let title = "";
    for (const raw of input.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("#EXTINF:")) { title = line.slice(line.indexOf(",")+1).trim(); continue; }
      if (line.startsWith("#")) continue;
      if (isSafePlaylistEntry(line)) entries.push({ title: title || decodeTitle(line), url: line, index: entries.length+1 });
      title = "";
    }
  }
  return entries;
}
function isSafePlaylistEntry(value) {
  try {
    const url = new URL(value, "https://sonashelf.invalid");
    return ["https:","http:","file:"].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}
function decodeTitle(value) {
  try { const url = new URL(value, "https://sonashelf.invalid"); return decodeURIComponent(url.pathname.split("/").pop() || value); }
  catch { return String(value).split(/[\\/]/).pop() || "Untitled"; }
}
