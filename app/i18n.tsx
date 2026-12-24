"use client";
import { createContext, useContext, useMemo } from "react";
import { translate, type Lang, type Vars } from "./lang";
function create(lang: Lang) {
  const locale = lang === "tr" ? "tr-TR" : "en-US";
  // Tarihler takvim günüdür; saat dilimi kaydırmasın diye UTC'de yazılır.
  const day = (d: string, options: Intl.DateTimeFormatOptions) =>
    new Date(d).toLocaleDateString(locale, { ...options, timeZone: "UTC" });
  return {
    lang,
    locale,
    t: (text: string, vars?: Vars) => translate(lang, text, vars),
    money: (n: number, currency: string) =>
      (n / 100).toLocaleString(locale, { style: "currency", currency }),
    percent: (n: number) =>
      n.toLocaleString(locale, { style: "percent", maximumFractionDigits: 1 }),
    date: (d: string) => day(d, { dateStyle: "medium" }),
    shortDate: (d: string) => day(d, { day: "numeric", month: "short" }),
    month: (m: string) => day(m + "-01", { month: "long", year: "numeric" }),
    monthName: (m: string) => day(m + "-01", { month: "long" }),
    monthShort: (m: string) =>
      day(m + "-01", { month: "short" }) + " " + m.slice(2, 4),
  };
}
const Context = createContext(create("tr"));
export const useI18n = () => useContext(Context);
export function I18n({
  lang,
  children,
}: {
  lang: Lang;
  children: React.ReactNode;
}) {
  const value = useMemo(() => create(lang), [lang]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
