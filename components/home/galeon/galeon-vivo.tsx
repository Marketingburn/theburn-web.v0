"use client"

import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import { getImageProps } from "next/image"
import type { Costo, Ritmo } from "./ritmo"
import type { Visor } from "./visor"

const GR = Math.PI / 180
const TELEFONO = "(max-width: 767px)"
/** Inclinación máxima al arrastrar hacia abajo con el mouse. */
const ALTURA = 16 * GR
/** Vaivén lento de la cámara: deja ver el volumen aunque nadie toque la pantalla. */
const DERIVA = 3 * GR
/** Qué tan rápido se frena el giro al soltar. */
const FRENO = 2.4
const ALT = "Galeón español del siglo XVII navegando entre la bruma al amanecer, con la cruz de Borgoña en la vela mayor"

/** Primer cuadro del modelo como imagen: es lo que se ve al entrar y lo que queda si el equipo no puede con el 3D. */
export function GaleonFijo() {
  const comun = { alt: ALT, sizes: "100vw", quality: 90, loading: "eager", fetchPriority: "high" } as const
  const { props: celular } = getImageProps({ ...comun, src: "/galeon/fija-celular.jpg", width: 1440, height: 2560 })
  const { props: escritorio } = getImageProps({ ...comun, src: "/galeon/fija-escritorio.jpg", width: 2880, height: 1620 })
  return (
    <picture>
      <source media={TELEFONO} srcSet={celular.srcSet} sizes="100vw" />
      <img
        {...escritorio}
        alt={ALT}
        draggable={false}
        className="absolute inset-0 size-full object-cover object-[74%_50%] max-md:object-center"
      />
    </picture>
  )
}

/**
 * Nombre de la tarjeta gráfica, o vacío si no se puede saber. Se pregunta en un hilo aparte porque, sin tarjeta, hay
 * navegadores que la simulan con el procesador, y solo prepararla congela la página un cuarto de segundo.
 */
function tarjeta() {
  const codigo = `const gl = new OffscreenCanvas(1, 1).getContext("webgl2", { failIfMajorPerformanceCaveat: true })
let nombre = gl ? gl.getParameter(gl.RENDERER) : ""
const dato = nombre === "WebKit WebGL" && gl.getExtension("WEBGL_debug_renderer_info")
postMessage(String(dato ? gl.getParameter(dato.UNMASKED_RENDERER_WEBGL) : nombre))`
  return new Promise<string>((listo) => {
    const url = URL.createObjectURL(new Blob([codigo], { type: "text/javascript" }))
    const hilo = new Worker(url)
    const cierra = (nombre: string) => {
      hilo.terminate()
      URL.revokeObjectURL(url)
      listo(nombre)
    }
    hilo.onmessage = (e) => cierra(e.data)
    hilo.onerror = () => cierra("")
  }).catch(() => "")
}

/** Si en esta visita el equipo ya mostró que no puede con el 3D. Sin permiso para guardarlo, se prueba de nuevo. */
function noPudo(anota = false) {
  try {
    if (anota) sessionStorage.setItem("galeon", "fijo")
    return sessionStorage.getItem("galeon") === "fijo"
  } catch {
    return false
  }
}

/**
 * Galeón en vivo. `marco` recibe el lienzo y `escena` es la zona donde se puede arrastrar para girarlo.
 * Parte después de cargar la página y se detiene cuando no se ve. Antes de mostrarse mide el equipo y ensaya: si no
 * sostiene un ritmo parejo, queda la imagen fija.
 */
