import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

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

const dependencyRoot = resolve(root, "node_modules", "@breezystack", "lamejs");
const encoderFile = await findFile(dependencyRoot, "lamejs.iife.js");
if (!encoderFile) {
  throw new Error("Could not find lamejs.iife.js. Run npm install before building SonaShelf.");
}
const encoderLicense = await readFile(resolve(dependencyRoot, "LICENSE"), "utf8");

for (const target of targets) {
  const output = resolve(root, "dist", target);
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await cp(resolve(root, "src"), resolve(output, "src"), { recursive: true });
  await cp(resolve(root, "popup"), resolve(output, "popup"), { recursive: true });
  await mkdir(resolve(output, "vendor"), { recursive: true });
  await cp(encoderFile, resolve(output, "vendor", "lamejs.iife.js"));
  await writeFile(resolve(output, "vendor", "LAMEJS-LICENSE.txt"), encoderLicense);
  const manifest = await readFile(resolve(root, "manifests", `manifest.${target}.json`), "utf8");
  JSON.parse(manifest);
  await writeFile(resolve(output, "manifest.json"), manifest);
  console.log(`Built ${target} extension in dist/${target}`);
}
