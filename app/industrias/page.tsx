import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site/header"
import { Reveal } from "@/components/site/reveal"
import { PageHero } from "@/components/site/page-hero"
import { Footer } from "@/components/footer"
import { BreadcrumbSchema } from "@/components/breadcrumb-schema"
import { industries } from "@/lib/industry-landings"

export const metadata: Metadata = {
  title: "Industrias: IA, Marketing y Comercial por Sector | The Burn",
  description:
    "Implementación de IA, marketing y consultoría comercial para empresas industriales, minería, packaging, retail, ecommerce y estudios contables en Chile.",
  alternates: { canonical: "/industrias" },
}

export default function IndustriasPage() {
  return (
    <div data-tb className="bg-cream">
      <BreadcrumbSchema items={[{ name: "Inicio", path: "" }, { name: "Industrias", path: "/industrias" }]} />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
      >
        Saltar al contenido
      </a>
      <SiteHeader />

      <main id="contenido">
        <PageHero
          id="industrias-title"
          label="Industrias"
          crumb="Industrias"
          title={
            <>
              Mismo método. <span className="text-burn">Tu industria.</span>
            </>
          }
          lead="Cada sector tiene sus propias tareas repetitivas, su forma de vender y sus datos. Aplicamos IA, marketing y proceso comercial sobre la realidad de tu industria."
        />

        <section aria-label="Industrias" className="py-16 md:py-24">
          <ol className="mx-auto grid max-w-7xl gap-px overflow-hidden border-y border-chart-line bg-chart-line md:mx-8 md:rounded-lg md:border xl:mx-auto md:grid-cols-2 lg:grid-cols-3">
            {industries.map((ind, i) => (
              <Reveal key={ind.slug} as="li" index={i} className="relative flex flex-col bg-cream p-6 md:p-8">
                <span className="font-mono text-xs tracking-widest text-smoke uppercase">Industria 0{i + 1}</span>
                <h2 className="mt-5 font-heading text-3xl font-extrabold uppercase leading-tight">
                  <Link
                    href={`/industrias/${ind.slug}`}
                    className="transition-colors duration-150 after:absolute after:inset-0 hover:text-burn-text"
                  >
                    {ind.name}
                  </Link>
                </h2>
                <p className="mt-3 text-ink/80">{ind.summary}</p>
                <span aria-hidden className="mt-auto pt-6 font-mono text-xs tracking-wider text-burn-text uppercase">
                  Ver la página →
                </span>
              </Reveal>
            ))}
          </ol>
          <p className="mx-auto mt-10 max-w-7xl px-5 text-ink/80 md:px-8">
            ¿Tu industria no aparece? El método es el mismo:{" "}
            <Link href="/diagnostico" className="font-medium underline decoration-burn underline-offset-4 hover:text-burn-text">
              partimos con un diagnóstico de 3 semanas
            </Link>
            .
          </p>
        </section>
      </main>
      <Footer />
    </div>
  )
}
