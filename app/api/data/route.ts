import { schemas, readTab, isPlan, type Finance } from "../../finance";
import { authorized, connected } from "../../access";
import { parse, parseDebts, localDay, type Debt } from "../../model";
import { client, missingRange, writable } from "../../sheets";
const tabs = Object.keys(schemas) as (keyof typeof schemas)[];
const range = (tab: keyof typeof schemas) =>
  tab +
  "!A:" +
  String.fromCharCode(
    64 + schemas[tab].split(",").length + (tab === "Installments" ? 1 : 0),
  );
type Cells = (string | number | boolean)[][];
type Result = string[][] | undefined | Error;
const strings = (rows: Cells = []) => rows.map((row) => row.map(String));

// Taksitler için sayıları görünüm biçiminden bağımsız oku. Diğer sekmelerin
// tarih ve kimlik biçimlerini değiştirme.
async function readAll(): Promise<Result[]> {
  const { auth, base } = client();
  const ranges = [
    "Subscriptions!A:G",
    "Payments!A:H",
    ...tabs.map(range),
    "Debts!A:G",
  ];
  const result: Result[] = [];
  async function batch(plans: boolean) {
    const group = ranges
      .map((r, i) => ({ r, i }))
      .filter(({ r }) => isPlan(r.split("!")[0]) === plans);
    const options = plans
      ? "valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=FORMATTED_STRING"
      : "valueRenderOption=FORMATTED_VALUE";
    try {
      const { data } = await auth.request<{
        valueRanges: { values?: Cells }[];
      }>({
        url:
          base +
          "/values:batchGet?" +
          options +
          group.map(({ r }) => "&ranges=" + encodeURIComponent(r)).join(""),
        timeout: 10000,
      });
      group.forEach(({ i }, j) => {
        result[i] = strings(data.valueRanges[j].values);
      });
      return;
    } catch (err) {
      if (!missingRange(err) && !plans) throw err;
    }
    await Promise.all(
      group.map(async ({ r, i }) => {
        try {
          const res = await auth.request<{ values?: Cells }>({
            url: base + "/values/" + encodeURIComponent(r) + "?" + options,
            timeout: i < 2 ? 10000 : 5000,
            retry: false,
          });
          result[i] = strings(res.data.values);
        } catch (err) {
          if (i < 2) throw err;
          result[i] = missingRange(err) ? undefined : (err as Error);
        }
      }),
    );
  }
  await Promise.all([batch(false), batch(true)]);
  return result;
}
async function sheets(today: string) {
  const [subs, pays, ...rest] = await readAll();
  const [s, p] = [subs, pays].map((v, i) =>
    parse(v as string[][], i === 1, today),
  );
  const finance: Finance = { entries: [], missing: [] };
  tabs.forEach((tab, i) => {
    const v = rest[i];
    if (v instanceof Error) return finance.missing.push(tab);
    // Sekme yoksa (undefined) taksit sekmeleri boş sayılır, diğerleri atlanır.
    if (v === undefined && !isPlan(tab)) return;
    try {
      finance.entries.push(...readTab(tab, v, today));
    } catch {
      finance.missing.push(tab);
    }
  });
  let debts: Debt[] = [];
  let debtsMissing = false;
  const d = rest[tabs.length];
  if (d instanceof Error) debtsMissing = true;
  else
    try {
      debts = parseDebts(d);
    } catch {
      debtsMissing = true;
    }
  return {
    finance,
    today,
    demo: false,
    subs: s.list,
    paid: p.list,
    invalid: s.invalid + p.invalid,
    debts,
    debtsMissing,
    writable: writable(),
  };
}
export async function GET(req: Request) {
  const reply = (data: unknown, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Cache-Control": "private, no-store" },
    });
  const today = localDay();
  if (!authorized(req.headers)) return reply(null, 401);
  if (!connected()) return reply(null, 503);
  try {
    return reply(await sheets(today));
  } catch {
    return reply(null, 503);
  }
}
