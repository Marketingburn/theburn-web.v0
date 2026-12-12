"use client"

import { useRef } from "react"
import { useInView } from "motion/react"
import type { CaseComparacion } from "@/lib/casos"

/**
 * Barras horizontales antes/después (minutos). Las barras crecen una vez al entrar en
 * pantalla; con "reducir movimiento" aparecen completas (ver .tb-bar en diseno.css).
 */
export function ComparisonChart({ data }: { data: CaseComparacion }) {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, margin: "0px 0px -100px 0px" })
  const pct = (m: number) => `${(m / data.escalaMax) * 100}%`
  const ticks = [0, 30, 60, 90, 120].filter((t) => t <= data.escalaMax)

  return (
    <figure
      ref={ref}
      data-visible={inView}
      className="mt-16 rounded-lg border border-chart-line bg-cream p-6 md:p-10"
      aria-labelledby="comparacion-title"
    >
      <figcaption>
        <p className="flex items-center gap-3 font-mono text-[11px] tracking-widest text-smoke uppercase">
          <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-burn" />
          Gráfico · minutos
        </p>
        <h2 id="comparacion-title" className="mt-4 font-heading text-3xl font-extrabold uppercase md:text-4xl">
          {data.titulo}
        </h2>
      </figcaption>

      <dl className="mt-10 grid gap-8">
        {/* Antes: rango */}
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <dt className="font-mono text-xs tracking-widest text-ink/80 uppercase">{data.antes.etiqueta}</dt>
            <dd className="font-heading text-2xl font-extrabold uppercase md:text-3xl">{data.antes.texto}</dd>
          </div>
          <div aria-hidden className="relative mt-3 h-10 overflow-hidden rounded-sm bg-paper md:h-12">
            <div
              className="tb-bar absolute inset-y-0 left-0 bg-ink"
              style={{ width: pct(data.antes.desde) }}
            />
            <div
              className="tb-bar tb-bar-late absolute inset-y-0 bg-[repeating-linear-gradient(135deg,var(--color-ink)_0_6px,transparent_6px_11px)] opacity-60"
              style={{ left: pct(data.antes.desde), width: pct(data.antes.hasta - data.antes.desde) }}
            />
          </div>
        </div>

        {/* Después */}
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <dt className="font-mono text-xs tracking-widest text-ink/80 uppercase">{data.despues.etiqueta}</dt>
            <dd className="font-heading text-2xl font-extrabold text-burn-text uppercase md:text-3xl">
              {data.despues.texto}
            </dd>
          </div>
          <div aria-hidden className="relative mt-3 h-10 overflow-hidden rounded-sm bg-paper md:h-12">
            <div className="tb-bar tb-bar-late2 absolute inset-y-0 left-0 bg-burn" style={{ width: pct(data.despues.valor) }} />
            {data.despues.hasta !== undefined && (
              <div
                className="tb-bar tb-bar-late2 absolute inset-y-0 bg-[repeating-linear-gradient(135deg,var(--color-burn)_0_6px,transparent_6px_11px)] opacity-70"
                style={{ left: pct(data.despues.valor), width: pct(data.despues.hasta - data.despues.valor) }}
              />
            )}
          </div>
        </div>
      </dl>

      {/* Eje */}
      <div aria-hidden className="relative mt-3 h-5 font-mono text-[10px] text-smoke">
        {ticks.map((t) => (
          <span
            key={t}
            className="absolute top-0 -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
            style={{ left: pct(t) }}
          >
            {t}
          </span>
        ))}
      </div>

      {data.nota && <p className="mt-6 max-w-3xl text-sm text-ink/70">{data.nota}</p>}
    </figure>
  )
}
