import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site/header"
import { Footer } from "@/components/footer"
import { Reveal } from "@/components/site/reveal"
import { Hero } from "@/components/home/hero"
import { RouteMethod } from "@/components/home/route-method"
import { BurnSection } from "@/components/home/burn-section"
import { ContactFormHome } from "@/components/home/contact-form-home"
import { COUNTRIES, serviceGroups } from "@/lib/site-nav"
import { industries } from "@/lib/industry-landings"
import { blogPosts } from "@/lib/blog-posts"

export const metadata: Metadata = {
  title: "Consultora de IA, Marketing y Comercial B2B en Chile | The Burn",
  description:
    "Implementamos IA a medida y conectamos marketing, ventas y datos para empresas B2B en Chile. Diagnóstico de 3 semanas con un roadmap claro.",
  alternates: {
    canonical: "https://theburn.cl",
  },
}

const phrases = [
  "Sin humo. Sin jerga.",
  "Lo que no se mide, no mejora.",
  "Estrategia sin ejecución es solo un PDF.",
  "Decide con datos.",
  "Una consultora que también ejecuta.",
  "IA a medida, no de catálogo.",
  "Menos bla, más marketing.",
]

// Cifras propias de The Burn. Sin nombres de cargos ni logos de clientes.
const firmFacts: [string, string][] = [
  ["+20", "personas en el equipo"],
  ["6", "países donde operamos"],
  ["4", "capacidades: IA, marketing, comercial y operaciones"],
  ["3", "semanas de diagnóstico"],
]

// FAQ de la home: el texto visible y el FAQPage usan la misma fuente.
const homeFaqs: { q: string; a: string }[] = [
  {
    q: "¿Qué es The Burn?",
    a: "The Burn es una consultora B2B de inteligencia artificial, marketing y comercial con sede en Santiago de Chile. Somos un equipo de más de 20 personas que diagnostica, implementa y mide: el mismo equipo que hace el diagnóstico construye los sistemas.",
  },
  {
    q: "¿En qué países trabajan?",
    a: "Trabajamos con empresas de Chile, Argentina, México, Perú, Colombia y España. La sede está en Santiago y los proyectos se hacen de forma presencial o remota según lo que necesite cada empresa.",
  },
  {
    q: "¿Con qué tipo de empresas trabajan?",
    a: "Con empresas medianas y grandes que venden a otras empresas: industriales, minería y proveedores mineros, packaging e insumos, retail, ecommerce y estudios contables.",
  },
  {
    q: "¿Cómo empieza el trabajo y cuánto cuesta?",
    a: "Con un diagnóstico de marketing, ventas e IA de 3 semanas por $400.000 CLP + IVA. Termina en un roadmap de 90 días con prioridades claras. La implementación se cotiza según el alcance que define el diagnóstico.",
  },
  {
    q: "¿Implementan IA o solo la recomiendan?",
    a: "La implementamos. Diseñamos y construimos sistemas de IA sobre los procesos reales de cada empresa, con sus datos y herramientas, y los dejamos funcionando con el equipo. Las decisiones importantes siempre quedan en manos de una persona.",
  },
  {
    q: "¿Cómo miden los resultados?",
    a: "Con números del negocio: oportunidades, reuniones, propuestas y conversión por etapa en lo comercial, y horas de trabajo manual liberadas en los proyectos de IA. Solo publicamos resultados confirmados por el cliente.",
  },
]

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: homeFaqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
}

const latestPosts = [...blogPosts].sort((a, b) => b.dateISO.localeCompare(a.dateISO)).slice(0, 3)

// Solo casos reales publicados en /casos. No agregar ejemplos ni datos por medir.
const cases: { area: string; who: string; from: string; did: string; result: string; href?: string }[] = [
  {
    area: "Operaciones e IA",
    who: "Empresa de inspección de soldadura y END",
    from: "Unos 80 informes técnicos al mes armados a mano en Word, con fotos de terreno que llegaban por WhatsApp.",
    did: "Sistema con IA que ordena las fotos, lee los valores y arma el borrador; el jefe técnico revisa y aprueba.",
    result: "De hasta 2 horas de armado a 10–15 minutos de revisión por informe, y 45–50 horas de trabajo manual menos al mes.",
    href: "/casos/automatizacion-informes-inspeccion-ia",
  },
]

function SectionLabel({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p className="font-mono text-xs tracking-widest text-smoke uppercase">
      Bitácora {n} · {children}
    </p>
  )
}

