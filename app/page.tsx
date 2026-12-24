import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authorized, connected } from "./access";
import { demoFinance } from "./finance";
import { pickLang, translate } from "./lang";
import { localDay, sample } from "./model";
import Panel from "./Panel";
import PrivatePanel from "./PrivatePanel";
// Ayarlar derlemede değil, istek anında okunmalı.
export const dynamic = "force-dynamic";
export default async function Page() {
  if (connected()) {
    if (!authorized(await headers())) redirect("/giris");
    return <PrivatePanel />;
  }
  const today = localDay();
  const lang = pickLang(await headers());
  const t = (text: string) => translate(lang, text);
  return (
    <Panel data={{ ...sample(today, t), finance: demoFinance(today, t) }} />
  );
}
