# SonaShelf privacy notes

SonaShelf is designed to work locally in the browser.

## Data read

When the popup is opened on a supported music website, the content script reads the currently visible player's:
- Track title
- Artist text, when available
- Artwork image URL, when available
- Current page URL
- Platform name

The extension does not read playlists, account details, listening history, credentials, cookies, or hidden streaming APIs.

## Storage

Saved entries are stored using the browser's `storage.local` extension API. They remain on the device/profile where the extension is installed. SonaShelf does not operate a remote account or sync service.

## Exports and imports

JSON and CSV exports are created only after the user presses an export button. JSON imports are processed locally, validated, and merged into the local library.

## Network access

The extension does not send library data to SonaShelf servers because no SonaShelf server exists. Artwork images may be loaded from the image URL already exposed by the music website when artwork is displayed.

## Scope

SonaShelf is not an audio downloader. It does not retrieve, save, convert, or redistribute music recordings, and it does not bypass access controls or DRM.
