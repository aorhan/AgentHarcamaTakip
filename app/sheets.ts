import { JWT } from "google-auth-library";
const env = process.env;
export const writable = () => env.WRITE_MODE === "enabled";
// Yazma kapsamı yalnız WRITE_MODE=enabled iken istenir; aksi halde salt okunur kalır.
// İstemci süreç boyunca saklanır; erişim jetonu süresi dolana kadar yeniden
// alınmaz (her istekte jeton almak açılışı yavaşlatıyordu).
let cached: { key: string; auth: JWT } | undefined;
export function client() {
  const { SHEET_ID, GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY } = env;
  if (!SHEET_ID || !GOOGLE_CLIENT_EMAIL || !GOOGLE_PRIVATE_KEY) throw Error();
  const key = [GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY, writable()].join("|");
  const auth = cached?.key === key ? cached.auth : newClient();
  cached = { key, auth };
  const base =
    "https://sheets.googleapis.com/v4/spreadsheets/" +
    encodeURIComponent(SHEET_ID);
  return { auth, base };
}
function newClient() {
  const { GOOGLE_CLIENT_EMAIL, GOOGLE_PRIVATE_KEY = "" } = env;
  return new JWT({
    email: GOOGLE_CLIENT_EMAIL,
    key: GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
    scopes: [
      writable()
        ? "https://www.googleapis.com/auth/spreadsheets"
        : "https://www.googleapis.com/auth/spreadsheets.readonly",
    ],
  });
}
export function missingRange(err: unknown) {
  const response = (
    err as {
      response?: { status: number; data?: { error?: { message?: string } } };
    }
  ).response;
  return (
    response?.status === 400 &&
    !!response.data?.error?.message?.includes("Unable to parse range")
  );
}
