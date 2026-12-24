import { useEffect, useRef, useState } from "react";
import { breakdown, type Row } from "./model";
import { useI18n } from "./i18n";
export function History({
  name,
  entries,
  today,
  close,
  partial,
  unknownRenewal,
  action,
}: {
  name: string;
  entries: Row[];
  today: string;
  close: () => void;
  partial: boolean;
  unknownRenewal: boolean;
  action?: { label: string; danger: boolean; run: () => Promise<void> };
}) {
  const { t, money: format, date: day, monthName } = useI18n();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!;
    d.showModal();
    return () => d.close();
  }, []);
  const [year, setYear] = useState(today.slice(0, 4)),
    [month, setMonth] = useState(today.slice(5, 7));
  const rows = entries.slice().sort((a, b) => b.date.localeCompare(a.date));
  const first = rows.at(-1)?.date;
  const years = [
    ...new Set([today, ...rows.map((x) => x.date)].map((x) => x.slice(0, 4))),
  ]
    .sort()
    .reverse();
  const months = Array.from({ length: 12 }, (_, i) => ({
    id: String(i + 1).padStart(2, "0"),
    label: monthName("2020-" + String(i + 1).padStart(2, "0")),
  }));
  function totals(prefix: string) {
    const sums = breakdown(rows, prefix);
    return sums.length ? (
      sums.map((x) => (
        <div key={x.currency}>
          {t("Ödenen")} <data value={x.paid}>{format(x.paid, x.currency)}</data>
          {x.refund > 0 && (
            <>
              <span>
                {t("İade")} {format(x.refund, x.currency)}
              </span>
              <b>
                {t("Net")} {format(x.net, x.currency)}
              </b>
            </>
          )}
        </div>
      ))
    ) : (
      <span>{t("Kayıt yok")}</span>
    );
  }
  return (
    <dialog ref={dialog} aria-labelledby="detail-title" onCancel={close}>
      <header>
        <h2 id="detail-title">{name}</h2>
        <button onClick={close}>{t("Kapat")}</button>
      </header>
      {action && (
        <div className="subAction">
          <button
            className={action.danger ? "danger" : "primary"}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await action.run();
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? t("Kaydediliyor…") : action.label}
          </button>
          {action.danger && (
            <span>
              {t("Bu aydan itibaren aylık toplamdan çıkar, geçmiş kalır.")}
            </span>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      )}
      {unknownRenewal && <p>{t("Yenileme tarihi bilinmiyor")}</p>}
      {partial && (
        <p role="alert">
          {t("Eksik veya eşleşmeyen kayıtlar var. Toplamlar eksik olabilir.")}
        </p>
      )}
      {!first ? (
        <p>{t("Bu öğeye bağlı doğrulanmış ödeme kaydı yok.")}</p>
      ) : (
        <>
          <div className="filters">
            <label>
              {t("Takvim yılı")}
              <select value={year} onChange={(e) => setYear(e.target.value)}>
                {years.map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
            <label>
              {t("Ay")}
              <select value={month} onChange={(e) => setMonth(e.target.value)}>
                {months.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div aria-live="polite">
            {[
              [months[+month - 1].label + " " + year, year + "-" + month],
              [year, "" + year],
              [t("Tüm zamanlar"), ""],
            ].map(([title, key]) => (
              <article key={key}>
                <h3>{title}</h3>
                {!key && <p>{t("İlk kayıt {date}", { date: day(first) })}</p>}
                {totals(key)}
              </article>
            ))}
          </div>
          <p>
            {t(
              "Yalnız kayıtlı işlemler dahildir. İadeler gerçekleştiği dönemde düşülür.",
            )}
          </p>
          <h3>
            {year} · {t("Aylık döküm")}
          </h3>
          {months.map((m) => (
            <div key={m.id} className="ledger">
              <b>{m.label}</b>
              <div>{totals(year + "-" + m.id)}</div>
            </div>
          ))}
          <h3>{t("İşlem geçmişi · Tüm dönemler")}</h3>
          {rows.map((r) => (
            <div key={r.id} className="ledger">
              <div>
                {r.name}
                <span>{day(r.date)}</span>
              </div>
              <div>
                {r.status === "refunded" ? t("İade") : t("Ödeme")}
                <b>{format(r.amount, r.currency)}</b>
              </div>
            </div>
          ))}
        </>
      )}
    </dialog>
  );
}
