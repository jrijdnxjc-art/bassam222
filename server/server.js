const http = require("node:http");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || "";
if (ADMIN_TOKEN.length < 32) {
  console.error("ADMIN_TOKEN must be set to a random secret of at least 32 characters.");
  process.exit(1);
}

const pairings = new Map();
const devices = new Map();
const pending = new Map();
const results = new Map();

function json(res, status, data) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*" });
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 1_000_000) reject(new Error("Body too large")); });
    req.on("end", () => { try { resolve(body ? JSON.parse(body) : {}); } catch { reject(new Error("Invalid JSON")); } });
    req.on("error", reject);
  });
}
function token(req) {
  const h = req.headers.authorization || "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
}
function admin(req) { return token(req) === ADMIN_TOKEN; }
function signDeviceId(id) {
  return crypto.createHmac("sha256", ADMIN_TOKEN).update("kiwi-device:" + id).digest("hex");
}
function device(req) {
  const t = token(req);
  const split = t.split(".");
  if (split.length !== 2) return null;
  const [id, signature] = split;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[0-9a-f]{64}$/i.test(signature)) return null;
  const expected = signDeviceId(id);
  const a = Buffer.from(signature, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (!devices.has(id)) devices.set(id, { token: t, name: "Android browser", last_seen: 0 });
  return id;
}
function serveStatic(res, file, type) {
  fs.readFile(path.join(__dirname, "public", file), (err, data) => {
    if (err) return json(res, 404, { error: "Not found" });
    res.writeHead(200, { "content-type": type, "cache-control": "no-store" }); res.end(data);
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (req.method === "OPTIONS") { res.writeHead(204, { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization,content-type", "access-control-allow-methods": "GET,POST,OPTIONS" }); return res.end(); }
    if (req.method === "GET" && url.pathname === "/") return serveStatic(res, "index.html", "text/html; charset=utf-8");
    if (req.method === "GET" && url.pathname === "/health") return json(res, 200, { ok: true, service: "kiwi-remote-bridge" });

    if (req.method === "POST" && url.pathname === "/api/admin/pair-code") {
      if (!admin(req)) return json(res, 401, { error: "Unauthorized" });
      const code = String(crypto.randomInt(100000, 999999));
      pairings.set(code, Date.now() + 5 * 60 * 1000);
      return json(res, 200, { code, expires_in_seconds: 300 });
    }
    if (req.method === "POST" && url.pathname === "/api/device/pair") {
      const body = await readBody(req);
      const code = String(body.code || "");
      const expiry = pairings.get(code);
      if (!expiry || expiry < Date.now()) { pairings.delete(code); return json(res, 400, { error: "Invalid or expired pairing code" }); }
      pairings.delete(code);
      const id = crypto.randomUUID();
      const deviceToken = id + "." + signDeviceId(id);
      devices.set(id, { token: deviceToken, name: String(body.name || "Android browser").slice(0,80), last_seen: Date.now() });
      return json(res, 200, { device_id: id, device_token: deviceToken });
    }
    if (req.method === "GET" && url.pathname === "/api/admin/status") {
      if (!admin(req)) return json(res, 401, { error: "Unauthorized" });
      return json(res, 200, { devices: [...devices.entries()].map(([id,d]) => ({ id, name:d.name, last_seen:d.last_seen, online: Date.now()-d.last_seen < 60000 })), pending_commands: pending.size });
    }
    if (req.method === "POST" && url.pathname === "/api/admin/command") {
      if (!admin(req)) return json(res, 401, { error: "Unauthorized" });
      const body = await readBody(req);
      const allowed = new Set(["get_tab_info","navigate","click","type_text","scroll"]);
      if (!allowed.has(body.action)) return json(res, 400, { error: "Unsupported action" });
      const id = crypto.randomUUID();
      pending.set(id, { id, action: body.action, params: body.params || {}, created_at: Date.now() });
      return json(res, 202, { command_id: id });
    }
    if (req.method === "GET" && url.pathname === "/api/admin/result") {
      if (!admin(req)) return json(res, 401, { error: "Unauthorized" });
      const id = url.searchParams.get("id");
      return json(res, 200, results.get(id) || { status: "pending" });
    }
    if (req.method === "GET" && url.pathname === "/api/device/poll") {
      const id = device(req);
      if (!id) return json(res, 401, { error: "Unauthorized" });
      const d = devices.get(id); d.last_seen = Date.now();
      const next = pending.values().next().value;
      if (!next) return json(res, 200, { command: null });
      pending.delete(next.id);
      return json(res, 200, { command: next });
    }
    if (req.method === "POST" && url.pathname === "/api/device/result") {
      const id = device(req);
      if (!id) return json(res, 401, { error: "Unauthorized" });
      const body = await readBody(req);
      if (!body.command_id) return json(res, 400, { error: "command_id required" });
      results.set(body.command_id, { status: "complete", output: body.output ?? null, error: body.error ?? null, device_id: id, completed_at: Date.now() });
      return json(res, 200, { ok: true });
    }
    return json(res, 404, { error: "Not found" });
  } catch (e) { return json(res, 400, { error: e.message || "Bad request" }); }
});
server.listen(PORT, () => console.log(`Kiwi Remote Bridge listening on ${PORT}`));
