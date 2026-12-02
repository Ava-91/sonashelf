# Feature status

This document distinguishes implemented behavior from ideas that still need engineering work.

## Implemented in this feature branch
- Visible metadata detection for Spotify, YouTube Music, and SoundCloud.
- Local metadata shelf with search, sort, edit, remove, JSON import/export, and CSV export.
- Internet Archive-first search and metadata lookup.
- Conservative declared-licence allowlist and original downloadable audio file selection.
- Local-file and authorized direct-URL audio input.
- MP3 conversion, ID3v2.3 tags, embedded JPEG/PNG artwork, and Internet Archive source/licence attribution.
- Library metadata health report and possible duplicate detection by title + artist.
- Filename sanitization for generated MP3 names.
- Firefox/Chrome build output and automated tests.

## Not implemented yet
- Persistent download queue, pause/resume, retries, and recovery after browser restart.
- Audio fingerprinting; current duplicate detection compares metadata only.
- Folder watching and automatic folder organization; browser extensions do not have unrestricted filesystem access.
- Playlist import from streaming platforms.
- A managed audio-file library with IndexedDB-backed binary storage.
- Batch tag editing and tag repair on existing MP3 files.
- Full FLAC/M4A/OGG tag writing; output is MP3 only.
- A dedicated storage dashboard and corrupted-audio scanner.
- End-to-end browser automation and verified live-site compatibility.

Do not describe planned items as shipped until they are implemented and tested.
