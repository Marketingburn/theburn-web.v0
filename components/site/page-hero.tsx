import { Breadcrumbs } from "@/components/breadcrumbs"

/** Encabezado estándar de páginas internas del rediseño (Bitácora · título · bajada). */
export function PageHero({
  id,
  label,
  title,
  lead,
  crumb,
}: {
  id: string
  label: string
  title: React.ReactNode
  lead: string
  crumb: string
}) {
  return (
    <section aria-labelledby={id} className="chart-grid border-b border-chart-line pt-28 pb-16 md:pt-36 md:pb-24">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <Breadcrumbs className="mb-10" items={[{ name: "Inicio", href: "/" }, { name: crumb }]} />
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <p className="flex items-center gap-3 font-mono text-xs tracking-widest text-ink/80 uppercase">
              <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-burn" />
              Bitácora · {label}
            </p>
            <h1 id={id} className="mt-6 font-heading text-title font-extrabold uppercase">
              {title}
            </h1>
          </div>
          <p className="self-end text-lead text-ink/80">{lead}</p>
        </div>
      </div>
    </section>
  )
}
