# SonaShelf

A lightweight, privacy-first browser extension for saving visible music metadata and creating MP3 files from audio you own or are authorized to download.

## Features

- Detect the current track on Spotify, YouTube Music, and SoundCloud.
- Save title, artist, source, page URL, and available artwork URL.
- Keep a local metadata library using browser extension storage.
- Search, sort, edit, remove, import, and export saved metadata.
- Import an audio file from your device and convert it to MP3.
- Download an authorized direct audio-file URL after a per-site permission prompt.
- Embed title, artist, album, year, track number, and JPEG/PNG cover art in ID3v2.3 tags.
- MP3 conversion and tagging run locally in the extension; no SonaShelf audio server exists.

## Audio workflow

The **Create tagged MP3** panel has two mutually exclusive input paths:

1. **Authorized direct URL:** enter a direct audio-file URL (not a music-player or streaming-page URL). SonaShelf requests optional access only to that URL's origin after you press Convert. The server must return an audio file, and the download is capped at 100 MB.
2. **Local file:** choose an audio file from your device. The browser must be able to decode its format; supported formats vary by browser.

Add title and optional artist, album, year, and track number. Add artwork with a local JPEG/PNG image or a direct JPEG/PNG image URL. The final MP3 is encoded at 192 kbps and receives ID3v2.3 metadata; cover art is embedded in an APIC frame.

The original local file is not modified. SonaShelf creates a separate MP3 download. Audio is limited to 45 minutes and 100 MB; artwork is limited to 10 MB. Browser decoding support determines which local audio formats can be converted. DRM-protected, encrypted, or inaccessible streams are not supported.

## Authorized-use and platform boundaries

- Spotify, YouTube Music, and SoundCloud pages are metadata sources only. Their page URLs are rejected as audio download sources.
- SonaShelf does not extract media URLs from player internals, call hidden streaming endpoints, access account cookies/tokens, bypass DRM, or defeat access restrictions.
- Use only direct downloads that the creator/platform makes available for download, or files you own or have permission to use.
- A permission checkbox is an acknowledgement, not a way to override a platform's terms or access controls.

## Privacy and permissions

- No account, backend, analytics, or telemetry.
- Library metadata stays in browser extension storage unless you export it.
- Audio and artwork are processed locally after they are selected or fetched from the permitted direct URLs.
- Network permissions are optional and requested per origin only when a direct audio or artwork URL is used.
- Requests omit credentials and do not send your library to a server.

## Third-party software

MP3 encoding uses the unmodified `@breezystack/lamejs` 1.2.7 library under LGPL-3.0. Its IIFE build is kept as a separate file in the extension package so it can be replaced independently. The build copies the package's license notice into `dist/vendor/LAMEJS-LICENSE.txt`. See [the package README](https://www.npmjs.com/package/@breezystack/lamejs) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Supported browsers

- Firefox (Manifest V3)
- Chromium-based browsers such as Chrome (Manifest V3)

## Install for development

1. Download or clone this repository.
2. Run `npm ci` (Node.js 20+).
3. Run `npm run build`.
4. In Firefox, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.
5. In Chrome, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the `dist/chrome` directory.
6. Open or refresh a supported music website, then open the SonaShelf toolbar popup.

The Firefox temporary installation is removed when Firefox restarts. Reload it from the same page.

## Development commands

```sh
npm ci
npm run check
npm run build
```

The build creates browser-specific folders under `dist/`. Generated output is ignored by Git; commit source and manifests instead.

## Project structure

```text
manifests/       Browser-specific Manifest V3 files
src/content.js   Reads visible track information from supported pages
src/lib.js       Library validation, identity, search, import, and CSV helpers
src/audio.js     Authorized direct downloads and local MP3 conversion
src/id3.js       ID3v2.3 metadata and artwork embedding
popup/           Popup UI, library management, and MP3 workflow
tests/            Node.js tests
build.mjs         Creates Firefox and Chrome loadable folders
```

## Limitations

- Metadata availability depends on what the current page visibly renders.
- The extension detects the active/visible player track; it does not scan playlists or an entire account.
- MP3 conversion depends on the browser's built-in audio decoder for the chosen input format.
- This is not a stream ripper or a DRM-removal tool.

## License

MIT for SonaShelf's original code. See [LICENSE](LICENSE). Third-party software retains its own license.
