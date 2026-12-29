const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const KEY = process.env.ADMIN_KEY;
const DATA = path.join(__dirname, "data.json");
const PAGE = path.join(__dirname, "public", "index.html");

const text = (s) => typeof s === "string" && s.trim().length > 0;
function valid(d) {
  return !!d && !!d.places && Array.isArray(d.visits) && d.visits.length > 0 &&
    Object.values(d.places).every((p) => Array.isArray(p) && p.length === 4 && p.every(text)) &&
    d.visits.every((v) => Array.isArray(v) && text(v[0]) && text(v[1]) && Array.isArray(v[2]) &&
      v[2].length > 0 && v[2].every((k) => Object.hasOwn(d.places, k)));
}
function send(res, code, body, type = "application/json") {
  res.writeHead(code, { "Content-Type": type + "; charset=utf-8" });
  res.end(body);
}

http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (req.method === "GET" && url === "/") return send(res, 200, fs.readFileSync(PAGE), "text/html");
  if (req.method === "GET" && url === "/api/data") return send(res, 200, fs.readFileSync(DATA));
  if (req.method === "PUT" && url === "/api/data") {
    if (!KEY || req.headers["x-admin-key"] !== KEY) return send(res, 401, '{"error":"Wrong admin key"}');
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 100000) req.destroy();
    });
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        if (!valid(data)) throw new Error();
        fs.writeFileSync(DATA, JSON.stringify(data, null, 2));
        send(res, 200, '{"ok":true}');
      } catch {
        send(res, 400, '{"error":"Invalid data"}');
      }
    });
    return;
  }
  send(res, 404, '{"error":"Not found"}');
}).listen(PORT, () => console.log("Open http://localhost:" + PORT));
