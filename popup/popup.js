import { STORAGE_KEY, filterTracks, normalizeTrack, toCsv, upsertTrack, validateImport } from "../src/lib.js";
import {
  createTaggedMp3,
  fetchArtworkFromUrl,
  fetchAuthorizedAudio,
  originPermissionPattern,
  validateArtwork,
  validateDirectAudioUrl
} from "../src/audio.js";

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
    if (currentTrack) prefillMp3Metadata(currentTrack);
  } catch {
    $("#current-track").innerHTML = '<div class="empty-art">♫</div><div class="track-copy"><strong>No supported track found</strong><span>Open a track on Spotify, YouTube Music, or SoundCloud.</span></div>';
    $("#current-status").textContent = "If the page just opened, refresh it and try again.";
  }
}

function prefillMp3Metadata(track) {
  if (!$("#mp3-title").value) $("#mp3-title").value = track.title || "";
  if (!$("#mp3-artist").value) $("#mp3-artist").value = track.artist || "";
  if (!$("#artwork-url").value) $("#artwork-url").value = track.artworkUrl || "";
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
  downloadBlob(filename, blob);
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function safeFilename(value) {
  return String(value || "untitled").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").replace(/\s+/g, " ").trim().slice(0, 100) || "untitled";
}

function setMp3Status(message, kind = "") {
  $("#mp3-status").textContent = message;
  $("#mp3-status").className = "status " + kind;
}

async function requestOrigins(origins) {
  const unique = [...new Set(origins.filter(Boolean))];
  if (!unique.length) return;
  const granted = await api.permissions.request({ origins: unique });
  if (!granted) throw new Error("Website permission was not granted, so SonaShelf did not access the URL.");
}

async function createMp3(event) {
  event.preventDefault();
  const audioUrl = $("#audio-url").value.trim();
  const localFile = $("#audio-file").files?.[0] || null;
  const coverFile = $("#artwork-file").files?.[0] || null;
  const artworkUrl = $("#artwork-url").value.trim();
  const title = $("#mp3-title").value.trim();
  const metadata = {
    title,
    artist: $("#mp3-artist").value.trim(),
    album: $("#mp3-album").value.trim(),
    year: $("#mp3-year").value.trim(),
    trackNumber: $("#mp3-track").value.trim()
  };

  if (Boolean(audioUrl) === Boolean(localFile)) {
    setMp3Status("Choose exactly one source: a direct audio URL OR a local audio file.", "error");
    return;
  }
  if (!title) {
    setMp3Status("Track title is required.", "error");
    return;
  }
  if (!$("#rights-confirm").checked) {
    setMp3Status("Please confirm that you have permission to use this audio.", "error");
    return;
  }
  if (coverFile && artworkUrl) {
    setMp3Status("Choose either an artwork URL or a cover image file, not both.", "error");
    return;
  }

  $("#create-mp3").disabled = true;
  setMp3Status("Preparing…");
  try {
    const origins = [];
    if (audioUrl) {
      const validated = validateDirectAudioUrl(audioUrl);
      origins.push(originPermissionPattern(validated));
    }
    if (artworkUrl) {
      const art = new URL(artworkUrl);
      if (!["http:", "https:"].includes(art.protocol) || art.username || art.password) {
        throw new Error("Artwork URL must be a public HTTP or HTTPS URL.");
      }
      origins.push(originPermissionPattern(art));
    }
    await requestOrigins(origins);

    const audio = audioUrl
      ? await fetchAuthorizedAudio(audioUrl, setMp3Status)
      : localFile;
    let artwork = null;
    if (coverFile) artwork = await validateArtwork(coverFile);
    else if (artworkUrl) {
      setMp3Status("Loading cover artwork…");
      artwork = await fetchArtworkFromUrl(artworkUrl);
    }

    const mp3 = await createTaggedMp3(audio, metadata, artwork, setMp3Status);
    const filename = safeFilename([metadata.artist, metadata.title].filter(Boolean).join(" - ")) + ".mp3";
    downloadBlob(filename, mp3);
    setMp3Status("MP3 created with ID3 metadata" + (artwork ? " and embedded cover art." : ". Cover art was not added."), "success");
  } catch (error) {
    setMp3Status(error?.message || "Could not create the MP3.", "error");
  } finally {
    $("#create-mp3").disabled = false;
  }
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
$("#mp3-form").addEventListener("submit", createMp3);
$("#audio-file").addEventListener("change", event => {
  if (event.target.files?.length) $("#audio-url").value = "";
});
$("#audio-url").addEventListener("input", event => {
  if (event.target.value) $("#audio-file").value = "";
});
$("#artwork-file").addEventListener("change", event => {
  if (event.target.files?.length) $("#artwork-url").value = "";
});
$("#artwork-url").addEventListener("input", event => {
  if (event.target.value) $("#artwork-file").value = "";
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
