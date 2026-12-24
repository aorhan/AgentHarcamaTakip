import { useState } from "react";
import { useI18n } from "./i18n";
import {
  nextPlans,
  isPlan,
  period,
  spending,
  type Entry,
  type Finance,
} from "./finance";
import { bankOf } from "./banks";
import { merchant } from "./merchant";
import { bankLogos } from "./bankLogos";
import { debtDue, debtLeft, type Debt } from "./model";
const unique = (xs: string[]) => Array.from(new Set(xs)).sort();
const sum = (xs: Entry[]) => xs.reduce((s, x) => s + x.value, 0);
const debtSum = (xs: Debt[]) => xs.reduce((s, x) => s + x.amount, 0);
// Bir ayın taksit ve sabit borç toplamları, para birimine göre.
const totals = (lines: Entry[], due: Debt[]) =>
  unique([...lines, ...due].map((x) => x.currency)).map((c) => ({
    c,
    v:
      sum(lines.filter((x) => x.currency === c)) +
      debtSum(due.filter((x) => x.currency === c)),
  }));
function useFormat() {
  const i = useI18n();
  const fmt = (v: number, c: string) => <data value={v}>{i.money(v, c)}</data>;
  return { ...i, fmt, label: i.month, date: i.shortDate };
}
function BankMark({ card }: { card: string }) {
  const b = bankOf(card);
  const logo = b && bankLogos[b.key];
  if (logo)
    return (
      <i className="bank logo" title={b.name}>
        <img src={logo} alt="" />
      </i>
    );
  return (
    <i
      className="bank"
      aria-hidden="true"
      title={b?.name}
      style={b ? { background: b.bg, color: b.fg } : undefined}
    >
      {b?.short ?? card.slice(0, 1)}
    </i>
  );
}
const palette = ["#673be2", "#00a58f", "#ff9654", "#ec5288", "#5785ff"];
function Chart({
  rows,
  month,
  c,
  show,
}: {
  rows: Entry[];
  month: string;
  c: string;
  show: "categories" | "trend";
}) {
  const { t, fmt, percent, monthShort } = useFormat();
  const cards = unique(
    rows.filter((x) => x.month === month).map((x) => x.card),
  );
  const result = spending(rows, month, c);
  const { parts, missing, partial, unbalanced } = result;
  const net = result.net ?? 0;
  const valid =
    net > 0 &&
    !partial &&
    !unbalanced &&
    !missing.length &&
    parts.every(([, v]) => v >= 0);
  let pos = 0;
  const colors = parts.map(
    (_, i) => palette[i] || "hsl(" + i * 137 + " 65% 44%)",
  );
  const stops = valid
    ? parts.map(([, v], i) => {
        const start = pos;
        pos += (100 * v) / net;
        return colors[i] + " " + start + "% " + pos + "%";
      })
    : [];
  const bars = Array.from({ length: 6 }, (_, i) => {
    const m = period(month, i - 5),
      rs = spending(rows, m, c);
    return { m, n: rs.missing.length ? null : rs.net };
  });
  const peak = Math.max(1, ...bars.map((b) => Math.abs(b.n ?? 0)));
  if (show === "trend")
    return (
      <>
        <h2>
          {t("Son 6 ay")} · {c}
        </h2>
        <article>
          {bars.map(({ m, n }) => (
            <div className="bar" key={m}>
              {monthShort(m)}
              <div>
                <div
                  style={{
                    width: (Math.abs(n ?? 0) / peak) * 100 + "%",
                    background: n !== null && n < 0 ? "#ce3764" : undefined,
                  }}
                />
              </div>
              {n === null ? t("Veri yok") : fmt(n, c)}
            </div>
          ))}
        </article>
      </>
    );
  return (
    <>
      <article>
        <span>
          {t("Net harcama")} · {c}
        </span>
        <strong>{result.net !== null ? fmt(net, c) : t("Veri yok")}</strong>
        {cards.length > 1 && (
          <div className="cardNets">
            {cards.map((card) => {
              const value = spending(
                rows.filter((x) => x.card === card),
                month,
                c,
              ).net;
              return (
                <div key={card}>
                  {card} <b>{value === null ? t("Veri yok") : fmt(value, c)}</b>
                </div>
              );
            })}
          </div>
        )}
        {missing.length > 0 && (
          <p>
            {result.net !== null ? t("Kısmi toplam.") + " " : ""}
            {t("Harcama bilgisi yok")} · {missing.join(", ")}
          </p>
        )}
        {unbalanced && (
          <p>
            {t(
              "Kategori dökümü kart toplamıyla uyuşmuyor. Kart toplamı esas alındı.",
            )}
          </p>
        )}
        {partial && <p>{t("Kategori dökümü eksik.")}</p>}
        {valid ? (
          <div
            className="ring"
            aria-hidden="true"
            style={{ background: "conic-gradient(" + stops.join(",") + ")" }}
          >
            <div>{t("{n} kategori", { n: parts.length })}</div>
          </div>
        ) : (
          !partial &&
          !unbalanced &&
          !missing.length &&
          parts.length > 0 && (
            <p>
              {t(
                "Net toplam pozitif değil veya negatif kategori var. Paylar gösterilmiyor.",
              )}
            </p>
          )
        )}
        <ul>
          {parts.map(([k, v], i) => (
            <li key={k}>
              <u style={{ background: colors[i] }} />
              {k}
              <b>{fmt(v, c)}</b>
              {valid && <span>{percent(v / net)}</span>}
            </li>
          ))}
        </ul>
      </article>
    </>
  );
}
// Tek taksit kalemi: solda okunur satıcı adı ve kategori, sağda tutar ve
// kalan taksit; altta taksit ilerleme çubuğu.
function PlanItem({
  item,
  sub,
  note,
}: {
  item: Extract<Entry, { kind: "Installments" }>;
  sub: string;
  note?: string;
}) {
  const { t, fmt } = useFormat();
  const left = item.left ?? item.total - item.seq;
  return (
    <div className="planItem" title={item.label}>
      <div>
        <strong>{merchant(item.label)}</strong>
        <small>{sub}</small>
      </div>
      <div className="planAmount">
        <strong>{fmt(item.value, item.currency)}</strong>
        <small>
          {note ??
            (left ? t("{n} taksit kaldı", { n: left }) : t("Son taksit"))}
        </small>
      </div>
      <div
        className="planProgress"
        role="img"
        aria-label={t("{seq}/{total}. taksit", {
          seq: item.seq,
          total: item.total,
        })}
      >
        <div style={{ width: `${(item.seq / item.total) * 100}%` }} />
      </div>
    </div>
  );
}
// Gelecek 12 aydaki taksit kalemleri kategoriye göre; öngörüler kalem
// içermediği için burada yer almaz.
function PlanCategories({ rows }: { rows: Entry[] }) {
  const { t, fmt, label } = useFormat();
  const items = rows.filter(
    (x): x is Extract<Entry, { kind: "Installments" }> =>
      x.kind === "Installments",
  );
  if (!items.length)
    return (
      <p>
        {t(
          "Tabloda taksit kalemi yok. Installments sekmesi dolunca burada kategoriye göre görünür.",
        )}
      </p>
    );
  const next = unique(items.map((x) => x.month))[0];
  return (
    <>
      {unique(items.map((x) => x.currency)).map((c) => {
        const own = items.filter((x) => x.currency === c);
        const groups = unique(own.map((x) => x.category))
          .map((cat) => {
            const list = own.filter((x) => x.category === cat);
            return { cat, list, total: sum(list) };
          })
          .sort((a, b) => b.total - a.total);
        const all = sum(own);
        return (
          <article className="planCats" key={c}>
            <h2>{t("Kategoriye göre taksitler")}</h2>
            {rows.some(
              (x) => x.currency === c && x.kind === "InstallmentForecast",
            ) && (
              <p>
                {t("Kalemlere ayrılmamış öngörüler bu dağılıma dahil değil.")}
              </p>
            )}
            <p>
              {t("Gelecek 12 ay kalem toplamı")} {fmt(all, c)} · {label(next)}:{" "}
              {fmt(sum(own.filter((x) => x.month === next)), c)}
            </p>
            {groups.map(({ cat, list, total }) => {
              // Kalemler ada göre değil, kart + para birimi + plan kimliğine göre ayrılır.
              const kalem = unique(
                list.map((x) => JSON.stringify([x.card, x.currency, x.plan])),
              );
              return (
                <details key={cat}>
                  <summary>
                    <em className="count">{kalem.length}</em>
                    {t(cat)}
                    <b>{fmt(total, c)}</b>
                  </summary>
                  <div className="catBar">
                    <div style={{ width: `${(total / all) * 100}%` }} />
                  </div>
                  {kalem.map((key) => {
                    const [card, currency, plan] = JSON.parse(key);
                    const mine = list
                      .filter(
                        (x) =>
                          x.card === card &&
                          x.currency === currency &&
                          x.plan === plan,
                      )
                      .sort((a, b) => a.seq - b.seq);
                    const first = mine[0];
                    return (
                      <PlanItem
                        key={key}
                        item={first}
                        sub={`${card} · ${t("{seq}/{total}. taksit", { seq: first.seq, total: first.total })}`}
                      />
                    );
                  })}
                </details>
              );
            })}
          </article>
        );
      })}
    </>
  );
}
export function Cards({
  finance,
  today,
  plans,
  debts = [],
}: {
  finance: Finance;
  today: string;
  plans: boolean;
  debts?: Debt[];
}) {
  const { t, fmt, label, date } = useFormat();
  const all = plans
    ? nextPlans(finance.entries, today)
    : finance.entries.filter((x) => !isPlan(x.kind));
  const months = unique(all.map((x) => x.month)).reverse();
  const [month, setMonth] = useState(months[0] || ""),
    [card, setCard] = useState("");
  const rows = all.filter((x) => !card || card === x.card);
  const currencies = unique(
    rows.filter((x) => plans || x.month === month).map((x) => x.currency),
  );
  const active = rows.filter((x) => x.month === month);
  const [planTab, setPlanTab] = useState<"months" | "categories">("months");
  const [tab, setTab] = useState<"statements" | "categories" | "trend">(
    "statements",
  );
  const [statement, setStatement] =
    useState<Extract<Entry, { kind: "Statements" }>>();
  const missing = finance.missing.filter((x) => plans === isPlan(x));
  if (!all.length && !plans && !missing.length)
    return <p className="empty">{t("Henüz ekstre yok.")}</p>;
  return (
    <div className="finance">
      <div className="filters">
        {!plans && (
          <label>
            {t("Ekstre ayı")}
            <select value={month} onChange={(e) => setMonth(e.target.value)}>
              {months.map((m) => (
                <option key={m} value={m}>
                  {label(m)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {t("Kart")}
          <select value={card} onChange={(e) => setCard(e.target.value)}>
            <option value="">{t("Tümü")}</option>
            {unique(all.map((x) => x.card)).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
      </div>
      {missing.length > 0 && (
        <p role="alert">
          {t("Okunamayan veri: {list}", {
            list: missing
              .map((x) =>
                t(
                  {
                    Statements: "Ekstre",
                    NetCategories: "Kategori",
                    CardSpending: "Kart harcaması",
                    Installments: "Taksit",
                    InstallmentForecast: "Taksit öngörüsü",
                  }[x],
                ),
              )
              .join(", "),
          })}
        </p>
      )}
      {plans && (
        <nav aria-label={t("Taksit görünümü")} className="spendTabs">
          {(
            [
              ["months", "Aylar"],
              ["categories", "Kategoriler"],
            ] as const
          ).map(([id, name]) => (
            <button
              key={id}
              aria-pressed={planTab === id}
              onClick={() => setPlanTab(id)}
            >
              {t(name)}
            </button>
          ))}
        </nav>
      )}
      {plans && planTab === "categories" ? (
        <PlanCategories rows={rows} />
      ) : plans ? (
        <>
          <h2>{t("Gelecek 12 ay")}</h2>
          <p>
            {t(
              "Tutarlar planlanan ödemeler ve eklediğin sabit borçlardır. Öngörüler kesinleşmemiştir.",
            )}
          </p>
          {Array.from({ length: 12 }, (_, i) => {
            const m = period(today, i + 1),
              lines = rows.filter((x) => x.month === m),
              due = card ? [] : debts.filter((d) => debtDue(d, m));
            return (
              <details key={m} open={i === 0 && !!(lines.length + due.length)}>
                <summary>
                  {label(m)}
                  {lines.some((x) => x.kind === "InstallmentForecast") && (
                    <small className="forecast">
                      {lines.some((x) => x.kind === "Installments")
                        ? t("Öngörü dahil")
                        : t("Öngörü")}
                    </small>
                  )}
                  <b>
                    {lines.length + due.length
                      ? totals(lines, due).map(({ c, v }) => (
                          <span key={c}>{fmt(v, c)}</span>
                        ))
                      : t("Veri yok")}
                  </b>
                </summary>
                {!lines.length && !due.length && <p>{t("Plan kaydı yok.")}</p>}
                {due.map((d) => {
                  const left = debtLeft(d, m);
                  return (
                    <div className="plan debt" key={d.id}>
                      <b>
                        {d.name} · {fmt(d.amount, d.currency)}
                      </b>
                      <span>
                        {t("Sabit borç")} ·{" "}
                        {left === null
                          ? t("Süresiz")
                          : t("Bu ay dahil {n} ay kaldı", { n: left })}
                      </span>
                    </div>
                  );
                })}
                {unique(lines.map((x) => x.card)).map((k) => (
                  <div key={k}>
                    {currencies.map((c) => {
                      const part = lines.filter(
                        (x) => x.card === k && x.currency === c,
                      );
                      return part.length ? (
                        <div className="plan" key={c}>
                          <b>
                            {part.some((x) => x.kind === "Installments") && (
                              <em
                                className="count"
                                aria-label={t("{n} kalem", {
                                  n: part.filter(
                                    (x) => x.kind === "Installments",
                                  ).length,
                                })}
                              >
                                {
                                  part.filter((x) => x.kind === "Installments")
                                    .length
                                }
                              </em>
                            )}
                            {k} · {fmt(sum(part), c)}
                          </b>
                          {part.some(
                            (x) => x.kind === "InstallmentForecast",
                          ) && (
                            <span>
                              {part.some((x) => x.kind === "Installments") ? (
                                <>
                                  {t("Kalemlere ayrılmamış öngörü")} ·{" "}
                                  {fmt(
                                    sum(
                                      part.filter(
                                        (x) => x.kind === "InstallmentForecast",
                                      ),
                                    ),
                                    c,
                                  )}
                                </>
                              ) : (
                                t(
                                  "Öngörü · Kartın aylık tahmini, kalem ayrıntısı yok",
                                )
                              )}
                            </span>
                          )}
                          {part.map(
                            (x) =>
                              x.kind === "Installments" && (
                                <PlanItem
                                  key={x.plan}
                                  item={x}
                                  sub={`${t(x.category)} · ${t("{seq}/{total}. taksit", { seq: x.seq, total: x.total })}`}
                                />
                              ),
                          )}
                        </div>
                      ) : null;
                    })}
                  </div>
                ))}
              </details>
            );
          })}
        </>
      ) : (
        <>
          <nav aria-label={t("Harcama görünümü")} className="spendTabs">
            {(
              [
                ["statements", "Ekstreler"],
                ["categories", "Kategoriler"],
                ["trend", "Son 6 ay"],
              ] as const
            ).map(([id, name]) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
              >
                {t(name)}
              </button>
            ))}
          </nav>
          {(tab === "statements"
            ? !active.some((x) => x.kind === "Statements")
            : !active.length) && <p>{t("Bu seçimde kayıt yok.")}</p>}
          {tab === "statements" ? (
            <>
              {active.map(
                (x, i) =>
                  x.kind === "Statements" && (
                    <article className="statement" key={i}>
                      <button onClick={() => setStatement(x)}>
                        <BankMark card={x.card} />
                        <div>
                          <b>
                            {x.card} · {fmt(x.value, x.currency)}
                          </b>
                          <span>
                            {t("Kesim {date}", { date: date(x.cut) })} ·{" "}
                            {t("Son ödeme {date}", { date: date(x.due) })} ›
                          </span>
                        </div>
                      </button>
                    </article>
                  ),
              )}
              <p>
                {t(
                  "Ekstre tutarı net harcamadan farklı olabilir. Ödeme durumu bilinmiyor.",
                )}
              </p>
            </>
          ) : (
            currencies.map((c) => (
              <Chart
                key={c}
                rows={rows.filter((x) => x.currency === c)}
                month={month}
                c={c}
                show={tab}
              />
            ))
          )}
        </>
      )}
      {statement && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => setStatement(undefined)}
          aria-label={t("Ekstre detayı")}
        >
          <header>
            <h2>{statement.card}</h2>
            <button onClick={() => setStatement(undefined)}>
              {t("Kapat")}
            </button>
          </header>
          <p>
            {label(statement.month)} · {t("Dönem borcu")}
          </p>
          <strong>{fmt(statement.value, statement.currency)}</strong>
          <p>
            {t("Kesim {date}", { date: date(statement.cut) })} ·{" "}
            {t("Son ödeme {date}", { date: date(statement.due) })}
          </p>
          <Chart
            rows={all.filter(
              (x) =>
                x.card === statement.card && x.currency === statement.currency,
            )}
            month={statement.month}
            c={statement.currency}
            show="categories"
          />
        </dialog>
      )}
    </div>
  );
}

export function SpendingSummary({
  finance,
  open,
}: {
  finance: Finance;
  open: () => void;
}) {
  const { t, fmt, label } = useFormat();
  const rows = finance.entries.filter((x) => !isPlan(x.kind));
  const month = unique(rows.map((x) => x.month)).at(-1);
  const nets = month
    ? unique(rows.filter((x) => x.month === month).map((x) => x.currency)).map(
        (c) => ({ c, ...spending(rows, month, c) }),
      )
    : [];
  return (
    <button className="tile spending" onClick={open}>
      <span className="tileTitle">{t("Kart harcaması")}</span>
      {month ? (
        <>
          {nets.map((r) =>
            r.net === null ? (
              <span key={r.c}>
                {r.c} · {t("Harcama bilgisi yok")}
              </span>
            ) : (
              <strong key={r.c}>{fmt(r.net, r.c)}</strong>
            ),
          )}
          <span>
            {label(month)}
            {nets.some((r) => r.net !== null && r.missing.length)
              ? " · " + t("Kısmi net")
              : " · " + t("Net")}
          </span>
        </>
      ) : (
        <span>{t("Henüz harcama kaydı yok")}</span>
      )}
    </button>
  );
}

export function InstallmentSummary({
  finance,
  today,
  open,
  debts = [],
}: {
  finance: Finance;
  today: string;
  open: () => void;
  debts?: Debt[];
}) {
  const { t, fmt, label } = useFormat();
  const plans = nextPlans(finance.entries, today);
  // Gelecek 12 ayda taksit veya sabit borç olan ilk ay.
  const month = Array.from({ length: 12 }, (_, i) => period(today, i + 1)).find(
    (m) => plans.some((x) => x.month === m) || debts.some((d) => debtDue(d, m)),
  );
  const rows = plans.filter((x) => x.month === month);
  const due = month ? debts.filter((d) => debtDue(d, month)) : [];
  const forecast = rows.filter((x) => x.kind === "InstallmentForecast").length;
  const note = !forecast
    ? ""
    : forecast === rows.length
      ? " · " + t("Öngörü")
      : " · " + t("Öngörü dahil");
  return (
    <button className="tile" onClick={open}>
      <span className="tileTitle">{t("Sıradaki taksit")}</span>
      {month ? (
        <>
          {totals(rows, due).map(({ c, v }) => (
            <strong key={c}>{fmt(v, c)}</strong>
          ))}
          <span>
            {label(month)}
            {rows.length > 0 &&
              " · " +
                t("{n} kart", { n: unique(rows.map((x) => x.card)).length })}
            {due.length > 0 && " · " + t("{n} sabit borç", { n: due.length })}
            {note}
          </span>
        </>
      ) : (
        <span>{t("Taksit yok")}</span>
      )}
    </button>
  );
}
