import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site/header"
import { Reveal } from "@/components/site/reveal"
import { Footer } from "@/components/footer"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { BreadcrumbSchema } from "@/components/breadcrumb-schema"
import { caseStudies } from "@/lib/casos"

export const metadata: Metadata = {
  title: "Casos de Éxito | The Burn",
  description:
    "Casos de éxito de The Burn con datos reales: procesos, automatización e IA aplicada en empresas de Chile. Dónde estaba la empresa, qué hicimos y qué cambió.",
  robots: "index, follow",
  alternates: {
    canonical: "/casos",
  },
}

export default function CasosPage() {
  return (
    <div data-tb className="bg-cream">
      <BreadcrumbSchema items={[{ name: "Inicio", path: "" }, { name: "Casos de éxito", path: "/casos" }]} />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
      >
        Saltar al contenido
      </a>
      <SiteHeader />

      <main id="contenido">
        <section aria-labelledby="casos-title" className="chart-grid border-b border-chart-line pt-28 pb-16 md:pt-36 md:pb-24">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <Breadcrumbs className="mb-10" items={[{ name: "Inicio", href: "/" }, { name: "Casos de éxito" }]} />
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <div>
                <p className="flex items-center gap-3 font-mono text-xs tracking-widest text-ink/80 uppercase">
                  <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-burn" />
                  Bitácora · Casos
                </p>
                <h1 id="casos-title" className="mt-6 font-heading text-title font-extrabold uppercase">
                  Casos de éxito
                </h1>
              </div>
              <p className="self-end text-lead text-ink/80">
                Cada caso parte igual: dónde estaba la empresa, qué hicimos y qué número se movió. Solo publicamos
                resultados confirmados por el cliente.
              </p>
            </div>
          </div>
        </section>

        <section aria-label="Lista de casos" className="py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            {caseStudies.length === 0 ? (
              <p className="max-w-2xl text-lead text-ink/80">
                Todavía no hay casos publicados. Mientras tanto, puedes revisar el{" "}
                <Link href="/blog" className="font-medium underline decoration-burn underline-offset-4 hover:text-burn-text">
                  blog
                </Link>{" "}
                o solicitar un{" "}
                <Link href="/diagnostico" className="font-medium underline decoration-burn underline-offset-4 hover:text-burn-text">
                  Diagnóstico Comercial
                </Link>
                .
              </p>
            ) : (
              <ol className="grid gap-px overflow-hidden rounded-lg border border-chart-line bg-chart-line lg:grid-cols-2">
                {caseStudies.map((caso, i) => (
                  <Reveal key={caso.slug} as="li" index={i} className="relative flex flex-col bg-cream p-6 md:p-10">
                    <span className="font-mono text-xs tracking-widest text-smoke uppercase">
                      Caso 0{i + 1} · {caso.cliente}
                    </span>
                    <h2 className="mt-6 font-heading text-3xl font-extrabold uppercase leading-tight text-balance md:text-4xl">
                      <Link
                        href={`/casos/${caso.slug}`}
                        className="transition-colors duration-150 after:absolute after:inset-0 hover:text-burn-text"
                      >
                        {caso.titulo ?? caso.cliente}
                      </Link>
                    </h2>
                    <dl className="mt-6 grid gap-5 text-sm">
                      <div>
                        <dt className="font-mono text-[11px] tracking-widest text-smoke uppercase">Punto de partida</dt>
                        <dd className="mt-1.5 text-ink/80">{caso.problema}</dd>
                      </div>
                      <div>
                        <dt className="font-mono text-[11px] tracking-widest text-smoke uppercase">Industria</dt>
                        <dd className="mt-1.5 text-ink/80">{caso.industria}</dd>
                      </div>
                    </dl>
                    {caso.kpis[0] && (
                      <div className="mt-auto pt-8">
                        <p className="border-t border-ink pt-4 font-mono text-xs leading-relaxed text-ink uppercase">
                          {caso.kpis[0]}
                        </p>
                      </div>
                    )}
                  </Reveal>
                ))}
              </ol>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
