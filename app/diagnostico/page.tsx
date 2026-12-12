import Link from "next/link"
import { SiteHeader } from "@/components/site/header"
import { Reveal } from "@/components/site/reveal"
import { Footer } from "@/components/footer"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { ContactFormHome } from "@/components/home/contact-form-home"

// Cada área tiene su ancla (#marketing, #comercial, #ia) para que cada grupo de anuncios aterrice en la suya.
const areas = [
  {
    id: "marketing",
    nombre: "Marketing",
    pregunta: "¿No llegan prospectos, o llegan los equivocados?",
    revisamos: [
      "Canales de captación y lo que cuesta cada contacto",
      "Cómo te encuentra tu cliente ideal: web, Google y LinkedIn",
      "Qué campaña trae ventas, no solo clics",
    ],
    link: { href: "/servicios/funnel-digital-performance", label: "Funnel digital y performance" },
  },
  {
    id: "comercial",
    nombre: "Comercial",
    pregunta: "¿Llegan prospectos pero no se cierran?",
    revisamos: [
      "Etapas del pipeline donde se pierden las ventas",
      "Seguimiento, métricas y uso del CRM",
      "Márgenes por producto, canal y cliente",
    ],
    link: { href: "/consultoria-comercial-b2b", label: "Consultoría comercial B2B" },
  },
  {
    id: "ia",
    nombre: "IA",
    pregunta: "¿Tu equipo pierde horas en tareas que se repiten?",
    revisamos: [
      "Informes, reportes y datos que hoy se arman a mano",
      "Respuestas y seguimientos que se repiten todos los días",
      "Qué se puede automatizar con IA y qué no vale la pena",
    ],
    link: { href: "/servicios/implementacion-ia", label: "Implementación de IA" },
  },
]

const semanas = [
  {
    semana: "Semana 1",
    titulo: "Ventas y procesos",
    texto:
      "Reunión con gerencia y equipo de ventas. Revisamos pipeline, seguimiento, métricas y las tareas que hoy se hacen a mano.",
    entregable: "Mapa del proceso comercial y de las tareas que se pueden automatizar",
  },
  {
    semana: "Semana 2",
    titulo: "Negocio, marketing e IA",
    texto:
      "Revisamos márgenes y datos básicos, canales de captación y presencia digital, y dónde la IA ahorra horas o trae ventas.",
    entregable: "Diagnóstico de rentabilidad, auditoría digital y oportunidades de IA",
  },
  {
    semana: "Semana 3",
    titulo: "Roadmap y presentación",
    texto:
      "Presentamos el análisis completo con prioridades claras: qué resolver primero en marketing, ventas o IA, qué implementar después, qué no vale la pena hacer y cómo medirlo.",
    entregable: "Roadmap de 90 días con KPIs y quick wins",
  },
]

const faqs = [
  {
    q: "¿Para qué tipo de empresa es el diagnóstico?",
    a: "Para empresas que quieren crecer y no tienen claro si el freno está en el marketing, en las ventas o en procesos que se hacen a mano. B2B, servicios, distribuidoras, industria y e-commerce.",
  },
  {
    q: "¿Necesito tener datos organizados antes de empezar?",
    a: "No. Trabajamos con lo que tienes: un Excel, tu sistema de facturación, o incluso solo conversaciones con tu equipo. Parte del diagnóstico es entender el estado real, no el ideal.",
  },
  {
    q: "¿Cuánto tiempo me toma a mí?",
    a: "3 reuniones de 90 minutos, una por semana. Pueden ser presenciales en Santiago o remotas. El resto lo hacemos nosotros.",
  },
  {
    q: "¿Qué pasa si ya tenemos claro el problema?",
    a: "El diagnóstico lo confirma con datos o descubre que el problema real es otro. En +10 años, rara vez el problema declarado es el problema real.",
  },
  {
    q: "¿Implementan IA o solo la recomiendan?",
    a: "La implementamos. Si el roadmap lo justifica, desarrollamos sistemas de IA a medida para tu proceso, como el de informes técnicos que está en casos. Y si la IA no es la prioridad, te lo decimos.",
  },
]

