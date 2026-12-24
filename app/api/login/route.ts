import { pickLang, translate } from "../../lang";
import {
  checkPassword,
  configured,
  cookieName,
  newSession,
  sameOrigin,
  sessionDays,
} from "../../access";
// Süreç başına basit deneme sınırı: 10 dakikada 20 hatalı parola.
let failures: number[] = [];
const answer = (req: Request) => (error: string, status: number) =>
  Response.json(
    { error: translate(pickLang(req.headers), error) },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
export async function POST(req: Request) {
  const reply = answer(req);
  if (!sameOrigin(req)) return reply("İstek kaynağı doğrulanamadı.", 403);
  if (!configured()) return reply("Panel parolası ayarlı değil.", 503);
  const now = Date.now();
  failures = failures.filter((t) => now - t < 600000);
  if (failures.length >= 20)
    return reply("Çok fazla deneme oldu, 10 dakika sonra yeniden dene.", 429);
  const body = await req.json().catch(() => null);
  if (typeof body?.password !== "string" || !checkPassword(body.password)) {
    failures.push(now);
    return reply("Parola yanlış.", 401);
  }
  const https =
    (req.headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
      new URL(req.url).protocol.replace(":", "")) === "https";
  return Response.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "private, no-store",
        "Set-Cookie":
          `${cookieName}=${newSession(now)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionDays * 86400}` +
          (https ? "; Secure" : ""),
      },
    },
  );
}
