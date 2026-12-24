"use client";
import Panel from "./Panel";
import { useEffect, useState } from "react";
import type { Data } from "./model";
import { useI18n } from "./i18n";
export default function PrivatePanel() {
  const { t } = useI18n();
  const [data, set] = useState<Data>(),
    [error, fail] = useState("");
  useEffect(() => {
    fetch("/api/data", {
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    })
      .then(async (r) => {
        if (r.status === 401) return location.replace("/giris");
        if (!r.ok) return fail("Veri kaynağına ulaşılamadı.");
        set(await r.json());
      })
      .catch(() => fail("Veriler alınamadı."));
  }, []);
  if (!data)
    return (
      <main role="status">
        {t(error || "Yükleniyor…")}{" "}
        {error && (
          <button onClick={() => location.reload()}>{t("Tekrar dene")}</button>
        )}
      </main>
    );
  return <Panel data={data} />;
}
