# Release checklist

## Before release
- [ ] Review the complete pull request diff.
- [ ] Run `npm ci`, `npm run check`, and `npm run build`.
- [ ] Confirm Firefox and Chrome manifests and package archives are valid.
- [ ] Load both builds manually and test visible metadata capture.
- [ ] Test Internet Archive search, item review, and a known permitted downloadable file.
- [ ] Test MP3 conversion, ID3 metadata, embedded artwork, and attribution.
- [ ] Test persistent queue pause/resume/retry/cancel and recovery.
- [ ] Test IndexedDB import, exact-file duplicate detection, playlist import/export, folder scan/watch, and batch MP3 tagging.
- [ ] Verify package contents: Firefox XPI and Chrome ZIP both contain root-level manifest.json and required vendor files.
- [ ] Review privacy, permissions, third-party notices, changelog, and known limitations.
- [ ] Confirm third-party licence texts are packaged correctly.
- [ ] Update version numbers and changelog.
- [ ] Create a tagged release only after all checks pass.

## Distribution notes
- Firefox XPI generated here is unsigned and for temporary developer loading; normal Firefox installation requires Mozilla signing.
- Chrome ZIP is a ready-to-load package after extraction using **Load unpacked**, or a package for Chrome Web Store submission. An unsigned CRX is not generated.
- CI uploads both package files as a downloadable artifact.