const servicios = [
  { href: "/servicios/funnel-digital-performance", label: "Funnel digital y performance" },
  { href: "/agencia-marketing-ventas-b2b", label: "Marketing y ventas B2B" },
  { href: "/consultoria-comercial-b2b", label: "Consultoría comercial B2B" },
  { href: "/implementacion-procesos-comerciales", label: "Implementación de procesos comerciales" },
  { href: "/automatizacion-comercial", label: "Automatización comercial" },
  { href: "/servicios/implementacion-ia", label: "Implementación de IA en empresas" },
  { href: "/casos/automatizacion-informes-inspeccion-ia", label: "Caso: informes técnicos con IA" },
]

const ficha: [string, string][] = [
  ["Duración", "3 semanas"],
  ["Reuniones", "3 de 90 minutos"],
  ["Áreas", "Marketing, ventas e IA"],
  ["Entregable", "Roadmap de 90 días"],
  ["Inversión", "$500.000 + IVA"],
]

function Label({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs tracking-widest text-smoke uppercase">{children}</p>
}

export default function DiagnosticoPage() {
  return (
    <div data-tb className="bg-cream">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
      >
        Saltar al contenido
      </a>
      <SiteHeader ctaHref="#contacto" />

      <main id="contenido">
        {/* Portada */}
        <section
          aria-labelledby="diagnostico-title"
          className="chart-grid border-b border-chart-line pt-28 pb-16 md:pt-36 md:pb-24"
        >
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <Breadcrumbs className="mb-10" items={[{ name: "Inicio", href: "/" }, { name: "Diagnóstico" }]} />
            <h1 id="diagnostico-title" className="font-heading font-extrabold uppercase">
              <span className="flex items-center gap-3 font-mono text-xs font-normal tracking-widest text-ink/80">
                <span aria-hidden className="inline-block size-2 shrink-0 rounded-full bg-burn" />
                Diagnóstico de marketing, ventas e IA para empresas B2B
              </span>
              <span className="mt-6 block max-w-5xl text-display text-balance">
                ¿Dónde se <span className="text-burn">frena</span> tu empresa?
              </span>
            </h1>

            <div className="mt-12 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <div>
                <p className="max-w-xl text-lead text-ink/80">
                  En conseguir prospectos, en cerrarlos o en el trabajo manual del día a día. En 3 semanas, con tus
                  datos, te decimos si partir por marketing, ventas o IA, y también qué no vale la pena hacer.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                  <a
                    href="#contacto"
                    className="btn-press inline-flex h-13 items-center rounded-full bg-ink px-7 font-heading text-lg font-bold tracking-wide text-cream uppercase hover:bg-burn hover:text-ink"
                  >
                    Agendar diagnóstico
                  </a>
                  <a
                    href="#areas"
                    className="inline-flex min-h-11 items-center font-mono text-xs tracking-wider uppercase underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:text-burn-text"
                  >
                    Ver qué revisamos
                  </a>
                </div>
              </div>
              <dl className="grid self-end border-t border-ink font-mono text-xs tracking-widest uppercase">
                {ficha.map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-chart-line py-3.5">
                    <dt className="text-smoke">{k}</dt>
                    <dd className="text-right tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* Tres áreas */}
        <section id="areas" aria-labelledby="areas-title" className="scroll-mt-16 py-24 md:py-32">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <Reveal>
                <Label>Qué revisamos</Label>
                <h2 id="areas-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Tres áreas. <span className="text-ink/55">Un solo diagnóstico.</span>
                </h2>
              </Reveal>
              <Reveal index={1} className="self-end">
                <p className="text-lead text-ink/80">
                  El freno casi nunca está en un solo lugar. Revisamos las tres áreas juntas para decidir por dónde
                  partir.
                </p>
              </Reveal>
            </div>

            <div className="mt-16 border-t border-ink">
              {areas.map((a, i) => (
                <div key={a.id} id={a.id} className="scroll-mt-24">
                  <Reveal
                    as="article"
                    index={i}
                    className="grid gap-6 border-b border-chart-line py-10 md:grid-cols-[5rem_1.2fr_1fr] md:gap-10 md:py-14"
                  >
                    <p className="font-mono text-sm text-burn-text">0{i + 1}</p>
                    <div>
                      <p className="font-mono text-xs tracking-widest text-smoke uppercase">{a.nombre}</p>
                      <h3 className="mt-3 font-heading text-4xl font-extrabold uppercase text-balance md:text-5xl">
                        {a.pregunta}
                      </h3>
                    </div>
                    <div className="self-end">
                      <p className="font-mono text-[11px] tracking-widest text-smoke uppercase">Lo que revisamos</p>
                      <ul className="mt-4 grid gap-3">
                        {a.revisamos.map((r) => (
                          <li key={r} className="flex gap-4 text-ink/80">
                            <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-burn" />
                            {r}
                          </li>
                        ))}
                      </ul>
                      <Link
                        href={a.link.href}
                        className="mt-6 inline-flex min-h-11 items-center font-mono text-xs tracking-wider uppercase underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:text-burn-text"
                      >
                        {a.link.label}
                      </Link>
                    </div>
                  </Reveal>
                </div>
              ))}
            </div>

            {/* Prueba: caso publicado */}
            <Reveal className="mt-16">
              <Link
                href="/casos/automatizacion-informes-inspeccion-ia"
                className="chart-grid-dark group grid gap-6 rounded-lg bg-ink p-8 text-cream transition-colors duration-200 hover:bg-ink-soft md:grid-cols-[5rem_1fr_auto] md:items-end md:gap-10 md:p-12"
              >
                <p className="font-mono text-xs tracking-widest text-burn uppercase">Caso · IA</p>
                <p className="font-heading text-3xl font-extrabold uppercase leading-tight text-balance md:text-4xl">
                  Informes técnicos: de hasta 2 horas de armado a{" "}
                  <span className="text-burn">10–15 minutos de revisión.</span>
                </p>
                <span className="font-mono text-xs tracking-wider text-cream/80 uppercase underline decoration-cream/30 underline-offset-4 transition-colors duration-150 group-hover:text-cream group-hover:decoration-burn">
                  Leer el caso
                </span>
              </Link>
            </Reveal>
          </div>
        </section>

        {/* Las tres semanas */}
        <section
          id="que-incluye"
          aria-labelledby="semanas-title"
          className="scroll-mt-16 border-t border-chart-line bg-paper py-24 md:py-32"
        >
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
              <Reveal>
                <Label>Cómo funciona</Label>
                <h2 id="semanas-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                  Tres semanas. Tres reuniones. <span className="text-burn">Un roadmap.</span>
                </h2>
              </Reveal>
              <Reveal index={1} className="self-end">
                <p className="text-lead text-ink/80">
                  Una reunión de 90 minutos por semana. Entre reuniones, el análisis lo hacemos nosotros con tus datos.
                </p>
              </Reveal>
            </div>

            <ol className="mt-16 border-t border-ink">
              {semanas.map((s, i) => (
                <Reveal
                  key={s.semana}
                  as="li"
                  index={i}
                  className="grid gap-4 border-b border-chart-line py-10 md:grid-cols-[5rem_1fr_1.2fr] md:gap-10 md:py-14"
                >
                  <p className="font-mono text-sm text-burn-text">0{i + 1}</p>
                  <div>
                    <p className="font-mono text-xs tracking-widest text-smoke uppercase">{s.semana}</p>
                    <h3 className="mt-3 font-heading text-3xl font-extrabold uppercase text-balance md:text-4xl">
                      {s.titulo}
                    </h3>
                  </div>
                  <div className="md:pt-7">
                    <p className="text-ink/80">{s.texto}</p>
                    <p className="mt-5 border-t border-ink pt-4 font-mono text-xs leading-relaxed">
                      <span className="tracking-widest text-smoke uppercase">Entregable · </span>
                      {s.entregable}
                    </p>
                  </div>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* Inversión */}
        <section aria-labelledby="inversion-title" className="py-24 md:py-32">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
            <Reveal>
              <Label>Inversión</Label>
              <h2 id="inversion-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                Lo que vale saber antes de <span className="text-burn">gastar.</span>
              </h2>
              <p className="mt-10 font-heading text-7xl font-extrabold tabular-nums md:text-8xl">$500.000</p>
              <p className="mt-2 font-mono text-xs tracking-widest text-smoke uppercase">CLP + IVA · pago único</p>
            </Reveal>
            <Reveal index={1} className="self-end">
              <ul className="border-t border-ink">
                {[
                  "3 semanas de análisis",
                  "Reuniones presenciales o remotas",
                  "Entregables en documento y presentación",
                  "Válido para todo Chile",
                ].map((item) => (
                  <li key={item} className="flex gap-4 border-b border-chart-line py-3.5">
                    <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-burn" />
                    {item}
                  </li>
                ))}
              </ul>
              <h3 className="mt-10 font-heading text-2xl font-bold uppercase">¿Qué pasa después del diagnóstico?</h3>
              <p className="mt-3 max-w-xl text-ink/80">
                Si decides continuar trabajando con The Burn, el valor del diagnóstico se descuenta del primer mes de
                implementación. Si no, te quedas con el análisis completo y el roadmap. Sin letra chica.
              </p>
            </Reveal>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section aria-labelledby="faq-title" className="border-t border-chart-line py-24 md:py-32">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 md:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <Reveal>
              <Label>Dudas</Label>
              <h2 id="faq-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                Preguntas frecuentes
              </h2>
            </Reveal>
            <div className="border-t border-ink">
              {faqs.map((f, i) => (
                <Reveal key={f.q} index={i} className="border-b border-chart-line py-7">
                  <h3 className="font-heading text-2xl font-bold uppercase leading-tight">{f.q}</h3>
                  <p className="mt-3 max-w-2xl text-ink/80">{f.a}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Después del diagnóstico */}
        <section aria-labelledby="servicios-title" className="border-t border-chart-line pb-24 pt-16 md:pb-32">
          <div className="mx-auto grid max-w-7xl gap-6 px-5 md:px-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <div>
              <h2 id="servicios-title" className="font-mono text-xs tracking-widest text-smoke uppercase">
                Del diagnóstico a la implementación
              </h2>
              <p className="mt-4 max-w-sm text-ink/80">
                El roadmap define qué conviene resolver primero. Según los hallazgos, acompañamos a tu equipo en
                marketing, ventas o IA.
              </p>
            </div>
            <ul className="border-t border-ink">
              {servicios.map((s) => (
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

        {/* Contacto */}
        <section
          id="contacto"
          aria-labelledby="contacto-title"
          className="chart-grid scroll-mt-16 border-t border-chart-line py-24 md:py-32"
        >
          <div className="mx-auto grid max-w-7xl gap-12 px-5 md:px-8 lg:grid-cols-[1fr_1.2fr] lg:gap-20">
            <Reveal>
              <Label>Hablemos</Label>
              <h2 id="contacto-title" className="mt-5 font-heading text-title font-extrabold uppercase">
                Sin humo.
                <span className="block">Sin jerga.</span>
              </h2>
              <p className="mt-6 max-w-md text-lead text-ink/80">
                Cuéntanos tu caso. Te respondemos en menos de 24 horas hábiles.
              </p>
              <p className="mt-8 font-mono text-xs tracking-widest text-smoke uppercase">
                3 semanas · $500.000 + IVA · Santiago, Chile
              </p>
            </Reveal>
            <Reveal index={1}>
              <ContactFormHome
                necesidad="Diagnóstico de marketing, ventas e IA"
                telefono
                pregunta={{
                  label: "¿Dónde sientes que se frena hoy?",
                  opciones: ["Conseguir prospectos", "Cerrar ventas", "Trabajo manual y reportes", "No lo tengo claro"],
                }}
              />
            </Reveal>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
