# SonaShelf

A lightweight, privacy-first browser extension for saving and organizing music metadata from Spotify, YouTube Music, and SoundCloud.

SonaShelf is a **metadata library**, not a downloader. It reads track information that is visibly rendered in the page and stores the user's collection locally in the browser.

## Features

- Detect the current track on Spotify, YouTube Music, and SoundCloud.
- Save title, artist, source, page URL, and available artwork URL.
- Keep a local library using the browser's extension storage.
- Search by title, artist, or platform.
- Sort by recently saved, title, or artist.
- Remove individual saved tracks.
- Export the library as JSON or CSV.
- Import and merge a JSON library, skipping duplicates.
- No account, backend, analytics, or telemetry.

## Privacy and scope

- No audio or video is downloaded.
- No hidden streaming endpoints, private APIs, or authentication tokens are accessed.
- The extension does not bypass DRM, paywalls, or platform restrictions.
- Track metadata stays in the browser's local extension storage unless the user explicitly exports it.
- Artwork is displayed from the image URL already exposed by the page; the extension does not copy or host artwork.

Platform markup changes over time. If a site changes its player DOM, metadata detection may need a selector update. A missing artist or artwork URL does not prevent saving when a title and page URL are available.

## Supported browsers

- Firefox (Manifest V3)
- Chromium-based browsers such as Chrome (Manifest V3)

## Install for development

1. Download or clone this repository.
2. Run `npm run build` (Node.js 20+).
3. In Firefox, open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.
4. In Chrome, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select the `dist/chrome` directory.
5. Open or refresh a supported music website, start a track, then open the SonaShelf toolbar popup.

The Firefox temporary installation is removed when Firefox restarts. Reload it from the same page.

## Development commands

```sh
npm run build
npm test
npm run check
```

The build creates browser-specific folders under `dist/`. Generated output is ignored by Git; commit the source and manifests instead.

## Project structure

```text
manifests/       Browser-specific Manifest V3 files
src/content.js   Reads visible track information from supported pages
src/lib.js       Validation, identity, search, import, and CSV helpers
popup/           Popup UI, library management, and exports
tests/            Node.js tests for library helpers
build.mjs         Creates Firefox and Chrome loadable folders
```

## Limitations

- Metadata availability depends on what the current page visibly renders.
- The extension currently detects the active/visible player track; it does not scan playlists or a user's entire account.
- Track title, artist, and artwork extraction can vary with platform layout, localization, and experiments.
- Imported JSON is validated and capped at 5 MB / 5,000 entries.

## License

MIT. See [LICENSE](LICENSE).
