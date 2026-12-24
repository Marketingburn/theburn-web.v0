import type { Bandera, Meta, Paquete, Vela } from "./paquete"

const TAU = Math.PI * 2
const BU = 30
const BV = 9

/** Velas y banderas: mezcla en cada cuadro los movimientos que simuló Blender y recalcula las normales. */
export function telas({ meta, datos }: Paquete) {
  const total = meta.velas.reduce((s, v) => s + v.g[0] * v.g[1], 0) + meta.banderas.length * BU * BV
  const vivo = new Float32Array(total * 6) // posición y normal
  const fijo = new Float32Array(total * 8) // color, luz, normal en reposo y transparencia
  const ind: number[] = []
  const borde: number[] = []
  const [ancho, alto] = meta.telas

  const cuadros = (o: number, gu: number, gv: number) => {
    for (let i = 0; i < gu - 1; i++)
      for (let j = 0; j < gv - 1; j++) {
        const a = o + i * gv + j
        ind.push(a, a + gv, a + gv + 1, a, a + gv + 1, a + 1)
      }
  }

  const normales = (o: number, gu: number, gv: number) => {
    for (let i = 0; i < gu; i++)
      for (let j = 0; j < gv; j++) {
        const c = (o + i * gv + j) * 6
        const u0 = i > 0 ? c - gv * 6 : c
        const u1 = i < gu - 1 ? c + gv * 6 : c
        const v0 = j > 0 ? c - 6 : c
        const v1 = j < gv - 1 ? c + 6 : c
        const ax = vivo[u1] - vivo[u0]
        const ay = vivo[u1 + 1] - vivo[u0 + 1]
        const az = vivo[u1 + 2] - vivo[u0 + 2]
        const bx = vivo[v1] - vivo[v0]
        const by = vivo[v1 + 1] - vivo[v0 + 1]
        const bz = vivo[v1 + 2] - vivo[v0 + 2]
        const nx = ay * bz - az * by
        const ny = az * bx - ax * bz
        const nz = ax * by - ay * bx
        const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-9)
        vivo[c + 3] = nx * l
        vivo[c + 4] = ny * l
        vivo[c + 5] = nz * l
      }
  }

  const { velab, velam, velat } = datos
  let v0 = 0
  let m0 = 0
  let t0 = 0
  const velas = meta.velas.map((v: Vela) => {
    const [gu, gv] = v.g
    const n = gu * gv
    const e = { ...v, n, gu, gv, v0, m0, t0 }
    for (let i = 0; i < gu; i++)
      for (let j = 0; j < gv; j++) {
        const f = (v0 + i * gv + j) * 8
        const s = i / (gu - 1)
        const t = j / (gv - 1)
        fijo[f] = (v.uv[0] + s * v.uv[2]) / ancho
        fijo[f + 1] = (v.uv[1] + t * v.uv[3]) / alto
        fijo[f + 2] = (v.l[0] * meta.ladoL + 1 + s * (meta.ladoL - 2)) / (meta.ladoL * 8)
        fijo[f + 3] = (v.l[1] * meta.ladoL + 1 + t * (meta.ladoL - 2)) / (meta.ladoL * 4)
        fijo[f + 7] = 0.52
      }
    cuadros(v0, gu, gv)
    for (let i = 0; i < gu - 1; i++) borde.push(v0 + i * gv, v0 + (i + 1) * gv, v0 + i * gv + gv - 1, v0 + (i + 1) * gv + gv - 1)
    for (let j = 0; j < gv - 1; j++) borde.push(v0 + j, v0 + j + 1, v0 + (gu - 1) * gv + j, v0 + (gu - 1) * gv + j + 1)
    v0 += n
    m0 += n * v.k * 3
    t0 += v.k * meta.cuadros
    return e
  })
  const banderas = meta.banderas.map((b: Bandera) => {
    const e = { ...b, v0 }
    for (let i = 0; i < BU; i++)
      for (let j = 0; j < BV; j++) {
        const f = (v0 + i * BV + j) * 8
        fijo[f] = (b.uv[0] + (i / (BU - 1)) * b.uv[2]) / ancho
        fijo[f + 1] = (b.uv[1] + (j / (BV - 1)) * b.uv[3]) / alto
        fijo[f + 2] = -1
        fijo[f + 7] = 0.4
      }
    cuadros(v0, BU, BV)
    v0 += BU * BV
    return e
  })
  const relingas = new Float32Array(borde.length * 3)

  const vela = (e: (typeof velas)[number], t: number) => {
    const largo = e.n * 3
    const p = t * meta.cuadros
    const a = Math.floor(p) % meta.cuadros
    const b = (a + 1) % meta.cuadros
    const f = p - Math.floor(p)
    let o = e.v0 * 6
    const b0 = e.v0 * 3
    for (let i = 0; i < largo; i += 3, o += 6) {
      vivo[o] = velab[b0 + i] * meta.paso
      vivo[o + 1] = velab[b0 + i + 1] * meta.paso
      vivo[o + 2] = velab[b0 + i + 2] * meta.paso
    }
    if (t < 0) return
    for (let k = 0; k < e.k; k++) {
      const q = e.t0 + k * meta.cuadros
      const c = ((velat[q + a] * (1 - f) + velat[q + b] * f) * e.a[k]) / (2047 * 127)
      const m = e.m0 + k * largo
      o = e.v0 * 6
      for (let i = 0; i < largo; i += 3, o += 6) {
        vivo[o] += c * velam[m + i]
        vivo[o + 1] += c * velam[m + i + 1]
        vivo[o + 2] += c * velam[m + i + 2]
      }
    }
  }

  const bandera = (e: (typeof banderas)[number], t: number) => {
    const [largo, alt, n, fase] = e.d
    const l = Math.hypot(0.1, 0.99)
    const wx = -0.1 / l
    const wy = -0.99 / l
    for (let j = 0; j < BV; j++) {
      const v = j / (BV - 1)
      let [x, y, z] = e.p
      for (let i = 0; i < BU; i++) {
        const s = i / (BU - 1)
        if (i > 0) {
          const sm = (i - 0.5) / (BU - 1)
          const amp = 0.95 * (0.22 + 0.78 * sm ** 0.8)
          const th =
            amp * Math.sin(TAU * (1.35 * sm - n * t) + fase + 0.9 * v) +
            0.34 * amp * Math.sin(TAU * (2.7 * sm - 2 * n * t + 0.2) + 2 * fase - 0.6 * v) +
            0.16 * Math.sin(2 * TAU * t + fase) * sm
          const cae = 0.05 + 0.09 * Math.sin(3 * TAU * t + fase) + 0.1 * sm
          const d = largo / (BU - 1)
          x += d * Math.cos(cae) * (Math.cos(th) * wx - Math.sin(th) * wy)
          y += d * Math.cos(cae) * (Math.cos(th) * wy + Math.sin(th) * wx)
          z -= d * Math.sin(cae)
        }
        const o = (e.v0 + i * BV + j) * 6
        vivo[o] = x
        vivo[o + 1] = y
        vivo[o + 2] = z - v * alt * (1 - 0.1 * s)
      }
    }
  }

  /** `t` recorre 0–1 en el ciclo de la tela; un valor negativo deja la postura media. */
  const mueve = (t: number) => {
    for (const e of velas) {
      vela(e, t)
      normales(e.v0, e.gu, e.gv)
    }
    for (const e of banderas) {
      bandera(e, Math.max(t, 0))
      normales(e.v0, BU, BV)
    }
    for (let i = 0; i < borde.length; i++) {
      const o = borde[i] * 6
      relingas[i * 3] = vivo[o]
      relingas[i * 3 + 1] = vivo[o + 1]
      relingas[i * 3 + 2] = vivo[o + 2]
    }
  }

  mueve(-1)
  for (let i = 0; i < total; i++) fijo.set(vivo.subarray(i * 6 + 3, i * 6 + 6), i * 8 + 4)
  return { vivo, fijo, relingas, indices: new Uint16Array(ind), segmentos: borde.length / 2, mueve }
}
