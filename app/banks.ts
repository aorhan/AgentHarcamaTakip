// Kart adından bankayı bulur. Önce banka adları aranır; bulunamazsa kart
// programları (Bonus, Maximum, World...) bankaya eşlenir. Böylece "TEB Bonus"
// TEB, "Garanti Bonus" Garanti olur.
export type Bank = {
  key: string;
  name: string;
  short: string;
  bg: string;
  fg: string;
};
type Row = [RegExp, RegExp | null, Bank];
const bank = (
  key: string,
  name: string,
  short: string,
  bg: string,
  fg = "#fff",
) => ({ key, name, short, bg, fg }) as Bank;
const banks: Row[] = [
  [/deniz/, null, bank("denizbank", "DenizBank", "DB", "#00467f")],
  [/vak[ıi]f/, null, bank("vakifbank", "VakıfBank", "VB", "#fdb913", "#111")],
  [/garanti/, /bonus/, bank("garanti", "Garanti BBVA", "G", "#00a650")],
  [/i[şs] ?bank/, /maximum/, bank("isbank", "İş Bankası", "İş", "#0b4ea2")],
  [
    /yap[ıi] ?kredi/,
    /world|adios/,
    bank("yapikredi", "Yapı Kredi", "YK", "#004990"),
  ],
  [/akbank/, /axess|wings/, bank("akbank", "Akbank", "A", "#e30613")],
  [/ziraat/, /bankkart/, bank("ziraat", "Ziraat Bankası", "Z", "#e30a17")],
  [/halk/, /paraf/, bank("halkbank", "Halkbank", "H", "#005bac")],
  [/qnb/, /cardfinans|finans/, bank("qnb", "QNB", "Q", "#7b2481")],
  [/enpara/, null, bank("enpara", "Enpara", "E", "#6c2c91")],
  [/\bing\b/, null, bank("ing", "ING", "ING", "#ff6200")],
  [/\bteb\b/, null, bank("teb", "TEB", "TEB", "#00a19a")],
];
export function bankOf(card: string): Bank | null {
  // "ING" Türkçe küçültmede "ıng" olur; iki biçim de denenir.
  const ks = [card.toLocaleLowerCase("tr-TR"), card.toLowerCase()];
  const hit = (r: RegExp | null) => !!r && ks.some((k) => r.test(k));
  return (
    banks.find(([name]) => hit(name))?.[2] ??
    banks.find(([, program]) => hit(program))?.[2] ??
    null
  );
}
