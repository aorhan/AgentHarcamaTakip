import { NextResponse, type NextRequest } from "next/server";
import { authorized, connected } from "./app/access";
const open = ["/giris", "/api/login"];
// Gerçek tablo bağlıyken giriş sayfası ve statik dosyalar dışında her yol
// oturum ister. Tablo bağlı değilken yalnız örnek veri vardır.
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const headers = { "Cache-Control": "private, no-store" };
  if (connected() && !open.includes(path) && !authorized(req.headers)) {
    if (path.startsWith("/api/"))
      return NextResponse.json(null, { status: 401, headers });
    const url = req.nextUrl.clone();
    url.pathname = "/giris";
    url.search = "";
    return NextResponse.redirect(url, { headers });
  }
  return NextResponse.next({ headers });
}
export const config = { matcher: ["/((?!_next/static/).*)"] };
