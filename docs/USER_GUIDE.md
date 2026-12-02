# User guide

## Save visible track metadata
Open a supported Spotify, YouTube Music, or SoundCloud page, select a visible track, open SonaShelf, refresh the current track, and save it. These pages are metadata sources only.

## Internet Archive and MP3 creation
Search Internet Archive first, review the item's rights and licence information, choose an original downloadable audio file, confirm your permission, and create a tagged MP3. Alternatively use a public direct audio-file URL you are authorized to download or a local audio file you own or may use. Audio conversion and ID3v2.3 artwork embedding happen locally.

## Persistent download queue
Enter a direct HTTP(S) audio-file URL in Audio manager and add it to the queue. The browser's Downloads API manages the transfer, so pause, resume, cancel, and retry are available. Queue state is stored in extension storage and survives popup closes and browser restarts. Completed downloads go to the browser's normal download destination. This queue downloads the selected original file; it does not convert it to MP3.

## Managed audio library
Use **Import audio files** to copy audio into SonaShelf's IndexedDB storage. Files up to 100 MB are accepted. SonaShelf decodes audio locally and calculates a Chromaprint acoustic fingerprint. It can recognize many re-encoded copies of the same recording; SHA-256 is also used as an exact-byte fallback. Matching is conservative and may not recognize short or heavily edited versions. The original file on disk is not modified.

## Folder scan
Choose a folder where the browser supports the File System Access API, then select **Scan chosen folder**. SonaShelf imports supported audio files from that folder. Folder selection and scan are user initiated; automatic background watching is not available in all browsers. Firefox users can use the multi-file importer if folder selection is unavailable.

## Playlist files
Import local M3U, M3U8, or PLS files. Entries are stored as a playlist and can be exported as M3U. Importing a playlist does not download its entries or resolve streaming services.

## Batch MP3 tags
Select managed MP3 files, enter the artist, album, and/or year fields to change, then apply. SonaShelf updates the managed copy and offers tagged copies for export. The source file originally imported from disk is not modified.

## Library health
The health report finds missing metadata and possible duplicates by title + artist. The managed audio library separately detects byte-identical files using SHA-256. These checks are different: neither is acoustic fingerprint matching.
