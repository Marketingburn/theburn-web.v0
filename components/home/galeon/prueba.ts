import { respira, type GL } from "./gl"
import { CUPO, type Costo } from "./ritmo"

type Mandos = {
  /** Cambia la resolución: 1 es la normal. */
  tamano: (escala: number) => void
  dibuja: (seg: number, completo: boolean) => void
  /** Prepara la calidad completa. */
  completa: () => Promise<void>
}

/** Cada cuántos milisegundos se refresca la pantalla. Se mira con la tarjeta gráfica desocupada, porque si no la atrasa. */
export const midePulso = () =>
  new Promise<number>((listo) => {
    const pasos: number[] = []
    let antes = 0
    const mira = (ahora: number) => {
      if (antes) pasos.push(ahora - antes)
      antes = ahora
      if (pasos.length < 13) return requestAnimationFrame(mira)
      // vale el del medio: con la página ocupada, uno llega tarde y el que sigue, demasiado pronto
      listo(pasos.sort((a, b) => a - b)[6])
    }
    requestAnimationFrame(mira)
  })

/**
 * Mide lo que demora este equipo en dibujar el galeón antes de mostrarlo, para decidir la calidad con datos y no a la
 * vista de quien entra a la página. Toma cerca de medio segundo; si el equipo no puede, se detiene a los pocos cuadros.
 */
export async function mideCosto(gl: GL, { tamano, dibuja, completa }: Mandos, signal: AbortSignal): Promise<Costo> {
  let [seg, oculta] = [0, false]
  document.addEventListener("visibilitychange", () => (oculta = true), { signal })

  /** Dibuja `n` cuadros y espera, sin congelar la página, a que la tarjeta gráfica los termine. Devuelve ms por cuadro. */
  const lote = async (n: number, completo: boolean) => {
    const parte = performance.now()
    for (let i = 0; i < n; i++) dibuja((seg += 1 / 30), completo)
    const fin = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) as WebGLSync
    gl.flush()
    do {
      await respira(1)
      signal.throwIfAborted()
      if (performance.now() - parte > 5000 && !oculta) throw new Error("galeón: la tarjeta gráfica no responde")
    } while (gl.getSyncParameter(fin, gl.SYNC_STATUS) !== gl.SIGNALED)
    gl.deleteSync(fin)
    return (performance.now() - parte) / n
  }

  const demora = async (escala: number, completo = false): Promise<number> => {
    while (document.hidden) {
      await respira(200)
      signal.throwIfAborted()
    }
    oculta = false
    tamano(escala)
    await lote(2, completo) // los primeros cuadros cargan programas y texturas: no cuentan
    let [mejor, n] = [Infinity, 1]
    const hasta = performance.now() + 140
    // vale la mejor de varias muestras: las otras pueden incluir algo que hacía la página
    for (let k = 0; k < 4 || performance.now() < hasta; k++) {
      mejor = Math.min(mejor, await lote(n, completo))
      n = Math.min(Math.max(Math.round(20 / mejor), 1), 12) // de a varios, para que el reloj alcance a distinguir
    }
    return oculta ? demora(escala, completo) : mejor // con la pestaña oculta los tiempos no sirven
  }

  let medio = await demora(0.5)
  // la gráfica de un teléfono parte a media marcha: si faltó poco, se mide de nuevo, ya despierta
  if (medio > CUPO[30] && medio < CUPO[30] * 2) medio = await demora(0.5)
  if (medio > CUPO[30]) return { medio, entero: medio }
  const entero = await demora(1)
  if (entero > CUPO[60] * 0.75) return { medio: Math.min(medio, await demora(0.5)), entero }
  await completa()
  return { medio, entero, completo: await demora(1, true) }
}
