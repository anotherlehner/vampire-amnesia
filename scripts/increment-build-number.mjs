import { readFile, writeFile } from "node:fs/promises";

const buildInfoUrl = new URL("../src/buildInfo.ts", import.meta.url);
const source = await readFile(buildInfoUrl, "utf8");
const match = /^export const BUILD_NUMBER = ([1-9]\d*|0);\n$/u.exec(source);

if (!match) {
  throw new Error(
    "src/buildInfo.ts must contain only a valid BUILD_NUMBER export.",
  );
}

const nextBuildNumber = Number(match[1]) + 1;
if (!Number.isSafeInteger(nextBuildNumber)) {
  throw new Error("BUILD_NUMBER cannot be incremented safely.");
}

await writeFile(
  buildInfoUrl,
  `export const BUILD_NUMBER = ${nextBuildNumber};\n`,
  "utf8",
);
