# Changelog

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
