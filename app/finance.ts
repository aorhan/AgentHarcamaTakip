export function period(date: string, n = 0) {
  const d = new Date(date.slice(0, 7) + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}
export const schemas = {
  NetCategories: "month,card,currency,category,net",
  CardSpending: "month,card,currency,net",
  Statements: "month,card,currency,cutoff,due,balance",
  InstallmentForecast: "month,card,currency,amount",
  Installments:
    "month,card,currency,plan,item,amount,sequence,total,remaining_after",
};
type Tab = keyof typeof schemas;
function amount(v: string) {
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(v)) throw Error();
  return Math.round(Number(v) * 100);
}
function day(v: string) {
  return /^\d{4}-\d\d-\d\d$/.test(v) && new Date(v).toISOString().startsWith(v);
}
function count(v: string) {
  if (!/^\d{1,3}$/.test(v)) throw Error();
  return Number(v);
}
export function readTab(tab: Tab, rows: string[][] | undefined, today: string) {
  if (!rows?.length && isPlan(tab)) return [];
  if (!rows) throw Error();
  // Taksitlerde sondaki "category" sütunu isteğe bağlıdır.
  const header = rows[0]?.join(",");
  if (
    header !== schemas[tab] &&
    !(tab === "Installments" && header === schemas[tab] + ",category")
  )
    throw Error();
  const seen = new Set<string>();
  return rows
    .slice(1)
    .filter((r) => r.some(Boolean))
    .map(([month, card, currency, a, b, c, d, e, f, g]) => {
      if (
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
        !card?.trim() ||
        !["TRY", "EUR", "USD"].includes(currency) ||
        !a?.trim() ||
        (tab !== "CardSpending" && tab !== "InstallmentForecast" && !b?.trim())
      )
        throw Error();
      const key = JSON.stringify([
        month,
        card,
        currency,
        tab === "Statements" ||
        tab === "CardSpending" ||
        tab === "InstallmentForecast"
          ? ""
          : a,
      ]);
      if (seen.has(key)) throw Error();
      seen.add(key);
      const base = { month, card, currency };
      if (tab === "InstallmentForecast")
        return { ...base, kind: tab, value: amount(a) };
      if (tab === "NetCategories" || tab === "CardSpending") {
        const input = tab === "CardSpending" ? a : b;
        if (
          month > today.slice(0, 7) ||
          !/^[-+]?\d{1,9}(\.\d{1,2})?$/.test(input)
        )
          throw Error();
        const value =
          (input.startsWith("-") ? -1 : 1) * amount(input.replace(/^[-+]/, ""));
        return tab === "CardSpending"
          ? { ...base, kind: tab, value }
          : { ...base, kind: tab, label: a, value };
      }
      if (tab === "Statements") {
        if (!day(a) || !day(b) || !a.startsWith(month) || a > today || b < a)
          throw Error();
        return { ...base, kind: tab, cut: a, due: b, value: amount(c) };
      }
      const seq = count(d),
        total = count(e),
        left = f ? count(f) : null;
      if (!seq || seq > total || (left !== null && left !== total - seq))
        throw Error();
      return {
        ...base,
        kind: tab,
        plan: a,
        label: b,
        category: g?.trim() || "Kategorisiz",
        seq,
        total,
        left,
        value: amount(c),
      };
    });
}
export type Entry = ReturnType<typeof readTab>[number];
export type Finance = { entries: Entry[]; missing: string[] };
export function demoFinance(
  today: string,
  t = (text: string) => text,
): Finance {
  const entries: Entry[] = [];
  for (const [i, card] of [t("Mor"), t("Mavi")].entries()) {
    for (let n = 1; n <= 6; n++) {
      const month = period(today, -n);
      let sum = 0;
      for (const [j, label] of [
        "Market",
        "Ulaşım",
        "Ev",
        "Yeme içme",
        "Diğer",
      ].entries()) {
        const value =
          (350 + ((n * 163 + i * 217 + j * 311) % 820) + (j === i ? 1400 : 0)) *
          100;
        sum += value;
        entries.push({
          kind: "NetCategories",
          month,
          card,
          currency: "TRY",
          label: t(label),
          value,
        });
      }
      entries.push({
        kind: "Statements",
        month,
        card,
        currency: "TRY",
        cut: month + "-" + (12 + i * 4),
        due: month + "-" + (22 + i * 4),
        value: sum + (i ? 25000 : -40000),
      });
    }
    for (let n = 1; n <= (i ? 6 : 12); n++)
      entries.push({
        kind: "Installments",
        month: period(today, n),
        card,
        currency: "TRY",
        plan: i ? "demo-kulaklik" : "demo-bisiklet",
        label: t(i ? "Kulaklık" : "Bisiklet"),
        category: t(i ? "Elektronik" : "Spor"),
        seq: n + i * 2,
        total: i ? 8 : 12,
        left: (i ? 6 : 12) - n,
        value: i ? 34000 : 85000,
      });
  }
  return { entries, missing: [] };
}

// One currency and one month per call. Statements establish coverage only.
export function spending(entries: Entry[], month: string, currency: string) {
  const rows = entries.filter(
    (r) => !isPlan(r.kind) && r.month === month && r.currency === currency,
  );
  const categories = new Map<string, number>();
  let net: number | null = null,
    partial = false,
    unbalanced = false;
  const missing: string[] = [];
  for (const card of new Set(rows.map((r) => r.card))) {
    const group = rows.filter((r) => r.card === card);
    const total = group.find((r) => r.kind === "CardSpending");
    const lines = group.filter((r) => r.kind === "NetCategories");
    if (!total && !lines.length) {
      missing.push(card);
      continue;
    }
    const detail = lines.reduce((n, r) => n + r.value, 0);
    net = (net ?? 0) + (total?.value ?? detail);
    if (!lines.length) partial = true;
    if (total && lines.length && total.value !== detail) unbalanced = true;
    for (const x of lines)
      if (x.kind === "NetCategories")
        categories.set(x.label, (categories.get(x.label) ?? 0) + x.value);
  }
  return {
    net,
    missing,
    partial,
    unbalanced,
    parts: [...categories].sort((a, b) => b[1] - a[1]),
  };
}

export const isPlan = (kind: string) =>
  kind === "Installments" || kind === "InstallmentForecast";
export function nextPlans(entries: Entry[], today: string) {
  const start = period(today, 1),
    end = period(today, 12);
  const group = (x: Entry) => JSON.stringify([x.month, x.card, x.currency]);
  // Keep only the uncovered part of each forecast, never a synthetic purchase.
  const totals = new Map<string, number>();
  for (const x of entries) {
    if (x.kind !== "Installments") continue;
    const key = group(x);
    totals.set(key, (totals.get(key) ?? 0) + x.value);
  }
  const result: Entry[] = [];
  for (const x of entries) {
    if (x.month < start || x.month > end) continue;
    if (x.kind === "Installments") result.push(x);
    if (x.kind !== "InstallmentForecast") continue;
    const known = totals.get(group(x));
    if (known === undefined) result.push(x);
    else if (x.value > known) result.push({ ...x, value: x.value - known });
  }
  return result;
}
