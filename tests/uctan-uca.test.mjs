// Kurulum komutları, giriş, okuma ve yazma; hepsi sahte Google ile.
// Önce npm run build gerekir.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import http from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { fakeGoogle } from "./sahte-google.mjs";
const root = resolve(import.meta.dirname, "..");
const preload = pathToFileURL(join(root, "tests/yonlendir.mjs")).href;
const sheet = "sahte-tablo-kimligi-0123456789";
const env = (google) => ({
  PATH: process.env.PATH,
  SAHTE_GOOGLE: String(google.port),
  NEXT_TELEMETRY_DISABLED: "1",
});
const script = (google, cwd, name, ...args) =>
  new Promise((done) => {
    const p = spawn(
      process.execPath,
      ["--import", preload, join(root, "scripts", name), ...args],
      { cwd, env: env(google) },
    );
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (code) => done({ code, out }));
  });
async function serve(google, extra, run) {
  const port = 3300 + Math.floor(Math.random() * 600);
  const p = spawn(
    process.execPath,
    [
      "--import",
      preload,
      join(root, "node_modules/next/dist/bin/next"),
      "start",
      "-p",
      String(port),
      "-H",
      "127.0.0.1",
    ],
    { cwd: root, env: { ...env(google), ...extra }, stdio: "ignore" },
  );
  const url = "http://127.0.0.1:" + port;
  try {
    for (let i = 0; ; i++)
      try {
        await fetch(url + "/giris");
        break;
      } catch (err) {
        if (i > 80) throw err;
        await new Promise((r) => setTimeout(r, 250));
      }
    await run(url, port);
  } finally {
    p.kill();
  }
}

