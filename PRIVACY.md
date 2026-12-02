# SonaShelf privacy notes

SonaShelf is designed to work locally in the browser.

## Data read
On supported music websites, the content script reads only the visible player's track title, artist text, artwork image URL, current page URL, and platform name. It does not read playlists, account details, listening history, credentials, cookies, or hidden streaming APIs.

## Internet Archive
When the user chooses Internet Archive search, SonaShelf sends the search text to the public Internet Archive Advanced Search API and reads public item metadata from the public Metadata API. It reads item title, creator, year, declared licence URL, and file-list metadata. It fetches the selected public audio file only after the user selects it, grants optional host permission, and confirms that they have reviewed the rights. Internet Archive's licence metadata is uploader-supplied; SonaShelf cannot verify copyright ownership or guarantee that the metadata is accurate.

## Storage
Saved entries use the browser's `storage.local` extension API and remain on the device/profile where the extension is installed. There is no remote account or sync service.

## Audio processing
Local audio files are read after the user selects them. Direct audio URLs and selected Internet Archive files are fetched only after form submission and the required per-origin optional host permission. Requests omit cookies and credentials. Decoding, MP3 encoding, ID3 tagging, and artwork embedding happen locally. No audio or artwork is uploaded to a SonaShelf server.

## Artwork
Artwork can be supplied as a local JPEG/PNG file or fetched from a direct image URL after a per-origin permission request. Valid artwork is embedded in the resulting MP3.

## Exports and imports
JSON and CSV exports are created only after the user presses an export button. JSON imports are processed locally, validated, and merged into the local library.

## Permissions
The extension uses storage and active-tab permissions for metadata. Optional HTTP/HTTPS host access is requested only when the user chooses Internet Archive search, a direct URL, or remote artwork. Broad site access is not requested at installation.

## Scope
Spotify, YouTube Music, and SoundCloud are metadata sources only. SonaShelf does not extract player media URLs, access hidden streaming endpoints or account tokens, bypass DRM, or defeat access restrictions. Use audio you own or are permitted to download and adapt.
