import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const targets = ["firefox", "chrome"];

async function findFile(directory, filename) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isFile() && entry.name === filename) return path;
    if (entry.isDirectory()) {
      const found = await findFile(path, filename);
      if (found) return found;
    }
  }
  return null;
}
function makeArchive(source, destination, extension) {
  const absoluteSource = resolve(source);
  const absoluteDestination = resolve(destination);
  if (process.platform === "win32") {
    const script = "$ErrorActionPreference='Stop'; Compress-Archive -Path (Join-Path '" +
      absoluteSource.replace(/'/g,"''") + "' '*') -DestinationPath '" +
      absoluteDestination.replace(/'/g,"''") + "' -Force";
    execFileSync("powershell.exe", ["-NoProfile","-NonInteractive","-Command",script], {stdio:"inherit"});
  } else {
    execFileSync("zip", ["-qr", absoluteDestination, "."], {cwd:absoluteSource,stdio:"inherit"});
  }
}
const chromaprintRoot = resolve(root, "vendor", "chromaprint-wasm", "pkg");
const chromaprintJs = resolve(chromaprintRoot, "rusty_chromaprint_wasm.js");
const chromaprintWasm = resolve(chromaprintRoot, "rusty_chromaprint_wasm_bg.wasm");
for (const required of [chromaprintJs, chromaprintWasm]) {
  try { await readFile(required); } catch { throw new Error("Chromaprint WASM is missing. Run npm run build:wasm (Rust + wasm-pack required)."); }
}
const dependencyRoot = resolve(root, "node_modules", "@breezystack", "lamejs");
const encoderFile = await findFile(dependencyRoot, "lamejs.iife.js");
if (!encoderFile) throw new Error("Could not find lamejs.iife.js. Run npm ci before building.");
const encoderLicense = await readFile(resolve(dependencyRoot, "LICENSE"), "utf8");
const chromaprintLicense = await readFile(resolve(root, "vendor", "chromaprint-wasm", "LICENSE"), "utf8");
const packages = resolve(root, "dist", "packages");
await rm(packages,{recursive:true,force:true});
await mkdir(packages,{recursive:true});

for (const target of targets) {
  const output = resolve(root, "dist", target);
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await cp(resolve(root, "src"), resolve(output, "src"), { recursive: true });
  await cp(resolve(root, "popup"), resolve(output, "popup"), { recursive: true });
  await mkdir(resolve(output, "vendor"), { recursive: true });
  await cp(encoderFile, resolve(output, "vendor", "lamejs.iife.js"));
  const chromaprintOutput = resolve(output, "vendor", "chromaprint");
  await mkdir(chromaprintOutput, { recursive: true });
  await cp(chromaprintJs, resolve(chromaprintOutput, "rusty_chromaprint_wasm.js"));
  await cp(chromaprintWasm, resolve(chromaprintOutput, "rusty_chromaprint_wasm_bg.wasm"));
  await writeFile(resolve(output, "vendor", "LAMEJS-LICENSE.txt"), encoderLicense);
  await writeFile(resolve(output, "vendor", "CHROMAPRINT-LICENSE.txt"), chromaprintLicense);
  const manifest = await readFile(resolve(root, "manifests", `manifest.${target}.json`), "utf8");
  JSON.parse(manifest);
  await writeFile(resolve(output, "manifest.json"), manifest);
  const archiveName = target === "firefox" ? "sonashelf-firefox.xpi" : "sonashelf-chrome.zip";
  makeArchive(output, resolve(packages,archiveName));
  console.log(`Built ${target} extension in dist/${target} and dist/packages/${archiveName}`);
}
