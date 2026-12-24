import type { Costo, Ritmo } from "./ritmo"

type Datos = {
  grafica: string
  costo?: Costo
  ritmo?: Ritmo
  midiendo: boolean
  mostrado: boolean
  motivo: string
  quieto: boolean
  lienzo: HTMLCanvasElement
}

const n = (v?: number) => v?.toLocaleString("es-CL", { maximumFractionDigits: 1 }) ?? "–"

/**
 * Ficha de diagnóstico: aparece al abrir la página con `?galeon=medir` y muestra cómo anda el galeón en ese equipo.
 * Es solo para mirarla en la pantalla: no guarda ni envía nada.
 */
export function ponFicha(zona: HTMLElement, datos: () => Datos) {
  document.getElementById("ficha-galeon")?.remove()
  const hoja = document.createElement("pre")
  hoja.id = "ficha-galeon"
  hoja.className =
    "pointer-events-none fixed top-20 left-4 z-50 max-w-[calc(100%-2rem)] rounded-md bg-ink/85 px-4 py-3 font-mono text-[11px] leading-5 whitespace-pre-wrap text-cream"
  document.body.append(hoja)
  const pone = () => {
    if (!zona.isConnected) hoja.remove()
    if (!hoja.isConnected) return clearInterval(cada)
    const d = datos()
    const [nivel, medida] = [d.ritmo?.nivel, d.ritmo?.medida]
    hoja.textContent = [
      `Galeón: ${d.motivo ? `imagen fija, ${d.motivo}` : d.mostrado ? "en vivo" : d.ritmo ? "ensayando" : d.midiendo ? "midiendo" : "cargando"}`,
      `Gráfica: ${d.grafica || "–"}`,
      `Pantalla: ${innerWidth} × ${innerHeight}, ${n(devicePixelRatio)} ${devicePixelRatio === 1 ? "punto" : "puntos"} por píxel, ${medida?.pulso ? Math.round(1000 / medida.pulso) : "–"} Hz`,
      `Prueba: ${n(d.costo?.medio)} · ${n(d.costo?.entero)} · ${n(d.costo?.completo)} ms por cuadro`,
      `Calidad: ${nivel ? `${nivel.completo ? "completa" : "liviana"}, ${d.lienzo.width} × ${d.lienzo.height}` : "–"}`,
      `Ritmo: ${nivel && medida ? `${n(medida.fps)} cuadros por segundo en el nivel de ${nivel.fps}, ${n(medida.parejos * 100)} % parejos` : "–"}`,
      ...(d.quieto ? ["Este equipo pide reducir el movimiento: el barco queda quieto"] : []),
    ].join("\n")
  }
  const cada = setInterval(pone, 500)
}
