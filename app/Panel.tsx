"use client";
import { History } from "./History";
import { Debts } from "./Debts";
import { write } from "./write";
import { monthlyExpense } from "./model";
import { Cards, InstallmentSummary, SpendingSummary } from "./Cards";
import { logos } from "./logos";
const aliases: Record<string, string> = {
  gemini: "googlegemini",
  "paramount+": "paramountplus",
  "hbo max": "hbomax",
  "youtube premium": "youtube",
  "proton mail": "protonmail",
  "proton vpn": "protonvpn",
};
// Tam ad, ilk iki kelime ve ilk kelime sırayla denenir; artı işaretsiz biçim de denenir.
function logoKey(name: string) {
  const words = name.trim().toLowerCase().split(/\s+/);
  for (const n of [words.length, 2, 1]) {
    const phrase = words.slice(0, n).join(" ");
    for (const k of [phrase, phrase.replaceAll(" ", "")]) {
      for (const c of [aliases[k] ?? k, (aliases[k] ?? k).replace(/\+$/, "")])
        if (Object.hasOwn(logos, c)) return c;
    }
  }
  return "";
}
function Logo({ name }: { name: string }) {
  const key = logoKey(name);
  const icon = key ? logos[key] : null;
  return icon ? (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="34"
      height="34"
      fillRule={key === "chatgpt" ? "evenodd" : undefined}
      fill={icon[0]}
    >
      <path d={icon[1]} />
    </svg>
  ) : (
    <i aria-hidden="true">{name[0]}</i>
  );
}
import { useState } from "react";
import { useI18n } from "./i18n";
import { Data, Row, shift } from "./model";
const pages = ["Özet", "Abonelikler", "Harcamalar", "Taksitler"];
function MonthlyCost({ rows, open }: { rows: Row[]; open?: () => void }) {
  const { t, money } = useI18n();
  const { totals, excluded, included } = monthlyExpense(rows);
  const Box = open ? "button" : "div";
  const Title = open ? "span" : "h2";
  return (
    <Box className="monthlyCost" onClick={open}>
      <Title className="costTitle">{t("Aylık abonelik toplamı")}</Title>
      {totals.length ? (
        <span className="costTotals">
          {totals.map(({ currency, amount }) => (
            <data key={currency} value={amount}>
              {money(amount, currency)}
            </data>
          ))}
        </span>
      ) : (
        <span className="costLine">
          {excluded ? t("Aylık tutar doğrulanamadı") : t("Aktif abonelik yok")}
        </span>
      )}
      {included > 0 && (
        <span className="costLine">
          {t("{n} aktif abonelik", { n: included })}
          {rows.some(
            (x) => x.status === "active" && x.billingCycle === "annual",
          )
            ? " · " + t("yıllıklar 12 aya bölündü")
            : ""}
        </span>
      )}
      {excluded > 0 && (
        <span className="costLine">
          {t("Dönemi doğrulanmayan {n} kayıt hariç.", { n: excluded })}
        </span>
      )}
    </Box>
  );
}
export default function Panel({ data }: { data: Data }) {
  const { t, locale, money, date } = useI18n();
  const [detail, openDetail] = useState<{
    name: string;
    id: string;
    transaction?: string;
  }>();
  const [view, show] = useState(0);
  const [tab, choose] = useState(0),
    [q, search] = useState("");
  const { today } = data;
  const [subs, setSubs] = useState(data.subs);
  const [debts, setDebts] = useState(data.debts ?? []);
  const writable = !!data.writable;
  async function toggleCancel(id: string) {
    const current = subs.find((s) => s.id === id);
    if (!current) return;
    const cancel = current.status !== "cancelled";
    await write({ action: cancel ? "cancel" : "restore", id }, data.demo, t);
    setSubs((list) =>
      list.map((s) =>
        s.id === id ? { ...s, status: cancel ? "cancelled" : "active" } : s,
      ),
    );
  }
  const paid = data.paid.filter((r) => r.status === "paid");
  const linked = (id?: string) => subs.find((s) => s.id === id);
  const incomplete =
    data.invalid > 0 || data.paid.some((r) => !linked(r.itemId));

  const month = paid.filter((r) => r.date.startsWith(today.slice(0, 7)));
  const upcoming = subs.filter(
    (r) =>
      r.status === "active" &&
      !!r.date &&
      r.date >= today &&
      r.date < shift(today, 30),
  );
  const labels = [
    "Gelecek 30 gün",
    "Aktif",
    "Geçmiş",
    "Bu ay ödenen",
    "İptal edilenler",
    "Tümü",
  ];
  const historyTab = tab === 2 || tab === 3;
  const rows = [
    upcoming,
    subs.filter((s) => s.status === "active"),
    data.paid,
    month,
    subs.filter((s) => s.status === "cancelled"),
    subs,
  ][tab]
    .filter((r) =>
      r.name
        .toLocaleLowerCase(locale)
        .includes(q.trim().toLocaleLowerCase(locale)),
    )
    .sort((a, b) => a.date.localeCompare(b.date) * (historyTab ? -1 : 1));
  function go(i: number, tab = 0) {
    show(i);
    select(tab);
    window.scrollTo(0, 0);
  }
  function select(i: number) {
    choose(i);
    search("");
  }
  return (
    <main>
      <h1>{t(pages[view])}</h1>
      <nav className="pages" aria-label={t("Sayfalar")}>
        {pages.map((name, i) => (
          <button
            key={name}
            aria-current={view === i ? "page" : undefined}
            aria-pressed={view === i}
            onClick={() => {
              window.scrollTo(0, 0);
              show(i);
              select(i === 1 ? 1 : 0);
            }}
          >
            <svg
              aria-hidden="true"
              width="23"
              height="23"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path
                d={
                  [
                    "M3 10 12 3 21 10V21H15V14H9V21H3Z",
                    "M20 10A8 8 0 0 0 6 6L4 9M4 4V9H9M4 14A8 8 0 0 0 18 18L20 15M20 20V15H15",
                    "M4 5H20Q22 5 22 7V17Q22 19 20 19H4Q2 19 2 17V7Q2 5 4 5ZM2 10H22M6 15H10",
                    "M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 14H10M14 14H16M8 17H10",
                  ][i]
                }
              />
            </svg>
            {t(name)}
          </button>
        ))}
      </nav>
      {view === 3 && (
        <Debts
          debts={debts}
          setDebts={setDebts}
          today={today}
          writable={writable}
          demo={data.demo}
          missing={!!data.debtsMissing}
        />
      )}
      {view >= 2 ? (
        <Cards
          key={view}
          finance={data.finance}
          today={today}
          plans={view === 3}
          debts={debts}
        />
      ) : (
        <>
          {data.invalid > 0 && (
            <p role="alert">
              {t("{n} satır atlandı. Tutarlar eksik olabilir.", {
                n: data.invalid,
              })}
            </p>
          )}
          {view === 1 && <MonthlyCost rows={subs} />}
          {view === 0 && (
            <>
              <section>
                <MonthlyCost rows={subs} open={() => go(1, 1)} />
                <div className="tiles">
                  <InstallmentSummary
                    finance={data.finance}
                    today={today}
                    open={() => go(3)}
                    debts={debts}
                  />
                  <SpendingSummary finance={data.finance} open={() => go(2)} />
                </div>
              </section>
            </>
          )}
          {view === 1 && (
            <nav aria-label={t("Görünüm")} className="viewTabs">
              {[1, 4, 5, 2].map((i) => (
                <button
                  key={i}
                  aria-pressed={tab === i || (tab === 3 && i === 2)}
                  onClick={() => select(i)}
                >
                  {t(labels[i])}
                </button>
              ))}
            </nav>
          )}
          {view === 0 && (
            <h2>
              {t("Yaklaşanlar")}
              <button className="allRows" onClick={() => go(1, 0)}>
                {t("Tümü")}
              </button>
            </h2>
          )}
          {view === 1 && (
            <div className="searchBar">
              <input
                type="search"
                aria-label={t("Abonelik ara")}
                placeholder={t("Abonelik ara") + "…"}
                value={q}
                onChange={(e) => search(e.target.value)}
              />
              <span role="status">
                {tab === 0 || tab === 3 ? t(labels[tab]) + " · " : ""}
                {t("{n} kayıt", { n: rows.length })}
              </span>
            </div>
          )}
          <ul aria-live="polite">
            {(view === 0 ? rows.slice(0, 3) : rows).map((r, index) => (
              <li key={r.id}>
                <button
                  className="serviceRow"
                  aria-label={t("{name} ödeme detayları", { name: r.name })}
                  aria-describedby={"row-" + index + " amount-" + index}
                  onClick={() =>
                    openDetail({
                      name: !historyTab
                        ? r.name
                        : (linked(r.itemId)?.name ?? r.name),
                      id: !historyTab ? r.id : (r.itemId ?? ""),
                      transaction:
                        historyTab && !linked(r.itemId) ? r.id : undefined,
                    })
                  }
                >
                  <Logo name={r.name} />
                  <span className="rowName">
                    {r.name}
                    <span id={"row-" + index}>
                      {historyTab
                        ? r.status === "refunded"
                          ? t("İade")
                          : t("Ödendi")
                        : r.status === "cancelled"
                          ? t("İptal edildi")
                          : r.status === "paused"
                            ? t("Duraklatıldı")
                            : view === 1 && tab !== 0
                              ? t("Aktif")
                              : r.date === today
                                ? t("Bugün")
                                : r.date === shift(today, 1)
                                  ? t("Yarın")
                                  : t("Planlandı")}
                      {r.status === "active" && !historyTab && tab !== 0
                        ? r.billingCycle === "monthly"
                          ? " · " + t("Aylık")
                          : r.billingCycle === "annual"
                            ? " · " + t("Yıllık")
                            : " · " + t("Dönem belirsiz")
                        : null}
                      {(historyTab || (tab === 0 && r.status === "active")) &&
                        " · " + date(r.date)}
                    </span>
                  </span>
                  <b id={"amount-" + index}>{money(r.amount, r.currency)}</b>
                  <em aria-hidden="true">›</em>
                </button>
              </li>
            ))}
            {!rows.length && (
              <li className="empty">
                {q ? t("Eşleşme yok.") : t("Bu dönemde kayıt yok.")}
              </li>
            )}
          </ul>
        </>
      )}
      {detail && (
        <History
          today={today}
          name={detail.name}
          unknownRenewal={
            linked(detail.id)?.status === "active" && !linked(detail.id)?.date
          }
          partial={incomplete}
          entries={data.paid.filter((r) =>
            detail.transaction
              ? r.id === detail.transaction
              : r.itemId === detail.id,
          )}
          close={() => openDetail(undefined)}
          action={
            writable && linked(detail.id)
              ? {
                  label:
                    linked(detail.id)!.status === "cancelled"
                      ? t("Aboneliği geri al")
                      : t("Aboneliği iptal et"),
                  danger: linked(detail.id)!.status !== "cancelled",
                  run: () => toggleCancel(detail.id),
                }
              : undefined
          }
        />
      )}
      {data.demo && (
        <p className="demoNote">
          {t(
            "Örnek veri gösteriliyor. Kendi tablonu bağlamak için README dosyasına bak.",
          )}
        </p>
      )}
    </main>
  );
}
