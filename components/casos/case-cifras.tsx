"use client"

import { useEffect, useRef, useState } from "react"
import { animate, useInView } from "motion/react"
import type { CaseCifra } from "@/lib/casos"

function Counter({ value, start }: { value: number; start: boolean }) {
  // El valor final está en el HTML del servidor (SEO); en cliente parte de 0 hasta entrar en pantalla.
  const [n, setN] = useState(value)
  const ran = useRef(false)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (!start) {
      if (!ran.current) setN(0)
      return
    }
    if (ran.current) return
    ran.current = true
    const controls = animate(0, value, {
      duration: value > 20 ? 1.4 : 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setN(Math.round(v)),
    })
    return () => controls.stop()
  }, [start, value])

  return <span className="tabular-nums">{n}</span>
}

/** Grilla de cifras con contadores que suben una sola vez al entrar en pantalla. */
export function CaseCifras({ cifras }: { cifras: CaseCifra[] }) {
  const ref = useRef<HTMLOListElement>(null)
  const inView = useInView(ref, { once: true, margin: "0px 0px -80px 0px" })

  return (
    <ol
      ref={ref}
      className="mt-16 grid gap-px overflow-hidden rounded-lg border border-chart-line bg-chart-line sm:grid-cols-2 lg:grid-cols-4"
    >
      {cifras.map((c, i) => (
        <li
          key={c.detalle}
          data-visible={inView}
          className="reveal flex flex-col bg-cream p-6 md:p-8"
          style={{ ["--i" as string]: i }}
        >
          <span className="font-mono text-[11px] tracking-widest text-smoke uppercase">Cifra 0{i + 1}</span>
          <span className="mt-6 flex items-baseline gap-2 border-t border-ink pt-4 font-heading font-extrabold uppercase leading-none">
            <span className="text-6xl md:text-7xl">
              <Counter value={c.valor} start={inView} />
              {c.hasta !== undefined && <span className="tabular-nums">–{c.hasta}</span>}
            </span>
            <span className="text-2xl text-burn-text md:text-3xl">{c.unidad}</span>
          </span>
          <span className="mt-3 text-sm leading-snug text-ink/80">{c.detalle}</span>
        </li>
      ))}
    </ol>
  )
}
