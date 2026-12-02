# Release checklist

## Before release
- [ ] Review the complete pull request diff.
- [ ] Run `npm ci`, `npm run check`, and `npm run build`.
- [ ] Confirm Firefox and Chrome manifests are valid and versions match.
- [ ] Load both builds manually and test metadata capture on supported sites.
- [ ] Test Internet Archive search, item review, and a known permitted downloadable file.
- [ ] Test local-file and authorized direct-URL conversion.
- [ ] Verify MP3 playback, ID3 text frames, cover art, source attribution, and filename in an independent tag reader.
- [ ] Test permission denial, unsupported licence, invalid URL, redirect, oversized file, unsupported codec, and missing artwork.
- [ ] Review privacy, permissions, third-party notices, changelog, and known limitations.
- [ ] Confirm third-party licence texts are packaged correctly.
- [ ] Update version numbers and changelog.
- [ ] Create a tagged release only after all checks pass.

## After release
- [ ] Verify the release archive contains both browser builds or documented build instructions.
- [ ] Confirm the extension loads from a clean profile.
- [ ] Record any manual browser test limitations in the release notes.
