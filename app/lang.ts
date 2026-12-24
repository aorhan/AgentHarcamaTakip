import { en } from "./en";
export type Lang = "tr" | "en";
export type Vars = Record<string, string | number>;
// Anahtar Türkçe metnin kendisidir; İngilizcesi app/en.ts dosyasındadır.
// "{n}" yer tutucusu 1 ise ve çeviri iki biçimliyse tekil biçim kullanılır.
export function translate(lang: Lang, text: string, vars: Vars = {}) {
  const found = lang === "en" ? (en[text] ?? text) : text;
  const line = Array.isArray(found) ? found[vars.n === 1 ? 0 : 1] : found;
  return line.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
// Önce PANEL_LANG ayarı, yoksa tarayıcının ilk dili.
export function pickLang(headers: Pick<Headers, "get">): Lang {
  const fixed = process.env.PANEL_LANG;
  if (fixed === "tr" || fixed === "en") return fixed;
  return /^\s*tr\b/i.test(headers.get("accept-language") ?? "") ? "tr" : "en";
}
