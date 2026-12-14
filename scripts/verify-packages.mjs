import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdir, readFile, stat } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";

const root = process.cwd();
const targets = [
  { name: "firefox", archive: "sonashelf-firefox.xpi" },
  { name: "chrome", archive: "sonashelf-chrome.zip" },
];

async function listFiles(directory) {
  const result = [];
  async function visit(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const absolute = resolve(current, entry.name);
      if (entry.isDirectory()) await visit(absolute);
      else if (entry.isFile()) result.push(relative(directory, absolute).split(sep).join("/"));
      else throw new Error(`Unexpected non-file package entry: ${absolute}`);
    }
  }
  await visit(directory);
  return result.sort();
}

function listArchiveFiles(archive) {
  const command = process.platform === "win32" ? "tar" : "unzip";
  const args = process.platform === "win32" ? ["-tf", archive] : ["-Z1", archive];
  const output = execFileSync(command, args, { encoding: "utf8" });
  return output.split(/\r?\n/)
    .filter((entry) => entry && !entry.endsWith("/"))
    .map((entry) => entry.replace(/^\.\//, "").replace(/\\/g, "/"))
    .sort();
}

const requiredFiles = [
  "manifest.json",
  "popup/popup.html",
  "popup/popup.js",
  "popup/popup.css",
  "src/audio.js",
  "src/background.js",
  "src/content.js",
  "src/fingerprint.js",
  "src/id3.js",
  "vendor/lamejs.iife.js",
  "vendor/LAMEJS-LICENSE.txt",
  "vendor/CHROMAPRINT-LICENSE.txt",
  "vendor/chromaprint/rusty_chromaprint_wasm.js",
  "vendor/chromaprint/rusty_chromaprint_wasm_bg.wasm",
];

for (const target of targets) {
  const directory = resolve(root, "dist", target.name);
  const archive = resolve(root, "dist", "packages", target.archive);
  assert.ok((await stat(archive)).size > 0, `Missing or empty archive: ${archive}`);

  const manifestText = await readFile(resolve(directory, "manifest.json"), "utf8");
  const manifest = JSON.parse(manifestText);
  assert.equal(manifest.manifest_version, 3, `${target.name}: expected Manifest V3`);
  assert.ok(manifest.name && manifest.version, `${target.name}: manifest name/version missing`);
  for (const script of manifest.content_scripts ?? []) {
    for (const file of script.js ?? []) {
      assert.ok((await stat(resolve(directory, file))).isFile(), `${target.name}: missing content script ${file}`);
    }
  }
  const backgroundFile = manifest.background?.service_worker ?? manifest.background?.scripts?.[0];
  assert.ok(backgroundFile, `${target.name}: background entry point missing`);
  assert.ok((await stat(resolve(directory, backgroundFile))).isFile(), `${target.name}: missing background file`);

  for (const file of requiredFiles) {
    assert.ok((await stat(resolve(directory, file))).isFile(), `${target.name}: missing required file ${file}`);
  }

  const wasmPath = resolve(directory, "vendor/chromaprint/rusty_chromaprint_wasm_bg.wasm");
  const wasmBytes = await readFile(wasmPath);
  assert.ok(wasmBytes.length > 8, `${target.name}: Chromaprint WASM is empty`);
  await WebAssembly.compile(wasmBytes);
  const wasmGlue = await readFile(resolve(directory, "vendor/chromaprint/rusty_chromaprint_wasm.js"), "utf8");
  assert.match(wasmGlue, /rusty_chromaprint_wasm_bg\.wasm/, `${target.name}: WASM glue does not reference its binary`);

  const directoryFiles = await listFiles(directory);
  const archiveFiles = listArchiveFiles(archive);
  assert.deepEqual(archiveFiles, directoryFiles, `${target.name}: archive contents differ from build directory`);

  for (const file of archiveFiles) {
    assert.ok(!/(^|\/)(?:\.git|node_modules|tests|docs|manifests|target)(?:\/|$)/.test(file),
      `${target.name}: development content leaked into archive: ${file}`);
    assert.ok(!/(?:^|\/)(?:package(?:-lock)?\.json|build\.mjs|README\.md|CHANGELOG\.md|\.env(?:\.|$))/.test(file),
      `${target.name}: development file leaked into archive: ${file}`);
  }

  console.log(`Verified ${target.name}: ${archiveFiles.length} files, root manifest, vendor licences, and compilable Chromaprint WASM.`);
}
