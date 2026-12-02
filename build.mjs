import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const targets = ["firefox", "chrome"];

for (const target of targets) {
  const output = resolve(root, "dist", target);
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  await cp(resolve(root, "src"), resolve(output, "src"), { recursive: true });
  await cp(resolve(root, "popup"), resolve(output, "popup"), { recursive: true });
  const manifest = await readFile(resolve(root, "manifests", `manifest.${target}.json`), "utf8");
  JSON.parse(manifest);
  await writeFile(resolve(output, "manifest.json"), manifest);
  console.log(`Built ${target} extension in dist/${target}`);
}
