// Google Sheets API'nin testte kullanılan küçük bir taklidi.
import http from "node:http";
export async function fakeGoogle(sheets) {
  const state = { sheets, writes: 0, reads: 0 };
  const read = (range) => {
    const [tab, cells = "A:Z"] = range.split("!");
    if (!sheets[tab]) return null;
    const rows = sheets[tab].map((r) => [...r]);
    return cells === "A:A" ? rows.map((r) => r.slice(0, 1)) : rows;
  };
  const put = (range, values) => {
    const [tab, cell] = range.split("!");
    const [, col, row] = cell.match(/^([A-Z])(\d+)/);
    const line = (sheets[tab][row - 1] ??= []);
    values[0].forEach((v, i) => (line[col.charCodeAt(0) - 65 + i] = v));
  };
  const server = http.createServer(async (req, res) => {
    let text = "";
    for await (const part of req) text += part;
    const url = new URL(req.url, "http://x");
    const send = (data, status = 200) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const badRange = () =>
      send({ error: { message: "Unable to parse range" } }, 400);
    if (url.pathname.includes("token"))
      return send({
        access_token: "t",
        expires_in: 3600,
        token_type: "Bearer",
      });
    const path = decodeURIComponent(url.pathname).replace(
      /^\/v4\/spreadsheets\/[^/:]+/,
      "",
    );
    if (req.method !== "GET") state.writes++;
    else state.reads++;
    const body = text ? JSON.parse(text) : {};
    if (path === "")
      return send({
        sheets: Object.keys(sheets).map((title, sheetId) => ({
          properties: { title, sheetId },
        })),
      });
    if (path === ":batchUpdate") {
      for (const r of body.requests)
        if (r.addSheet) sheets[r.addSheet.properties.title] = [];
      return send({});
    }
    if (path === "/values:batchUpdate") {
      for (const d of body.data) put(d.range, d.values);
      return send({});
    }
    if (path === "/values:batchGet") {
      const all = url.searchParams.getAll("ranges").map(read);
      if (all.includes(null)) return badRange();
      return send({ valueRanges: all.map((values) => ({ values })) });
    }
    const range = path.replace("/values/", "");
    if (range.endsWith(":append")) {
      sheets[range.split("!")[0]].push(...body.values);
      return send({});
    }
    if (req.method === "PUT") {
      put(range, body.values);
      return send({});
    }
    const values = read(range);
    return values ? send({ values }) : badRange();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { state, port: server.address().port, close: () => server.close() };
}
