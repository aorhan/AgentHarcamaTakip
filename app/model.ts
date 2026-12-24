import type { Finance } from "./finance";
export type Row = {
  id: string;
  name: string;
  date: string;
  amount: number;
  currency: string;
  status: string;
  billingCycle?: string;
  itemId?: string;
  refundOf?: string;
};
export type Debt = {
  id: string;
  name: string;
  amount: number;
  currency: string;
  start: string;
  months: number | null;
  status: string;
};
export type Data = {
  finance: Finance;
  demo: boolean;
  today: string;
  subs: Row[];
  paid: Row[];
  invalid: number;
  debts?: Debt[];
  writable?: boolean;
  debtsMissing?: boolean;
};
export const debtHeader = "id,name,amount,currency,start_month,months,status";
// Sabit borçlar: start_month YYYY-MM, months boşsa süresiz, status active veya cancelled.
export function parseDebts(rows: string[][] | undefined): Debt[] {
  if (!rows?.length) return [];
  if (rows[0].join(",") !== debtHeader) throw Error();
  const seen = new Set<string>();
  const list: Debt[] = [];
  for (const [id, name, value, currency, start, months, status] of rows.slice(
    1,
  )) {
    if (
      !id?.trim() ||
      seen.has(id) ||
      !name?.trim() ||
      !/^\d{1,9}(\.\d{1,2})?$/.test(value ?? "") ||
      !["TRY", "USD", "EUR"].includes(currency) ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(start ?? "") ||
      (months && !/^[1-9]\d{0,2}$/.test(months)) ||
      !["active", "cancelled"].includes(status)
    )
      continue;
    seen.add(id);
    list.push({
      id,
      name,
      amount: Math.round(Number(value) * 100),
      currency,
      start,
      months: months ? Number(months) : null,
      status,
    });
  }
  return list;
}
function monthIndex(m: string) {
  return Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
}
// Bu ay dahil kalan ay sayısı; süresizse null, bitmiş veya iptal edilmişse 0.
export function debtLeft(d: Debt, month: string) {
  if (d.status !== "active") return 0;
  const passed = monthIndex(month) - monthIndex(d.start);
  if (passed < 0) return d.months ?? null;
  if (d.months === null) return null;
  return Math.max(0, d.months - passed);
}
// Borç o ay ödenecek mi: aktif, başlamış ve bitmemiş.
export function debtDue(d: Debt, month: string) {
  return d.status === "active" && month >= d.start && debtLeft(d, month) !== 0;
}
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10);
}
export function parse(rows: string[][], payments: boolean, today: string) {
  const header = payments
    ? "id,name,paid_on,amount,currency,status"
    : "id,name,next_on,amount,currency,status";
  const fields = rows[0]?.join(",");
  const linked =
    payments &&
    (fields === header + ",subscription_id" ||
      fields === header + ",subscription_id,refund_of");
  const cycles = !payments && fields === header + ",billing_cycle";
  if (fields !== header && !linked && !cycles) throw Error();
  const seen = new Set<string>();
  let invalid = 0;
  const list: Row[] = [];
  for (const cells of rows.slice(1)) {
    if (!cells.some(Boolean)) continue;
    const [id, name, date, value, currency, status, itemId, refundOf] = cells;
    if (
      !id?.trim() ||
      seen.has(id) ||
      !name?.trim() ||
      ((payments || !!date) &&
        (!/^\d{4}-\d\d-\d\d$/.test(date) ||
          !Number.isFinite(Date.parse(date)) ||
          shift(date, 0) !== date)) ||
      !/^\d{1,9}(\.\d{1,2})?$/.test(value) ||
      !["TRY", "USD", "EUR"].includes(currency) ||
      (payments
        ? (status !== "paid" &&
            !(
              status === "refunded" &&
              linked &&
              rows[0].length === 8 &&
              refundOf?.trim() &&
              itemId?.trim() &&
              Number(value) > 0
            )) ||
          (status === "paid" && !!refundOf) ||
          date > today
        : !["active", "paused", "cancelled"].includes(status))
    ) {
      invalid++;
      continue;
    }
    seen.add(id);
    list.push({
      id,
      name,
      date,
      amount: Math.round(Number(value) * 100),
      currency,
      status,
      billingCycle: cycles ? itemId : undefined,
      itemId: linked ? itemId : undefined,
      refundOf,
    });
  }
  if (!payments) return { list, invalid };
  const originals = new Map(
    list.filter((r) => r.status === "paid").map((r) => [r.id, r]),
  );
  const refunded = new Map<string, number>();
  const valid = list
    .filter((r) => {
      if (r.status === "paid") return true;
      const src = originals.get(r.refundOf!);
      if (
        !src ||
        src.itemId !== r.itemId ||
        src.currency !== r.currency ||
        src.date > r.date
      )
        return false;
      refunded.set(src.id, (refunded.get(src.id) ?? 0) + r.amount);
      return true;
    })
    .filter(
      (r) =>
        !r.refundOf ||
        refunded.get(r.refundOf)! <= originals.get(r.refundOf)!.amount,
    );
  return { list: valid, invalid: invalid + list.length - valid.length };
}
export function sample(today: string, t = (text: string) => text) {
  const subs = [
    "Dropbox",
    "Spotify",
    "Netflix",
    "GitHub",
    "Duolingo",
    "Kitaplık",
  ].map((name, i) => ({
    name: t(name),
    id: String(i),
    amount: [7990, 5990, 18900, 1200, 32000, 8500][i],
    currency: i === 3 ? "USD" : "TRY",
    date: shift(today, [1, 4, 11, 23, 48, 7][i]),
    billingCycle: i === 4 ? "annual" : "monthly",
    status: i === 5 ? "paused" : "active",
  }));
  const paid: Row[] = [4, 2, 3, 1, 0, 0, 0, 0].map((i, k) => ({
    ...subs[i],
    id: "sample-" + k,
    itemId: subs[i].id,
    status: "paid",
    date: shift(today, [0, -2, -6, -26, -29, -60, -91, -380][k]),
  }));
  paid.push({
    ...paid[4],
    id: "sample-r",
    status: "refunded",
    refundOf: paid[4].id,
    date: today,
    amount: 1000,
  });
  const debts: Debt[] = [
    {
      id: "debt-0",
      name: t("Ev kredisi"),
      amount: 1250000,
      currency: "TRY",
      start: today.slice(0, 7),
      months: 24,
      status: "active",
    },
  ];
  return { subs, paid, today, demo: true, invalid: 0, debts, writable: true };
}