export default function HomePage() {
  return (
    <div data-tb className="bg-cream">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
      >
        Saltar al contenido
      </a>
      <SiteHeader transparentAtTop ctaHref="#contacto" />

      <main id="contenido">
        <Hero />

        {/* Cinta de frases */}
        <div className="overflow-hidden border-y border-ink bg-ink py-4 text-cream" aria-hidden>
          <div className="marquee-track flex w-max gap-10 whitespace-nowrap">
            {[...phrases, ...phrases].map((p, i) => (
              <span key={i} className="flex items-center gap-10 font-heading text-2xl font-bold tracking-wide uppercase">
                {p}
                <span className="size-1.5 rounded-full bg-burn" />
              </span>
            ))}
          </div>
        </div>

        {/* El problema */}
        <section aria-labelledby="problema-title" className="py-24 md:py-32">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <Reveal>
                <SectionLabel n="01">El problema</SectionLabel>
                <h2 id="problema-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Tu empresa vende. <span className="text-ink/55">Pero no sabe exactamente por qué.</span>
                </h2>
              </Reveal>
              <Reveal index={1} className="self-end">
                <p className="text-lead text-ink/80">
                  Sin datos claros, sin proceso y sin un funnel que funcione solo, cada venta depende del esfuerzo de
                  una persona. Eso no escala. Y cuando esa persona se va, se lleva el pipeline con ella.
                </p>
              </Reveal>
            </div>

            <dl className="mt-16 grid grid-cols-2 gap-x-4 gap-y-10 border-t border-ink pt-8 md:grid-cols-4">
              {firmFacts.map(([n, l], i) => (
                <Reveal key={l} index={i}>
                  <dt className="sr-only">{l}</dt>
                  <dd>
                    <span className="block font-heading text-6xl font-extrabold tabular-nums md:text-8xl">{n}</span>
                    <span className="mt-2 block max-w-[16rem] font-mono text-[11px] tracking-widest text-smoke uppercase md:text-xs">
                      {l}
                    </span>
                  </dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>

        {/* Capacidades */}
        <section id="servicios" aria-labelledby="servicios-title" className="scroll-mt-16 py-24 md:py-32">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <Reveal className="max-w-3xl">
              <SectionLabel n="02">Capacidades</SectionLabel>
              <h2 id="servicios-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                IA, marketing y comercial. En un solo equipo.
              </h2>
              <p className="mt-6 max-w-2xl text-lead text-ink/80">
                Cuatro capacidades que trabajan juntas. El mismo equipo que hace el diagnóstico diseña, implementa y
                mide.
              </p>
            </Reveal>

            <div className="mt-16 border-t border-ink">
              {serviceGroups.map((g, i) => (
                <Reveal
                  key={g.id}
                  as="article"
                  index={i}
                  className="grid gap-6 border-b border-chart-line py-10 md:grid-cols-[5rem_1.2fr_1fr] md:gap-10 md:py-14"
                >
                  <p className="font-mono text-sm text-burn-text">{g.id}</p>
                  <div>
                    <p className="font-mono text-xs tracking-widest text-smoke uppercase">{g.name}</p>
                    <h3 className="mt-3 font-heading text-4xl font-extrabold uppercase md:text-5xl">{g.title}</h3>
                    <p className="mt-4 max-w-lg text-ink/80">{g.body}</p>
                  </div>
                  <ul className="self-end">
                    {g.services.map((s) => (
                      <li key={s.href} className="border-t border-chart-line first:border-t-0">
                        <Link
                          href={s.href}
                          className="group flex min-h-12 items-center justify-between gap-4 py-3 font-medium transition-colors duration-150 hover:text-burn-text"
                        >
                          {s.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Industrias */}
        <section
          id="industrias"
          aria-labelledby="industrias-title"
          className="scroll-mt-16 border-t border-chart-line py-24 md:py-32"
        >
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <Reveal>
                <SectionLabel n="03">Industrias</SectionLabel>
                <h2 id="industrias-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Conocemos cómo vende <span className="text-ink/55">tu industria.</span>
                </h2>
              </Reveal>
              <Reveal index={1} className="self-end">
                <p className="text-lead text-ink/80">
                  Trabajamos con empresas medianas y grandes que venden a otras empresas, con ciclos de venta largos,
                  cotizaciones complejas y procesos que todavía se resuelven a mano.
                </p>
                <Link
                  href="/industrias"
                  className="group mt-5 inline-flex min-h-11 items-center gap-2 font-mono text-xs tracking-wider uppercase underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:text-burn-text"
                >
                  Ver todas las industrias
                </Link>
              </Reveal>
            </div>

            <ul className="mt-14 grid gap-px overflow-hidden rounded-lg border border-chart-line bg-chart-line sm:grid-cols-2 lg:grid-cols-3">
              {industries.map((ind, i) => (
                <Reveal key={ind.slug} as="li" index={i} className="relative flex flex-col bg-cream p-6 md:p-8">
                  <span className="font-mono text-xs tracking-widest text-smoke uppercase">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-6 font-heading text-3xl font-extrabold uppercase leading-none">
                    <Link
                      href={`/industrias/${ind.slug}`}
                      className="transition-colors duration-150 after:absolute after:inset-0 hover:text-burn-text"
                    >
                      {ind.name}
                    </Link>
                  </h3>
                  <p className="mt-4 text-ink/75">{ind.summary}</p>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* Método */}
        <section
          id="metodo"
          aria-labelledby="metodo-title"
          className="scroll-mt-16 overflow-x-clip border-t border-chart-line bg-paper py-24 md:py-32"
        >
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <Reveal>
                <SectionLabel n="04">La ruta</SectionLabel>
                <h2 id="metodo-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Tres fases. <span className="text-burn">Un sistema</span> que crece contigo.
                </h2>
              </Reveal>
              <Reveal index={1} className="self-end">
                <p className="text-lead text-ink/80">
                  Primero entendemos tu negocio. Después implementamos. Después acompañamos. Del diagnóstico a un
                  sistema funcionando, sin que dependas de nosotros para siempre.
                </p>
              </Reveal>
            </div>
            <div className="mt-14 md:mt-20">
              <RouteMethod />
            </div>
          </div>
        </section>

        {/* Casos */}
        <section
          id="casos"
          aria-labelledby="casos-title"
          className="chart-grid scroll-mt-16 border-t border-chart-line py-24 md:py-32"
        >
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <Reveal>
                <SectionLabel n="05">Casos</SectionLabel>
                <h2 id="casos-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Lo que cambia cuando hay carta de navegación.
                </h2>
              </Reveal>
              <Reveal index={1} className="self-end">
                <p className="text-lead text-ink/80">
                  Cada caso parte igual: dónde estaba la empresa, qué hicimos y qué número se movió.
                </p>
                <Link
                  href="/casos"
                  className="group mt-5 inline-flex min-h-11 items-center gap-2 font-mono text-xs tracking-wider uppercase underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:text-burn-text"
                >
                  Ver todos los casos
                </Link>
              </Reveal>
            </div>

            <ol
              className={`mt-14 grid gap-px overflow-hidden rounded-lg border border-chart-line bg-chart-line ${
                cases.length === 1 ? "" : cases.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"
              }`}
            >
              {cases.map((c, i) => (
                <Reveal key={c.who} as="li" index={i} className="flex flex-col bg-cream p-6 md:p-8">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs tracking-widest text-smoke uppercase">
                      Caso 0{i + 1} · {c.area}
                    </span>
                    {!c.href && (
                      <span className="rounded-full border border-dashed border-burn-text px-2.5 py-1 font-mono text-[10px] tracking-wider text-burn-text uppercase">
                        Ejemplo
                      </span>
                    )}
                  </div>
                  <h3 className="mt-6 font-heading text-3xl font-extrabold uppercase">{c.who}</h3>
                  <dl className={`mt-6 grid gap-5 text-sm ${cases.length === 1 ? "md:grid-cols-2 md:gap-10" : ""}`}>
                    <div>
                      <dt className="font-mono text-[11px] tracking-widest text-smoke uppercase">Punto de partida</dt>
                      <dd className="mt-1.5 text-ink/80">{c.from}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] tracking-widest text-smoke uppercase">Qué hicimos</dt>
                      <dd className="mt-1.5 text-ink/80">{c.did}</dd>
                    </div>
                  </dl>
                  <div className="mt-auto pt-8">
                    <p
                      className={`border-t border-ink pt-4 font-mono leading-relaxed text-ink ${cases.length === 1 ? "text-sm" : "text-xs"}`}
                    >
                      {c.result}
                    </p>
                    {c.href && (
                      <Link
                        href={c.href}
                        className="group mt-4 inline-flex min-h-11 items-center gap-2 font-mono text-xs tracking-wider uppercase underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:text-burn-text"
                      >
                        Ver el caso
                      </Link>
                    )}
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        <BurnSection />

        {/* Perspectivas */}
        <section id="perspectivas" aria-labelledby="perspectivas-title" className="scroll-mt-16 py-24 md:py-32">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <Reveal>
                <SectionLabel n="07">Perspectivas</SectionLabel>
                <h2 id="perspectivas-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Lo que estamos <span className="text-burn">viendo.</span>
                </h2>
              </Reveal>
              <Reveal index={1} className="self-end">
                <p className="text-lead text-ink/80">
                  Guías y análisis sobre IA, marketing y ventas B2B, escritos por el equipo a partir de proyectos
                  reales.
                </p>
                <Link
                  href="/blog"
                  className="group mt-5 inline-flex min-h-11 items-center gap-2 font-mono text-xs tracking-wider uppercase underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:text-burn-text"
                >
                  Ver todas las perspectivas
                </Link>
              </Reveal>
            </div>

            <ol className="mt-14 grid border-t border-ink lg:grid-cols-3 lg:gap-10">
              {latestPosts.map((post, i) => (
                <Reveal key={post.slug} as="li" index={i} className="relative border-b border-chart-line py-8 lg:border-b-0">
                  <p className="font-mono text-xs tracking-widest text-smoke uppercase">
                    {post.category} · <time dateTime={post.dateISO}>{post.date}</time>
                  </p>
                  <h3 className="mt-4 font-heading text-2xl font-extrabold uppercase leading-tight text-balance md:text-3xl">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="transition-colors duration-150 after:absolute after:inset-0 hover:text-burn-text"
                    >
                      {post.title}
                    </Link>
                  </h3>
                  <p className="mt-4 text-ink/75">{post.excerpt}</p>
                </Reveal>
              ))}
            </ol>
            <p className="mt-10 font-mono text-xs tracking-widest text-smoke uppercase">
              Estudios descargables · próximamente
            </p>
          </div>
        </section>

        {/* Dónde operamos */}
        <section
          id="donde-operamos"
          aria-labelledby="operamos-title"
          className="chart-grid-dark scroll-mt-16 bg-ink py-24 text-cream md:py-32"
        >
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <Reveal>
                <p className="font-mono text-xs tracking-widest text-cream/60 uppercase">Bitácora 08 · Dónde operamos</p>
                <h2 id="operamos-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Desde Santiago. <span className="text-burn">Para Latinoamérica y España.</span>
                </h2>
              </Reveal>
              <Reveal index={1} className="self-end">
                <p className="text-lead text-cream/80">
                  Nuestra sede está en Santiago de Chile. Trabajamos con empresas de seis países, de forma presencial o
                  remota según el proyecto.
                </p>
              </Reveal>
            </div>

            <ul className="mt-14 grid border-t border-cream/20 sm:grid-cols-2 lg:grid-cols-3">
              {COUNTRIES.map((c, i) => (
                <Reveal
                  key={c.code}
                  as="li"
                  index={i}
                  className="flex items-baseline justify-between gap-4 border-b border-cream/10 py-6 sm:pr-8"
                >
                  <span className="font-heading text-4xl font-extrabold uppercase md:text-5xl">{c.name}</span>
                  <span className={`font-mono text-xs tracking-widest uppercase ${c.note ? "text-burn" : "text-cream/50"}`}>
                    {c.note ?? c.code}
                  </span>
                </Reveal>
              ))}
            </ul>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section id="preguntas" aria-labelledby="faq-title" className="scroll-mt-16 border-b border-chart-line py-24 md:py-32">
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
          <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
            <Reveal>
              <SectionLabel n="09">Preguntas frecuentes</SectionLabel>
              <h2 id="faq-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                Respuestas directas.
              </h2>
              <Link
                href="/preguntas-frecuentes"
                className="group mt-6 inline-flex min-h-11 items-center gap-2 font-mono text-xs tracking-wider uppercase underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:text-burn-text"
              >
                Ver todas las preguntas
              </Link>
            </Reveal>
            <div className="border-t border-ink">
              {homeFaqs.map((f) => (
                <details key={f.q} className="group border-b border-chart-line">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 font-heading text-xl font-bold uppercase md:text-2xl [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      aria-hidden
                      className="font-mono text-xl text-burn-text transition-transform duration-200 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="max-w-2xl pb-6 text-ink/80">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Contacto */}
        <section id="contacto" aria-labelledby="contacto-title" className="scroll-mt-16 py-24 md:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-8 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
            <Reveal>
              <SectionLabel n="10">Hablemos</SectionLabel>
              <h2 id="contacto-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                Sin humo.
                <span className="block">Sin jerga.</span>
              </h2>
              <p className="mt-6 max-w-md text-lead text-ink/80">
                Cuéntanos tu caso. Te respondemos en menos de 24 horas hábiles, con una persona del equipo y no con
                un bot.
              </p>
              <p className="mt-6 max-w-md text-ink/80">
                ¿Todavía no sabes por dónde empezar?{" "}
                <Link
                  href="/diagnostico-expres"
                  className="font-medium underline decoration-burn underline-offset-4 transition-colors duration-150 hover:text-burn-text"
                >
                  Haz el diagnóstico exprés
                </Link>
                : 3 minutos y te dice dónde están los puntos ciegos.
              </p>
              <p className="mt-8 font-mono text-xs tracking-widest text-smoke uppercase">
                Santiago, Chile · 33°27′S 70°40′W
              </p>
            </Reveal>
            <Reveal index={1}>
              <ContactFormHome />
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
