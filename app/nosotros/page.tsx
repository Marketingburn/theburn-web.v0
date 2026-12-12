import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site/header"
import { Reveal } from "@/components/site/reveal"
import { PageHero } from "@/components/site/page-hero"
import { Footer } from "@/components/footer"
import { BreadcrumbSchema } from "@/components/breadcrumb-schema"
import { serviceGroups } from "@/lib/site-nav"

export const metadata: Metadata = {
  title: "Quiénes Somos: Equipo de IA, Marketing y Comercial | The Burn",
  description:
    "Somos un equipo de más de 20 personas con más de 10 años de experiencia en consultoría comercial, marketing e implementación de IA para empresas B2B en Chile.",
  alternates: { canonical: "/nosotros" },
}

const cifras = [
  ["+20", "personas en el equipo"],
  ["+10", "años de experiencia"],
  ["4", "áreas: IA, marketing, comercial y operaciones"],
]

const principios = [
  {
    titulo: "Sin humo. Sin jerga.",
    texto: "Hablamos en números de tu negocio: horas, márgenes, oportunidades y ventas. Si algo no vale la pena hacerlo, te lo decimos.",
  },
  {
    titulo: "Estrategia que se implementa",
    texto: "Un diagnóstico que termina en un PDF no cambia nada. Diseñamos, construimos y acompañamos hasta que el sistema funciona con tu equipo.",
  },
  {
    titulo: "Un solo equipo",
    texto: "IA, marketing y comercial trabajan juntos. No tienes que coordinar tres proveedores que se culpan entre sí.",
  },
  {
    titulo: "La decisión es tuya",
    texto: "La IA prepara, ordena y propone. Las decisiones importantes siempre quedan en manos de una persona de tu empresa.",
  },
]

export default function NosotrosPage() {
  return (
    <div data-tb className="bg-cream">
      <BreadcrumbSchema items={[{ name: "Inicio", path: "" }, { name: "Quiénes somos", path: "/nosotros" }]} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: "Quiénes somos | The Burn",
            url: "https://theburn.cl/nosotros",
            about: { "@type": "ProfessionalService", name: "The Burn", url: "https://theburn.cl" },
          }),
        }}
      />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
      >
        Saltar al contenido
      </a>
      <SiteHeader />

      <main id="contenido">
        <PageHero
          id="nosotros-title"
          label="Nosotros"
          crumb="Quiénes somos"
          title={
            <>
              Un equipo que <span className="text-burn">implementa.</span>
            </>
          }
          lead="Somos una consultora de implementación de IA, marketing y comercial para empresas B2B en Chile. Un equipo de más de 20 personas con más de 10 años de experiencia ayudando a empresas a crecer con datos, procesos y tecnología."
        />

        <section aria-label="The Burn en cifras" className="py-16 md:py-24">
          <dl className="mx-auto grid max-w-7xl gap-8 px-5 sm:grid-cols-3 md:px-8">
            {cifras.map(([n, l], i) => (
              <Reveal key={l} index={i} className="border-t border-ink pt-6">
                <dt className="sr-only">{l}</dt>
                <dd>
                  <span className="block font-heading text-7xl font-extrabold md:text-8xl">{n}</span>
                  <span className="mt-2 block font-mono text-xs tracking-widest text-smoke uppercase">{l}</span>
                </dd>
              </Reveal>
            ))}
          </dl>
        </section>

        <section aria-labelledby="que-hacemos-title" className="border-t border-chart-line bg-paper py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <Reveal className="max-w-3xl">
              <p className="font-mono text-xs tracking-widest text-smoke uppercase">Qué hacemos</p>
              <h2 id="que-hacemos-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                Consultoría y crecimiento, en un solo equipo.
              </h2>
              <p className="mt-6 text-lead text-ink/80">
                Nuestro equipo se encarga de la consultoría y de hacer crecer a nuestros clientes: entendemos el negocio,
                proponemos un camino con datos y lo implementamos junto a tu equipo.
              </p>
            </Reveal>
            <ul className="mt-14 grid gap-px overflow-hidden rounded-lg border border-chart-line bg-chart-line md:grid-cols-2">
              {serviceGroups.map((g, i) => (
                <Reveal key={g.id} as="li" index={i} className="bg-cream p-6 md:p-8">
                  <p className="font-mono text-xs tracking-widest text-burn-text uppercase">
                    {g.id} · {g.name}
                  </p>
                  <h3 className="mt-3 font-heading text-3xl font-extrabold uppercase">{g.title}</h3>
                  <p className="mt-3 text-ink/80">{g.body}</p>
                  <Link
                    href={g.services[0].href}
                    className="mt-5 inline-block font-mono text-xs tracking-wider uppercase underline decoration-burn underline-offset-4 hover:text-burn-text"
                  >
                    {g.services[0].label}
                  </Link>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="principios-title" className="py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <Reveal>
              <p className="font-mono text-xs tracking-widest text-smoke uppercase">Cómo trabajamos</p>
              <h2 id="principios-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                Cuatro reglas que no negociamos.
              </h2>
            </Reveal>
            <ol className="mt-14 border-t border-ink">
              {principios.map((p, i) => (
                <Reveal
                  key={p.titulo}
                  as="li"
                  index={i}
                  className="grid gap-4 border-b border-chart-line py-8 md:grid-cols-[5rem_1fr_1.4fr] md:gap-10"
                >
                  <span className="font-mono text-sm text-burn-text">0{i + 1}</span>
                  <h3 className="font-heading text-3xl font-extrabold uppercase">{p.titulo}</h3>
                  <p className="text-ink/80">{p.texto}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="cta-title" className="chart-grid-dark bg-ink py-20 text-cream md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <p className="font-mono text-xs tracking-widest text-cream/60 uppercase">Siguiente paso</p>
            <h2 id="cta-title" className="mt-5 max-w-3xl font-heading text-title font-extrabold uppercase">
              Conversemos sobre <span className="text-burn">tu empresa.</span>
            </h2>
            <p className="mt-6 max-w-xl text-lead text-cream/80">
              Partimos con un diagnóstico de 3 semanas para ver dónde conviene empezar: IA, marketing, ventas o una
              combinación.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/diagnostico"
                className="btn-press inline-flex h-13 items-center rounded-full bg-burn px-7 font-heading text-lg font-bold tracking-wide text-ink uppercase hover:bg-cream"
              >
                Ver el diagnóstico
              </Link>
              <Link
                href="/preguntas-frecuentes"
                className="btn-press inline-flex h-13 items-center rounded-full border border-cream/30 px-7 font-heading text-lg font-bold tracking-wide uppercase hover:border-cream"
              >
                Preguntas frecuentes
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
