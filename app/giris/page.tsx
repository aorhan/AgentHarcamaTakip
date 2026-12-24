import { configured } from "../access";
import { headers } from "next/headers";
import { pickLang, translate } from "../lang";
import Login from "./Login";
export const dynamic = "force-dynamic";
export default async function Page() {
  const lang = pickLang(await headers());
  return (
    <main className="login">
      <h1>{translate(lang, "Harcama Takip")}</h1>
      {configured() ? (
        <Login />
      ) : (
        <p role="alert">
          {translate(
            lang,
            "PANEL_PASSWORD ayarlı değil veya 12 karakterden kısa. Panel kapalı.",
          )}
        </p>
      )}
    </main>
  );
}
