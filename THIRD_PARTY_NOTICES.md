# Third-party notices

## @breezystack/lamejs 1.2.7

SonaShelf uses the unmodified @breezystack/lamejs JavaScript MP3 encoder, licensed under GNU Lesser General Public License v3.0 (LGPL-3.0).

- Package: https://www.npmjs.com/package/@breezystack/lamejs
- Source repository: https://github.com/shijinyu/lamejs
- License: LGPL-3.0
- The build ships the encoder as a separate, replaceable IIFE file at `dist/vendor/lamejs.iife.js` and copies the package's license text alongside it.

The dependency's own license applies to that component; it does not change the license of SonaShelf's original code.

## rusty-chromaprint-wasm 0.1.5 / rusty-chromaprint 0.3.0

SonaShelf vendors the small Rust-to-WebAssembly binding source from [rusty-chromaprint-wasm](https://github.com/janis-me/rusty-chromaprint-wasm), using the AcoustID-compatible Chromaprint test2 preset. The binding is MIT-licensed; see `vendor/chromaprint-wasm/LICENSE`. Its Rust dependency is pinned to `rusty-chromaprint = 0.3.0`. The WebAssembly module is compiled locally during the build and included in both browser packages. Audio is decoded and fingerprinted locally; no audio is uploaded to AcoustID or another service.