test("kurulum, kontrol, giriş ve yazma", { timeout: 120000 }, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "aht-"));
  const google = await fakeGoogle({ Sayfa1: [["dokunma"]] });
  const { sheets } = google.state;
  t.after(() => {
    google.close();
    rmSync(dir, { recursive: true });
  });
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const key = join(dir, "servis-hesabi.json");
  writeFileSync(
    key,
    JSON.stringify({
      type: "service_account",
      client_email: "panel@example.invalid",
      private_key: privateKey,
    }),
  );
  const link = `https://docs.google.com/spreadsheets/d/${sheet}/edit#gid=0`;
  const setup = () =>
    script(google, dir, "kur.mjs", "--anahtar", key, "--tablo", link);

  let r = await setup();
  assert.equal(r.code, 0, r.out);
  assert.equal(Object.keys(sheets).length, 9);
  assert.deepEqual(sheets.Sayfa1, [["dokunma"]]);
  const file = readFileSync(join(dir, ".env.local"), "utf8");
  const settings = Object.fromEntries(
    file
      .trim()
      .split("\n")
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );
  assert.equal(statSync(join(dir, ".env.local")).mode & 0o777, 0o600);
  assert(!r.out.includes(settings.PANEL_PASSWORD));

  // Tekrar çalıştırmak bir şey yazmaz ve parolayı korur.
  const writes = google.state.writes;
  r = await setup();
  assert.equal(r.code, 0, r.out);
  assert.equal(google.state.writes, writes);
  assert.equal(readFileSync(join(dir, ".env.local"), "utf8"), file);

  // Yabancı başlık varsa tablo değişmeden durur.
  const header = sheets.Payments[0];
  sheets.Payments[0] = ["baska"];
  r = await setup();
  assert.equal(r.code, 1);
  assert.match(r.out, /Payments/);
  assert.equal(google.state.writes, writes);
  sheets.Payments[0] = header;

  assert.equal((await script(google, dir, "kontrol.mjs")).code, 0);
  sheets.Subscriptions.push(
    ["sub-a", "Netflix", "2099-01-01", "100.50", "TRY", "active", "monthly"],
    ["sub-b", "Bozuk", "yarın", "1,5", "TRY", "active", "monthly"],
  );
  r = await script(google, dir, "kontrol.mjs");
  assert.equal(r.code, 1);
  assert.match(r.out, /✗ Subscriptions: 2 satır \(1 satır geçersiz/);
  for (const agent of ["duet", "dot"]) {
    r = await script(google, dir, "yazici.mjs", agent);
    assert.equal(r.code, 0);
    assert(r.out.includes(sheet) && !r.out.includes("{{"));
  }

  await serve(google, settings, async (url, port) => {
    const page = await fetch(url + "/", { redirect: "manual" });
    assert.equal(page.status, 307);
    assert.match(page.headers.get("location"), /\/giris$/);
    const now = Date.now() + 1e6;
    for (const cookie of ["", "panel_oturum=x", `panel_oturum=${now}.AAAA`])
      for (const path of ["/api/data", "/api/write", "/api/yok"])
        assert.equal(
          (await fetch(url + path, { headers: { cookie } })).status,
          401,
        );
    const login = (password, headers = {}) =>
      fetch(url + "/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ password }),
      });
    assert.equal((await login("yanlis")).status, 401);
    const good = settings.PANEL_PASSWORD;
    assert.equal(
      (await login(good, { Origin: "https://evil.invalid" })).status,
      403,
    );
    const ok = await login(good, { "X-Forwarded-Proto": "https" });
    assert.equal(ok.status, 200);
    const set = ok.headers.get("set-cookie");
    assert.match(set, /HttpOnly; SameSite=Lax; .*Secure/);
    const cookie = set.split(";")[0];

    google.state.reads = 0;
    const data = await fetch(url + "/api/data", { headers: { cookie } });
    assert.equal(data.status, 200);
    // Kurulan tablo iki toplu okumayla gelir; sekme sekme okumaya düşmez.
    assert.equal(google.state.reads, 2);
    assert.match(data.headers.get("cache-control"), /no-store/);
    const json = await data.json();
    assert.equal(json.subs.length, 1);
    assert.equal(json.invalid, 1);
    assert.equal(json.demo, false);

    const write = (body, headers = {}) =>
      fetch(url + "/api/write", {
        method: "POST",
        headers: {
          cookie,
          "Content-Type": "application/json",
          "X-Harcama-Takip": "1",
          ...headers,
        },
        body: JSON.stringify(body),
      });
    const cancel = { action: "cancel", id: "sub-a" };
    assert.equal(
      (await write(cancel, { Origin: "https://evil.invalid" })).status,
      403,
    );
    assert.equal((await write(cancel, { "X-Harcama-Takip": "" })).status, 403);
    assert.equal((await write(cancel, { Origin: url })).status, 200);
    assert.equal(sheets.Subscriptions[1][5], "cancelled");
    const debt = { name: "Kira", amount: "15000", currency: "TRY", months: "" };
    assert.equal((await write({ action: "addDebt", ...debt })).status, 200);
    assert.equal(sheets.Debts[1][1], "Kira");

    // Ters vekil: tarayıcının adresi Host başlığındadır.
    const status = await new Promise((done, fail) => {
      const req = http.request(
        {
          host: "127.0.0.1",
          port,
          path: "/api/write",
          method: "POST",
          headers: {
            cookie,
            "Content-Type": "application/json",
            "X-Harcama-Takip": "1",
            Host: "panel.example.invalid",
            Origin: "https://panel.example.invalid",
          },
        },
        (res) => (res.resume(), done(res.statusCode)),
      );
      req.on("error", fail);
      req.end(JSON.stringify({ action: "restore", id: "sub-a" }));
    });
    assert.equal(status, 200);
    assert.equal(sheets.Subscriptions[1][5], "active");

    for (let i = 0; i < 25; i++) await login("yanlis");
    assert.equal((await login(good)).status, 429);
  });
  // Dil: PANEL_LANG yoksa tarayıcının dili, varsa ayar geçerlidir.
  await serve(google, {}, async (url) => {
    const html = async (lang) =>
      (await fetch(url, { headers: { "Accept-Language": lang } })).text();
    assert.match(
      await html("tr-TR,tr;q=0.9,en;q=0.8"),
      /<html lang="tr"[^]*Aylık abonelik/,
    );
    assert.match(
      await html("de-DE,tr;q=0.5"),
      /<html lang="en"[^]*Monthly subscriptions/,
    );
  });
  await serve(google, { ...settings, PANEL_LANG: "en" }, async (url) => {
    const res = await fetch(url + "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept-Language": "tr" },
      body: JSON.stringify({ password: "yanlis" }),
    });
    assert.equal((await res.json()).error, "Wrong password.");
  });
  // İngilizce komut ve metin.
  r = await script(google, dir, "yazici.mjs", "duet", "--lang", "en");
  assert.match(r.out, /Hi Duet/);
  assert(r.out.includes(sheet) && !r.out.includes("{{"));
  r = await script(
    google,
    dir,
    "kur.mjs",
    "--lang",
    "en",
    "--key",
    key,
    "--sheet",
    link,
  );
  assert.match(r.out, /All tabs are already in place/);
  assert.match(readFileSync(join(dir, ".env.local"), "utf8"), /PANEL_LANG=en/);
  // Kısa parola paneli açmaz.
  await serve(google, { ...settings, PANEL_PASSWORD: "kisa" }, async (url) => {
    const res = await fetch(url + "/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "kisa" }),
    });
    assert.equal(res.status, 503);
    assert.equal((await fetch(url + "/api/data")).status, 401);
  });
  // Tablo bağlı değilken örnek veri açılır, özel uçlar kapalıdır.
  await serve(google, {}, async (url) => {
    assert.match(await (await fetch(url)).text(), /sample data/);
    assert.equal((await fetch(url + "/api/data")).status, 401);
  });
});
