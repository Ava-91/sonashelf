# Architecture

SonaShelf is a Manifest V3 browser extension with no application server.

## Main areas
- `src/content.js`: reads visible player metadata on supported music pages.
- `src/internet-archive.js`: Internet Archive Advanced Search and Metadata API provider; validates item identifiers, declared licence URLs, and original downloadable audio files.
- `src/audio.js`: validates direct URLs, requests local optional host access through the popup, fetches selected audio, decodes it with Web Audio, and encodes MP3 using the separately shipped LAME library.
- `src/id3.js`: writes ID3v2.3 text, user-text attribution, and APIC artwork frames.
- `src/library-tools.js`: library health analysis and safe filename formatting.
- `src/lib.js`: metadata normalization, local library operations, import/export helpers.
- `popup/`: user interface and orchestration.
- `manifests/`: browser-specific MV3 manifests.
- `build.mjs`: packages browser-specific builds and the separate MP3 encoder.

## Data flow
1. A content script responds to a popup message with visible page metadata.
2. The popup writes metadata records to extension local storage.
3. Audio imports are user-selected files, or direct public URLs fetched after a per-origin optional permission prompt.
4. Internet Archive search is performed against its public APIs; a user selects an item and an original file.
5. The selected audio and optional artwork are decoded, encoded, and tagged in the browser.

## Design constraints
- No backend, account, analytics, or telemetry.
- No cookies or credentials are sent for audio/artwork fetches.
- No player stream extraction, hidden endpoint discovery, DRM circumvention, or access-control bypass.
- Metadata library records and generated audio files are separate. The library currently stores track metadata, not a managed on-disk audio collection.
- Browser decoding support varies by format.
