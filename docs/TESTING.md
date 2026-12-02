# Testing

## Local checks
```bash
npm ci
npm run check
npm run build
```

## Current automated coverage
- Metadata normalization, stable IDs, upsert, search, CSV export, and JSON import validation.
- Internet Archive search query construction, item identifier validation, supported declared licence filtering, original audio file filtering, and download URL construction.
- Library health checks, duplicate grouping by title + artist, and safe filename formatting.\n- M3U/M3U8/PLS playlist parsing and SHA-256 exact-file fingerprinting.\n- Both browser packages are created and uploaded as CI artifacts.
- CI builds Firefox and Chrome extension folders and parses generated manifests.

## Manual browser smoke test
1. Build the extension and load `dist/firefox` or `dist/chrome`.
2. Open each supported metadata site and verify current-track detection.
3. Save, search, edit, remove, export, and re-import a metadata record.
4. Search Internet Archive; inspect a selected item page and its declared licence.
5. Test a permitted downloadable audio item, a local audio file, and a direct URL from a trusted source.
6. Confirm MP3 playback, tags, embedded cover art, and filename in a separate media player/tag inspector.
7. Test a rejected player-page URL, unsupported licence, oversized file, unsupported codec, and denied optional permission.

Automated tests do not replace manual browser testing. Browser support and external provider markup can change.
