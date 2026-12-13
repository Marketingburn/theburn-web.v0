import type { Metadata } from "next"
import Link from "next/link"
import { Check } from "lucide-react"
import { GlassmorphismNav } from "@/components/glassmorphism-nav"
import { Footer } from "@/components/footer"
import { BreadcrumbSchema } from "@/components/breadcrumb-schema"
import { Breadcrumbs } from "@/components/breadcrumbs"
import { GuideDownloadForm } from "@/components/guide-download-form"

const siteUrl = "https://theburn.cl"
const path = "/guia-marketing-ferial-b2b"
const pdf = "/guias/guia-marketing-ferial-b2b-the-burn.pdf"
const title = "Guía de Marketing Ferial B2B: Antes, Durante y Después | The Burn"
const description =
  "Guía gratuita en PDF para planificar una feria B2B: cómo llegar con reuniones agendadas, conseguir contactos de calidad y hacer el seguimiento. Incluye checklist."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteUrl}${path}` },
  openGraph: { title, description, url: `${siteUrl}${path}`, type: "website", images: [`${siteUrl}/og-image.png`] },
}

const etapas = [
  {
    n: "01",
    nombre: "Antes",
    titulo: "Llegar con la agenda armada",
    puntos: [
      "Objetivos que se puedan contar: reuniones, contactos calificados y productos a mover",
      "Lista de cuentas objetivo cruzada con expositores y visitantes",
      "Campañas segmentadas en LinkedIn, Meta y correo",
      "Reuniones agendadas antes de abrir el stand",
    ],
  },
  {
    n: "02",
    nombre: "Durante",
    titulo: "Contactos de calidad, no tarjetas sueltas",
    puntos: [
      "Captura y calificación en el momento, con un criterio A, B y C",
      "Notas de interés, problema y próximo paso",
      "Campañas activas durante la feria",
      "Cierre diario con el equipo",
    ],
  },
  {
    n: "03",
    nombre: "Después",
    titulo: "Seguir trabajando cada contacto",
    puntos: [
      "Mensaje a los contactos A en las primeras 48 horas",
      "Secuencias de seguimiento por segmento y remarketing",
      "Traspaso ordenado a ventas en el CRM",
      "Medición: contactos, reuniones, propuestas, negocios y costo por contacto",
    ],
  },
]

const contenido = [
  "Por qué algunas ferias rinden y otras no",
  "Qué hacer 8 a 12 semanas antes de la feria",
  "Cómo calificar contactos durante la feria",
  "El seguimiento de las primeras 48 horas y semanas",
  "Los indicadores para medir una feria",
  "Checklist para imprimir y compartir con tu equipo",
  "Dos casos del método: Exponor y la implantación en Colombia",
]

export default function GuiaMarketingFerialPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DigitalDocument",
    name: "Guía de marketing ferial B2B: antes, durante y después de la feria",
    description,
    inLanguage: "es-CL",
    url: `${siteUrl}${path}`,
    encodingFormat: "application/pdf",
    author: { "@type": "Organization", name: "The Burn", url: siteUrl },
    publisher: { "@type": "Organization", name: "The Burn", url: siteUrl },
    datePublished: "2026-12-13",
    isAccessibleForFree: true,
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#f5f1ea] text-[#171717]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <BreadcrumbSchema
        items={[
          { name: "Inicio", path: "" },
          { name: "Marketing ferial B2B", path: "/marketing-ferias-b2b" },
          { name: "Guía de marketing ferial B2B", path },
        ]}
      />
      <GlassmorphismNav />
      <main>
        <section className="mx-auto grid max-w-7xl gap-12 px-6 pb-20 pt-24 lg:grid-cols-[1.05fr_.95fr] lg:items-start lg:px-10 lg:pb-28 lg:pt-36">
          <div>
            <Breadcrumbs
              className="mb-5"
              items={[
                { name: "Inicio", href: "/" },
                { name: "Marketing ferial B2B", href: "/marketing-ferias-b2b" },
                { name: "Guía descargable" },
              ]}
            />
            <p className="mb-5 font-mono text-xs uppercase tracking-[0.22em] text-[#e5532d]">Guía gratuita · PDF de 7 páginas</p>
            <h1 className="max-w-3xl text-balance text-5xl font-semibold leading-[1.04] tracking-[-0.055em] md:text-7xl">
              Guía de marketing ferial B2B: antes, durante y después
            </h1>
            <p className="mt-7 max-w-2xl text-pretty text-lg leading-8 text-[#57534e]">
              Una feria industrial es una de las inversiones comerciales más grandes del año, y su rendimiento se decide antes de llegar y después de desarmar el stand. Esta guía resume el método que usamos en The Burn para que la feria deje de ser un evento aislado.
            </p>
            <ul className="mt-8 grid gap-3">
              {contenido.map((item) => (
                <li key={item} className="flex gap-3 leading-7">
                  <Check aria-hidden className="mt-1 size-5 shrink-0 text-[#e5532d]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div id="descargar" className="lg:sticky lg:top-28">
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-[#78716c]">Déjanos tus datos y descárgala</p>
            <GuideDownloadForm guia="Marketing ferial B2B" pdf={pdf} />
          </div>
        </section>

        <section className="border-y border-[#171717]/10 bg-[#ebe5dc]">
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#e5532d]">Lo que vas a encontrar</p>
            <h2 className="mt-4 max-w-3xl text-4xl font-semibold tracking-[-0.05em] md:text-6xl">Tres momentos, un mismo sistema comercial.</h2>
            <div className="mt-12 grid gap-10 md:grid-cols-3">
              {etapas.map((e) => (
                <div key={e.n} className="border-t-2 border-[#e5532d] pt-6">
                  <p className="font-mono text-sm text-[#e5532d]">{e.n} · {e.nombre}</p>
                  <h3 className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{e.titulo}</h3>
                  <ul className="mt-5 grid gap-3 text-[#3f3b37]">
                    {e.puntos.map((p) => (
                      <li key={p} className="flex gap-3 leading-7">
                        <span aria-hidden className="mt-3 size-1.5 shrink-0 rounded-full bg-[#e5532d]" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#171717] text-[#f5f1ea]">
          <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 lg:grid-cols-[.8fr_1.2fr] lg:px-10 lg:py-24">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#f0825c]">Cómo lo aplicamos</p>
              <h2 className="mt-4 text-4xl font-semibold tracking-[-0.05em] md:text-5xl">El método en dos casos reales.</h2>
            </div>
            <div className="grid gap-8 sm:grid-cols-2">
              <Link href="/casos/implantacion-colombia-maquinaria-envases" className="group border-t border-[#f5f1ea]/25 pt-6">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#a8a29e]">Maquinaria de envases · Colombia</p>
                <p className="mt-3 text-2xl font-semibold tracking-[-0.03em] group-hover:text-[#f0825c]">Más de 200 contactos de calidad en la feria de llegada a Colombia</p>
                <p className="mt-4 text-sm underline underline-offset-4">Ver el caso</p>
              </Link>
              <Link href="/casos/marketing-ferial-b2b-exponor" className="group border-t border-[#f5f1ea]/25 pt-6">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#a8a29e]">Marketing ferial B2B · Exponor</p>
                <p className="mt-3 text-2xl font-semibold tracking-[-0.03em] group-hover:text-[#f0825c]">Marketing digital antes, durante y después de la feria</p>
                <p className="mt-4 text-sm underline underline-offset-4">Ver el caso</p>
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl gap-10 px-6 py-20 lg:grid-cols-[1fr_auto] lg:items-end lg:px-10 lg:py-24">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#e5532d]">¿Tienes una feria en el calendario?</p>
            <h2 className="mt-4 max-w-3xl text-4xl font-semibold tracking-[-0.05em] md:text-6xl">Planifiquémosla juntos.</h2>
            <p className="mt-6 max-w-2xl leading-8 text-[#57534e]">
              Revisamos tu calendario de ferias, tus cuentas objetivo y tu proceso de seguimiento en un diagnóstico de 3 semanas.
            </p>
          </div>
          <Link
            href="/marketing-ferias-b2b"
            className="inline-flex items-center rounded-full bg-[#171717] px-6 py-3 text-sm font-semibold text-[#f5f1ea] transition hover:bg-[#e5532d]"
          >
            Ver el servicio de marketing ferial
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  )
}
