"use client"

import { useRef, useState } from "react"
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react"
import { cn } from "@/lib/utils"

type Paso = { titulo: string; detalle: string; destacado?: boolean }

/**
 * Flujo vertical que se dibuja con el scroll: la línea avanza y cada parada se enciende
 * al pasar. Con "reducir movimiento" se muestra completo.
 */
export function FlowDiagram({ pasos }: { pasos: Paso[] }) {
  const ref = useRef<HTMLOListElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 60%"] })
  const progress = useTransform(scrollYProgress, (v) => (reduce ? 1 : Math.min(1, Math.max(0, v))))
  const [lit, setLit] = useState(0)

  useMotionValueEvent(progress, "change", (v) => {
    const n = v >= 0.999 ? pasos.length : Math.floor(v * (pasos.length - 1) + 0.15) + 1
    setLit(Math.min(pasos.length, Math.max(0, n)))
  })

  const on = (i: number) => reduce || i < lit

  return (
    <ol ref={ref} aria-label="Cómo funciona el sistema, paso a paso" className="relative mt-2 grid gap-8 md:gap-10">
      {/* Riel y línea de avance */}
      <span aria-hidden className="absolute top-3 bottom-3 left-[15px] w-px bg-chart-line" />
      <motion.span
        aria-hidden
        className="absolute top-3 bottom-3 left-[15px] w-[2px] -translate-x-[0.5px] origin-top bg-burn"
        style={{ scaleY: progress }}
      />
      {pasos.map((p, i) => (
        <li key={p.titulo} className="relative grid grid-cols-[32px_1fr] gap-4">
          <span
            aria-hidden
            className={cn(
              "relative z-10 mt-0.5 grid size-8 place-items-center rounded-full border font-mono text-[11px] transition-colors duration-300",
              on(i)
                ? p.destacado
                  ? "border-burn bg-burn text-ink"
                  : "border-ink bg-ink text-cream"
                : "border-chart-line bg-paper text-smoke",
            )}
          >
            0{i + 1}
          </span>
          <div
            className={cn(
              "transition-[opacity,transform] duration-500",
              on(i) ? "translate-y-0 opacity-100" : "translate-y-1 opacity-45",
            )}
          >
            <p
              className={cn(
                "font-heading text-xl font-extrabold uppercase leading-tight md:text-2xl",
                p.destacado && "text-burn-text",
              )}
            >
              {p.titulo}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/80 md:text-base">{p.detalle}</p>
            {p.destacado && (
              <p className="mt-3 inline-block rounded-full border border-burn px-3 py-1 font-mono text-[10px] tracking-widest text-burn-text uppercase">
                Decide una persona
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
