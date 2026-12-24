// Tabloyu hazırlar ve .env.local dosyasını yazar. Tekrar çalıştırmak güvenlidir:
// var olan sekmelere ve satırlara dokunmaz, parolayı korur.
import { randomBytes } from "node:crypto";
import { chmodSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  api,
  envFile,
  m,
  setLang,
  ranges,
  readEnv,
  run,
  sheetId,
  sheetUrl,
  Stop,
  tabs,
} from "./ortak.mjs";

run(async () => {
  const { values } = parseArgs({
    options: {
      tablo: { type: "string" },
      sheet: { type: "string" },
      anahtar: { type: "string" },
      key: { type: "string" },
      dil: { type: "string" },
      lang: { type: "string" },
    },
  });
  const sheet = values.tablo ?? values.sheet;
  const keyFile = values.anahtar ?? values.key;
  const language = values.dil ?? values.lang;
  if (language) setLang(language);
  if (!keyFile)
    throw new Stop(
      m(
        'Kullanım: npm run kur -- --anahtar "<hizmet hesabı JSON yolu>" --tablo "<Google Sheets bağlantısı>"',
        'Usage: npm run setup -- --lang en --key "<service account JSON path>" --sheet "<Google Sheets link>"',
      ),
    );
  let account;
  try {
    account = JSON.parse(readFileSync(keyFile, "utf8"));
  } catch {
    throw new Stop(
      m("Anahtar dosyası okunamadı: ", "Could not read the key file: ") +
        keyFile,
    );
  }
  if (account.type !== "service_account" || !account.private_key)
    throw new Stop(
      m(
        "Bu dosya bir hizmet hesabı anahtarı değil.",
        "This file is not a service account key.",
      ),
    );
  console.log(m("Hizmet hesabı: ", "Service account: ") + account.client_email);
  if (!sheet) {
    console.log(
      m(
        "Boş bir Google Sheets tablosu aç, bu adresle Düzenleyici olarak paylaş ve komutu --tablo ile yeniden çalıştır.",
        "Create an empty Google Sheet, share it with this address as Editor, and run the command again with --sheet.",
      ),
    );
    return;
  }
  const id = sheetId(sheet);
  const call = api(id, account.client_email, account.private_key, true);
  const names = Object.keys(tabs);
  const { sheets } = await call("?fields=sheets.properties(sheetId,title)");
  const existing = new Set(sheets.map((s) => s.properties.title));
  const present = names.filter((t) => existing.has(t));

  // Önce var olan başlıkları denetle; uyuşmazlık varsa hiçbir şey yazma.
  const empty = [];
  if (present.length) {
    const { valueRanges } = await call(ranges(present));
    present.forEach((t, i) => {
      const rows = valueRanges[i].values ?? [];
      if (!rows.length) empty.push(t);
      else if (rows[0].join(",") !== tabs[t])
        throw new Stop(
          m(
            `${t} sekmesinin başlığı beklenenden farklı. Beklenen: ${tabs[t]}\nTablo değiştirilmedi.`,
            `The header of the ${t} tab is not as expected. Expected: ${tabs[t]}\nThe sheet was not changed.`,
          ),
        );
    });
  }
  const missing = names.filter((t) => !existing.has(t));
  if (missing.length) {
    const used = new Set(sheets.map((s) => s.properties.sheetId));
    let next = 1000;
    const requests = missing.flatMap((title) => {
      while (used.has(next)) next++;
      const newId = next++;
      return [
        { addSheet: { properties: { sheetId: newId, title } } },
        // Düz metin: Google tarihleri ve tutarları kendi biçimine çevirmesin.
        {
          repeatCell: {
            range: { sheetId: newId },
            cell: {
              userEnteredFormat: { numberFormat: { type: "TEXT" } },
            },
            fields: "userEnteredFormat.numberFormat",
          },
        },
      ];
    });
    await call(":batchUpdate", { method: "POST", data: { requests } });
  }
  const headers = [...missing, ...empty];
  if (headers.length)
    await call("/values:batchUpdate", {
      method: "POST",
      data: {
        valueInputOption: "RAW",
        data: headers.map((t) => ({
          range: t + "!A1",
          values: [tabs[t].split(",")],
        })),
      },
    });
  console.log(
    headers.length
      ? m("Hazırlanan sekmeler: ", "Tabs prepared: ") + headers.join(", ")
      : m("Bütün sekmeler zaten hazır.", "All tabs are already in place."),
  );

  const env = {
    WRITE_MODE: "enabled",
    PANEL_PASSWORD: randomBytes(15).toString("base64url"),
    ...readEnv(),
    ...(language && { PANEL_LANG: language }),
    SHEET_ID: id,
    GOOGLE_CLIENT_EMAIL: account.client_email,
    GOOGLE_PRIVATE_KEY: account.private_key.replace(/\n/g, "\\n"),
  };
  writeFileSync(
    envFile,
    Object.entries(env)
      .map(([k, v]) => k + "=" + v)
      .join("\n") + "\n",
    { mode: 0o600 },
  );
  chmodSync(envFile, 0o600);
  console.log(
    m(`Ayarlar ${envFile} dosyasına yazıldı.`, `Settings saved to ${envFile}.`),
  );
  console.log(
    m(
      "Panel parolası aynı dosyada, PANEL_PASSWORD satırında.",
      "The panel password is in the same file, on the PANEL_PASSWORD line.",
    ),
  );
  console.log(m("Tablo: ", "Sheet: ") + sheetUrl(id));
});
