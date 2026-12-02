# Data model

## Saved metadata record
The current browser library stores records with:
- `id`: stable hash based on normalized title, artist, source, and page URL.
- `title`, `artist`: visible or user-edited metadata.
- `source`: platform/source label.
- `pageUrl`: source page URL.
- `artworkUrl`: visible artwork URL, when available.
- `savedAt`: timestamp when first saved.

The extension stores this array under `sonashelf.library.v1` in browser local extension storage.

## Audio output
Generated MP3 files are downloaded to the browser's normal download destination. They are not currently indexed in the metadata shelf and are not stored in an extension-managed audio database.

## Future compatibility
When adding fields, keep imports tolerant of older records. If a breaking storage change becomes necessary, introduce a versioned key and a tested migration rather than silently changing the existing schema.
