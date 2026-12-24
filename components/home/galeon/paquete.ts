/** Lee public/galeon/galeon.bin, el modelo que arma galeon-3d/empaca.py. */

export type Vela = { n: string; g: [number, number]; k: number; a: number[]; uv: number[]; l: [number, number] }
export type Bandera = { n: string; p: number[]; d: [number, number, number, number]; uv: number[] }
export type Banda = { L: number; lam: number; a: number; s: number }

export type Meta = {
  paso: number
  topeV: number
  topeT: number
  topeL: number
  cabosRectos: number
  atlas: [number, number, number]
  telas: [number, number, number]
  ladoL: number
  signo: number
  cuadros: number
  velas: Vela[]
  banderas: Bandera[]
  vuelta: [number, number]
  sol: number[]
  solE: number[]
  shC: number[][]
  shS: number[][]
  mar: Banda[]
  olas: number
  vel: number
  eslora: [number, number]
}

type Numeros = Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array
export type Paquete = { meta: Meta; datos: Record<string, Numeros> }

const TIPOS = {
  "1": [Uint8Array, Int8Array],
  "2": [Uint16Array, Int16Array],
  "4": [Uint32Array, Int32Array],
} as const

/** Deshace las diferencias en zigzag. Cada canal viene separado por bytes. */
export function abrePaquete(crudo: ArrayBuffer): Paquete {
  const bytes = new Uint8Array(crudo)
  const largo = new DataView(crudo).getUint32(0, true)
  const cab = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + largo))) as {
    i: [string, number, number, 1 | 2 | 4, 0 | 1, 0 | 1][]
    m: Meta
  }
  const datos: Paquete["datos"] = {}
  let o = 4 + largo
  for (const [nombre, n, c, ancho, signo, dif] of cab.i) {
    const a = new TIPOS[ancho][signo](n * c)
    for (let k = 0; k < c; k++) {
      let v = 0
      for (let i = 0; i < n; i++) {
        let z = bytes[o + i]
        if (ancho > 1) z |= bytes[o + n + i] << 8
        if (ancho > 2) z |= (bytes[o + 2 * n + i] << 16) | (bytes[o + 3 * n + i] << 24)
        const d = (z >>> 1) ^ -(z & 1)
        v = dif ? v + d : d
        a[i * c + k] = v
      }
      o += n * ancho
    }
    datos[nombre] = a
  }
  return { meta: cab.m, datos }
}

export async function leePaquete(url: string, signal?: AbortSignal): Promise<Paquete> {
  const r = await fetch(url, { signal })
  if (!r.ok || !r.body) throw new Error(`galeón: ${r.status}`)
  return abrePaquete(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())
}

/** Los índices vienen como distancia al vértice nuevo más alto. */
export function indices(cod: ArrayLike<number>): Uint32Array {
  const a = new Uint32Array(cod.length)
  let nuevo = 0
  for (let i = 0; i < a.length; i++) {
    a[i] = nuevo - cod[i]
    if (cod[i] === 0) nuevo++
  }
  return a
}
