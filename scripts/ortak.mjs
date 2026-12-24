// Kurulum ve kontrol komutlarının ortak parçaları.
import { existsSync, readFileSync } from "node:fs";
import { JWT } from "google-auth-library";
import { schemas } from "../app/finance.ts";
import { debtHeader } from "../app/model.ts";

export const envFile = ".env.local";
export const tabs = {
  Subscriptions: "id,name,next_on,amount,currency,status,billing_cycle",
  Payments: "id,name,paid_on,amount,currency,status,subscription_id,refund_of",
  Statements: schemas.Statements,
  NetCategories: schemas.NetCategories,
  CardSpending: schemas.CardSpending,
  Installments: schemas.Installments + ",category",
  InstallmentForecast: schemas.InstallmentForecast,
  Debts: debtHeader,
};
export class Stop extends Error {}
// Dil: komuttaki --dil/--lang, yoksa .env.local içindeki PANEL_LANG,
// o da yoksa komutun adı (npm run setup/check/writer İngilizce).
const english = ["setup", "check", "writer"];
let lang =
  readEnv().PANEL_LANG ??
  (english.includes(process.env.npm_lifecycle_event) ? "en" : "tr");
export const setLang = (value) => {
  if (value !== "tr" && value !== "en")
    throw new Stop("--dil tr | en   (--lang tr | en)");
  lang = value;
};
export const m = (tr, en) => (lang === "en" ? en : tr);
export function run(main) {
  main().catch((err) => {
    console.error(
      m("\nDurdu: ", "\nStopped: ") +
        (err instanceof Stop ? err.message : explain(err)),
    );
    process.exitCode = 1;
  });
}
export function readEnv() {
  if (!existsSync(envFile)) return {};
  return Object.fromEntries(
    readFileSync(envFile, "utf8")
      .split(/\r?\n/)
      .filter((l) => /^[A-Z_]+=/.test(l))
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );
}
export function sheetId(input = "") {
  const id = input.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1] ?? input;
  if (!/^[\w-]{20,}$/.test(id))
    throw new Stop(
      m(
        "Google Sheets bağlantısı veya kimliği geçersiz.",
        "That is not a valid Google Sheets link or ID.",
      ),
    );
  return id;
}
export const sheetUrl = (id) =>
  `https://docs.google.com/spreadsheets/d/${id}/edit`;
export function api(id, email, key, write) {
  const auth = new JWT({
    email,
    key: key.replace(/\\n/g, "\n"),
    scopes: [
      "https://www.googleapis.com/auth/spreadsheets" +
        (write ? "" : ".readonly"),
    ],
  });
  return async (path, options = {}) =>
    (
      await auth.request({
        url: "https://sheets.googleapis.com/v4/spreadsheets/" + id + path,
        timeout: 15000,
        ...options,
      })
    ).data;
}
export const ranges = (names) =>
  "/values:batchGet?valueRenderOption=FORMATTED_VALUE" +
  names.map((t) => "&ranges=" + encodeURIComponent(t + "!A:J")).join("");
function explain(err) {
  const status = err?.response?.status;
  const text = JSON.stringify(err?.response?.data ?? "");
  if (/SERVICE_DISABLED|has not been used in project/.test(text))
    return m(
      "Google Sheets API bu projede açık değil. Açıp birkaç dakika bekle.",
      "The Google Sheets API is not enabled in this project. Enable it and wait a few minutes.",
    );
  if (status === 403)
    return m(
      "Hizmet hesabının tabloya izni yok. Tabloyu hizmet hesabı e-postasıyla Düzenleyici olarak paylaş.",
      "The service account cannot open the sheet. Share the sheet with the service account email as Editor.",
    );
  if (status === 404)
    return m(
      "Tablo bulunamadı. Bağlantıyı kontrol et.",
      "Sheet not found. Check the link.",
    );
  if (/invalid_grant|DECODER|PEM|asn1/i.test(text + err?.message))
    return m(
      "Hizmet hesabı anahtarı geçersiz veya silinmiş.",
      "The service account key is invalid or was deleted.",
    );
  return status
    ? m(
        `Google isteği reddetti (${status}).`,
        `Google rejected the request (${status}).`,
      )
    : String(err?.message);
}
