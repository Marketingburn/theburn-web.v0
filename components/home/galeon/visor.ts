import { camara, type Corte } from "./camara"
import { balanceo, buffer, lienzo, malla, nitidez, programas, respira, textura, type GL, type Mat, type Programa } from "./gl"
import { indices, leePaquete, type Paquete } from "./paquete"
import * as S from "./sombras"
import { telas } from "./tela"

export { AZ0 } from "./camara"
export { mideCosto, midePulso } from "./prueba"
export { llevaRitmo } from "./ritmo"

const TAU = Math.PI * 2
const GR = Math.PI / 180

/** Cada textura vive siempre en la misma unidad. */
const T = { tRuido: 0, tBruma: 1, tCielo: 2, tEntorno: 3, tCasco: 4, tTela: 5, tGrosor: 6, tLuz: 7, tOlas: 8, tEstela: 9, tReflejo: 10, tCasco1: 11 }

/** Imagen del barco que se refleja en el agua: metros de ancho, base y alto; píxeles. */
const REF = { ancho: 66, base: -1, alto: 48, w: 512, h: 128 }
const JIRONES = [[1.2, 0.42, 5.0], [3.0, 0.42, 4.6], [5.4, 0.36, 4.0], [8.6, 0.28, 3.4]]
const OLA = 128
/** Nitidez de las olas a lo lejos en cada calidad. */
const NITIDAS = { completa: 16, liviana: 2 }

type Pieza = { v: WebGLVertexArrayObject; n: number }

/** Ruido suave que se repite, para la bruma y la espuma: ondas en direcciones al azar, así no se nota ninguna grilla. */
function ruido3(): Uint8Array {
  const n = 32
  let semilla = 7
  const azar = () => (semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0) / 4294967296
  const suma = new Float32Array(n ** 3)
  for (let onda = 0; onda < 56; onda++) {
    const [r, alto, g, fase] = [2 + 4.6 * azar() ** 1.4, 2 * azar() - 1, TAU * azar(), TAU * azar()]
    const plano = r * Math.sqrt(1 - alto * alto)
    const k = [plano * Math.cos(g), plano * Math.sin(g), r * alto].map((v) => (Math.round(v) * TAU) / n)
    const fuerza = 1 / Math.hypot(...k)
    const [cx, sx] = [Math.cos, Math.sin].map((f) => Float32Array.from({ length: n }, (_, x) => f(k[0] * x)))
    for (let z = 0, i = 0; z < n; z++)
      for (let y = 0; y < n; y++) {
        const a = k[1] * y + k[2] * z + fase
        const [c, s] = [fuerza * Math.cos(a), fuerza * Math.sin(a)]
        for (let x = 0; x < n; x++) suma[i++] += c * cx[x] - s * sx[x]
      }
  }
  const desvio = Math.sqrt(suma.reduce((s, v) => s + v * v, 0) / suma.length) // el promedio de las ondas es cero
  return Uint8Array.from(suma, (v) => Math.min(Math.max(127.5 + (v / desvio) * 0.12 * 255, 0), 255))
}

