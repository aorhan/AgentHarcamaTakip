import { headers } from "next/headers";
import { I18n } from "./i18n";
import { pickLang, translate } from "./lang";
import "@fontsource-variable/manrope";
import "@fontsource-variable/space-grotesk";
export const viewport = { viewportFit: "cover", themeColor: "#0e0f13" };
import "./style.css";
export async function generateMetadata() {
  return {
    title: translate(pickLang(await headers()), "Harcama Takip"),
    robots: { index: false, follow: false },
  };
}
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = pickLang(await headers());
  return (
    <html lang={lang}>
      <body>
        <I18n lang={lang}>{children}</I18n>
      </body>
    </html>
  );
}
