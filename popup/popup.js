import { STORAGE_KEY, filterTracks, normalizeTrack, toCsv, upsertTrack, validateImport } from "../src/lib.js";
import { analyzeLibrary } from "../src/library-tools.js";
import { fingerprintAudio, findAudioDuplicate } from "../src/fingerprint.js";
import { saveAudio, listAudio, savePlaylist, listPlaylists } from "../src/media-db.js";
import { chooseMusicFolder, scanMusicFolder, startFolderWatch, stopFolderWatch } from "../src/folder-library.js";
import { updateStoredMp3Tags } from "../src/batch-tags.js";
import { parsePlaylist } from "../src/playlist.js";
import { enqueueDownload, readQueue, controlDownload, clearFinishedDownloads } from "../src/download-queue.js";
import {
  createTaggedMp3, fetchArtworkFromUrl, fetchAuthorizedAudio,
  originPermissionPattern, validateArtwork, validateDirectAudioUrl
} from "../src/audio.js";
import {
  archiveDownloadUrl, getArchiveItem, searchArchiveAudio
} from "../src/internet-archive.js";

const api = globalThis.browser ?? globalThis.chrome;
const $ = selector => document.querySelector(selector);
let currentTrack = null;
let library = [];
let archiveItem = null;
let archiveAudioSource = null;

const ARCHIVE_ORIGINS = ["https://archive.org/*", "https://*.archive.org/*"];

async function ensureArchiveAccess() {
  const granted = await api.permissions.request({ origins: ARCHIVE_ORIGINS });
  if (!granted) throw new Error("Internet Archive access was not granted.");
}

function setArchiveStatus(message, kind = "") {
  $("#archive-status").textContent = message;
  $("#archive-status").className = "status " + kind;
}

async function searchInternetArchive() {
  const query = $("#archive-search").value.trim();
  $("#archive-search-button").disabled = true;
  $("#archive-results").replaceChildren();
  $("#archive-selection").hidden = true;
  archiveItem = null;
  archiveAudioSource = null;
  setArchiveStatus("Searching Internet Archive…");
  try {
    await ensureArchiveAccess();
    const results = await searchArchiveAudio(query);
    const eligible = results.filter(result => result.license);
    if (!eligible.length) {
      setArchiveStatus(results.length
        ? "Results were found, but none declared a supported reuse licence."
        : "No audio items matched that search.");
      return;
    }
    const list = $("#archive-results");
    for (const result of eligible) {
      const card = document.createElement("article");
      card.className = "archive-result";
      const title = document.createElement("strong");
      title.textContent = result.title;
      const creator = document.createElement("span");
      creator.textContent = [result.creator, result.year].filter(Boolean).join(" · ");
      const license = document.createElement("small");
      license.textContent = result.license.label;
      const choose = document.createElement("button");
      choose.className = "archive-result-button";
      choose.type = "button";
      choose.textContent = "Choose item";
      choose.addEventListener("click", () => selectArchiveItem(result.identifier));
      const link = document.createElement("a");
      link.href = result.detailsUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View item and licence";
      card.append(title, creator, license, link, choose);
      list.append(card);
    }
    setArchiveStatus(eligible.length + " item(s) with supported declared licences. Review the item page before using a file.");
  } catch (error) {
    setArchiveStatus(error?.message || "Internet Archive search failed.", "error");
  } finally {
    $("#archive-search-button").disabled = false;
  }
}