function armaBarco(gl: GL, { datos: d }: Paquete): { solidos: Pieza[]; hoja: Pieza } {
  const junta = (pos: ArrayLike<number>, nor: ArrayLike<number>, cod: ArrayLike<number>, extra: (v: DataView, o: number, i: number) => void) => {
    const n = pos.length / 3
    const v = new DataView(new ArrayBuffer(n * 16))
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) v.setInt16(i * 16 + k * 2, pos[i * 3 + k], true)
      v.setInt8(i * 16 + 8, nor[i * 2])
      v.setInt8(i * 16 + 9, nor[i * 2 + 1])
      extra(v, i * 16, i)
    }
    return { b: buffer(gl, v), ind: indices(cod) }
  }
  const base = [
    { lugar: 0, n: 3, tipo: gl.SHORT, paso: 16 },
    { lugar: 1, n: 2, tipo: gl.BYTE, norma: true, paso: 16, o: 8 },
  ]
  const v = junta(d.vp, d.vn, d.vi, (q, o, i) => {
    q.setUint8(o + 6, d.vk[i])
    for (let k = 0; k < 3; k++) q.setUint8(o + 12 + k, d.vc[i * 3 + k])
  })
  const t = junta(d.tp, d.tn, d.ti, (q, o, i) => {
    q.setUint16(o + 12, d.tu[i * 2], true)
    q.setUint16(o + 14, d.tu[i * 2 + 1], true)
  })
  const color = { lugar: 2, n: 3, tipo: gl.UNSIGNED_BYTE, norma: true, paso: 16, o: 12 }
  const clase = { lugar: 3, n: 1, tipo: gl.UNSIGNED_BYTE, paso: 16, o: 6 }
  const hoja = { lugar: 2, n: 2, tipo: gl.UNSIGNED_SHORT, norma: true, paso: 16, o: 12 }
  return {
    solidos: [{ v: malla(gl, [[v.b, [...base, color, clase]]], v.ind), n: v.ind.length }],
    hoja: { v: malla(gl, [[t.b, [...base, hoja]]], t.ind), n: t.ind.length },
  }
}

async function imagen(url: string, signal?: AbortSignal): Promise<Blob> {
  const r = await fetch(url, { signal })
  if (!r.ok) throw new Error(`galeón: ${r.status}`)
  return r.blob()
}

const CRUDA: ImageBitmapOptions = { premultiplyAlpha: "none", colorSpaceConversion: "none" }

export type Visor = {
  /** Prepara el agua completa, que cuesta casi el doble: cada punto promedia `tomas` direcciones. Antes, todo sale en liviano. */
  completa: (tomas: number) => Promise<void>
  dibuja: (seg: number, az: number, el: number, corte: Corte, completo?: boolean) => void
  destruye: () => void
}

