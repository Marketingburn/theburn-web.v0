import type { Mat } from "./gl"

const GR = Math.PI / 180
const TAU = Math.PI * 2

/** Los dos encuadres que se hicieron en Blender. `foco` es el object-position de la imagen fija. */
export const CORTES = {
  escritorio: { razon: 16 / 9, hf: 58, cx: 0.725, hy: 0.73, d: 87.08, izq: 0.5, foco: [0.74, 0.5], aclara: [0.745, 0.9, 1.14, 0.1] },
  celular: { razon: 9 / 16, hf: 37.5, cx: 0.5, hy: 0.334, d: 118, izq: 0.025, foco: [0.5, 0.5], aclara: [0.33, 0.43, 1.14, 0.42] },
}
export type Corte = keyof typeof CORTES
export const AZ0 = 46 * GR

export type Camara = {
  vp: Mat
  ojo: number[]
  der: number[]
  arr: number[]
  fre: number[]
  vista: number[]
  aclara: number[]
  mar: number[]
  barco: number[]
}

/** Contorno del galeón visto desde arriba y punta de cada palo (posición a lo largo, altura), en metros. */
const CONTORNO = [
  [-20.6, -1.5], [-19.3, -4.3], [-6.8, -10.9], [-4.3, -11.7], [7.8, -9.8], [21.5, -5.3], [26.3, -3.1],
  [28.9, -0.4], [29.2, 2.4], [25.9, 5], [16.2, 8.3], [5, 10.2], [-18.7, 4.6], [-20, 3.8],
]
const PALOS = [[-12.6, 32.1], [-1.2, 42.3], [11.2, 37.7]]

const T = 0.012
const mayor = (v: number[]) => {
  const m = Math.max(...v)
  return m + T * Math.log(v.reduce((s, x) => s + Math.exp((x - m) / T), 0))
}

/** Bordes izquierdo, derecho y superior del barco en el cuadro (0 a 1), alejando la cámara k veces. */
function borde(c: (typeof CORTES)[Corte], a: number, el: number, k: number) {
  const tx = Math.tan((c.hf * GR) / 2)
  const ty = tx / c.razon
  const eje = Math.atan((c.cx - 0.5) * 2 * tx)
  const cab = Math.atan((c.hy - 0.5) * 2 * ty) - el
  const [sen, cos, d] = [Math.sin(a), Math.cos(a), c.d * k]
  const D = d * Math.cos(el)
  const xs = CONTORNO.map(([x, y]) => Math.tan(Math.atan((-x * sen - y * cos) / (D + x * cos - y * sen)) + eje) / (2 * tx))
  const ys = PALOS.map(([x, z]) => Math.tan(Math.atan((z - 3.6 - Math.sin(el) * d) / (D + x * cos)) - cab) / (2 * ty))
  return [0.5 - mayor(xs.map((x) => -x)), 0.5 + mayor(xs), 0.5 - mayor(ys)]
}

/** Cuánto alejarse y correr el encuadre para que el barco quepa entero, sin tapar el texto, desde ese ángulo. */
function holgura(c: (typeof CORTES)[Corte], a: number, el: number, [izq, der, sup]: number[]) {
  let [k, dx] = [1, 0]
  for (let i = 0; i < 3; i++) {
    const [l, r, s] = borde(c, a, el, k)
    k *= mayor([1, (r - l) / (der - izq), (c.hy - s) / (c.hy - sup)])
    dx = mayor([0, izq - l]) - mayor([0, r - der])
  }
  return [k, dx]
}

/** Gira la cámara alrededor del galeón, con el mismo recorte que hace `object-fit: cover` con la imagen fija. */
export function camara(corte: Corte, az: number, el: number, t: number, w: number, h: number): Camara {
  const c = CORTES[corte]
  const tx = Math.tan((c.hf * GR) / 2)
  const ty = tx / c.razon
  const rv = w / h
  const [fx, fy] = [Math.min(rv / c.razon, 1), Math.min(c.razon / rv, 1)]
  const x0 = (1 - fx) * c.foco[0]
  const y0 = (1 - fy) * c.foco[1]
  const [sx, sy] = [1 / fx, 1 / fy]
  const [ox, oy] = [(1 - 2 * x0 - fx) * sx, (2 * y0 + fy - 1) * sy]

  const s = (k: number, f: number) => Math.sin((TAU * k * t) / 10 + f)
  const a = az + 1.2 * GR * s(1, 0)
  const [l, r0, s0] = borde(c, AZ0, 0, 1)
  const caja = [Math.min(x0 + fx * c.izq, l), Math.max(x0 + fx * 0.975, r0), Math.min(y0 + fy * 0.015, s0)]
  const [k0, c0] = holgura(c, AZ0, 0, caja)
  const [k1, c1] = holgura(c, az, el, caja)
  const d = (c.d * k1) / k0
  const p = [-Math.cos(a) * Math.cos(el) * d, Math.sin(a) * Math.cos(el) * d, 3.6 + Math.sin(el) * d + 0.12 * s(1, 1)]
  const rumbo = Math.atan2(-p[1], -p[0])
  const eje = rumbo + Math.atan((c.cx + c1 - c0 - 0.5) * 2 * tx)
  const cab = Math.atan((c.hy - 0.5) * 2 * ty) - el + 0.1 * GR * s(1, 2.2)
  const f = [Math.cos(cab) * Math.cos(eje), Math.cos(cab) * Math.sin(eje), Math.sin(cab)]
  const r = [Math.sin(eje), -Math.cos(eje), 0]
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]
  const di = (v: number[]) => -(v[0] * p[0] + v[1] * p[1] + v[2] * p[2])

  const [cerca, lejos] = [0.5, 6000]
  const [A, B] = [(lejos + cerca) / (lejos - cerca), (-2 * lejos * cerca) / (lejos - cerca)]
  const vp = new Float32Array(16)
  for (let i = 0; i < 4; i++) {
    const [ri, ui, fi] = i < 3 ? [r[i], u[i], f[i]] : [di(r), di(u), di(f)]
    vp[i * 4] = (ri / tx) * sx + ox * fi
    vp[i * 4 + 1] = (ui / ty) * sy + oy * fi
    vp[i * 4 + 2] = A * fi + (i === 3 ? B : 0)
    vp[i * 4 + 3] = fi
  }
  const der = r.map((v) => (v * tx) / sx)
  const arr = u.map((v) => (v * ty) / sy)
  const fre = f.map((v, i) => v - (ox / sx) * tx * r[i] - (oy / sy) * ty * u[i])

  // abanico de mar que se alcanza a ver
  let [medio, baja] = [0, 0.02]
  for (const X of [-1, -0.7, -0.4, -0.1, 0.2, 0.5, 0.75, 1])
    for (const Y of [-1, 1]) {
      const v = [0, 1, 2].map((i) => fre[i] + X * der[i] + Y * arr[i])
      const g = Math.atan2(v[1], v[0]) - eje
      medio = Math.max(medio, Math.abs(Math.atan2(Math.sin(g), Math.cos(g))))
      baja = Math.max(baja, Math.atan2(-v[2], Math.hypot(v[0], v[1])))
    }
  const horizonte = 0.5 + Math.tan(cab) / (2 * ty)
  return {
    vp,
    ojo: [...p, t],
    der,
    arr,
    fre,
    vista: [h, y0 - (horizonte - c.hy), fy, (h * sy) / (2 * ty)],
    aclara: c.aclara,
    mar: [eje, Math.min(medio + 0.05, Math.PI), Math.min(baja + 0.035, 1.5), p[2] / 4200],
    barco: [Math.cos(rumbo), Math.sin(rumbo)],
  }
}
