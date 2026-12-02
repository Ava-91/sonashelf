# Contributing

Thanks for helping improve SonaShelf.

## Development
- Node.js 20 or newer.
- Run `npm ci` to install pinned dependencies.
- Run `npm run check` before submitting changes.
- Run `npm run build` to verify Firefox and Chrome packaging.

## Expectations
- Keep the extension local-first: no backend, telemetry, or account requirement.
- Do not add hidden streaming endpoint extraction, DRM circumvention, or access-control bypass.
- Keep permissions narrow and request optional host access only when a user invokes a feature.
- Validate external input, cap file sizes, and avoid sending cookies or credentials.
- Add tests for provider parsing, malformed responses, failure cases, and user-visible behavior.
- Keep third-party components separately licensed and update THIRD_PARTY_NOTICES.md.

## Pull requests
Describe user-visible behavior, permissions changes, test coverage, and known limitations. Include manual browser test results when available.
