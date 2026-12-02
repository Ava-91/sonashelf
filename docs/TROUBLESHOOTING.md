# Troubleshooting

## No current track detected
- Confirm the active tab is a supported site and a track is visible in its player.
- Refresh the site tab after installing or reloading the extension.
- Reopen SonaShelf and press refresh.
- Player markup changes can temporarily break selectors.

## Internet Archive search fails
- Confirm the search contains at least two characters.
- Allow the optional archive.org permission when prompted.
- Try opening the item's details page directly.
- Items without supported declared licences or original downloadable audio files are intentionally excluded.

## MP3 conversion fails
- Try a browser-decodable format such as MP3 or WAV.
- Keep audio at or below 100 MB and 45 minutes.
- Confirm the direct URL returns an audio file rather than an HTML page.
- Check whether the host permits cross-origin requests and whether you granted its optional origin permission.
- Unsupported codecs cannot be converted by the browser's built-in decoder.

## Artwork is missing
- Use JPEG or PNG artwork up to 10 MB.
- Ensure the URL is a direct image URL and grant its origin permission.
- Some remote image hosts block browser requests.

## Extension build fails
- Use Node.js 20 or newer.
- Run `npm ci`, then `npm run build`.
- Check that the local encoder dependency is installed and that its bundled licence file is present.
