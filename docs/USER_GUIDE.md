# User guide

## Save visible track metadata
1. Open a supported Spotify, YouTube Music, or SoundCloud page.
2. Select a track so its metadata is visible in the player.
3. Open SonaShelf and refresh **Now on this page** if needed.
4. Save the detected title, artist, source, page URL, and artwork URL.

These pages are metadata sources only. A playback page is not a direct audio download URL.

## Create a tagged MP3
Choose exactly one input: an Internet Archive item selected in SonaShelf, a public direct audio-file URL you are authorized to download, or a local audio file you own or may use.

Review rights and licence conditions. Fill in title and optional artist, album, year, and track number. Choose JPEG/PNG cover art if desired, confirm permission, and convert. SonaShelf creates a 192 kbps MP3 and embeds ID3v2.3 tags and artwork locally.

## Organize your shelf
Search and sort saved metadata, edit a track, remove an entry, import a JSON library, or export JSON/CSV backups. The shelf stores metadata records, not the audio files created by the MP3 workflow.

## Library health
The health report finds missing metadata and possible duplicates. Duplicate matching uses normalized title + artist; it is a review aid, not audio fingerprinting or proof that two files contain identical audio.

## File naming
Generated MP3 filenames use `Artist - Title.mp3` with unsafe filename characters replaced. The original source file is not modified.
