/** Lo mínimo de WebGL2 que necesita el galeón. */

export type GL = WebGL2RenderingContext
export type Programa = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }

/** Devuelve el turno al navegador, para que la página siga respondiendo entre un paso pesado y otro. */
export const respira = (ms = 0) => new Promise<void>((ok) => setTimeout(ok, ms))

/**
 * Pide todos los programas de una vez y espera sin bloquear: el navegador los compila en paralelo.
 * Los atributos toman su lugar del `layout` y los uniformes quedan en `u`.
 */
export async function programas<K extends string>(
  gl: GL,
  fuentes: Record<K, readonly [vert: string, frag: string]>,
  texturas: Record<string, number>,
  signal?: AbortSignal,
): Promise<Record<K, Programa>> {
  const pedidos = (Object.keys(fuentes) as K[]).map((k) => {
    const p = gl.createProgram() as WebGLProgram
    const partes = fuentes[k].map((fuente, i) => {
      const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER) as WebGLShader
      gl.shaderSource(s, `#version 300 es\n${fuente}`)
      gl.compileShader(s)
      gl.attachShader(p, s)
      return s
    })
    gl.linkProgram(p)
    return { k, p, partes }
  })
  const ext = gl.getExtension("KHR_parallel_shader_compile")
  while (ext && !pedidos.every(({ p }) => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))) {
    await respira(12)
    signal?.throwIfAborted()
  }

  const listos = {} as Record<K, Programa>
  for (const { k, p, partes } of pedidos) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error(`galeón: ${k} ${partes.map((s) => gl.getShaderInfoLog(s)).join("\n")} ${gl.getProgramInfoLog(p)}`)
    }
    partes.forEach((s) => gl.deleteShader(s))
    const u: Programa["u"] = {}
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number
    for (let i = 0; i < n; i++) {
      const nombre = (gl.getActiveUniform(p, i) as WebGLActiveInfo).name.replace("[0]", "")
      u[nombre] = gl.getUniformLocation(p, nombre)
    }
    const bloque = gl.getUniformBlockIndex(p, "Escena")
    if (bloque !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, bloque, 0)
    gl.useProgram(p)
    for (const t in texturas) if (u[t]) gl.uniform1i(u[t], texturas[t])
    listos[k] = { p, u }
  }
  return listos
}

type Atributo = { lugar: number; n: number; tipo: number; norma?: boolean; paso: number; o?: number; cada?: number }

export function buffer(gl: GL, datos: AllowSharedBufferSource | number, uso?: number): WebGLBuffer {
  const b = gl.createBuffer() as WebGLBuffer
  gl.bindBuffer(gl.ARRAY_BUFFER, b)
  if (typeof datos === "number") gl.bufferData(gl.ARRAY_BUFFER, datos, uso ?? gl.DYNAMIC_DRAW)
  else gl.bufferData(gl.ARRAY_BUFFER, datos, uso ?? gl.STATIC_DRAW)
  return b
}

export function malla(gl: GL, partes: [WebGLBuffer, Atributo[]][], ind?: AllowSharedBufferSource): WebGLVertexArrayObject {
  const v = gl.createVertexArray() as WebGLVertexArrayObject
  gl.bindVertexArray(v)
  for (const [b, atributos] of partes) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    for (const a of atributos) {
      gl.enableVertexAttribArray(a.lugar)
      gl.vertexAttribPointer(a.lugar, a.n, a.tipo, a.norma ?? false, a.paso, a.o ?? 0)
      if (a.cada) gl.vertexAttribDivisor(a.lugar, a.cada)
    }
  }
  if (ind) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ind, gl.STATIC_DRAW)
  }
  gl.bindVertexArray(null)
  return v
}

type Ajustes = { repiteS?: boolean; repiteT?: boolean; min?: number; mag?: number; aniso?: number }

/** Crea la textura en su unidad definitiva: cada sombreador la busca siempre en el mismo lugar. */
export function textura(gl: GL, unidad: number, a: Ajustes = {}, destino: number = gl.TEXTURE_2D): WebGLTexture {
  const t = gl.createTexture() as WebGLTexture
  gl.activeTexture(gl.TEXTURE0 + unidad)
  gl.bindTexture(destino, t)
  gl.texParameteri(destino, gl.TEXTURE_WRAP_S, a.repiteS ? gl.REPEAT : gl.CLAMP_TO_EDGE)
  gl.texParameteri(destino, gl.TEXTURE_WRAP_T, a.repiteT ? gl.REPEAT : gl.CLAMP_TO_EDGE)
  gl.texParameteri(destino, gl.TEXTURE_MIN_FILTER, a.min ?? gl.LINEAR)
  gl.texParameteri(destino, gl.TEXTURE_MAG_FILTER, a.mag ?? gl.LINEAR)
  if (a.aniso) nitidez(gl, unidad, a.aniso, destino)
  return t
}

/** Lecturas de más para que una textura vista casi de lado no se emborrone: a más lecturas, más trabajo. */
export function nitidez(gl: GL, unidad: number, lecturas: number, destino: number = gl.TEXTURE_2D) {
  const ext = gl.getExtension("EXT_texture_filter_anisotropic")
  if (!ext) return
  gl.activeTexture(gl.TEXTURE0 + unidad)
  gl.texParameterf(destino, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(lecturas, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
}

export function lienzo(gl: GL, t: WebGLTexture, capa?: number): WebGLFramebuffer {
  const f = gl.createFramebuffer() as WebGLFramebuffer
  gl.bindFramebuffer(gl.FRAMEBUFFER, f)
  if (capa === undefined) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0)
  else gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, capa)
  return f
}

/** Matrices 4×4 por columnas. */
export type Mat = Float32Array

/** Giro en X, luego Y y luego Z (como en Blender), más una subida en Z. */
export function balanceo(rx: number, ry: number, rz: number, z: number): Mat {
  const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)]
  return new Float32Array([
    c * e, c * f, -d, 0,
    b * d * e - a * f, b * d * f + a * e, b * c, 0,
    a * d * e + b * f, a * d * f - b * e, a * c, 0,
    0, 0, z, 1,
  ])
}
