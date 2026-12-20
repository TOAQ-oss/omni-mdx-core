import { readFileSync, writeFileSync } from "node:fs";

const path = "packages/mdx-next/package.json";
const pkg = JSON.parse(readFileSync(path, "utf8"));

const wrapperVersion = process.env.WRAPPER_VERSION;
const nativeVersion = process.env.NATIVE_VERSION;
const isCanary = process.env.IS_CANARY === "true";

if (!wrapperVersion || !nativeVersion) {
  throw new Error("Missing release versions");
}

const platforms = [
  "darwin-arm64",
  "darwin-x64",
  "linux-x64-gnu",
  "win32-x64-msvc",
];

pkg.version = wrapperVersion;

for (const platform of platforms) {
  const name = `@toaq-oss/omni-mdx-${platform}`;
  const declared = pkg.optionalDependencies?.[name];

  if (!declared) {
    throw new Error(`Missing native dependency: ${name}`);
  }

  if (isCanary) {
    pkg.optionalDependencies[name] = nativeVersion;
  } else if (declared !== nativeVersion) {
    throw new Error(`Native version mismatch: ${name}`);
  }
}

writeFileSync(path, JSON.stringify(pkg, null, 2) + "\n");

console.log(`Wrapper release: ${wrapperVersion}`);
console.log(`Native dependency version: ${nativeVersion}`);
console.log(`Mode: ${isCanary ? "canary" : "stable"}`);
