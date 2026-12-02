import { STORAGE_KEY, filterTracks, normalizeTrack, toCsv, upsertTrack, validateImport } from "../src/lib.js";

const api = globalThis.browser ?? globalThis.chrome;
const $ = selector => document.querySelector(selector);
let currentTrack = null;
let library = [];

async function readLibrary() {
  const stored = await api.storage.local.get(STORAGE_KEY);
  return Array.isArray(stored[STORAGE_KEY]) ? stored[STORAGE_KEY] : [];
}

async function writeLibrary(next) {
  library = next;
  await api.storage.local.set({ [STORAGE_KEY]: next });
  renderLibrary();
}

async function getCurrentTrack() {
  $("#current-status").textContent = "";
  $("#save-current").disabled = true;
  currentTrack = null;
  try {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab found.");
    const response = await api.tabs.sendMessage(tab.id, { type: "SONASHELF_GET_CURRENT_TRACK" });
    currentTrack = response?.track || null;
    renderCurrent();
  } catch {
    $("#current-track").innerHTML = '<div class="empty-art">♫</div><div class="track-copy"><strong>No supported track found</strong><span>Open a track on Spotify, YouTube Music, or SoundCloud.</span></div>';
    $("#current-status").textContent = "If the page just opened, refresh it and try again.";
  }
}

function renderCurrent() {
  const container = $("#current-track");
  if (!currentTrack) {
    container.innerHTML = '<div class="empty-art">♫</div><div class="track-copy"><strong>No track detected</strong><span>Start playing a track on a supported site.</span></div>';
    return;
  }
  container.replaceChildren(makeArtwork(currentTrack.artworkUrl), trackCopy(currentTrack));
  $("#save-current").disabled = false;
}

function renderLibrary() {
  const query = $("#search").value;
  const sort = $("#sort-order").value;
  const visible = filterTracks(library, query);
  if (sort === "title") visible.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "artist") visible.sort((a, b) => a.artist.localeCompare(b.artist));
  if (sort === "newest") visible.sort((a, b) => b.savedAt - a.savedAt);
  $("#track-count").textContent = String(library.length);
  const list = $("#library-list");
  list.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("div");
    empty.className = "library-empty";
    empty.textContent = library.length ? "No tracks match that search." : "Your shelf is empty. Save a track above to start your collection.";
    list.append(empty);
    return;
  }
  for (const track of visible) {
    const item = document.createElement("article");
    item.className = "library-item";
    item.append(makeArtwork(track.artworkUrl), trackCopy(track));
    const remove = document.createElement("button");
    remove.className = "remove-button";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Remove " + track.title);
    const actions = document.createElement("div");
    actions.className = "item-actions";
    const edit = document.createElement("button");
    edit.className = "edit-button";
    edit.type = "button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => openEditor(track));
    remove.addEventListener("click", async () => {
      await writeLibrary(library.filter(entry => entry.id !== track.id));
      $("#library-status").textContent = "Track removed.";
    });
    actions.append(edit, remove);
    item.append(actions);
    list.append(item);
  }
}

function makeArtwork(url) {
  if (url) {
    const img = document.createElement("img");
    img.className = "artwork";
    img.src = url;
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.replaceWith(makePlaceholder()));
    return img;
  }
  return makePlaceholder();
}

function makePlaceholder() {
  const div = document.createElement("div");
  div.className = "empty-art";
  div.textContent = "♫";
  return div;
}

function trackCopy(track) {
  const div = document.createElement("div");
  div.className = "track-copy";
  const title = document.createElement("strong");
  title.textContent = track.title;
  const details = document.createElement("span");
  details.textContent = [track.artist, track.source].filter(Boolean).join(" · ") || track.source;
  div.append(title, details);
  return div;
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let editingTrackId = null;

function openEditor(track) {
  editingTrackId = track.id;
  $("#edit-title").value = track.title;
  $("#edit-artist").value = track.artist;
  $("#edit-dialog").showModal();
  $("#edit-title").focus();
}

$("#edit-form").addEventListener("submit", async event => {
  event.preventDefault();
  const original = library.find(track => track.id === editingTrackId);
  if (!original) return $("#edit-dialog").close();
  const updated = normalizeTrack({
    ...original,
    title: $("#edit-title").value,
    artist: $("#edit-artist").value
  });
  if (!updated) {
    $("#library-status").textContent = "A title and valid page URL are required.";
    return;
  }
  const next = library.filter(track => track.id !== editingTrackId && track.id !== updated.id);
  next.unshift({ ...updated, savedAt: original.savedAt });
  await writeLibrary(next);
  $("#edit-dialog").close();
  $("#library-status").textContent = "Track details updated.";
});
$("#cancel-edit").addEventListener("click", () => $("#edit-dialog").close());
$("#clear-library").addEventListener("click", async () => {
  if (!library.length) return;
  if (!confirm("Remove every saved track from this browser? This cannot be undone.")) return;
  await writeLibrary([]);
  $("#library-status").textContent = "Your shelf is now empty.";
});

$("#refresh-current").addEventListener("click", getCurrentTrack);
$("#save-current").addEventListener("click", async () => {
  if (!currentTrack) return;
  try {
    const result = upsertTrack(library, currentTrack);
    await writeLibrary(result.library);
    $("#current-status").textContent = result.added ? "Saved to your shelf." : "This track is already saved.";
  } catch (error) {
    $("#current-status").textContent = error.message;
  }
});
$("#search").addEventListener("input", renderLibrary);
$("#sort-order").addEventListener("change", renderLibrary);
$("#export-json").addEventListener("click", () => {
  downloadFile("sonashelf-library.json", JSON.stringify(library, null, 2), "application/json");
  $("#library-status").textContent = "JSON export prepared.";
});
$("#export-csv").addEventListener("click", () => {
  downloadFile("sonashelf-library.csv", toCsv(library), "text/csv;charset=utf-8");
  $("#library-status").textContent = "CSV export prepared.";
});
$("#import-json").addEventListener("change", async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error("Import file is too large (5 MB maximum).");
    const imported = validateImport(JSON.parse(await file.text()));
    const merged = new Map(library.map(track => [track.id, track]));
    for (const track of imported) if (!merged.has(track.id)) merged.set(track.id, track);
    await writeLibrary([...merged.values()]);
    $("#library-status").textContent = imported.length + " valid tracks processed; duplicates skipped.";
  } catch (error) {
    $("#library-status").textContent = "Import failed: " + error.message;
  } finally {
    event.target.value = "";
  }
});

(async () => {
  try {
    library = await readLibrary();
    renderLibrary();
    await getCurrentTrack();
  } catch {
    $("#library-status").textContent = "Could not access extension storage. Try reloading the extension.";
  }
})();
