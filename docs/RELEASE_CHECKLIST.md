# Release checklist

## Phase 1 — Reproducible build and package verification

- [ ] Start from a clean checkout with no pre-existing `node_modules` or `dist`.
- [ ] Run `npm ci`.
- [ ] Run `npm run build:wasm`.
- [ ] Run `npm run check`.
- [ ] Run `npm run build` (uses the existing `build.mjs`).
- [ ] Run `npm run verify:packages`.
- [ ] Confirm Firefox and Chrome build directories exist.
- [ ] Confirm the XPI and ZIP archives are non-empty and match their build directories.
- [ ] Confirm both archives contain a root-level `manifest.json`.
- [ ] Confirm all runtime vendor files and both third-party licence texts are present.
- [ ] Confirm the Chromaprint WASM binary compiles and its generated JavaScript glue is packaged.
- [ ] Confirm LAME.js and its LGPL licence are packaged correctly.
- [ ] Confirm tests, source documentation, Rust build output, package manifests, and development configuration are absent from release archives.

## Phase 2 — Full browser compatibility testing

- [ ] Load the temporary Firefox extension and test metadata detection, library, Internet Archive search, local conversion, queue persistence, IndexedDB, and folder selection where supported.
- [ ] Load the unpacked Chrome extension and repeat the same core workflows.
- [ ] Verify manifest compatibility, optional permissions, service-worker lifecycle, and queue recovery after browser restart.
- [ ] Test Spotify, YouTube Music, and SoundCloud metadata detection, including missing metadata, unusual titles, special-character artist names, navigation without refresh, and changed page markup.
- [ ] Confirm those services remain metadata sources only; do not extract playback streams.
- [ ] Test denied and granted permissions, invalid URLs, embedded credentials, inaccessible hosts, and requests that must omit credentials.

## Phase 3 — Audio conversion and metadata integrity

- [ ] Test local audio import and conversion for supported formats.
- [ ] Test unsupported codecs, corrupted files, files near 100 MB and 45 minutes, and interrupted conversions.
- [ ] Confirm original files are never modified and observe memory use on larger files.
- [ ] Verify title, artist, album, year, track number, JPEG/PNG artwork, Internet Archive attribution, and special characters in ID3 tags.
- [ ] Open output files in external music players and inspect metadata.

## Phase 4 — Acoustic duplicate detection

- [ ] Test identical files, re-encoded copies, different bitrates, level-adjusted copies, and identical audio with different metadata.
- [ ] Test short clips and different recordings of the same song.
- [ ] Measure and document false positives and false negatives.
- [ ] Verify SHA-256 fallback for legacy records.
- [ ] Describe Chromaprint as acoustic fingerprint matching under the implemented thresholds, not general musical similarity or song-identity recognition.

## Phase 5 — Library reliability

- [ ] Test IndexedDB imports, browser restarts, metadata-to-file association, removal, interrupted imports, quota errors, export, and recovery.
- [ ] Test queueing multiple downloads, pause/resume/retry/cancel, popup closure, browser restart, status recovery, and duplicate entries.
- [ ] Test M3U/M3U8/PLS import, M3U export, malformed and unsafe entries, and missing files.
- [ ] Test selected-folder scans, nested folders, selected-file imports, unsupported APIs, permission revocation, popup closure, and browser restart.
- [ ] Keep folder observation's browser-support and popup-lifetime limitations documented; do not add a new persistent monitoring architecture for v1.0.

## Phase 6 — Security, privacy, and rights review

- [ ] Audit every externally supplied URL and enforce HTTP/HTTPS only.
- [ ] Verify file-size and MIME-type limits and unsupported-licence filtering.
- [ ] Test missing or invalid Internet Archive licence metadata.
- [ ] Review direct URL permission handling and credential omission.
- [ ] Confirm audio is never uploaded to an external processing service and no telemetry/analytics are introduced.
- [ ] Review third-party licences, notices, and privacy documentation.
- [ ] Preserve the user rights confirmation and warning: Internet Archive's declared licence metadata is not proof of copyright ownership.

## Phase 7 — Distribution

- [ ] Use `docs/STORE_LISTING.md` to prepare AMO and Chrome Web Store copy, privacy disclosures, permission explanations, and screenshots.
- [ ] Submit the Firefox XPI for Mozilla signing and test the signed XPI and updates.
- [ ] Prepare the Chrome Web Store listing, permissions/privacy disclosures, screenshots, and ZIP.
- [ ] Submit the Chrome package and test the published extension and update behavior.

## Phase 8 — v1.0 release

- [ ] Review the complete release diff and update the changelog.
- [ ] Update version numbers consistently.
- [ ] Verify all tests and both production packages.
- [ ] Complete both manual browser test matrices.
- [ ] Review third-party notices, user documentation, and known limitations.
- [ ] Prepare release notes and publish the GitHub release only after the release gates pass.

## Distribution notes

- The Firefox XPI generated by the build is unsigned and intended for temporary developer loading; normal Firefox installation requires Mozilla signing.
- The Chrome ZIP is suitable for extraction and **Load unpacked**, or Chrome Web Store submission. An unsigned CRX is not generated.
- CI uploads both package files as a downloadable artifact.
- Automated CI verification does not substitute for testing the extension in real Firefox and Chrome profiles.
