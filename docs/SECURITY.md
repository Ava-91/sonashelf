# Security model

## Permissions
Core metadata capture uses storage and active-tab access. The persistent queue uses the browser Downloads API. HTTP(S) host access is optional and requested only when the user invokes Internet Archive search, a direct URL, or remote artwork. Folder access is user-selected through browser file-system permissions.

## Network behavior
Audio and artwork requests omit credentials. Direct audio URLs reject non-HTTP(S) protocols, embedded credentials, and known music playback page hosts. The queue also validates direct URLs before passing them to the browser download manager. File-size limits apply to conversion and managed imports.

## Local processing and storage
Audio decoding, MP3 encoding, ID3 tagging, artwork embedding, and SHA-256 file hashing run locally. Metadata and queue state use extension storage; managed audio blobs, playlists, and folder handles use IndexedDB. SonaShelf has no upload endpoint or remote processing service.

## Remaining considerations
- SHA-256 identifies byte-identical files; it is not an acoustic fingerprint.
- Folder observation depends on browser FileSystemObserver support and stops when the popup closes.
- A user-authorized direct URL can still point to an untrusted server.
- MIME types and extensions are not a malware scanner.
- Internet Archive declared rights metadata is not independently verified.
- Browser behavior and APIs vary; test both target browsers before release.
