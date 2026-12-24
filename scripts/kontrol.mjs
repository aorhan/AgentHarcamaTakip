// Tabloyu salt okunur denetler: panel hangi satırları kabul ediyor?
import { readTab } from "../app/finance.ts";
import { localDay, parse, parseDebts } from "../app/model.ts";
import { api, m, ranges, readEnv, run, Stop, tabs } from "./ortak.mjs";

run(async () => {
  const env = readEnv();
  if (!env.SHEET_ID)
    throw new Stop(
      m("Önce npm run kur çalıştırılmalı.", "Run npm run setup first."),
    );
  const call = api(
    env.SHEET_ID,
    env.GOOGLE_CLIENT_EMAIL ?? "",
    env.GOOGLE_PRIVATE_KEY ?? "",
    false,
  );
  const names = Object.keys(tabs);
  const { valueRanges } = await call(ranges(names));
  const today = localDay();
  let bad = 0;
  names.forEach((tab, i) => {
    const rows = valueRanges[i].values ?? [];
    const count = rows.slice(1).filter((r) => r.some(Boolean)).length;
    let problem = "";
    try {
      if (tab === "Subscriptions" || tab === "Payments") {
        const { invalid } = parse(rows, tab === "Payments", today);
        if (invalid)
          problem = m(
            `${invalid} satır geçersiz, panel atlıyor`,
            `${invalid} invalid, skipped by the panel`,
          );
      } else if (tab === "Debts") {
        const invalid = count - parseDebts(rows).length;
        if (invalid)
          problem = m(
            `${invalid} satır geçersiz, panel atlıyor`,
            `${invalid} invalid, skipped by the panel`,
          );
      } else readTab(tab, rows, today);
    } catch {
      problem = m(
        "başlık veya bir satır hatalı, panel bu sekmeyi göstermiyor",
        "the header or a row is wrong, the panel hides this tab",
      );
    }
    if (problem) bad++;
    console.log(
      `${problem ? "✗" : "✓"} ${tab}: ${count} ${m("satır", "rows")}${problem ? " (" + problem + ")" : ""}`,
    );
  });
  if (bad)
    throw new Stop(
      m(`${bad} sekmede düzeltilecek satır var.`, `${bad} tab(s) need fixing.`),
    );
});
