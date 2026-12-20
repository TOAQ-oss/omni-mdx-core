import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

const cargo = readFileSync("core-parser/Cargo.toml", "utf8");

const native = readJson("core-parser/package.json");
const wrapper = readJson("packages/mdx-next/package.json");

const cargoPackage = cargo.match(/^\[package\][^\r\n]*(?:\r?\n)([\s\S]*?)(?=^\[|$(?![\s\S]))/m);

assert.ok(cargoPackage, "Missing [package] in Cargo.toml");

const cargoVersion = cargoPackage[1].match(/^version\s*=\s*"([^"]+)"/m)?.[1];

assert.ok(cargoVersion, "Missing Rust package version");

const nativeVersion = native.version;

assert.equal(cargoVersion, nativeVersion, "Rust and N-API versions differ");

const platforms = ["darwin-arm64", "darwin-x64", "linux-x64-gnu", "win32-x64-msvc"];

const expectedNames = platforms.map((platform) => `@toaq-oss/omni-mdx-${platform}`);

for (const [label, manifest] of [
  ["native", native],
  ["wrapper", wrapper],
]) {
  const deps = manifest.optionalDependencies ?? {};

  const actualNames = Object.keys(deps)
    .filter((name) => name.startsWith("@toaq-oss/omni-mdx-"))
    .sort();

  assert.deepEqual(actualNames, [...expectedNames].sort(), `${label}: invalid native package set`);

  for (const name of expectedNames) {
    assert.equal(deps[name], nativeVersion, `${label}: incorrect version for ${name}`);
  }
}

assert.match(wrapper.version, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, "Invalid wrapper version");

console.log("Native version contract: PASS");
console.log(`Rust/N-API: ${nativeVersion}`);
console.log(`Wrapper: ${wrapper.version}`);
console.log(`Native packages: ${platforms.length}/4`);
