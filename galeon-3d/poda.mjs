// Cuenta desde cuántas posiciones de la cámara se ve cada triángulo, por delante y por el reverso. Uso: node poda.mjs cache/web_tri.bin cache/web_visibles.bin
import { dirname, resolve } from "node:path";
import { writeFileSync } from "node:fs";
import { abre } from "./navega.mjs";

const [ent, sal] = process.argv.slice(2).map((f) => resolve(f));
const pagina = `<!doctype html><script type="module">
const T = new Float32Array(await (await fetch("/d/${ent.split("/").pop()}")).arrayBuffer()), n = T.length / 9;
const W = 2600, H = 1950, c = new OffscreenCanvas(8, 8), g = c.getContext("webgl2");
const p = g.createProgram();
for (const [t, s] of [[g.VERTEX_SHADER, \`#version 300 es
in vec3 a; uniform vec4 X, Y, Z; flat out uint k;
void main(){ k = uint(gl_VertexID / 3) + 1u; vec4 q = vec4(a, 1.); float w = dot(Z, q); gl_Position = vec4(dot(X, q), dot(Y, q), 2.25 * w - 162.5, w); }\`],
 [g.FRAGMENT_SHADER, \`#version 300 es
precision highp float; flat in uint k; out vec4 o; void main(){ o = vec4(float(k & 255u), float((k >> 8) & 255u), float(k >> 16), gl_FrontFacing ? 255. : 0.) / 255.; }\`]]) {
  const s1 = g.createShader(t); g.shaderSource(s1, s); g.compileShader(s1);
  if (!g.getShaderParameter(s1, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s1)); g.attachShader(p, s1);
}
g.bindAttribLocation(p, 0, "a"); g.linkProgram(p); g.useProgram(p);
g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, T, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0);
const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f);
for (const [a, i] of [[g.COLOR_ATTACHMENT0, g.RGBA8], [g.DEPTH_ATTACHMENT, g.DEPTH_COMPONENT32F]]) {
  const r = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, r); g.renderbufferStorage(g.RENDERBUFFER, i, W, H); g.framebufferRenderbuffer(g.FRAMEBUFFER, a, g.RENDERBUFFER, r);
}
g.viewport(0, 0, W, H); g.enable(g.DEPTH_TEST);
const px = new Uint8Array(W * H * 4), px32 = new Uint32Array(px.buffer), v = new Uint32Array(n * 2), visto = new Int32Array(n * 2);
let vuelta = 0; const M = [4.2, 0, 19.5], u = (n, x) => g.uniform4f(g.getUniformLocation(p, n), ...x);
for (const alto of [1.2, 3.6, 10, 18, 28]) for (let i = 0; i < 60; i++) {
  const az = (i + alto / 28) / 60 * 2 * Math.PI, d = 87, C = [M[0] - Math.cos(az) * d, Math.sin(az) * d, alto];
  let z = M.map((m, j) => m - C[j]); const L = Math.hypot(...z); z = z.map((q) => q / L);
  const h = Math.hypot(z[0], z[1]), x = [z[1] / h, -z[0] / h, 0], y = [x[1] * z[2], -x[0] * z[2], x[0] * z[1] - x[1] * z[0]].map((q) => q);
  const f1 = 1 / Math.tan(.335), e = (r, k) => [...r.map((q) => q * k), -k * (r[0] * C[0] + r[1] * C[1] + r[2] * C[2])];
  u("X", e(x, f1 * H / W)); u("Y", e(y, f1)); u("Z", e(z, 1));
  g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, n * 3);
  g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px);
  vuelta++; let ult = 0; for (let k = 0; k < px32.length; k++) { const q = px32[k]; if (q !== ult) { ult = q; const j = ((q & 0xffffff) - 1) * 2 + (q >>> 24 ? 0 : 1); if (j >= 0 && visto[j] !== vuelta) { visto[j] = vuelta; v[j]++; } } }
}
await fetch("/sube/v", { method: "POST", body: v }); document.title = "listo " + g.getError();
</script>`;
const t0 = Date.now(), n = await abre({ rutas: { "/": pagina, "/d/": dirname(ent) } });
await n.va("/");
const bien = await n.hasta("document.title.startsWith('listo')", 90);
if (n.subidas.v) writeFileSync(sal, n.subidas.v);
const v = new Uint32Array(new Uint8Array(n.subidas.v ?? []).buffer), visibles = v.reduce((a, b, i) => a + (i % 2 ? 0 : +(b + v[i + 1] > 0)), 0);
console.log(bien ? `visibles ${visibles} de ${v.length / 2} · ${((Date.now() - t0) / 1000).toFixed(1)} s` : "no terminó", n.consola.join("\n").slice(0, 600));
await n.cierra();
process.exit(bien ? 0 : 1);
