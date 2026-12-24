"use client";
import { useState } from "react";
import { debtLeft, type Debt } from "./model";
import { write } from "./write";
import { useI18n } from "./i18n";
export function Debts({
  debts,
  setDebts,
  today,
  writable,
  demo,
  missing,
}: {
  debts: Debt[];
  setDebts: React.Dispatch<React.SetStateAction<Debt[]>>;
  today: string;
  writable: boolean;
  demo: boolean;
  missing: boolean;
}) {
  const { t, lang, money } = useI18n();
  const month = today.slice(0, 7);
  const active = debts.filter((d) => debtLeft(d, month) !== 0);
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    amount: "",
    currency: "TRY",
    months: "",
  });
  const totals = [...new Set(active.map((d) => d.currency))]
    .sort()
    .map((c) => ({
      c,
      v: active
        .filter((d) => d.currency === c && d.start <= month)
        .reduce((n, d) => n + d.amount, 0),
    }));
  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      // Türkçede 1.250,00; İngilizcede 1,250.00 yazılır.
      const amount =
        lang === "tr"
          ? form.amount.trim().replace(/\./g, "").replace(",", ".")
          : form.amount.trim().replace(/,/g, "");
      const r = await write({ action: "addDebt", ...form, amount }, demo, t);
      const debt: Debt = (r.debt as Debt | undefined)
        ? {
            ...(r.debt as Debt),
            amount: Math.round(Number(amount) * 100),
            months: form.months ? Number(form.months) : null,
          }
        : {
            id: "debt-local-" + Date.now(),
            name: form.name.trim(),
            amount: Math.round(Number(amount) * 100),
            currency: form.currency,
            start: month,
            months: form.months ? Number(form.months) : null,
            status: "active",
          };
      setDebts((list) => [...list, debt]);
      setForm({ name: "", amount: "", currency: "TRY", months: "" });
      setOpen(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(d: Debt) {
    setBusy(true);
    setError("");
    try {
      await write({ action: "removeDebt", id: d.id }, demo, t);
      setDebts((list) =>
        list.map((x) => (x.id === d.id ? { ...x, status: "cancelled" } : x)),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!active.length && !writable && !missing) return null;
  return (
    <div className="debts">
      <h2>
        {t("Sabit borçlar")}
        {writable && !open && (
          <button className="allRows" onClick={() => setOpen(true)}>
            {t("Ekle")}
          </button>
        )}
      </h2>
      {missing && <p role="alert">{t("Sabit borçlar okunamadı.")}</p>}
      {open && (
        <form onSubmit={add} className="debtForm">
          <label>
            {t("Ad")}
            <input
              required
              maxLength={60}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <div className="filters">
            <label>
              {t("Aylık tutar")}
              <input
                required
                inputMode="decimal"
                pattern={
                  lang === "tr"
                    ? "[0-9.]{1,13}(,[0-9]{1,2})?"
                    : "[0-9,]{1,13}([.][0-9]{1,2})?"
                }
                placeholder={lang === "tr" ? "1.250,00" : "1,250.00"}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </label>
            <label>
              {t("Para birimi")}
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              >
                <option>TRY</option>
                <option>USD</option>
                <option>EUR</option>
              </select>
            </label>
          </div>
          <label>
            {t("Kaç ay (boş bırakılırsa süresiz)")}
            <input
              inputMode="numeric"
              pattern="[1-9][0-9]{0,2}"
              value={form.months}
              onChange={(e) => setForm({ ...form, months: e.target.value })}
            />
          </label>
          <div className="formActions">
            <button type="button" onClick={() => setOpen(false)}>
              {t("Vazgeç")}
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? t("Kaydediliyor…") : t("Kaydet")}
            </button>
          </div>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {active.length > 0 ? (
        <ul>
          {active.map((d) => {
            const left = debtLeft(d, month);
            return (
              <li key={d.id} className="debtRow">
                <span className="rowName">
                  {d.name}
                  <span>
                    {left === null
                      ? t("Süresiz")
                      : t("{n} ay kaldı", { n: left })}
                    {d.start > month
                      ? " · " + t("{month} başlar", { month: d.start })
                      : ""}
                  </span>
                </span>
                <b>{money(d.amount, d.currency)}</b>
                {writable && (
                  <button
                    className="ghost"
                    disabled={busy}
                    aria-label={t("{name} borcunu kaldır", { name: d.name })}
                    onClick={() => remove(d)}
                  >
                    {t("Kaldır")}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty">{t("Henüz sabit borç eklenmedi.")}</p>
      )}
      {totals.some((x) => x.v) && (
        <p className="debtTotal">
          {t("Bu ay toplam")}{" "}
          {totals
            .filter((x) => x.v)
            .map((x) => money(x.v, x.c))
            .join(" + ")}
        </p>
      )}
    </div>
  );
}