export function localDay(now = new Date()) {
  return now.toLocaleDateString("sv-SE", {
    timeZone: process.env.PANEL_TIMEZONE || "Europe/Istanbul",
  });
}
export function breakdown(rows: Row[], prefix: string) {
  const values = new Map<string, { paid: number; refund: number }>();
  for (const r of rows) {
    if (!r.date.startsWith(prefix) || !["paid", "refunded"].includes(r.status))
      continue;
    const item = values.get(r.currency) ?? { paid: 0, refund: 0 };
    if (r.status === "paid") item.paid += r.amount;
    else item.refund += r.amount;
    values.set(r.currency, item);
  }
  return [...values].map(([currency, x]) => ({
    ...x,
    currency,
    net: x.paid - x.refund,
  }));
}

// Sum in twelfths of a minor unit, then round once for each currency.
export function monthlyExpense(rows: Row[]) {
  const units = new Map<string, number>();
  let excluded = 0,
    included = 0;
  for (const row of rows) {
    if (row.status !== "active") continue;
    if (row.billingCycle !== "monthly" && row.billingCycle !== "annual") {
      excluded++;
      continue;
    }
    included++;
    units.set(
      row.currency,
      (units.get(row.currency) ?? 0) +
        row.amount * (row.billingCycle === "annual" ? 1 : 12),
    );
  }
  return {
    included,
    excluded,
    totals: Array.from(units, ([currency, n]) => ({
      currency,
      amount: Math.round(n / 12),
    })).sort((a, b) => a.currency.localeCompare(b.currency)),
  };
}
