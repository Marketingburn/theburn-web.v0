// Chrome sin ventana con un servidor local en memoria: sirve para podar el modelo y para probar el visor.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const TIPO = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".ts": "text/javascript", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".css": "text/css" };

/** rutas: { "/prefijo/": carpeta, "/": "<html>…" }. Lo que la página envía por POST a /sube/x queda en `subidas.x`. */
export async function abre({ rutas, ancho = 1280, alto = 720, escala = 1, movil = false, banderas = [] }) {
  const subidas = {}, servidos = {};
  const claves = Object.keys(rutas).sort((a, b) => b.length - a.length);
  const srv = createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
    if (q.method === "POST") {
      const t = [];
      q.on("data", (d) => t.push(d)).on("end", () => ((subidas[u.split("/").pop()] = Buffer.concat(t)), r.end("ok")));
      return;
    }
    const k = claves.find((c) => (c.endsWith("/") && c !== "/" ? u.startsWith(c) : u === c));
    try {
      if (!k) throw 0;
      let f = rutas[k], d, e = ".html";
      if (f.startsWith("<")) d = Buffer.from(f);
      else {
        f = k.endsWith("/") && k !== "/" ? join(f, normalize("/" + u.slice(k.length))) : f;
        if (!extname(f)) f += ".ts";
        d = readFileSync(f);
        e = extname(f);
        if (e === ".ts") d = Buffer.from(stripTypeScriptTypes(d.toString(), { mode: "transform" }));
        servidos[u] = statSync(f).size;
      }
      r.writeHead(200, { "content-type": TIPO[e] ?? "application/octet-stream", "cache-control": "no-store" }).end(d);
    } catch (x) {
      if (x) console.log("servidor:", u, x.message);
      r.writeHead(404).end();
    }
  });
  await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), "galeon-"));
  // sin dominios externos: el sitio carga Tag Manager y Clarity también en localhost, y cada prueba contaría como visita
  const c = spawn(CHROME, ["--headless=new", `--user-data-dir=${dir}`, "--remote-debugging-port=0", "--no-first-run", "--disable-extensions", "--disable-background-networking", "--disable-sync", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1", ...banderas, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  process.once("exit", () => c.kill());
  process.once("SIGTERM", () => process.exit(1));
  const puerto = await new Promise((ok, mal) => {
    let t = "";
    c.stderr.on("data", (d) => ((t += d), (t.match(/127\.0\.0\.1:(\d+)/) ?? [])[1] && ok(t.match(/127\.0\.0\.1:(\d+)/)[1])));
    setTimeout(() => mal(new Error("Chrome no abrió")), 15000);
  });
  const pag = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((p) => p.type === "page");
  const ws = new WebSocket(pag.webSocketDebuggerUrl);
  await new Promise((ok) => (ws.onopen = ok));
  let id = 0;
  const esp = new Map(), consola = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) esp.get(d.id)?.(d.result ?? d.error);
    else if (d.method === "Runtime.consoleAPICalled") consola.push(d.params.type + ": " + d.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
    else if (d.method === "Runtime.exceptionThrown") consola.push("excepción: " + (d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text));
    else if (d.method === "Log.entryAdded" && d.params.entry.level === "error") consola.push("registro: " + d.params.entry.text);
  };
  // con límite de tiempo: si la página se pega, la prueba falla en vez de quedar colgada
  const cdp = (method, params = {}) => new Promise((ok, mal) => {
    const n = ++id;
    const t = setTimeout(() => mal(new Error("sin respuesta a " + method)), 15000);
    esp.set(n, (r) => (clearTimeout(t), esp.delete(n), ok(r)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  await cdp("Page.enable");
  await cdp("Runtime.enable");
  await cdp("Log.enable");
  const tamano = (w, h, e = escala, m = movil) => cdp("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: e, mobile: m });
  await tamano(ancho, alto);
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const evalua = async (expression) => {
    const r = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  };
  return {
    base, cdp, evalua, espera, tamano, consola, subidas, servidos,
    va: (u) => cdp("Page.navigate", { url: base + u }),
    async hasta(expr, seg = 20) {
      for (let i = 0; i < seg * 10; i++) {
        if (await evalua(expr).catch(() => false)) return true;
        await espera(100);
      }
      return false;
    },
    async captura(f, calidad = 92) {
      const png = f.endsWith(".png");
      const r = await cdp("Page.captureScreenshot", { format: png ? "png" : "jpeg", ...(png ? {} : { quality: calidad }) });
      writeFileSync(f, Buffer.from(r.data, "base64"));
    },
    async cierra() {
      c.kill();
      srv.close();
      await espera(400);
      try { rmSync(dir, { recursive: true, force: true }); } catch {}
    },
  };
}
