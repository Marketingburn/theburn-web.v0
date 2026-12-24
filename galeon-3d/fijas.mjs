// Saca las imágenes fijas del inicio (las que se ven antes de que encienda el 3D) desde el mismo visor del sitio,
// en el instante 0 y con la vista de partida, para que el cambio de una a otro no se note. Uso: node fijas.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { abre } from "./navega.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const SITIO = resolve(AQUI, "..");
const FIJAS = [["escritorio", 2880, 1620], ["celular", 1440, 2560]];

const pagina = `<!doctype html><meta charset="utf-8"><canvas id="c"></canvas><script type="module">
import { creaVisor, AZ0 } from "/visor/visor.ts"
const c = document.getElementById("c")
const gl = c.getContext("webgl2", { antialias: true, alpha: false, preserveDrawingBuffer: true })
try { const v = await creaVisor(gl, "/galeon"); await v.completa(8); window.visor = v; window.listo = "ok" } catch (e) { window.listo = e.message }
window.foto = async (corte, w, h) => {
  c.width = w; c.height = h
  visor.dibuja(0, AZ0, 0, corte, true); gl.finish()
  const b = await new Promise((r) => c.toBlob(r, "image/png"))
  await fetch("/sube/" + corte, { method: "POST", body: b })
  return gl.getError()
}
</script>`;

const n = await abre({ rutas: { "/": pagina, "/visor/": SITIO + "/components/home/galeon", "/galeon/": SITIO + "/public/galeon" }, ancho: 800, alto: 600 });
try {
  await n.va("/");
  await n.hasta("window.listo !== undefined", 14);
  const estado = await n.evalua("window.listo");
  if (estado !== "ok") throw new Error("el visor no encendió: " + estado);
  mkdirSync(AQUI + "/cache", { recursive: true });
  for (const [corte, w, h] of FIJAS) {
    const error = await n.evalua(`foto("${corte}", ${w}, ${h})`);
    if (error) throw new Error(`WebGL ${error} en ${corte}`);
    const png = `${AQUI}/cache/fija-${corte}.png`, jpg = `${SITIO}/public/galeon/fija-${corte}.jpg`;
    writeFileSync(png, n.subidas[corte]);
    const guarda = "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=88, progressive=True, optimize=True)";
    execFileSync("python3", ["-c", guarda, png, jpg]);
    console.log("lista", jpg);
  }
} finally {
  await n.cierra();
}