async function selectArchiveItem(identifier) {
  setArchiveStatus("Checking item metadata and original audio files…");
  $("#archive-selection").hidden = true;
  try {
    await ensureArchiveAccess();
    archiveItem = await getArchiveItem(identifier);
    const select = $("#archive-file-select");
    select.replaceChildren();
    for (const file of archiveItem.files) {
      const option = document.createElement("option");
      option.value = file.name;
      const size = file.size ? " · " + (file.size / (1024 * 1024)).toFixed(1) + " MB" : "";
      option.textContent = file.name + " (" + file.format + size + ")";
      select.append(option);
    }
    $("#archive-selected-name").textContent = archiveItem.title + " — " + archiveItem.creator;
    $("#archive-license-note").textContent = "Declared licence: " + archiveItem.license.label + ". Uploader rights statement: " + (archiveItem.rights || "Not provided") + ". This metadata is not a guarantee of copyright status. Open and review the item page and licence conditions before use.";
    $("#archive-selection").hidden = false;
    $("#mp3-title").value = archiveItem.title;
    $("#mp3-artist").value = archiveItem.creator === "Unknown creator" ? "" : archiveItem.creator;
    $("#mp3-year").value = archiveItem.year.slice(0, 4);
    $("#artwork-url").value = archiveItem.artworkUrl;
    $("#audio-url").value = "";
    $("#audio-file").value = "";
    archiveAudioSource = null;
    setArchiveStatus("Item ready. Choose an original audio file, then use it below.");
  } catch (error) {
    archiveItem = null;
    setArchiveStatus(error?.message || "Could not read that archive item.", "error");
  }
}

