# SonaShelf

A privacy-first browser extension for saving visible music metadata and creating tagged MP3 files from Internet Archive items with supported reuse licences, authorized direct downloads, or local audio files.

## Features
- Detect the current track on Spotify, YouTube Music, and SoundCloud for metadata only.
- Search Internet Archive first for audio items with uploader-declared supported reuse licences.
- Inspect an item's licence and choose an original downloadable audio file; stream-only, derivative, private, oversized, and unlicensed files are not offered.
- Save visible title, artist, source, page URL, and artwork URL.
- Keep a local metadata library; search, sort, edit, remove, import, and export.
- Run a library health check for missing fields and possible title/artist duplicates.
- Manage local audio in IndexedDB, import M3U/M3U8/PLS playlists, batch-edit stored MP3 tags, and scan user-selected folders.
- Queue direct-file downloads with persistent state and browser-native pause/resume/retry/cancel controls.
- Detect re-encoded copies with local Chromaprint acoustic fingerprints, with SHA-256 retained as an exact-file fallback.
- Import local audio or fetch an authorized direct audio-file URL after a per-origin permission prompt.
- Convert browser-decodable audio to MP3 at 192 kbps.
- Embed title, artist, album, year, track number, JPEG/PNG artwork, and Internet Archive licence/source attribution in ID3v2.3 tags.
- Audio decoding, encoding, tagging, and artwork embedding run locally.

## Audio workflow — Internet Archive first
1. Search for a title or artist in the **Internet Archive first** panel.
2. SonaShelf checks the item's declared `licenseurl` against a conservative allowlist (CC0, Public Domain Mark, CC BY, CC BY-SA, CC BY-NC, and CC BY-NC-SA). No licence or an unsupported licence means no download option.
3. Open the Internet Archive item page and review the uploader-provided rights statement and licence conditions. Internet Archive warns that it cannot guarantee the copyright status of collection items or the rights information supplied by uploaders.
4. Choose an original downloadable audio file. SonaShelf excludes private files, derivatives, non-audio files, and files over 100 MB. Stream-only files are not downloadable and are not offered.
5. Confirm that you have reviewed the rights and have permission to use the audio, then convert it to MP3.

The Internet Archive licence metadata is a discovery filter, not a legal certification. The uploader may have supplied inaccurate information. SonaShelf cannot verify ownership or guarantee that an item's licence is valid. Respect attribution, non-commercial, share-alike, and other licence conditions. Do not use an item if its rights are unclear.

## Other input paths
- **Authorized direct URL:** enter a direct audio-file URL, not a player or streaming-page URL. SonaShelf requests optional access only to that URL's origin after you press Convert. The response must be an audio file; downloads are capped at 100 MB.
- **Local file:** choose an audio file from your device. The browser must be able to decode its format; supported formats vary by browser.

Add title and optional artist, album, year, and track number. Add cover art with a local JPEG/PNG file or a direct JPEG/PNG image URL. The final MP3 uses 192 kbps encoding and ID3v2.3 metadata, with cover art in an APIC frame. For Internet Archive items, the declared licence and item-page URL are also embedded in ID3 user-text frames. The original local file is never modified. Audio is limited to 45 minutes and 100 MB; artwork is limited to 10 MB.

## Platform boundaries
- Spotify, YouTube Music, and SoundCloud pages are metadata sources only. SonaShelf does not extract their playback streams or hidden media URLs.
- No hidden streaming endpoints, cookies, account tokens, DRM bypasses, or access-control circumvention.
- Use only audio you own or are permitted to download and adapt.

## Privacy and permissions
No account, backend, analytics, or telemetry. Library metadata stays in browser storage unless exported. Audio and artwork are processed locally. Internet Archive and other HTTP/HTTPS host permissions are optional and requested only when the related feature is used. Requests omit credentials.

## Third-party software
MP3 encoding uses the unmodified `@breezystack/lamejs` 1.2.7 library under LGPL-3.0. It is shipped as a separate replaceable file, with its licence copied to `dist/vendor/LAMEJS-LICENSE.txt`. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [the package README](https://www.npmjs.com/package/@breezystack/lamejs).

## Install
1. Clone/download the repository.
2. Run `npm ci` (Node.js 20+), install Rust + the `wasm32-unknown-unknown` target and `wasm-pack`, then run `npm run build:wasm`, `npm run check`, `npm run build`, and `npm run verify:packages` in that order. The build packages the compiled Chromaprint runtime and both third-party licence texts in each browser build.
3. Firefox: open `about:debugging#/runtime/this-firefox`, load temporary add-on, select `dist/firefox/manifest.json`.
4. Chrome: open `chrome://extensions`, enable Developer mode, select **Load unpacked**, choose `dist/chrome`.

Commands: `npm ci` → `npm run build:wasm` → `npm run check` → `npm run build` → `npm run verify:packages`. Rust and wasm-pack are required only to compile the fingerprinting module; audio fingerprinting itself runs locally in the browser. `verify:packages` checks both archives against their build directories, validates root manifests and required vendor/licence files, rejects development files, and compiles the bundled WASM module as a final integrity check.

## Limitations
Metadata depends on visible page markup. Local conversion depends on the browser's built-in audio decoder. Internet Archive metadata and licences are uploader-supplied and not independently verified. DRM-protected, encrypted, inaccessible streams, and player-page URLs are unsupported.

## Documentation
- [User guide](docs/USER_GUIDE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Rights and sources](docs/RIGHTS_AND_SOURCES.md)
- [Security model](docs/SECURITY.md)
- [Testing guide](docs/TESTING.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Feature status](docs/FEATURE_STATUS.md)
- [Data model](docs/DATA_MODEL.md)
- [Release checklist](docs/RELEASE_CHECKLIST.md)
- [Store listing preparation](docs/STORE_LISTING.md)
- [Third-party notices](THIRD_PARTY_NOTICES.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## License
MIT for SonaShelf's original code. Third-party components retain their own licences.
