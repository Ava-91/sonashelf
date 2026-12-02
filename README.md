# SonaShelf

A privacy-first browser extension for saving visible music metadata and creating MP3 files from audio you own or are authorized to download.

## Features
- Detect the current track on Spotify, YouTube Music, and SoundCloud.
- Save visible title, artist, source, page URL, and artwork URL.
- Keep a local metadata library; search, sort, edit, remove, import, and export.
- Import local audio or fetch an authorized direct audio-file URL after a per-origin permission prompt.
- Convert browser-decodable audio to MP3 at 192 kbps.
- Embed title, artist, album, year, track number, and JPEG/PNG artwork in ID3v2.3 tags.
- Audio decoding, encoding, tagging, and artwork embedding run locally.

## Audio workflow
The **Create tagged MP3** panel has two mutually exclusive input paths:
1. **Authorized direct URL:** enter a direct audio-file URL, not a player or streaming-page URL. SonaShelf requests optional access only to that URL's origin after you press Convert. The response must be an audio file; downloads are capped at 100 MB.
2. **Local file:** choose an audio file from your device. The browser must be able to decode its format; supported formats vary by browser.

Add title and optional artist, album, year, and track number. Add cover art with a local JPEG/PNG file or a direct JPEG/PNG image URL. The final MP3 uses 192 kbps encoding and ID3v2.3 metadata, with cover art in an APIC frame. The original local file is never modified. Audio is limited to 45 minutes and 100 MB; artwork is limited to 10 MB.

## Platform and authorized-use boundaries
- Spotify, YouTube Music, and SoundCloud pages are metadata sources only. Their page URLs are rejected as audio sources.
- No media URLs are extracted from player internals; no hidden streaming endpoints, cookies, account tokens, DRM bypasses, or access-control circumvention.
- Use only direct downloads explicitly made available by the creator/platform, or files you own or have permission to use.
- The permission checkbox is an acknowledgement, not an override of platform terms or access controls.

## Privacy and permissions
No account, backend, analytics, or telemetry. Library metadata stays in browser storage unless exported. Audio and artwork are processed locally. HTTP/HTTPS host permissions are optional and requested per origin only when a direct URL is used. Requests omit credentials.

## Third-party software
MP3 encoding uses the unmodified `@breezystack/lamejs` 1.2.7 library under LGPL-3.0. It is shipped as a separate replaceable file, with its license copied to `dist/vendor/LAMEJS-LICENSE.txt`. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [the package README](https://www.npmjs.com/package/@breezystack/lamejs).

## Install
1. Clone/download the repository.
2. Run `npm ci` (Node.js 20+), then `npm run build`.
3. Firefox: open `about:debugging#/runtime/this-firefox`, load temporary add-on, select `dist/firefox/manifest.json`.
4. Chrome: open `chrome://extensions`, enable Developer mode, select **Load unpacked**, choose `dist/chrome`.

Commands: `npm ci`, `npm run check`, `npm run build`.

## Limitations
Metadata depends on visible page markup. Local conversion depends on the browser's built-in audio decoder. DRM-protected, encrypted, inaccessible streams, and player-page URLs are unsupported.

## License
MIT for SonaShelf's original code. Third-party components retain their own licenses.
