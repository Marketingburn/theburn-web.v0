import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import { SiteHeader } from "@/components/site/header"
import { Reveal } from "@/components/site/reveal"
import { Scramble } from "@/components/site/scramble"
import { ReadingProgress } from "@/components/casos/reading-progress"
import { CaseCifras } from "@/components/casos/case-cifras"
import { ComparisonChart } from "@/components/casos/comparison-chart"
import { FlowDiagram } from "@/components/casos/flow-diagram"
import { Footer } from "@/components/footer"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { caseStudies, getCaseStudyBySlug } from "@/lib/casos"

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }))
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  )
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const caso = getCaseStudyBySlug(slug)
  if (!caso) {
    return { title: "Caso no encontrado" }
  }
  const title = caso.seoTitle ?? `Caso de éxito: ${caso.cliente} | The Burn`
  const description = caso.metaDescription ?? caso.resultado
  const heading = caso.titulo ?? caso.cliente
  return {
    title,
    description,
    robots: "index, follow",
    alternates: { canonical: `/casos/${caso.slug}` },
    openGraph: {
      type: "article",
      url: `/casos/${caso.slug}`,
      title: heading,
      description,
      publishedTime: caso.dateISO,
      modifiedTime: caso.dateModifiedISO || caso.dateISO,
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: heading }],
    },
  }
}

