import { authorized, connected, sameOrigin } from "../../access";
import { pickLang, translate, type Vars } from "../../lang";
import { debtHeader, localDay } from "../../model";
import { client, missingRange, writable } from "../../sheets";

type Body =
  | { action: "cancel" | "restore"; id: string }
  | {
      action: "addDebt";
      name: string;
      amount: string;
      currency: string;
      months: string;
    }
  | { action: "removeDebt"; id: string };

type T = (text: string, vars?: Vars) => string;
const reply = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

async function findRow(tab: string, id: string) {
  const { auth, base } = client();
  const r = await auth.request<{ values?: string[][] }>({
    url: base + "/values/" + tab + "!A:A",
    timeout: 8000,
  });
  const rows = r.data.values ?? [];
  const matches = rows.flatMap((x, i) => (i > 0 && x[0] === id ? [i + 1] : []));
  return matches.length === 1 ? matches[0] : 0;
}

async function setCell(range: string, value: string) {
  const { auth, base } = client();
  await auth.request({
    url:
      base + "/values/" + encodeURIComponent(range) + "?valueInputOption=RAW",
    method: "PUT",
    data: { range, values: [[value]] },
    timeout: 8000,
  });
}

async function append(row: string[]) {
  const { auth, base } = client();
  const run = () =>
    auth.request({
      url:
        base +
        "/values/Debts!A:G:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS",
      method: "POST",
      data: { values: [row] },
      timeout: 8000,
      retry: false,
    });
  try {
    await run();
  } catch (err) {
    if (!missingRange(err)) throw err;
    // Debts sekmesi yoksa başlığıyla birlikte oluştur.
    await auth.request({
      url: base + ":batchUpdate",
      method: "POST",
      data: { requests: [{ addSheet: { properties: { title: "Debts" } } }] },
      timeout: 8000,
    });
    await auth.request({
      url: base + "/values/Debts!A1:G1?valueInputOption=RAW",
      method: "PUT",
      data: { values: [debtHeader.split(",")] },
      timeout: 8000,
    });
    await run();
  }
}

// Google'ın cevabını kullanıcıya anlaşılır bir nedene çevirir; kimlik veya
// tablo içeriği döndürmez.
function failure(err: unknown, t: T) {
  const status = (err as { response?: { status?: number } }).response?.status;
  const reason =
    status === 401 || status === 403
      ? "Hizmet hesabının bu tabloda Düzenleyici izni yok."
      : status === 404
        ? "Tablo bulunamadı."
        : status === 400
          ? "Tablonun sekme veya sütun yapısı beklenenden farklı."
          : status === 429
            ? "Google istek sınırına takıldı, biraz sonra yeniden dene."
            : status
              ? "Google isteği reddetti."
              : "Google'a ulaşılamadı.";
  console.error("write failed", status ?? "no-response");
  return (
    t("Tabloya yazılamadı: {reason}", { reason: t(reason) }) +
    (status ? ` (Google ${status})` : "")
  );
}

export async function POST(req: Request) {
  const lang = pickLang(req.headers);
  const t: T = (text, vars) => translate(lang, text, vars);
  if (!authorized(req.headers)) return reply(null, 401);
  if (req.headers.get("x-harcama-takip") !== "1" || !sameOrigin(req))
    return reply({ error: t("İstek kaynağı doğrulanamadı.") }, 403);
  if (!connected() || !writable())
    return reply({ error: t("Yazma kapalı.") }, 503);
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return reply({ error: t("Geçersiz istek.") }, 400);
  }
  try {
    if (body.action === "cancel" || body.action === "restore") {
      if (typeof body.id !== "string" || !body.id.trim())
        return reply({ error: t("Geçersiz kayıt.") }, 400);
      const row = await findRow("Subscriptions", body.id);
      if (!row) return reply({ error: t("Abonelik bulunamadı.") }, 404);
      await setCell(
        "Subscriptions!F" + row,
        body.action === "cancel" ? "cancelled" : "active",
      );
      return reply({ ok: true });
    }
    if (body.action === "removeDebt") {
      if (typeof body.id !== "string" || !body.id.trim())
        return reply({ error: t("Geçersiz kayıt.") }, 400);
      const row = await findRow("Debts", body.id);
      if (!row) return reply({ error: t("Borç bulunamadı.") }, 404);
      await setCell("Debts!G" + row, "cancelled");
      return reply({ ok: true });
    }
    if (body.action === "addDebt") {
      const name = String(body.name ?? "").trim();
      const amount = String(body.amount ?? "").trim();
      const months = String(body.months ?? "").trim();
      if (
        !name ||
        name.length > 60 ||
        !/^\d{1,9}(\.\d{1,2})?$/.test(amount) ||
        Number(amount) <= 0 ||
        !["TRY", "USD", "EUR"].includes(body.currency) ||
        (months && !/^[1-9]\d{0,2}$/.test(months))
      )
        return reply({ error: t("Borç bilgileri geçersiz.") }, 400);
      const debt = {
        id: "debt-" + crypto.randomUUID(),
        name,
        amount,
        currency: body.currency,
        start: localDay().slice(0, 7),
        months,
        status: "active",
      };
      await append([
        debt.id,
        debt.name,
        debt.amount,
        debt.currency,
        debt.start,
        debt.months,
        debt.status,
      ]);
      return reply({ ok: true, debt });
    }
    return reply({ error: t("Bilinmeyen işlem.") }, 400);
  } catch (err) {
    return reply({ error: failure(err, t) }, 502);
  }
}
