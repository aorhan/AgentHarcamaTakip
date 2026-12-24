import { createHmac, timingSafeEqual } from "node:crypto";
export const cookieName = "panel_oturum";
export const sessionDays = 30;
// Tablo bağlı değilse uygulama yalnız örnek veri gösterir.
export const connected = () => !!process.env.SHEET_ID;
const password = () => {
  const p = process.env.PANEL_PASSWORD ?? "";
  // Kısa veya boş parola kabul edilmez; panel kapalı kalır.
  return p.length >= 12 ? p : "";
};
const sign = (key: string, text: string) =>
  createHmac("sha256", key).update(text).digest();
export const configured = () => !!password();
export function checkPassword(input: string) {
  const p = password();
  // Uzunluk sızdırmamak için özetler karşılaştırılır.
  return !!p && timingSafeEqual(sign("giris", input), sign("giris", p));
}
// Çerez: son kullanma zamanı + imza. Anahtar parolanın kendisidir; parola
// değişince bütün oturumlar geçersiz olur.
export function newSession(now = Date.now()) {
  const exp = String(now + sessionDays * 86400000);
  return exp + "." + sign(password(), "oturum:" + exp).toString("base64url");
}
export function validSession(value: string, now = Date.now()) {
  const p = password();
  const [exp, mac, rest] = value.split(".");
  if (!p || !mac || rest !== undefined || !/^\d{13}$/.test(exp)) return false;
  if (Number(exp) < now) return false;
  const given = Buffer.from(mac, "base64url");
  const wanted = sign(p, "oturum:" + exp);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}
export function authorized(headers: Pick<Headers, "get">) {
  const cookie = (headers.get("cookie") ?? "")
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(cookieName + "="));
  return !!cookie && validSession(cookie.slice(cookieName.length + 1));
}
// Başka siteden gelen istekleri reddet. Ters vekil arkasında req.url sunucunun
// iç adresidir; tarayıcının gördüğü adres Host / X-Forwarded-Host başlığındadır.
export function sameOrigin(req: Request) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return false;
  const origin = req.headers.get("origin");
  if (!origin) return true;
  const host =
    req.headers.get("x-forwarded-host")?.split(",")[0].trim() ||
    req.headers.get("host") ||
    new URL(req.url).host;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
