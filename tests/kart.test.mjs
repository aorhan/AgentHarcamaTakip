import assert from "node:assert/strict";
import { nextPlans, readTab, schemas, spending } from "../app/finance.ts";
const today = "2026-11-05";
const group = ["2026-10", "Mor", "TRY"];
const tab = (key, ...rs) =>
  readTab(
    key,
    [schemas[key].split(","), ...rs.map((values) => [...group, ...values])],
    today,
  );
const entries = [
  ...tab("Statements", ["2026-10-15", "2026-10-25", "1800"]),
  ...tab("NetCategories", ["Market", "900"], ["Ulaşım", "+75.00"]),
  ...tab("CardSpending", ["975"]),
];
const calc = (xs) => spending(xs, "2026-10", "TRY");
assert.equal(calc(entries).net, 97500);
assert.equal(
  calc([...entries, { ...entries.at(-1), currency: "USD", value: 322 }]).net,
  97500,
);
assert.equal(
  calc([...entries, { ...entries.at(-1), card: "Mavi", value: 322 }]).net,
  97822,
);
assert.equal(calc(tab("CardSpending", ["0"])).net, 0);
assert.equal(calc(tab("CardSpending", ["0"])).partial, true);
assert.throws(() => tab("NetCategories", ["Market", ""]));
assert.equal(calc(entries.slice(0, -1)).net, 97500);
assert.equal(calc(entries).parts.length, 2);
assert.equal(calc(entries.slice(0, 2)).net, 90000);
assert.equal(calc(entries.slice(0, 1)).net, null);
assert.equal(
  calc([...entries, { ...entries[0], card: "Mavi" }]).missing.length,
  1,
);
assert.equal(
  calc([...entries.slice(0, -1), ...tab("CardSpending", ["1200"])]).unbalanced,
  true,
);
assert.equal(calc(tab("NetCategories", ["İade", "-12.05"])).net, -1205);
assert.throws(() => tab("CardSpending", ["1"], ["2"]));
assert.deepEqual(readTab("Installments", undefined, today), []);
assert.deepEqual(readTab("InstallmentForecast", [], today), []);
const forecasts = (...rs) =>
  readTab(
    "InstallmentForecast",
    [schemas.InstallmentForecast.split(","), ...rs],
    today,
  );
const planned = ["2026-12", "Mor", "TRY", "500.75"];
assert.throws(() => forecasts(planned, planned));
assert.throws(() => forecasts(["2026-12", "Mor", "TRY", "-5"]));
assert.throws(() => forecasts(["2026-12", "Mor", "TRY", ""]));
const projected = forecasts(
  planned,
  ["2026-12", "Deniz", "TRY", "120"],
  ["2026-12", "Mor", "USD", "9.50"],
  ["2027-11", "Mor", "TRY", "1.01"],
  ["2027-12", "Mor", "TRY", "100"],
  ["2026-11", "Mor", "TRY", "100"],
);
assert.equal(nextPlans(projected, today).length, 4);
const exact = readTab(
  "Installments",
  [
    schemas.Installments.split(","),
    ["2026-12", "Mor", "TRY", "a", "Test", "150", "1", "2", "1"],
  ],
  today,
);
const combined = nextPlans([...projected, ...exact], today);
assert.equal(combined.length, 5);
assert.equal(exact[0].category, "Kategorisiz");
assert.deepEqual(
  combined.map((x) => x.value),
  [35075, 12000, 950, 101, 15000],
);
const line = [
  "2026-12",
  "Mor",
  "TRY",
  "a",
  "Test",
  "150",
  "1",
  "6",
  "5",
  "Spor",
];
const items = (...rs) =>
  readTab(
    "Installments",
    [[...schemas.Installments.split(","), "category"], ...rs],
    today,
  );
assert.throws(() => items(line, line));
const more = items(line, [
  ...line.slice(0, 3),
  "b",
  "Test",
  "400",
  "1",
  "6",
  "5",
  "Ev",
]);
assert.deepEqual(nextPlans([...more, ...forecasts(planned)], today), more);
assert.deepEqual(
  nextPlans([...exact, ...forecasts([...planned.slice(0, 3), "150"])], today),
  exact,
);
assert.equal(items(line)[0].category, "Spor");
assert(!combined.some((x) => x.value === 50075));
assert.equal(spending(projected, "2026-12", "TRY").net, null);
