// Banka adları çevrilmez. Arayüzdeki her Türkçe metnin İngilizcesi olmalı, kullanılmayan çeviri kalmamalı.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { en } from "../app/en.ts";
const code = readdirSync(new URL("../app", import.meta.url), {
  recursive: true,
})
  .filter((f) => /\.tsx?$/.test(f) && !/(en|banks|bankLogos)\.ts$/.test(f))
  .map((f) => readFileSync(new URL("../app/" + f, import.meta.url), "utf8"))
  .join("\n")
  .replace(/^\s*\/\/.*$/gm, "");
const strings = new Set(
  [...code.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)].map((m) => m[1]),
);
const used = [...code.matchAll(/\bt\(\s*"([^"]+)"/g)].map((m) => m[1]);
const turkish = [...strings].filter((s) => /[çğıöşüÇĞİÖŞÜ]/.test(s));
assert(used.length > 80);
assert.deepEqual(
  [...used, ...turkish].filter((s) => !Object.hasOwn(en, s)),
  [],
);
assert.deepEqual(
  Object.keys(en).filter((s) => !strings.has(s)),
  [],
);
const holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
for (const [tr, value] of Object.entries(en))
  for (const line of [value].flat()) assert.equal(holes(line), holes(tr), tr);