function useArchiveFile() {
  if (!archiveItem) return;
  const filename = $("#archive-file-select").value;
  const file = archiveItem.files.find(entry => entry.name === filename);
  if (!file) return setArchiveStatus("Choose a valid audio file.", "error");
  archiveAudioSource = {
    url: archiveDownloadUrl(archiveItem.identifier, file.name),
    title: archiveItem.title,
    creator: archiveItem.creator,
    license: archiveItem.license,
    filename: file.name,
    detailsUrl: archiveItem.detailsUrl
  };
  $("#audio-url").value = "";
  $("#audio-file").value = "";
  $("#mp3-title").value = archiveItem.title;
  $("#mp3-artist").value = archiveItem.creator === "Unknown creator" ? "" : archiveItem.creator;
  $("#mp3-year").value = archiveItem.year.slice(0, 4);
  $("#artwork-url").value = archiveItem.artworkUrl;
  setArchiveStatus("Selected " + file.name + ". Review the licence and confirm the rights checkbox before conversion.", "success");
}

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
function runLibraryHealthCheck() {
  const report = analyzeLibrary(library);
  $("#health-summary").textContent = report.total
    ? report.healthyCount + " of " + report.total + " entries have the checked fields. " +
      report.issueCount + " metadata issue(s); " + report.duplicates.length + " possible duplicate group(s)."
    : "Your shelf is empty.";
  const results = $("#health-results");
  results.replaceChildren();
  for (const issue of report.issues.slice(0, 30)) {
    const row = document.createElement("p");
    row.className = "health-row";
    row.textContent = (issue.track?.title || "Untitled") + ": " + issue.message;
    results.append(row);
  }
  for (const group of report.duplicates) {
    const row = document.createElement("p");
    row.className = "health-row duplicate";
    row.textContent = "Possible duplicate: " + group.map(track => track.title + " — " + track.artist).join(" / ");
    results.append(row);
  }
  if (!results.childElementCount && report.total) {
    const row = document.createElement("p");
    row.className = "health-row";
    row.textContent = "No missing checked fields or metadata duplicates found.";
    results.append(row);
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
  downloadBlob(filename, new Blob([content], { type: mime }));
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
  const archiveSource = archiveAudioSource;
  const coverFile = $("#artwork-file").files?.[0] || null;
  const artworkUrl = $("#artwork-url").value.trim();
  const metadata = {
    title: $("#mp3-title").value.trim(),
    artist: $("#mp3-artist").value.trim(),
    album: $("#mp3-album").value.trim(),
    year: $("#mp3-year").value.trim(),
    trackNumber: $("#mp3-track").value.trim(),
    sourceUrl: archiveSource?.detailsUrl || "",
    licenseUrl: archiveSource?.license?.url || "",
    licenseLabel: archiveSource?.license?.label || ""
  };
  const selectedSources = [Boolean(audioUrl), Boolean(localFile), Boolean(archiveSource)].filter(Boolean).length;
  if (selectedSources !== 1) {
    setMp3Status("Choose exactly one source: Internet Archive, a direct audio URL, or a local audio file.", "error");
    return;
  }
  if (!metadata.title) return setMp3Status("Track title is required.", "error");
  if (!$("#rights-confirm").checked) return setMp3Status("Please confirm that you have permission to use this audio.", "error");
  if (coverFile && artworkUrl) return setMp3Status("Choose either an artwork URL or a cover image file, not both.", "error");

  $("#create-mp3").disabled = true;
  setMp3Status("Preparing…");
  try {
    const origins = [];
    if (archiveSource) {
      validateDirectAudioUrl(archiveSource.url);
      origins.push(...ARCHIVE_ORIGINS);
    } else if (audioUrl) origins.push(originPermissionPattern(validateDirectAudioUrl(audioUrl)));
    if (artworkUrl) {
      const art = new URL(artworkUrl);
      if (!["http:", "https:"].includes(art.protocol) || art.username || art.password) {
        throw new Error("Artwork URL must be a public HTTP or HTTPS URL.");
      }
      origins.push(originPermissionPattern(art));
    }
    await requestOrigins(origins);

    const audio = archiveSource
      ? await fetchAuthorizedAudio(archiveSource.url, setMp3Status)
      : audioUrl ? await fetchAuthorizedAudio(audioUrl, setMp3Status) : localFile;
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


const selectedManagedIds = new Set();
async function renderManagedAudio() {
  const records = await listAudio();
  const list = $("#managed-audio-list");
  list.replaceChildren();
  if (!records.length) { list.textContent = "No managed audio files yet."; return; }
  for (const record of records) {
    const row = document.createElement("label");
    row.className = "managed-audio-row";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = selectedManagedIds.has(record.id);
    checkbox.addEventListener("change", () => checkbox.checked ? selectedManagedIds.add(record.id) : selectedManagedIds.delete(record.id));
    const name = document.createElement("span");
    name.textContent = record.name + " · " + (record.size/1048576).toFixed(1) + " MB" + (record.fingerprint ? " · fingerprinted" : "");
    row.append(checkbox,name);
    if (/\.mp3$/i.test(record.name)) {
      const exportButton=document.createElement("button");
      exportButton.type="button"; exportButton.className="secondary-button"; exportButton.textContent="Export";
      exportButton.addEventListener("click",()=>downloadBlob(record.name,record.blob));
      row.append(exportButton);
    }
    list.append(row);
  }
}
async function renderPlaylists() {
  const list=$("#playlist-list"); list.replaceChildren();
  const playlists=await listPlaylists();
  if(!playlists.length){list.textContent="No playlists imported.";return;}
  for(const playlist of playlists){
    const row=document.createElement("div");row.className="playlist-row";
    const name=document.createElement("span");name.textContent=playlist.name+" · "+playlist.entries.length+" entries";
    const exportButton=document.createElement("button");exportButton.type="button";exportButton.className="secondary-button";exportButton.textContent="Export M3U";
    exportButton.addEventListener("click",()=>downloadFile(safeFilename(playlist.name)+".m3u",playlist.entries.map((entry,i)=>"#EXTINF:-1,"+entry.title+"\\n"+entry.url).join("\\n"),"audio/x-mpegurl"));
    row.append(name,exportButton);list.append(row);
  }
}
async function renderQueue() {
  const list=$("#queue-list");list.replaceChildren();
  const queue=await readQueue();
  if(!queue.length){list.textContent="Queue is empty.";return;}
  for(const item of queue){
    const row=document.createElement("div");row.className="queue-row";
    const label=document.createElement("span");label.textContent=item.filename+" · "+item.status+(item.error?" · "+item.error:"");
    row.append(label);
    for(const [action,text] of [["pause","Pause"],["resume","Resume"],["retry","Retry"],["cancel","Cancel"]]){
      if((action==="pause"&&item.status!=="downloading")||(action==="resume"&&item.status!=="paused")||(action==="retry"&&!["failed","interrupted","cancelled"].includes(item.status))||(action==="cancel"&&!["downloading","paused","queued"].includes(item.status)))continue;
      const button=document.createElement("button");button.type="button";button.className="secondary-button";button.textContent=text;
      button.addEventListener("click",async()=>{await controlDownload(item.id,action);setTimeout(renderQueue,250);});row.append(button);
    }
    list.append(row);
  }
  const clear=document.createElement("button");clear.type="button";clear.className="secondary-button";clear.textContent="Clear finished jobs";
  clear.addEventListener("click",async()=>{await clearFinishedDownloads();renderQueue();});list.append(clear);
}
$("#managed-audio-files").addEventListener("change",async event=>{
  const files=[...(event.target.files||[])];let added=0,duplicates=0;
  try{
    const existing=await listAudio();
    for(const file of files){
      if(file.size>100*1024*1024)throw new Error(file.name+" exceeds 100 MB.");
      const fingerprint=await fingerprintAudio(file);
      const duplicate=await findAudioDuplicate(existing,fingerprint);
      if(duplicate){duplicates++;continue;}
      const record={
        id:crypto.randomUUID(),name:file.name,type:file.type,size:file.size,blob:file,
        fingerprint:fingerprint.fingerprint,fingerprintRaw:fingerprint.fingerprintRaw,
        fingerprintAlgorithm:fingerprint.algorithm,sha256:fingerprint.sha256,
        duration:fingerprint.duration,addedAt:Date.now(),source:"local-import"
      };
      await saveAudio(record);
      existing.push(record);
      added++;
    }
    $("#manager-status").textContent=added+" file(s) imported; "+duplicates+" duplicate(s) skipped (acoustic + exact).";
    await renderManagedAudio();
  }catch(error){$("#manager-status").textContent=error.message;}
  finally{event.target.value="";}
});
$("#choose-folder").addEventListener("click",async()=>{
  try{$("#manager-status").textContent="";const name=await chooseMusicFolder();$("#manager-status").textContent="Folder selected: "+name+". Use Scan chosen folder to import its audio files.";}
  catch(error){$("#manager-status").textContent=error.message;}
});
$("#watch-folder").addEventListener("click",async()=>{
  try{
    const name=await startFolderWatch(result=>{
      if(result.error) $("#manager-status").textContent="Folder watch error: "+result.error;
      else {$("#manager-status").textContent="Folder changed: "+result.added+" new file(s) imported.";renderManagedAudio();}
    });
    $("#manager-status").textContent="Watching "+name+" while this popup remains open. Close the popup to stop watching.";
  }catch(error){$("#manager-status").textContent=error.message;}
});
$("#scan-folder").addEventListener("click",async()=>{
  try{const result=await scanMusicFolder(message=>$("#manager-status").textContent=message);$("#manager-status").textContent="Folder scan complete: "+result.added+" imported, "+result.skipped+" unchanged.";await renderManagedAudio();}
  catch(error){$("#manager-status").textContent=error.message;}
});
$("#playlist-file").addEventListener("change",async event=>{
  const file=event.target.files?.[0];if(!file)return;
  try{
    if(file.size>2*1024*1024)throw new Error("Playlist files are limited to 2 MB.");
    const entries=parsePlaylist(await file.text(),file.name);
    if(!entries.length)throw new Error("No usable playlist entries were found.");
    await savePlaylist({id:crypto.randomUUID(),name:file.name,entries,importedAt:Date.now()});
    $("#manager-status").textContent="Imported "+entries.length+" playlist entries.";
    await renderPlaylists();
  }catch(error){$("#manager-status").textContent=error.message;}
  finally{event.target.value="";}
});
$("#apply-batch-tags").addEventListener("click",async()=>{
  const ids=[...selectedManagedIds];if(!ids.length){$("#manager-status").textContent="Select at least one managed MP3 first.";return;}
  const metadata={title:"",artist:$("#batch-artist").value.trim(),album:$("#batch-album").value.trim(),year:$("#batch-year").value.trim()};
  if(!metadata.artist&&!metadata.album&&!metadata.year){$("#manager-status").textContent="Enter at least one tag field to update.";return;}
  let updated=0;
  try{
    const records=await listAudio();
    for(const id of ids){
      const record=records.find(item=>item.id===id);if(!record||!record.name.toLowerCase().endsWith(".mp3"))continue;
      const tags={title:record.metadata?.title||record.name.replace(/\.mp3$/i,""),artist:metadata.artist||record.metadata?.artist||"",album:metadata.album||record.metadata?.album||"",year:metadata.year||record.metadata?.year||""};
      const blob=await updateStoredMp3Tags(id,tags);
      downloadBlob(record.name.replace(/\.mp3$/i,"")+"-tagged.mp3",blob);updated++;
    }
    $("#manager-status").textContent=updated+" MP3 file(s) updated and exported as tagged copies. Stored originals were not overwritten in place.";
    await renderManagedAudio();
  }catch(error){$("#manager-status").textContent=error.message;}
});
$("#queue-add").addEventListener("click",async()=>{
  const url=$("#queue-url").value.trim();
  try{
    const parsed=validateDirectAudioUrl(url);
    await requestOrigins([originPermissionPattern(parsed)]);
    const filename=safeFilename(decodeURIComponent(parsed.pathname.split("/").pop()||"audio"))||"audio";
    await enqueueDownload(parsed.href,filename);
    $("#queue-url").value="";
    $("#manager-status").textContent="Added to the persistent browser download queue.";
    await renderQueue();
  }catch(error){$("#manager-status").textContent=error.message;}
});
api.runtime.onMessage.addListener(message=>{if(message?.type==="SONASHELF_QUEUE_UPDATED")renderQueue();});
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
  const updated = normalizeTrack({ ...original, title: $("#edit-title").value, artist: $("#edit-artist").value });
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
  if (!library.length || !confirm("Remove every saved track from this browser? This cannot be undone.")) return;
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
$("#archive-search-button").addEventListener("click", searchInternetArchive);
$("#archive-search").addEventListener("keydown", event => {
  if (event.key === "Enter") { event.preventDefault(); searchInternetArchive(); }
});
$("#archive-use-button").addEventListener("click", useArchiveFile);
$("#audio-file").addEventListener("change", event => {
  if (event.target.files?.length) {
    $("#audio-url").value = "";
    archiveAudioSource = null;
  }
});
$("#audio-url").addEventListener("input", event => {
  if (event.target.value) {
    $("#audio-file").value = "";
    archiveAudioSource = null;
  }
});
$("#artwork-file").addEventListener("change", event => { if (event.target.files?.length) $("#artwork-url").value = ""; });
$("#artwork-url").addEventListener("input", event => { if (event.target.value) $("#artwork-file").value = ""; });
$("#search").addEventListener("input", renderLibrary);
$("#health-check").addEventListener("click", runLibraryHealthCheck);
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
  } finally { event.target.value = ""; }
});
(async () => {
  try {
    library = await readLibrary();
    renderLibrary();
    await renderManagedAudio();
    await renderPlaylists();
    await renderQueue();
    await getCurrentTrack();
  } catch {
    $("#library-status").textContent = "Could not access extension storage. Try reloading the extension.";
  }
})();

api.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes["sonashelf.download-queue.v1"]) renderQueue();
});

window.addEventListener("pagehide",()=>{stopFolderWatch();});
