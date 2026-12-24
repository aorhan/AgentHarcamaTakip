// Yalnız testte yüklenir: googleapis.com isteklerini yerel sahte sunucuya çevirir.
import http from "node:http";
import https from "node:https";
const port = process.env.SAHTE_GOOGLE;
if (!port) throw Error("SAHTE_GOOGLE gerekli");
https.request = (input, options, done) => {
  const url = new URL(input);
  if (!url.hostname.endsWith("googleapis.com"))
    throw Error("Testte dış istek yasak: " + url.hostname);
  const { agent, ...rest } = options;
  return http.request(
    `http://127.0.0.1:${port}${url.pathname}${url.search}`,
    rest,
    done,
  );
};
