# Architecture

SonaShelf is a local-first Manifest V3 browser extension.

## Modules
- `src/content.js`: visible player metadata.
- `src/internet-archive.js`: Internet Archive search and item metadata.
- `src/audio.js` and `src/id3.js`: local audio decoding, MP3 encoding, and ID3v2.3 tagging.
- `src/background.js`: persistent browser Downloads API queue and state updates.
- `src/download-queue.js`: popup interface to queue state and controls.
- `src/media-db.js`: IndexedDB stores for audio blobs, playlists, and settings.
- `src/fingerprint.js`: local Web Audio decoding, Chromaprint test2 acoustic fingerprints, segment matching (lower bit-error scores indicate stronger matches), and SHA-256 exact-file fallback.
- `src/playlist.js`: M3U/M3U8/PLS parsing.
- `src/folder-library.js`: user-selected folder scanning.
- `src/batch-tags.js`: batch ID3v2.3 rewrite for managed MP3 copies.
- `popup/`: user interface and orchestration.
- `vendor/chromaprint-wasm/`: MIT-licensed Rust/WASM binding for the AcoustID-compatible Chromaprint algorithm.
- `build.mjs`: compiles the local Chromaprint WASM module, then creates Firefox/Chrome build folders and XPI/ZIP packages.

## Storage
Metadata and queue state use browser extension local storage. Audio blobs, playlists, and saved directory handles use IndexedDB. Browser downloads are managed by the browser's Downloads API.

## Constraints
No backend, account, analytics, or telemetry. No streaming extraction, hidden endpoint discovery, DRM circumvention, or access-control bypass. Browser folder APIs differ; folder scans are user-initiated. Chromaprint detects near-identical recordings, not arbitrary musical similarity or song identity.