export default async function CaseStudyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const caso = getCaseStudyBySlug(slug)

  if (!caso) {
    notFound()
  }

  const canonicalUrl = `https://theburn.cl/casos/${caso.slug}`
  const heading = caso.titulo ?? caso.cliente
  const description = caso.metaDescription ?? caso.resultado
  const h = caso.encabezados ?? {}
  const faqs = caso.faqs ?? []

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: heading,
        description,
        datePublished: caso.dateISO,
        dateModified: caso.dateModifiedISO || caso.dateISO,
        author: { "@type": "Organization", name: "The Burn", url: "https://theburn.cl" },
        publisher: { "@type": "Organization", name: "The Burn", url: "https://theburn.cl" },
        mainEntityOfPage: canonicalUrl,
        url: canonicalUrl,
        inLanguage: "es-CL",
        ...(caso.tecnologia.length > 0 ? { keywords: caso.tecnologia.join(", ") } : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: "https://theburn.cl" },
          { "@type": "ListItem", position: 2, name: "Casos de éxito", item: "https://theburn.cl/casos" },
          { "@type": "ListItem", position: 3, name: caso.cliente, item: canonicalUrl },
        ],
      },
      ...(faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.pregunta,
                acceptedAnswer: { "@type": "Answer", text: f.respuesta },
              })),
            },
          ]
        : []),
    ],
  }

  const sections: { label: string; title: string; body: string; flujo?: boolean }[] = [
    { label: "El problema", title: h.contexto ?? "Contexto", body: caso.contexto },
    { label: "Diagnóstico", title: h.diagnostico ?? "Diagnóstico", body: caso.diagnostico },
    { label: "La regla", title: h.estrategia ?? "Estrategia", body: caso.estrategia },
    { label: caso.flujo ? "El sistema" : "Qué hicimos", title: h.implementacion ?? "Implementación", body: caso.implementacion, flujo: true },
    { label: "Resultado", title: h.resultado ?? "Resultado", body: caso.resultado },
    { label: "Aprendizajes", title: h.aprendizajes ?? "Aprendizajes", body: caso.aprendizajes },
  ].filter((s) => s.body.trim() !== "")

  return (
    <div data-tb className="bg-cream">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
      >
        Saltar al contenido
      </a>
      <ReadingProgress />
      <SiteHeader />

      <main id="contenido">
        {/* Portada del caso */}
        <section aria-labelledby="caso-title" className="chart-grid border-b border-chart-line pt-28 pb-16 md:pt-36 md:pb-24">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <Breadcrumbs
              className="mb-10"
              items={[{ name: "Inicio", href: "/" }, { name: "Casos de éxito", href: "/casos" }, { name: caso.cliente }]}
            />
            <p className="flex items-center gap-3 font-mono text-xs tracking-widest text-ink/80 uppercase">
              <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-burn" />
              Caso · {caso.cliente}
            </p>
            <h1 id="caso-title" className="mt-6 max-w-5xl font-heading text-title font-extrabold uppercase text-balance">
              {heading}
            </h1>
            {caso.marcador && (
              <p className="mt-6 inline-flex items-center gap-3 rounded-full border border-ink px-4 py-2 font-mono text-[11px] tracking-wide uppercase sm:text-xs sm:tracking-widest">
                <span aria-hidden className="inline-block motion-safe:animate-pulse size-2 shrink-0 rounded-full bg-burn" />
                <Scramble text={caso.marcador.toUpperCase()} delay={350} duration={1100} />
              </p>
            )}
            <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <p className="max-w-2xl text-lead text-ink/80">{caso.problema}</p>
              <dl className="grid gap-4 self-end border-t border-ink pt-5 font-mono text-xs tracking-widest uppercase">
                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
                  <dt className="text-smoke">Industria</dt>
                  <dd className="text-right">{caso.industria}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
                  <dt className="text-smoke">Publicado</dt>
                  <dd>
                    <time dateTime={caso.dateISO}>{formatDate(caso.dateISO)}</time>
                  </dd>
                </div>
                {caso.dateModifiedISO && caso.dateModifiedISO !== caso.dateISO && (
                  <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
                    <dt className="text-smoke">Actualizado</dt>
                    <dd>
                      <time dateTime={caso.dateModifiedISO}>{formatDate(caso.dateModifiedISO)}</time>
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </section>

        {/* Resumen y cifras */}
        <section aria-label="Resumen del caso" className="py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            {caso.resumen && (
              <Reveal className="grid gap-6 md:grid-cols-[5rem_1fr] md:gap-10">
                <p className="font-mono text-sm text-burn-text">00</p>
                <div>
                  <p className="font-mono text-xs tracking-widest text-smoke uppercase">Resumen</p>
                  <p className="mt-4 max-w-4xl font-heading text-3xl font-bold leading-tight md:text-4xl">{caso.resumen}</p>
                </div>
              </Reveal>
            )}
            {caso.comparacion && (
              <Reveal>
                <ComparisonChart data={caso.comparacion} />
              </Reveal>
            )}
            {caso.cifras && caso.cifras.length > 0 ? (
              <CaseCifras cifras={caso.cifras} />
            ) : caso.kpis.length > 0 && (
              <ol
                className={`mt-16 grid gap-px overflow-hidden rounded-lg border border-chart-line bg-chart-line ${
                  caso.kpis.length === 1 ? "" : caso.kpis.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4"
                }`}
              >
                {caso.kpis.map((kpi, i) => (
                  <Reveal key={kpi} as="li" index={i} className="flex flex-col bg-cream p-6 md:p-8">
                    <span className="font-mono text-[11px] tracking-widest text-smoke uppercase">
                      {caso.kpis.length === 1 ? "Resultado" : `Cifra 0${i + 1}`}
                    </span>
                    <span
                      className={`mt-6 border-t border-ink pt-4 font-heading font-extrabold leading-tight uppercase ${
                        caso.kpis.length === 1 ? "text-3xl md:text-5xl" : "text-2xl"
                      }`}
                    >
                      {kpi}
                    </span>
                  </Reveal>
                ))}
              </ol>
            )}
          </div>
        </section>

        {/* Secciones del caso */}
        <section aria-label="El caso paso a paso" className="border-t border-chart-line bg-paper py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="border-t border-ink">
              {sections.map(({ label, title, body, flujo }, i) => (
                <Reveal
                  key={label}
                  as="article"
                  className="grid gap-4 border-b border-chart-line py-10 md:grid-cols-[5rem_1fr_1.2fr] md:gap-10 md:py-14"
                >
                  <p className="font-mono text-sm text-burn-text">0{i + 1}</p>
                  <div>
                    <p className="font-mono text-xs tracking-widest text-smoke uppercase">{label}</p>
                    <h2 className="mt-3 font-heading text-3xl font-extrabold uppercase text-balance md:text-4xl">{title}</h2>
                  </div>
                  <p className="text-ink/80 md:pt-7">{body}</p>
                  {flujo && caso.flujo && caso.flujo.length > 0 && (
                    <div className="mt-4 md:col-span-2 md:col-start-2 md:mt-6">
                      <p className="mb-6 font-mono text-[11px] tracking-widest text-smoke uppercase">Diagrama · el flujo</p>
                      <FlowDiagram pasos={caso.flujo} />
                    </div>
                  )}
                </Reveal>
              ))}
            </div>

            {caso.tecnologia.length > 0 && (
              <div className="mt-14 grid gap-4 md:grid-cols-[5rem_1fr] md:gap-10">
                <span aria-hidden />
                <div>
                  <h2 className="font-mono text-xs tracking-widest text-smoke uppercase">Tecnología</h2>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {caso.tecnologia.map((t) => (
                      <li key={t} className="rounded-full border border-chart-line bg-cream px-3.5 py-1.5 text-sm">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Preguntas frecuentes */}
        {faqs.length > 0 && (
          <section aria-labelledby="faq-title" className="py-20 md:py-28">
            <div className="mx-auto grid max-w-7xl gap-10 px-5 md:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
              <Reveal>
                <p className="font-mono text-xs tracking-widest text-smoke uppercase">Bitácora · Dudas</p>
                <h2 id="faq-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Preguntas frecuentes
                </h2>
              </Reveal>
              <div className="border-t border-ink">
                {faqs.map((f, i) => (
                  <Reveal key={f.pregunta} index={i} className="border-b border-chart-line py-7">
                    <h3 className="font-heading text-2xl font-bold uppercase leading-tight">{f.pregunta}</h3>
                    <p className="mt-3 text-ink/80">{f.respuesta}</p>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Servicios */}
        {caso.serviciosUtilizados.length > 0 && (
          <section aria-labelledby="servicios-title" className="border-t border-chart-line pb-20 pt-16 md:pb-28">
            <div className="mx-auto grid max-w-7xl gap-6 px-5 md:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
              <h2 id="servicios-title" className="font-mono text-xs tracking-widest text-smoke uppercase">
                Servicios utilizados
              </h2>
              <ul className="border-t border-ink">
                {caso.serviciosUtilizados.map((s) => (
                  <li key={s.href} className="border-b border-chart-line">
                    <Link
                      href={s.href}
                      className="flex min-h-14 items-center py-3 font-heading text-2xl font-bold uppercase underline decoration-transparent underline-offset-4 transition-colors duration-150 hover:text-burn-text hover:decoration-burn"
                    >
                      {s.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* Cierre */}
        <section aria-labelledby="cta-title" className="chart-grid-dark bg-ink py-20 text-cream md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <p className="font-mono text-xs tracking-widest text-cream/60 uppercase">Siguiente paso</p>
            <h2 id="cta-title" className="mt-5 max-w-3xl font-heading text-title font-extrabold uppercase">
              ¿Quieres un resultado <span className="text-burn">similar?</span>
            </h2>
            <p className="mt-6 max-w-xl text-lead text-cream/80">
              Partimos con un diagnóstico de 3 semanas para ver dónde se va el tiempo y qué conviene resolver primero.
            </p>
            <Link
              href="/diagnostico"
              className="btn-press mt-8 inline-flex h-13 items-center rounded-full bg-burn px-7 font-heading text-lg font-bold tracking-wide text-ink uppercase hover:bg-cream"
            >
              Solicitar diagnóstico
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
