//! WebAssembly bindings for the AcoustID-compatible Chromaprint algorithm.
//! Based on rusty-chromaprint-wasm 0.1.5 (MIT), with the upstream API retained.

use base64::prelude::{Engine, BASE64_URL_SAFE_NO_PAD};
use rusty_chromaprint::{match_fingerprints, Configuration, FingerprintCompressor, Fingerprinter};
use wasm_bindgen::prelude::*;

fn default_config() -> Configuration {
    Configuration::preset_test2()
}

#[wasm_bindgen(js_name = Fingerprinter)]
pub struct WasmFingerprinter {
    inner: Fingerprinter,
    config: Configuration,
}

#[wasm_bindgen(js_class = Fingerprinter)]
impl WasmFingerprinter {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Result<WasmFingerprinter, JsError> {
        let config = default_config();
        let inner = Fingerprinter::new(&config);
        Ok(WasmFingerprinter { inner, config })
    }

    #[wasm_bindgen(js_name = start)]
    pub fn start(&mut self, sample_rate: u32, channels: u32) -> Result<(), JsError> {
        self.inner.start(sample_rate, channels).map_err(|e| JsError::new(&e.to_string()))
    }

    #[wasm_bindgen(js_name = consume)]
    pub fn consume(&mut self, samples: Vec<i16>) {
        self.inner.consume(&samples);
    }

    #[wasm_bindgen(js_name = finish)]
    pub fn finish(&mut self) {
        self.inner.finish();
    }

    #[wasm_bindgen(js_name = getFingerprint)]
    pub fn get_fingerprint(&self) -> Vec<u32> {
        self.inner.fingerprint().to_vec()
    }

    #[wasm_bindgen(js_name = getCompressedFingerprint)]
    pub fn get_compressed_fingerprint(&self) -> String {
        let compressed = FingerprintCompressor::from(&self.config).compress(self.inner.fingerprint());
        BASE64_URL_SAFE_NO_PAD.encode(&compressed)
    }
}

#[wasm_bindgen(getter_with_clone)]
pub struct FingerprintFromSamplesResult {
    pub raw: Vec<u32>,
    pub compressed: String,
}

#[wasm_bindgen(js_name = fingerprintFromSamples)]
pub fn fingerprint_from_samples(sample_rate: u32, channels: u32, samples: Vec<i16>) -> Result<FingerprintFromSamplesResult, JsError> {
    let config = default_config();
    let mut printer = Fingerprinter::new(&config);
    printer.start(sample_rate, channels).map_err(|e| JsError::new(&e.to_string()))?;
    printer.consume(&samples);
    printer.finish();
    let raw = printer.fingerprint().to_vec();
    let compressed = FingerprintCompressor::from(&config).compress(printer.fingerprint());
    Ok(FingerprintFromSamplesResult { raw, compressed: BASE64_URL_SAFE_NO_PAD.encode(&compressed) })
}

#[wasm_bindgen]
#[derive(Clone)]
pub struct MatchSegment {
    start1: f64,
    end1: f64,
    start2: f64,
    end2: f64,
    duration: f64,
    score: f64,
}

#[wasm_bindgen]
impl MatchSegment {
    #[wasm_bindgen(getter)] pub fn start1(&self) -> f64 { self.start1 }
    #[wasm_bindgen(getter)] pub fn end1(&self) -> f64 { self.end1 }
    #[wasm_bindgen(getter)] pub fn start2(&self) -> f64 { self.start2 }
    #[wasm_bindgen(getter)] pub fn end2(&self) -> f64 { self.end2 }
    #[wasm_bindgen(getter)] pub fn duration(&self) -> f64 { self.duration }
    #[wasm_bindgen(getter)] pub fn score(&self) -> f64 { self.score }
}

#[wasm_bindgen(getter_with_clone)]
pub struct MatchFingerprintsResult {
    pub segments: Vec<MatchSegment>,
}

#[wasm_bindgen(js_name = matchFingerprints)]
pub fn wasm_match_fingerprints(raw1: Vec<u32>, raw2: Vec<u32>) -> Result<MatchFingerprintsResult, JsError> {
    let config = default_config();
    let segments = match_fingerprints(&raw1, &raw2, &config).map_err(|e| JsError::new(&e.to_string()))?;
    let result_segments = segments.iter().map(|seg| MatchSegment {
        start1: seg.start1(&config) as f64,
        end1: seg.end1(&config) as f64,
        start2: seg.start2(&config) as f64,
        end2: seg.end2(&config) as f64,
        duration: seg.duration(&config) as f64,
        score: seg.score,
    }).collect();
    Ok(MatchFingerprintsResult { segments: result_segments })
}
