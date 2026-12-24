import type { Vars } from "./lang";
export type WriteBody =
  | { action: "cancel" | "restore"; id: string }
  | {
      action: "addDebt";
      name: string;
      amount: string;
      currency: string;
      months: string;
    }
  | { action: "removeDebt"; id: string };
// Örnek ekranda tabloya gidilmez; değişiklik yalnız sayfada kalır.
export async function write(
  body: WriteBody,
  demo: boolean,
  t: (text: string, vars?: Vars) => string,
) {
  if (demo) return { ok: true } as { ok: true; debt?: unknown };
  const r = await fetch("/api/write", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Harcama-Takip": "1" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const json = await r.json().catch(() => null);
  if (!r.ok)
    throw Error(
      json?.error ??
        (r.status === 401
          ? t("Oturum doğrulanamadı, sayfayı yenileyip tekrar dene.")
          : t("Tabloya yazılamadı (sunucu {status}).", { status: r.status })),
    );
  return json as { ok: true; debt?: unknown };
}
