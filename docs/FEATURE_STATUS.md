# Feature status

## Implemented in this branch
- Visible metadata detection and local metadata shelf.
- Internet Archive-first search and declared-licence filtering.
- Local audio import and authorized direct-file URL conversion to MP3.
- ID3v2.3 tags and embedded JPEG/PNG artwork.
- Persistent browser-download queue using the browser Downloads API, with pause, resume, retry, cancel, and status recovery.
- IndexedDB-backed local audio file store.
- Exact-file duplicate detection using SHA-256 byte fingerprints.
- M3U, M3U8, and PLS playlist-file import and M3U export.
- User-selected folder scanning and import where the browser supports the File System Access API.
- Batch metadata edits for managed MP3 files; edits apply to managed copies and can be exported.
- Firefox and Chrome build folders plus packaged XPI/ZIP artifacts in CI.

## Important distinctions and limitations
- SHA-256 fingerprints detect byte-identical files. They are not acoustic fingerprints and will not match two differently encoded copies of the same recording.
- Folder scanning is user-initiated. Browser support for persistent folder handles differs; Firefox may not expose the directory picker API. A browser extension cannot silently watch arbitrary folders.
- Playlist import handles local M3U/M3U8/PLS files. It imports the playlist entries; it does not extract streams or download protected streaming playlists.
- Batch editing currently supports MP3 files stored in SonaShelf's IndexedDB library. It does not batch-write FLAC/M4A/OGG tags.
- The queue downloads direct files through the browser download manager; it does not convert queued items to MP3 automatically.
- Audio fingerprinting via Chromaprint, continuous folder observation across browser restarts, managed folder synchronization, and end-to-end browser automation remain future work.
