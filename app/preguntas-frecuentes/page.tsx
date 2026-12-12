import type { Metadata } from "next"
import Link from "next/link"
import { SiteHeader } from "@/components/site/header"
import { Reveal } from "@/components/site/reveal"
import { PageHero } from "@/components/site/page-hero"
import { Footer } from "@/components/footer"
import { BreadcrumbSchema } from "@/components/breadcrumb-schema"

export const metadata: Metadata = {
  title: "Preguntas Frecuentes | The Burn",
  description:
    "Cómo trabaja The Burn: diagnóstico de 3 semanas, implementación de IA, marketing y comercial, plazos, precios y manejo de datos. Respuestas claras.",
  alternates: { canonical: "/preguntas-frecuentes" },
}

type Faq = { q: string; a: string; link?: { label: string; href: string } }

const grupos: { titulo: string; faqs: Faq[] }[] = [
  {
    titulo: "Sobre The Burn",
    faqs: [
      {
        q: "¿Qué hace The Burn?",
        a: "Somos una consultora de implementación de IA, marketing y comercial para empresas B2B en Chile. Diseñamos e implementamos sistemas de IA a medida, captación digital y procesos comerciales, y los medimos con datos.",
        link: { label: "Quiénes somos", href: "/nosotros" },
      },
      {
        q: "¿Quiénes forman el equipo?",
        a: "Un equipo de más de 20 personas, con más de 10 años de experiencia en consultoría comercial, marketing, datos e implementación de tecnología.",
      },
      {
        q: "¿Con qué tipo de empresas trabajan?",
        a: "Con empresas B2B que ya venden y quieren crecer con más orden: dueños, gerentes generales, comerciales y de marketing que necesitan decidir con datos y dejar de depender de tareas manuales.",
      },
      {
        q: "¿Trabajan solo en Santiago?",
        a: "Nuestra sede está en Santiago. Trabajamos con empresas de Chile, Argentina, México, Perú, Colombia y España, de forma presencial o remota según el proyecto.",
      },
    ],
  },
  {
    titulo: "Diagnóstico y precios",
    faqs: [
      {
        q: "¿Cómo empieza el trabajo?",
        a: "Con un diagnóstico de 3 semanas donde revisamos marketing, proceso comercial y tareas que la IA puede resolver. Termina en un roadmap con prioridades claras: qué hacer primero, qué después y qué no vale la pena.",
        link: { label: "Ver el diagnóstico", href: "/diagnostico" },
      },
      {
        q: "¿Cuánto cuesta el diagnóstico?",
        a: "$400.000 CLP + IVA. Si decides continuar trabajando con nosotros, ese valor se descuenta del primer mes.",
      },
      {
        q: "¿Cómo se cobra la implementación?",
        a: "La implementación se cotiza según el alcance que define el diagnóstico, y el acompañamiento se cobra con un fee mensual. Los costos de licencias, inversión publicitaria y servicios de terceros se detallan aparte.",
      },
      {
        q: "¿Hay alguna opción gratuita para partir?",
        a: "Sí: el diagnóstico exprés es un cuestionario de 6 preguntas que entrega un resultado inmediato sobre tu proceso comercial.",
        link: { label: "Hacer el diagnóstico exprés", href: "/diagnostico-expres" },
      },
    ],
  },
  {
    titulo: "Implementación de IA",
    faqs: [
      {
        q: "¿Implementan IA o solo la recomiendan?",
        a: "La implementamos. Diseñamos y construimos sistemas de IA a la medida de cada proceso, como el de informes técnicos de nuestro caso publicado, y los dejamos funcionando con tu equipo.",
        link: { label: "Ver el caso", href: "/casos/automatizacion-informes-inspeccion-ia" },
      },
      {
        q: "¿Qué procesos se pueden automatizar con IA?",
        a: "Los que se repiten y siguen un criterio claro: informes, cotizaciones, seguimiento de clientes, clasificación de consultas, lectura de documentos y reportes de ventas.",
        link: { label: "Implementación de IA", href: "/servicios/implementacion-ia" },
      },
      {
        q: "¿Qué pasa con la seguridad de nuestros datos?",
        a: "Desde el diseño definimos qué datos usa cada sistema, quién accede y dónde se guardan. Las decisiones importantes siempre quedan en manos de una persona de tu empresa.",
      },
    ],
  },
  {
    titulo: "Marketing y comercial",
    faqs: [
      {
        q: "¿Ustedes venden por nosotros?",
        a: "No. Diseñamos, implementamos y medimos la captación y el proceso comercial, pero la venta la hace tu equipo. Nuestro trabajo es que lleguen mejores oportunidades y que ninguna se pierda por falta de seguimiento.",
      },
      {
        q: "¿Tenemos que cambiar nuestro CRM o nuestras herramientas?",
        a: "No necesariamente. Partimos con lo que ya usas (planillas, CRM, ERP, WhatsApp, correo) y solo proponemos cambios cuando el diagnóstico los justifica.",
      },
      {
        q: "¿En cuánto tiempo se ven resultados?",
        a: "El diagnóstico entrega prioridades en 3 semanas. Los resultados de la implementación dependen del canal, los datos y el ciclo de venta; por eso medimos avances intermedios como contactos, reuniones y propuestas.",
      },
    ],
  },
]

export default function PreguntasFrecuentesPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: grupos.flatMap((g) =>
      g.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    ),
  }

  return (
    <div data-tb className="bg-cream">
      <BreadcrumbSchema items={[{ name: "Inicio", path: "" }, { name: "Preguntas frecuentes", path: "/preguntas-frecuentes" }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-cream"
      >
        Saltar al contenido
      </a>
      <SiteHeader />

      <main id="contenido">
        <PageHero
          id="faq-title"
          label="Dudas"
          crumb="Preguntas frecuentes"
          title="Preguntas frecuentes"
          lead="Lo que más nos preguntan antes de trabajar juntos: cómo partimos, cuánto cuesta, cómo implementamos IA y qué hace tu equipo."
        />

        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          {grupos.map((g) => (
            <section key={g.titulo} aria-label={g.titulo} className="grid gap-6 border-t border-ink py-12 lg:grid-cols-[1fr_2fr] lg:gap-16">
              <h2 className="font-heading text-4xl font-extrabold uppercase">{g.titulo}</h2>
              <div>
                {g.faqs.map((f, i) => (
                  <Reveal key={f.q} index={i} className="border-b border-chart-line py-7 first:pt-0">
                    <h3 className="font-heading text-2xl font-bold uppercase leading-tight">{f.q}</h3>
                    <p className="mt-3 text-ink/80">{f.a}</p>
                    {f.link && (
                      <Link
                        href={f.link.href}
                        className="mt-3 inline-block font-mono text-xs tracking-wider uppercase underline decoration-burn underline-offset-4 hover:text-burn-text"
                      >
                        {f.link.label}
                      </Link>
                    )}
                  </Reveal>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}
