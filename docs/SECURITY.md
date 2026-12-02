# Security model

## Permissions
The extension requests storage and active-tab access for its core metadata workflow. HTTP(S) host access is optional and requested only when the user invokes Internet Archive search, a direct audio URL, or remote artwork.

## Network behavior
Audio and artwork requests omit credentials. Direct audio URLs reject non-HTTP(S) protocols, embedded credentials, and known music playback page hosts. Redirect destinations are checked before accepting audio. File-size limits apply before and after reading the response.

## Local processing
Audio decoding, MP3 encoding, ID3 tagging, and cover embedding occur in the browser. SonaShelf has no upload endpoint or remote processing service.

## Remaining security considerations
- A user-authorized direct URL can still point to an untrusted server. Only use sources you trust.
- Redirects, MIME types, and file extensions are not a complete malware scanner.
- The extension does not currently implement a full download queue or persistent job recovery.
- Internet Archive's declared rights metadata is not independently verified.
- Report security issues privately to the repository owner rather than posting sensitive exploit details publicly.
