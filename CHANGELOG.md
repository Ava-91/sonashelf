# Changelog

## Unreleased
- Verify Firefox and Chrome package archives against their build directories, including root manifests, runtime vendor files, third-party licence texts, and the compiled Chromaprint WASM module.
- Include the Chromaprint MIT licence in both browser packages.
- Correct acoustic duplicate ranking to prefer lower Chromaprint bit-error scores and the strongest qualifying library match.
- Wait for IndexedDB transaction completion before reporting media-library writes as successful.
- Enforce audio and artwork response-size limits while streaming and validate redirected URLs and artwork content types.
- Add deterministic metadata-page fixtures, IndexedDB transaction tests, bounded-response tests, queue duplicate-prevention coverage, and stronger release documentation.
- Use the ID3v2.3-compatible `TYER` frame for the year field and verify Unicode text-frame payloads.

## 0.5.0
- Replace SHA-256-only duplicate checks with local AcoustID-compatible Chromaprint acoustic fingerprints.
- Match re-encoded copies using fingerprint segment similarity and duration coverage; retain SHA-256 as an exact-file fallback.
- Compile and package the WASM engine into both Firefox and Chrome builds; allow local WASM execution through extension-page CSP.
- Add automated WASM fingerprint and acoustic-match tests.


## 0.4.0
- Add persistent browser-download queue with pause, resume, retry, cancel, and state recovery.
- Add IndexedDB-backed managed audio storage.
- Add SHA-256 exact-file duplicate detection.
- Add M3U/M3U8/PLS playlist import and M3U export.
- Add user-selected recursive folder scanning and optional live observation where supported.
- Add batch ID3v2.3 metadata editing for managed MP3 copies.
- Build Firefox XPI and Chrome ZIP packages and upload them as CI artifacts.

## 0.3.0
- Add Internet Archive-first audio discovery and authorized MP3 conversion.
- Add embedded ID3v2.3 artwork and source/licence attribution.
- Add library health checks and expanded project documentation.