export function useGaleon(escena: RefObject<HTMLElement | null>) {
  const marco = useRef<HTMLDivElement>(null)
  const empuja = useRef<() => void>(() => {})
  const [vivo, setVivo] = useState(false)
  const [usado, setUsado] = useState(false)
  const [vez, setVez] = useState(0)

  useEffect(() => {
    const zona = escena.current
    const caja = marco.current
    const red = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    const ahorra = red?.saveData || red?.effectiveType?.includes("2g")
    const conFicha = new URLSearchParams(location.search).get("galeon") === "medir"
    if (!zona || !caja || (!conFicha && (ahorra || noPudo()))) return

    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches
    const telefono = matchMedia(TELEFONO)
    const lienzo = document.createElement("canvas")
    lienzo.className = "absolute inset-0 size-full"
    const corta = new AbortController()
    const { signal } = corta

    let visor: Visor | undefined
    let costo: Costo | undefined
    let ritmo: Ritmo | undefined
    let [grafica, motivo, escala] = ["", "", 1]
    let [pide, antes, reloj, adios] = [0, 0, 0, 0]
    let [az, el, impulso] = [0, 0, 0]
    let [mira, sigue] = [0, 0]
    let [visible, cambio, mostrado] = [true, true, false]
    let dedo: { id: number; x: number; y: number; t: number; toma: boolean } | undefined

    const corte = () => (telefono.matches ? "celular" : "escritorio")
    const pinta = () => {
      cambio = false
      visor?.dibuja(reloj, az + sigue + DERIVA * Math.sin(reloj * 0.35), el, corte(), ritmo?.nivel.completo)
    }
    const ajusta = (nueva = escala) => {
      escala = nueva
      const [w, h] = [caja.clientWidth, caja.clientHeight]
      const tope = Math.sqrt((telefono.matches ? 1.6e6 : 3.4e6) / Math.max(w * h, 1))
      const px = Math.min(devicePixelRatio || 1, 2, tope) * escala
      const [a, b] = [Math.max(Math.round(w * px), 1), Math.max(Math.round(h * px), 1)]
      if (lienzo.width === a && lienzo.height === b) return
      lienzo.width = a
      lienzo.height = b
      pinta() // cambiar el tamaño borra el lienzo: se repinta altiro para que no parpadee
    }

    const cuadro = (ahora: number) => {
      pide = requestAnimationFrame(cuadro)
      const ms = ahora - antes
      if (!ritmo?.toca(ms)) return
      antes = ahora
      const paso = Math.min(ms / 1000, 0.05)
      if (!quieto || !mostrado) {
        const aviso = ritmo.cuadro(ms)
        if (aviso === "muestra") estrena()
        if (aviso === "baja") ajusta(ritmo.nivel.escala)
        if (aviso === "rinde") return rinde()
        reloj += paso
        sigue += (mira - sigue) * (1 - Math.exp(-3 * paso))
      } else if (!cambio) return
      if (!dedo?.toma && impulso) {
        az += impulso * paso
        impulso = Math.abs(impulso) < 0.002 ? 0 : impulso * Math.exp(-FRENO * paso)
      }
      pinta()
    }
    const anda = () => {
      cancelAnimationFrame(pide)
      if (!visor || !visible) return
      antes = performance.now()
      pide = requestAnimationFrame(cuadro)
    }
    const apaga = (por = "") => {
      if (signal.aborted) return
      motivo = por
      cancelAnimationFrame(pide)
      clearTimeout(adios)
      corta.abort()
      zona.style.cursor = zona.style.userSelect = ""
      visor?.destruye()
      visor = undefined
      lienzo.remove()
      setVivo(false)
    }
    // el equipo no alcanza: si ya se veía, sigue andando mientras se desvanece sobre la imagen fija
    const rinde = () => {
      const por = "este equipo no sostiene un ritmo parejo"
      noPudo(true)
      if (!mostrado) return apaga(por)
      setVivo(false)
      adios = window.setTimeout(apaga, 700, por)
    }

    // ---- giro
    const baja = (e: PointerEvent) => {
      if (!e.isPrimary || e.button || (e.target as Element).closest("a, button, h1, p")) return
      dedo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, toma: false }
      impulso = 0
      zona.style.userSelect = "none"
    }
    const mueve = (e: PointerEvent) => {
      const raton = e.pointerType === "mouse"
      if (!dedo) {
        if (raton && !quieto) mira = (e.clientX / innerWidth - 0.5) * -5 * GR
        return
      }
      if (e.pointerId !== dedo.id) return
      if (raton && !(e.buttons & 1)) return suelta(e)
      const [dx, dy] = [e.clientX - dedo.x, e.clientY - dedo.y]
      if (!dedo.toma) {
        // con el dedo solo cuenta si va de lado: hacia arriba o abajo, la página se desplaza
        if (raton ? Math.hypot(dx, dy) < 4 : Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return
        dedo.toma = true
        zona.setPointerCapture(e.pointerId)
        zona.style.cursor = "grabbing"
      }
      const giro = dx * (raton ? 0.24 : 0.42) * GR
      az += giro
      if (raton) el = Math.min(Math.max(el + dy * 0.07 * GR, 0), ALTURA)
      const dt = Math.max((e.timeStamp - dedo.t) / 1000, 0.004)
      impulso += (Math.min(Math.max(giro / dt, -5), 5) - impulso) * 0.35
      Object.assign(dedo, { x: e.clientX, y: e.clientY, t: e.timeStamp })
      cambio = true
    }
    const suelta = (e: PointerEvent) => {
      if (!dedo || e.pointerId !== dedo.id) return
      if (quieto || !dedo.toma || e.timeStamp - dedo.t > 80) impulso = 0
      if (dedo.toma) setUsado(true)
      dedo = undefined
      zona.style.cursor = "grab"
      zona.style.userSelect = ""
    }
    empuja.current = () => {
      if (quieto) az += 60 * GR
      else impulso = 60 * GR * FRENO
      cambio = true
    }

    // recién aquí se ve: parte en la misma pose de la imagen fija y desde ahora se puede girar
    const estrena = () => {
      mostrado = true
      reloj = 0
      zona.addEventListener("pointerdown", baja, { signal })
      zona.addEventListener("pointermove", mueve, { signal })
      zona.addEventListener("pointerup", suelta, { signal })
      zona.addEventListener("pointercancel", suelta, { signal })
      zona.style.cursor = "grab"
      setVivo(true)
    }

    const arranca = async () => {
      try {
        if (conFicha) {
          const { ponFicha } = await import("./ficha")
          ponFicha(zona, () => ({ grafica, costo, ritmo, mostrado, motivo, quieto, lienzo, midiendo: !!visor }))
        }
        if (ahorra) return apaga("ahorro de datos o conexión 2G")
        // sin tarjeta gráfica, el 3D lo dibujaría el procesador y frenaría toda la página: queda la imagen fija
        grafica = await tarjeta()
        if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(grafica)) return apaga("sin tarjeta gráfica")
        const gl = lienzo.getContext("webgl2", { antialias: true, alpha: false, failIfMajorPerformanceCaveat: true })
        if (!gl) return apaga("sin WebGL 2")
        const { creaVisor, mideCosto, midePulso, llevaRitmo, AZ0 } = await import("./visor")
        if (signal.aborted) return
        az = AZ0
        const nuevo = await creaVisor(gl, "/galeon", signal)
        if (signal.aborted) return nuevo.destruye()
        visor = nuevo

        lienzo.addEventListener(
          "webglcontextlost",
          () => {
            apaga("el navegador le quitó la gráfica")
            setVez((v) => (v < 2 ? v + 1 : v))
          },
          { signal },
        )

        // primero se mide, con el lienzo fuera de la página
        costo = await mideCosto(
          gl,
          {
            tamano: ajusta,
            dibuja: (seg, completo) => nuevo.dibuja(seg, az, 0, corte(), completo),
            completa: () => nuevo.completa(telefono.matches ? 3 : 5),
          },
          signal,
        )
        const pulso = await midePulso()
        if (signal.aborted) return
        ritmo = llevaRitmo(costo, pulso)
        if (!ritmo) return rinde()

        // después se ensaya en su lugar, todavía transparente: el ritmo depende también del resto de la página
        ajusta(ritmo.nivel.escala)
        pinta()
        caja.append(lienzo)
        const ve = new IntersectionObserver(([v]) => {
          visible = v.isIntersecting
          anda()
        })
        const medida = new ResizeObserver(() => {
          ajusta()
          ritmo?.olvida()
        })
        ve.observe(caja)
        medida.observe(caja)
        signal.addEventListener("abort", () => {
          ve.disconnect()
          medida.disconnect()
        })
      } catch (e) {
        // sin red o sin memoria: queda la imagen fija
        apaga(String(e))
      }
    }

    // la página primero: el modelo se baja cuando ya terminó de cargar y el navegador está libre
    let espera = 0
    const libre = () => {
      if ("requestIdleCallback" in window) espera = window.requestIdleCallback(arranca, { timeout: 2500 })
      else espera = globalThis.setTimeout(arranca, 400) as unknown as number
    }
    if (document.readyState === "complete") libre()
    else window.addEventListener("load", libre, { once: true, signal })

    return () => {
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(espera)
      else globalThis.clearTimeout(espera)
      apaga()
    }
  }, [escena, vez])

  const gira = useCallback(() => empuja.current(), [])

  return { marco, vivo, usado, gira }
}
