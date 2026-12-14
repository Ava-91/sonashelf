# Testing

## Clean-checkout release verification

Run these commands from a fresh clone using Node.js 20+, Rust, the `wasm32-unknown-unknown` target, and `wasm-pack`:

```bash
npm ci
npm run build:wasm
npm run check
npm run build
npm run verify:packages
```

The sequence is intentional: dependency installation must be reproducible, the WASM engine must compile from checked-in Rust sources, JavaScript checks and unit tests must pass, the existing `build.mjs` must produce both browser packages, and the final verifier must compare each archive with its build directory.

## Automated coverage

- Metadata normalization, search, CSV export, and JSON import validation.
- Internet Archive search and declared licence/file filtering.
- ID3v2.3 text, attribution, and artwork frame generation.
- Direct URL validation.
- Library health analysis and safe filenames.
- M3U/M3U8/PLS parsing and unsafe entry rejection.
- Chromaprint WASM fingerprint generation and acoustic matching tests, including a level-adjusted copy.
- SHA-256 exact-file fallback for legacy records.
- JavaScript syntax checks for all extension modules.
- Firefox and Chrome build folders and package archives.
- Package archive parity with build directories, root-level Manifest V3 manifests, required runtime/vendor files, both third-party licence texts, and absence of known development-only files.
- WebAssembly binary compilation validation after packaging.

## Manual browser smoke test

1. Load `dist/firefox/manifest.json` in Firefox temporary add-ons and `dist/chrome` as an unpacked Chrome extension.
2. Save, search, edit, remove, export, and re-import metadata.
3. Search Internet Archive and inspect a selected item and licence.
4. Test local and authorized direct-URL MP3 conversion; verify audio playback, tags, artwork, and attribution.
5. Queue a direct URL; test pause, resume, retry, cancel, popup close, and browser restart recovery.
6. Import duplicate and non-duplicate audio files, including a re-encoded copy of the same recording; verify acoustic matching and check for false positives.
7. Import M3U, M3U8, and PLS playlists and export an M3U.
8. Select a folder, scan nested folders, and test live observation only where supported.
9. Batch-edit multiple managed MP3 files and verify exported copies.
10. Test invalid URLs, unsupported licences, oversized files, unsupported codecs, and denied permissions.

Automated tests do not replace manual browser testing. No live Firefox/Chrome smoke test is claimed until it has actually been performed.
