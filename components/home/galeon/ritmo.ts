/**
 * Con qué calidad y a qué ritmo dibuja cada equipo el galeón. Son solo cuentas, sin pantalla, para poder probarlas con
 * los tiempos de un teléfono que no está a mano.
 *
 * Manda el ritmo parejo: 60 cuadros por segundo o justo la mitad. Algo entremedio se ve a tirones, aunque en promedio
 * sean más cuadros. Por eso se baja la calidad antes que perder cuadros, y se deja la imagen fija antes que ir a tirones.
 */
export type Nivel = { completo: boolean; escala: number; fps: 60 | 30 }

/** Lo que demora un cuadro (ms): liviano a media resolución, liviano entero y, si valía la pena probarlo, completo. */
export type Costo = { medio: number; entero: number; completo?: number }

export type Ritmo = NonNullable<ReturnType<typeof llevaRitmo>>

/** De más a menos trabajo por segundo para la tarjeta gráfica. */
const NIVELES: Nivel[] = [
  { completo: true, escala: 1, fps: 60 },
  { completo: false, escala: 1, fps: 60 },
  { completo: false, escala: 0.85, fps: 60 },
  { completo: false, escala: 0.7, fps: 60 },
  { completo: false, escala: 1, fps: 30 },
  { completo: false, escala: 0.85, fps: 30 },
  { completo: false, escala: 0.7, fps: 30 },
  { completo: false, escala: 0.6, fps: 30 },
  { completo: false, escala: 0.5, fps: 30 },
]
const ULTIMO = NIVELES.length - 1
/** Cuánto espera el ensayo (ms) a que la página termine de cargar lo suyo. */
const PACIENCIA = 10000

/** Cuánto puede demorar un cuadro (ms): deja aire para el resto de la página y para cuando el equipo se calienta. */
export const CUPO = { 60: 12, 30: 25 }
/** Tope de la espera entre cuadros (ms): sirve aunque la pantalla cambie de velocidad en el camino. */
const ESPERA = { 60: 12.5, 30: 29 }

/** Una parte del costo es fija (el barco, las olas) y la otra depende de cuántos puntos tiene la imagen. */
const cuesta = (c: Costo, n: Nivel) =>
  n.completo ? (c.completo ?? Infinity) : c.entero - (Math.max(c.entero - c.medio, 0) * (1 - n.escala ** 2)) / 0.75

/**
 * Lleva el ritmo de un equipo; nada si no alcanza ni para lo más liviano. Parte en el nivel que prometió la prueba y lo
 * ensaya sin mostrarlo: avisa `muestra` recién cuando el ritmo sale parejo. Después sigue mirando y solo baja: con `baja`
 * cambió el nivel y con `rinde` hay que volver a la imagen fija. `pulso` es cada cuántos ms se refresca la pantalla.
 */
export function llevaRitmo(costo: Costo, pulso = 1000 / 60) {
  // una medida absurda (pestaña en segundo plano, página atascada) no puede mandar
  pulso = Math.min(Math.max(pulso, 4), 34)
  /**
   * Lo que le toca a cada cuadro (ms). Solo se puede mostrar cuando la pantalla se refresca, así que son refrescos
   * enteros: a ritmo completo, los que sumen 12 ms o más; a la mitad, los que queden más cerca de 30 por segundo.
   */
  const turno = (fps: 60 | 30) => (fps === 60 ? Math.ceil(12.2 / pulso) : Math.round(33.3 / pulso - 0.1)) * pulso
  /** El mejor nivel que el equipo sostiene, buscando desde `desde` hacia abajo; -1 si ninguno. `aire` achica el cupo. */
  const elige = (desde = 0, aire = 1) =>
    NIVELES.findIndex(
      (n, j) => j >= desde && cuesta(costo, n) <= CUPO[n.fps] * Math.min((turno(n.fps) * n.fps) / 1000, 1) * aire,
    )

  let i = elige()
  if (i < 0) return
  let [vivo, malas, salta, ensayo, refrescos] = [false, 0, 150, 0, 0]
  let tramo: number[] = []
  const limpia = () => ([tramo, refrescos] = [[], 0])
  const plan = {
    nivel: NIVELES[i],
    /** Último tramo medido, para la ficha de diagnóstico. */
    medida: { fps: 0, parejos: 0, pulso: 0 },
    /** Se llama en cada refresco: dice si ya toca dibujar, según los milisegundos desde el último cuadro. */
    toca(ms: number) {
      refrescos++
      const { fps } = plan.nivel
      return ms >= Math.min(ESPERA[fps], turno(fps) - pulso / 4)
    },
    /** Lo que venga recién después de un cambio de tamaño demora por sí solo y no dice nada del equipo. */
    olvida() {
      salta = 150
      limpia()
    },
    /** Se llama con cada cuadro dibujado y los milisegundos desde el anterior. */
    cuadro(ms: number): "muestra" | "baja" | "rinde" | undefined {
      if (!vivo) ensayo += ms
      // una pausa larga no es culpa del galeón: la pestaña estuvo oculta o, en el ensayo, la página hacía otra cosa
      if (ms > 900 || (!vivo && ensayo < PACIENCIA && ms > 2500 / plan.nivel.fps)) return void limpia()
      if (salta > 0) {
        salta -= ms
        return void limpia()
      }
      tramo.push(ms)
      const total = tramo.reduce((a, b) => a + b, 0)
      if (total < (vivo ? 1000 : 500)) return
      const { fps } = plan.nivel
      const media = total / tramo.length
      const tipico = tramo.sort((a, b) => a - b)[tramo.length >> 1]
      const parejos = tramo.filter((v) => Math.abs(v - tipico) < 5).length / tramo.length
      // la pantalla puede cambiar de velocidad en el camino: hay teléfonos que la aceleran al tocarla. Más lenta que 60 por
      // segundo no se cree: lo más probable es que la tarjeta gráfica no dé abasto
      const refresco = total / refrescos
      if (refresco < Math.max(pulso, 17)) pulso = refresco
      plan.medida = { fps: 1000 / media, parejos, pulso }
      limpia()
      // parejos entre ellos no basta: Safari atrasa todos los cuadros por igual y en la pantalla se ven a tirones
      if (parejos >= 0.93 && media < Math.max(turno(fps), 1000 / fps) * 1.08) {
        malas = 0
        if (vivo) return
        vivo = true
        return "muestra"
      }
      // un tramo malo le pasa a cualquiera; varios seguidos ya no son casualidad
      if (++malas < (i === ULTIMO ? 4 : 2)) return
      malas = 0
      if (i === ULTIMO) return "rinde"
      // demoró más que en la prueba: se corrige la cuenta antes de elegir de nuevo. A la vista, de a poco, por si es pasajero
      const f = Math.min(Math.max(media / cuesta(costo, plan.nivel), 1), vivo ? 1.5 : 3)
      costo = { medio: costo.medio * f, entero: costo.entero * f }
      // a la vista baja con más holgura: cada cambio se nota, y un equipo que se calienta se sigue frenando
      const sigue = elige(i + 1, vivo ? 0.75 : 1)
      i = sigue < 0 ? ULTIMO : sigue
      plan.nivel = NIVELES[i]
      plan.olvida()
      return "baja"
    },
  }
  return plan
}
