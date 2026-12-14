# Feature status

## Implemented in this branch
- Visible metadata detection and local metadata shelf.
- Internet Archive-first search and declared-licence filtering.
- Local audio import and authorized direct-file URL conversion to MP3.
- ID3v2.3 tags and embedded JPEG/PNG artwork.
- Persistent browser-download queue using the browser Downloads API, with pause, resume, retry, cancel, and status recovery.
- IndexedDB-backed local audio file store.
- Local Chromaprint (AcoustID-compatible test2 preset) fingerprints for acoustic duplicate matching across re-encoded copies; best-match selection prefers lower bit-error scores, and SHA-256 remains an exact-byte fallback.
- M3U, M3U8, and PLS playlist-file import and M3U export.
- User-selected folder scanning and import where the browser supports the File System Access API.
- Batch metadata edits for managed MP3 files; edits apply to managed copies and can be exported.
- Firefox and Chrome build folders plus packaged XPI/ZIP artifacts in CI, with archive-content parity checks and bundled vendor/licence verification.

## Important distinctions and limitations
- Chromaprint decodes audio locally through Web Audio and compares compact acoustic fingerprints. Matching uses a conservative maximum bit-error score and duration-coverage threshold; very short, heavily edited, noisy, or otherwise dissimilar versions may not match. SHA-256 is retained only as an exact-byte fallback.
- Folder scanning is user-initiated. Browser support for persistent folder handles differs; Firefox may not expose the directory picker API. A browser extension cannot silently watch arbitrary folders.
- Playlist import handles local M3U/M3U8/PLS files. It imports the playlist entries; it does not extract streams or download protected streaming playlists.
- Batch editing currently supports MP3 files stored in SonaShelf's IndexedDB library. It does not batch-write FLAC/M4A/OGG tags.
- The queue downloads direct files through the browser download manager; it does not convert queued items to MP3 automatically.
- Folder observation across browser restarts, managed folder synchronization, and end-to-end browser automation remain future work.

## Release verification added
- CI runs the clean-checkout build sequence and validates both package archives, root manifests, runtime dependencies, third-party notices, and WASM binary compilation.
- Metadata page fixtures, IndexedDB transaction completion, bounded network response handling, duplicate queue prevention, and ID3v2.3 Unicode/year frames have automated regression tests.
- Real-browser compatibility, long-duration/large-file conversion, external-player ID3 inspection, store review, and signed/published installation remain manual release gates.
