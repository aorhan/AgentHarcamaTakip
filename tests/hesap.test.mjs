import assert from "node:assert/strict";
import { parse, localDay, breakdown } from "../app/model.ts";
assert.equal(localDay(new Date("2026-12-31T21:00Z")), "2027-01-01");
assert.equal(localDay(new Date("2026-12-31T20:59Z")), "2026-12-31");
assert.equal(localDay(new Date("2026-02-28T21:00Z")), "2026-03-01");
const header =
  "id,name,paid_on,amount,currency,status,subscription_id,refund_of".split(",");
const a = ["a", "Eski ad", "2026-12-31", "10", "TRY", "paid", "s1"];
const b = ["b", "Yeni ad", "2027-01-01", "2", "TRY", "refunded", "s1", "a"];
const row = (id, currency, status, date = "2027-01-01") => [
  id,
  "Eski ad",
  date,
  "5",
  currency,
  status,
  "s1",
];
const { list, invalid } = parse(
  [
    header,
    a,
    b,
    a,
    row("c", "USD", "paid"),
    row("d", "EUR", "planned"),
    row("e", "TRY", "paid", "2027-01-02"),
    ["f", ...b.slice(1, 6), "s2", "a"],
  ],
  true,
  "2027-01-01",
);
assert.equal(invalid, 4);
assert.deepEqual(
  breakdown(list, "").map((x) => x.net),
  [800, 500],
);
assert.equal(breakdown(list, "2027-01")[0].net, -200);
assert.equal(breakdown(list, "2026")[0].net, 1000);
assert.equal(breakdown(list, "2025").length, 0);
assert.equal(
  parse([header.slice(0, 6), a.slice(0, 6)], true, "2027-01-01").list[0].itemId,
  undefined,
);
console.log("ledger OK");
import { monthlyExpense } from "../app/model.ts";
const old = "id,name,next_on,amount,currency,status".split(",");
const active = ["sub", "Service", "2024-01-01", "1.00", "TRY", "active"];
const legacy = parse([old, active], false, "2027-01-01");
assert.equal(legacy.list.length, 1);
assert.equal(monthlyExpense(legacy.list).excluded, 1);
const plans = parse(
  [
    [...old, "billing_cycle"],
    ["sub", "Service", "", "1.00", "TRY", "active", "monthly"],
    ["b", "Year", "2029-11-12", "10.01", "USD", "active", "annual"],
    ["c", "Other", "2027-01-02", "7", "TRY", "active", "unknown"],
    ["d", "Paused", "", "999", "TRY", "paused", "monthly"],
    ["s1", "Cancelled", "", "999", "TRY", "cancelled", "monthly"],
    ["e", "Top up", "2027-01-01", "777", "TRY", "active", ""],
  ],
  false,
  "2027-01-01",
);
assert.equal(plans.invalid, 0);
assert.equal(
  parse([header, [a[0], a[1], "", ...a.slice(3)]], true, "2027-01-01").invalid,
  1,
);
assert.equal(
  parse(
    [old, ["x", "Bad", "2027-02-30", ...active.slice(3)]],
    false,
    "2027-01-01",
  ).invalid,
  1,
);
assert.deepEqual(monthlyExpense(plans.list), {
  included: 2,
  excluded: 2,
  totals: [
    { currency: "TRY", amount: 100 },
    { currency: "USD", amount: 83 },
  ],
});
assert.equal(
  monthlyExpense([plans.list[1], plans.list[1]]).totals[0].amount,
  167,
);
console.log("monthly expense OK");
