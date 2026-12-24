// Duet veya Dot'a yapıştırılacak görev metnini tablo bağlantısıyla basar.
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { m, readEnv, run, setLang, sheetUrl, Stop } from "./ortak.mjs";
run(async () => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { dil: { type: "string" }, lang: { type: "string" } },
  });
  const language = values.dil ?? values.lang;
  if (language) setLang(language);
  const names = { duet: "Duet", dot: "Dot" };
  const agent = positionals[0]?.toLowerCase();
  if (!Object.hasOwn(names, agent ?? ""))
    throw new Stop(
      m(
        "Kullanım: npm run yazici -- duet   veya   npm run yazici -- dot",
        "Usage: npm run writer -- duet   or   npm run writer -- dot",
      ),
    );
  const { SHEET_ID } = readEnv();
  if (!SHEET_ID)
    throw new Stop(
      m("Önce npm run kur çalıştırılmalı.", "Run npm run setup first."),
    );
  const text = readFileSync(
    new URL(
      m("../docs/tr/yazici-gorevi.md", "../docs/en/writer-task.md"),
      import.meta.url,
    ),
    "utf8",
  );
  console.log(
    text
      .replaceAll("{{AGENT}}", names[agent])
      .replaceAll("{{SHEET}}", sheetUrl(SHEET_ID)),
  );
});
