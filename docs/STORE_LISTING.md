# Store listing preparation

This document is draft listing copy and a disclosure checklist. It is not a claim that either store has approved the extension.

## Product name

SonaShelf — Local Music Library & MP3 Tags

## Short description

Save visible track metadata, organize a local music library, and create tagged MP3s from local or authorized audio files.

## Full description

SonaShelf is a local-first music shelf for people who want to organize track information and manage audio files without creating another account.

**Save the music details you can see**
- Capture visible track title, artist, source, page URL, and artwork URL on supported Spotify, YouTube Music, and SoundCloud pages.
- Keep a searchable, editable library in your browser.
- Import and export library data as JSON or CSV.

**Manage audio locally**
- Import audio files into a local IndexedDB library.
- Convert browser-decodable local files or authorized direct audio files to 192 kbps MP3.
- Add ID3v2.3 title, artist, album, year, track number, and JPEG/PNG cover art.
- Import M3U, M3U8, and PLS playlists; export M3U.
- Batch-edit tags on managed MP3 copies.
- Scan folders where the browser supports the required file-system APIs.

**Discover files with rights information**
- Search public Internet Archive metadata.
- SonaShelf filters results using uploader-declared licence metadata and requires you to review rights information and confirm permission before conversion.
- Licence metadata is not proof of copyright ownership. Always review the item page and licence conditions yourself.

**Private by design**
- No SonaShelf account, backend, analytics, or telemetry.
- Audio decoding, encoding, tagging, artwork embedding, and acoustic fingerprinting happen locally.
- Spotify, YouTube Music, and SoundCloud are metadata sources only. SonaShelf does not extract their playback streams or hidden media URLs.

Browser support varies for folder selection and other extension APIs. Local conversion depends on the browser's built-in audio decoder.

## Privacy and data-use disclosures

Use these statements as the starting point for the store privacy forms; verify each answer against the final release build before submission.

- SonaShelf does not operate an account service, backend, analytics, or telemetry.
- Saved library metadata and managed audio are stored in the user's browser profile/device.
- Visible track metadata is read from the supported page only when the user requests it; it is not sent to a SonaShelf server.
- Internet Archive search text is sent to the public Internet Archive search API when the user invokes search.
- Public Internet Archive item metadata and selected files are fetched from Internet Archive after the user chooses the feature and grants optional host access.
- A user-entered direct audio URL or artwork URL is fetched only after user action and the required per-origin optional permission.
- Network requests omit cookies and credentials.
- No audio or artwork is uploaded to a SonaShelf server or external audio-processing service.
- User-initiated exports create local files. Imports are processed locally.
- Third-party libraries: `@breezystack/lamejs` (LGPL-3.0) and the vendored Chromaprint WASM binding (MIT). See `THIRD_PARTY_NOTICES.md`.

## Permission explanations

| Permission | Purpose |
| --- | --- |
| `storage` | Save the local metadata library and download queue state. |
| `activeTab` | Read visible metadata from the tab after the user invokes the extension. |
| `downloads` | Let the browser manage direct-file downloads and queue controls. |
| Optional HTTP/HTTPS host access | Contact Internet Archive, or fetch a user-entered direct audio/artwork URL, only when that feature is used. |

Do not describe optional host access as installation-time access to all websites. Explain that the browser asks for it in context when the user starts a network feature.

## Listing assets to prepare

- [ ] Product icon: use the final SonaShelf icon at the store's required sizes.
- [ ] Screenshot: library view with sample/demo metadata, no personal listening history.
- [ ] Screenshot: Internet Archive result with rights-review explanation visible.
- [ ] Screenshot: MP3 metadata and artwork form.
- [ ] Screenshot: managed library / playlist workflow.
- [ ] Promotional tile or small banner if the store listing requires one.
- [ ] Verify all screenshots are captured from the release build and contain no real account details or private files.

## Submission gates

- [ ] Re-run the clean-checkout build and archive verification.
- [ ] Complete real Firefox and Chrome manual testing.
- [ ] Review each store's current listing, privacy, permissions, and screenshot requirements.
- [ ] Verify the final privacy form matches the code and network behavior.
- [ ] Submit the Firefox XPI to Mozilla for signing; test the signed artifact.
- [ ] Submit the Chrome ZIP through the Chrome Web Store; test the published build and update flow.