/** Deja listo el galeón en calidad liviana: el mismo barco, con un agua más simple. */
export async function creaVisor(gl: GL, base: string, signal?: AbortSignal): Promise<Visor> {
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("galeón: sin texturas de media precisión")
  if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) throw new Error("galeón: texturas muy chicas")
  const turno = async () => {
    await respira()
    signal?.throwIfAborted()
  }

  // los programas se compilan mientras baja el modelo
  const compilando = programas(
    gl,
    {
      fondo: [S.PANTALLA, S.FONDO],
      liso: [S.PANTALLA, S.LISO],
      entorno: [S.PANTALLA, S.HAZ_ENTORNO],
      barco: [S.BARCO_V, S.BARCO_F],
      tela: [S.TELA_V, S.TELA_F],
      cabo: [S.CABO_V, S.CABO_F],
      jiron: [S.JIRON_V, S.JIRON_F],
      olas: [S.PANTALLA, S.OLAS],
      estela: [S.PANTALLA, S.ESTELA],
      mar: [S.MAR_V, `#define TOMAS 1\n${S.MAR_F}`],
    },
    T,
    signal,
  )
  compilando.catch(() => {}) // si falla la descarga primero, este error ya no importa

  const [paq, casco, hojas, cielo] = await Promise.all([
    leePaquete(`${base}/galeon.bin`, signal),
    imagen(`${base}/casco.webp`, signal),
    imagen(`${base}/telas.webp`, signal),
    imagen(`${base}/cielo.webp`, signal),
  ])
  const { meta: m, datos: d } = paq
  const [tw, th, th2] = m.telas
  const lado = m.ladoL * 8
  const mapas = await Promise.all([
    createImageBitmap(casco, CRUDA),
    createImageBitmap(hojas, 0, 0, tw, th, CRUDA),
    createImageBitmap(hojas, 0, th, tw / 2, th2, CRUDA),
    createImageBitmap(hojas, tw / 2, th, lado, lado / 2, CRUDA),
    createImageBitmap(cielo, CRUDA),
  ])
  signal?.throwIfAborted()

  // ---- texturas
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  const MIP = { min: gl.LINEAR_MIPMAP_LINEAR }
  const srgb = (unidad: number, k: number, ajustes: Parameters<typeof textura>[2], mip: boolean) => {
    const t = textura(gl, unidad, ajustes)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, mapas[k])
    if (mip) gl.generateMipmap(gl.TEXTURE_2D)
    return t
  }
  srgb(T.tCasco, 0, { ...MIP, aniso: 8 }, true)
  await turno()
  srgb(T.tTela, 1, { ...MIP, aniso: 8 }, true)
  srgb(T.tLuz, 3, {}, false)
  const crudo = srgb(T.tCielo, 4, {}, false)
  const [anchoC, altoC] = [mapas[4].width, mapas[4].height]
  textura(gl, T.tGrosor, MIP)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, mapas[2])
  gl.generateMipmap(gl.TEXTURE_2D)
  mapas.forEach((b) => b.close())
  await turno()

  textura(gl, T.tRuido, { repiteS: true, repiteT: true }, gl.TEXTURE_3D)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT)
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 32, 0, gl.RED, gl.UNSIGNED_BYTE, ruido3())
  textura(gl, T.tBruma, { repiteS: true })
  const franja = new Float32Array((d.bruma.length / 3) * 4).map((_, i) => (i % 4 === 3 ? 1 : d.bruma[Math.floor(i / 4) * 3 + (i % 4)] / 16000))
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, franja.length / 4, 1, 0, gl.RGBA, gl.FLOAT, franja)
  textura(gl, T.tCasco1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, d.casco.length, 1, 0, gl.RED, gl.FLOAT, Float32Array.from(d.casco, (v) => v / 1000))

  const tOlas = textura(gl, T.tOlas, { ...MIP, repiteS: true, repiteT: true, aniso: NITIDAS.liviana }, gl.TEXTURE_2D_ARRAY)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 8, gl.RGBA16F, OLA, OLA, m.mar.length)
  const fOlas = m.mar.map((_, i) => lienzo(gl, tOlas, i))
  const tEstela = textura(gl, T.tEstela, { ...MIP, aniso: NITIDAS.liviana })
  gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA16F, 256, 256)
  const fEstela = lienzo(gl, tEstela)
  const tEntorno = textura(gl, T.tEntorno, { ...MIP, repiteS: true })
  gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA16F, 512, 256)
  const fEntorno = lienzo(gl, tEntorno)
  const tReflejo = textura(gl, T.tReflejo, MIP)
  gl.texStorage2D(gl.TEXTURE_2D, 8, gl.RGBA16F, REF.w, REF.h)
  const fReflejo = lienzo(gl, tReflejo)
  const hondo = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, hondo)
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, REF.w, REF.h)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, hondo)
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("galeón: lienzo incompleto")

  await turno()
  const P = await compilando
  const vacia = gl.createVertexArray()

  // ---- mallas
  const barco = armaBarco(gl, paq)
  await turno()
  const paño = telas(paq)
  const bVivo = buffer(gl, paño.vivo.byteLength)
  const vTela: Pieza = {
    v: malla(gl, [
      [bVivo, [{ lugar: 0, n: 3, tipo: gl.FLOAT, paso: 24 }, { lugar: 1, n: 3, tipo: gl.FLOAT, paso: 24, o: 12 }]],
      [buffer(gl, paño.fijo), [{ lugar: 2, n: 4, tipo: gl.FLOAT, paso: 32 }, { lugar: 3, n: 4, tipo: gl.FLOAT, paso: 32, o: 16 }]],
    ], paño.indices),
    n: paño.indices.length,
  }
  const bRelinga = buffer(gl, paño.relingas.byteLength)
  const vRelinga = malla(gl, [[bRelinga, [{ lugar: 0, n: 3, tipo: gl.FLOAT, paso: 24, cada: 1 }, { lugar: 1, n: 3, tipo: gl.FLOAT, paso: 24, o: 12, cada: 1 }]]])
  const nCabos = d.cabo.length / 6
  const bCabo = buffer(gl, d.cabo)
  const bRadio = buffer(gl, d.cabor)
  const cabos = (desde: number) =>
    malla(gl, [
      [bCabo, [{ lugar: 0, n: 3, tipo: gl.SHORT, paso: 12, o: desde * 12, cada: 1 }, { lugar: 1, n: 3, tipo: gl.SHORT, paso: 12, o: desde * 12 + 6, cada: 1 }]],
      [bRadio, [{ lugar: 2, n: 3, tipo: gl.UNSIGNED_BYTE, paso: 3, o: desde * 3, cada: 1 }]],
    ])
  const vRectos = cabos(0)
  const vComba = cabos(m.cabosRectos)
  // la superficie del mar: con más puntos la imagen casi no cambia y en el celular se nota el costo
  const superficie = (nr: number, na: number) => {
    const red = new Uint16Array((nr - 1) * (na - 1) * 6)
    for (let i = 0, k = 0; i < nr - 1; i++)
      for (let j = 0; j < na - 1; j++) {
        const a = i * na + j
        red.set([a, a + 1, a + na + 1, a, a + na + 1, a + na], k)
        k += 6
      }
    return { v: malla(gl, [], red), n: red.length, nr, na }
  }
  const liviano = { p: P.mar, ...superficie(40, 32) }
  let entero: typeof liviano | undefined

  // ---- escena compartida
  const datos = new Float32Array(140)
  const bEscena = gl.createBuffer()
  gl.bindBuffer(gl.UNIFORM_BUFFER, bEscena)
  gl.bufferData(gl.UNIFORM_BUFFER, datos.byteLength, gl.DYNAMIC_DRAW)
  gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, bEscena)
  const Y = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274]
  datos.set(m.sol, 48)
  datos.set(m.solE, 52)
  datos.set(m.vuelta, 64)
  for (let i = 0; i < 9; i++) {
    datos.set(m.shC[i].map((v) => v * Y[i]), 68 + i * 4)
    datos.set(m.shS[i].map((v) => v * Y[i]), 104 + i * 4)
  }

  // ---- olas: cada una con su velocidad real en agua profunda, vista desde un barco que avanza
  const olas = m.mar.map((b, j) => {
    const q = new Float32Array(m.olas * 4)
    const w = new Float32Array(m.olas)
    const fase = new Float32Array(m.olas)
    for (let i = 0; i < m.olas; i++) {
      const o = (j * m.olas + i) * 4
      const [ix, iy] = [d.olas[o], d.olas[o + 1]]
      const k = (Math.hypot(ix, iy) * TAU) / b.L
      q[i * 4] = ix
      q[i * 4 + 1] = iy
      q[i * 4 + 2] = (d.olas[o + 2] / 4095) * b.a
      fase[i] = (d.olas[o + 3] / 4096) * TAU
      w[i] = Math.sqrt(9.81 * k * (1 + (k / 370) ** 2)) - ((ix * TAU) / b.L) * m.vel
    }
    return { q, w, fase, L: b.L }
  })
  const fuerza = [1, 1, 1, 0.9, 0.35]
  const bandas = m.mar.flatMap((b, i) => [b.L, b.lam / TAU, b.s, fuerza[i]])

  const usa = (p: Programa) => {
    gl.useProgram(p.p)
    return p.u
  }
  const pantalla = () => {
    gl.bindVertexArray(vacia)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  // ---- lo que se dibuja una sola vez
  gl.bufferSubData(gl.UNIFORM_BUFFER, 0, datos)
  gl.disable(gl.DEPTH_TEST)
  gl.disable(gl.DITHER)
  // el cielo se alisa por franjas, para no ocupar la gráfica de una vez, y reemplaza al que llegó
  const tCielo = textura(gl, 12, { repiteS: true })
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGB10_A2, anchoC, altoC)
  const fCielo = lienzo(gl, tCielo)
  gl.viewport(0, 0, anchoC, altoC)
  gl.enable(gl.SCISSOR_TEST)
  usa(P.liso)
  for (let i = 0; i < 4; i++) {
    gl.scissor((i * anchoC) / 4, 0, anchoC / 4, altoC)
    pantalla()
    await turno()
  }
  gl.disable(gl.SCISSOR_TEST)
  gl.deleteFramebuffer(fCielo)
  gl.deleteTexture(crudo)
  gl.activeTexture(gl.TEXTURE0 + T.tCielo)
  gl.bindTexture(gl.TEXTURE_2D, tCielo)
  gl.bindFramebuffer(gl.FRAMEBUFFER, fEntorno)
  gl.viewport(0, 0, 512, 256)
  usa(P.entorno)
  pantalla()
  gl.activeTexture(gl.TEXTURE0 + T.tEntorno)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.bindFramebuffer(gl.FRAMEBUFFER, fEstela)
  gl.viewport(0, 0, 256, 256)
  gl.uniform1f(usa(P.estela).uK0, 9.81 / m.vel ** 2)
  pantalla()
  gl.activeTexture(gl.TEXTURE0 + T.tEstela)
  gl.generateMipmap(gl.TEXTURE_2D)

  const macizo = (reflejo: boolean, copia: Mat | null) => {
    let u = usa(P.barco)
    gl.uniform1i(u.uReflejo, reflejo ? 1 : 0)
    if (copia) gl.uniformMatrix4fv(u.uCopia, false, copia)
    for (const q of barco.solidos) {
      gl.uniform4f(u.uEscala, m.paso, m.topeV, 0, 1)
      gl.bindVertexArray(q.v)
      gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_INT, 0)
    }
    gl.uniform4f(u.uEscala, m.paso, m.topeT, 1, m.atlas[2] / m.atlas[1])
    gl.vertexAttrib1f(3, 0)
    gl.bindVertexArray(barco.hoja.v)
    gl.drawElements(gl.TRIANGLES, barco.hoja.n, gl.UNSIGNED_INT, 0)
    u = usa(P.tela)
    gl.uniform1i(u.uReflejo, reflejo ? 1 : 0)
    gl.uniform1f(u.uTope, m.topeL)
    if (copia) gl.uniformMatrix4fv(u.uCopia, false, copia)
    gl.bindVertexArray(vTela.v)
    gl.drawElements(gl.TRIANGLES, vTela.n, gl.UNSIGNED_SHORT, 0)
  }

  const completa: Visor["completa"] = async (tomas) => {
    const { mar } = await programas(gl, { mar: [S.MAR_V, `#define TOMAS ${tomas}\n${S.MAR_F}`] }, T, signal)
    entero = { p: mar, ...(tomas < 4 ? superficie(130, 90) : superficie(190, 110)) }
  }

  let [antes, par, vistas] = [false, true, -1]
  const dibuja: Visor["dibuja"] = (seg, az, el, corte, completo = false) => {
    const mar = (completo && entero) || liviano
    if (completo !== antes) {
      antes = completo
      const lecturas = completo ? NITIDAS.completa : NITIDAS.liviana
      nitidez(gl, T.tOlas, lecturas, gl.TEXTURE_2D_ARRAY)
      nitidez(gl, T.tEstela, lecturas)
    }
    const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    const c = camara(corte, az, el, seg, w, h)
    const s = (k: number, f: number) => Math.sin((TAU * k * seg) / 10 + f)
    const giro = balanceo(
      (-1.1 + 1.25 * s(1, 0.4) + 0.45 * s(2, 2)) * GR,
      (0.55 * s(2, 0.3) + 0.22 * s(3, 1)) * GR,
      0.25 * s(1, 2.4) * GR,
      0.17 * s(2, 1.4) + 0.07 * s(3, 0.2),
    )
    datos.set(c.vp, 0)
    datos.set(giro, 16)
    datos.set(c.ojo, 32)
    datos.set(c.der, 36)
    datos.set(c.arr, 40)
    datos.set(c.fre, 44)
    datos.set(c.vista, 56)
    datos.set(c.aclara, 60)
    gl.bindBuffer(gl.UNIFORM_BUFFER, bEscena)
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, datos)

    paño.mueve((seg / 10) % 1)
    gl.bindBuffer(gl.ARRAY_BUFFER, bVivo)
    gl.bufferData(gl.ARRAY_BUFFER, paño.vivo, gl.DYNAMIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, bRelinga)
    gl.bufferData(gl.ARRAY_BUFFER, paño.relingas, gl.DYNAMIC_DRAW)

    // el liviano no rehace todo en cada cuadro: el reflejo va cuadro por medio, y las olas, unas 30 veces por segundo
    par = !par
    gl.disable(gl.BLEND)
    if (completo || par || Math.abs(seg - vistas) > 0.025) {
      vistas = seg
      gl.disable(gl.DEPTH_TEST)
      gl.viewport(0, 0, OLA, OLA)
      const u = usa(P.olas)
      olas.forEach((b, j) => {
        for (let i = 0; i < m.olas; i++) b.q[i * 4 + 3] = (b.fase[i] - b.w[i] * seg) % TAU
        gl.bindFramebuffer(gl.FRAMEBUFFER, fOlas[j])
        gl.uniform4fv(u.uOla, b.q)
        gl.uniform1f(u.uLado, b.L)
        pantalla()
      })
      gl.activeTexture(gl.TEXTURE0 + T.tOlas)
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    }

    // el barco visto de frente a la cámara, para reflejarlo
    const [ax, ay] = c.barco
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0, 0, 0, 0)
    if (completo || !par) {
      const copia = new Float32Array([
        (2 * ay) / REF.ancho, 0, ax / 100, 0,
        (-2 * ax) / REF.ancho, 0, ay / 100, 0,
        0, 2 / REF.alto, 0, 0,
        0, (-2 * REF.base) / REF.alto - 1, 0, 1,
      ])
      gl.bindFramebuffer(gl.FRAMEBUFFER, fReflejo)
      gl.viewport(0, 0, REF.w, REF.h)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      macizo(true, copia)
      gl.activeTexture(gl.TEXTURE0 + T.tReflejo)
      gl.generateMipmap(gl.TEXTURE_2D)
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, w, h)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    macizo(false, null)

    let u = usa(mar.p)
    // plano vertical del barco: su eje, o algo girado cuando se mira casi de punta
    const punta = Math.atan2(-ay, ax * Math.sign(ax || 1))
    const abre = Math.max(40 * GR - Math.abs(punta), 0) * (punta < 0 ? -1 : 1)
    gl.uniform4f(u.uPlano, Math.cos(abre), Math.sin(abre) * Math.sign(ax || 1), ax, ay)
    gl.uniform4f(u.uMarco, REF.ancho, REF.base, REF.alto, (m.vel * seg) % 1200)
    gl.uniform2f(u.uEslora, m.eslora[0], m.eslora[1])
    gl.uniform4fv(u.uBanda, bandas)
    gl.uniform4fv(u.uAbanico, c.mar)
    gl.uniform2f(u.uMalla, mar.nr, mar.na)
    gl.bindVertexArray(mar.v)
    gl.drawElements(gl.TRIANGLES, mar.n, gl.UNSIGNED_SHORT, 0)

    gl.depthFunc(gl.LEQUAL)
    usa(P.fondo)
    pantalla()
    gl.depthFunc(gl.LESS)

    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
    gl.depthMask(false)
    u = usa(P.cabo)
    gl.uniform2f(u.uTramos, 1, m.paso)
    gl.bindVertexArray(vRectos)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m.cabosRectos)
    gl.uniform2f(u.uTramos, 8, m.paso)
    gl.bindVertexArray(vComba)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, nCabos - m.cabosRectos)
    gl.uniform2f(u.uTramos, 1, 1)
    gl.vertexAttrib3f(2, 45, 0, 1)
    gl.bindVertexArray(vRelinga)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, paño.segmentos)

    u = usa(P.jiron)
    gl.bindVertexArray(vacia)
    JIRONES.forEach(([lejos, alfa, techo], i) => {
      gl.uniform4f(u.uJiron, lejos, alfa, techo, (i + 1) * 13.7)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 146)
    })
    gl.depthMask(true)
  }

  return { completa, dibuja, destruye: () => gl.getExtension("WEBGL_lose_context")?.loseContext() }
}
