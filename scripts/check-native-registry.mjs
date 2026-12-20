import { readFileSync, appendFileSync } from "node:fs";

const wrapper = JSON.parse(
  readFileSync("packages/mdx-next/package.json", "utf8")
);

const platforms = [
  "darwin-arm64",
  "darwin-x64",
  "linux-x64-gnu",
  "win32-x64-msvc",
];

const expectedVersion =
  process.env.NATIVE_VERSION ??
  JSON.parse(
    readFileSync("core-parser/package.json", "utf8")
  ).version;

let found = 0;

for (const platform of platforms) {
  const name = `@toaq-oss/omni-mdx-${platform}`;
  const url = `https://registry.npmjs.org/${encodeURIComponent(name)}/${encodeURIComponent(expectedVersion)}`;

  const response = await fetch(url);

  if (response.status === 404) {
    console.log(`MISSING ${name}@${expectedVersion}`);
    continue;
  }

  if (!response.ok) {
    throw new Error(`Registry error: ${name} HTTP ${response.status}`);
  }

  const pkg = await response.json();

  if (
    pkg.name !== name ||
    pkg.version !== expectedVersion ||
    !pkg.dist?.integrity
  ) {
    throw new Error(`Invalid package metadata: ${name}`);
  }

  if (!process.env.NATIVE_VERSION &&
      wrapper.optionalDependencies?.[name] !== expectedVersion) {
    throw new Error(`Wrapper dependency mismatch: ${name}`);
  }

  console.log(`FOUND ${name}@${expectedVersion}`);
  found++;
}

const status =
  found === 4 ? "reuse" :
  found === 0 ? "build" :
  "partial";

console.log(`Native registry status: ${status} (${found}/4)`);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `native_registry_status=${status}\n`
  );
}

if (status === "partial") {
  console.error("Partial native publication requires controlled recovery.");
  process.exitCode = 1;
}
