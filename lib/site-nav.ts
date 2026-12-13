// Datos compartidos del rediseño: navegación, servicios y contacto.
// Mantener aquí los enlaces internos: el menú y el footer los usan en todo el sitio
// y son parte del enlazado interno que sostiene el SEO.

export const SITE = "https://theburn.cl"
// TODO(Jordan): confirmar el correo público. La API de contacto notifica a marketing@theburn.cl.
export const EMAIL = "contacto@theburn.cl"

export type NavLink = { label: string; href: string }

export type ServiceGroup = { id: string; name: string; title: string; body: string; services: NavLink[] }

// Departamentos: Implementación de IA, Marketing y Comercial, más la línea de Operaciones.
export const serviceGroups: ServiceGroup[] = [
  {
    id: "01",
    name: "Implementación de IA",
    title: "IA a la medida de tu empresa",
    body: "Diseñamos e implementamos sistemas de IA sobre tus procesos reales: informes, seguimiento, clasificación de datos y tareas repetitivas. Tu equipo revisa y decide; la IA hace el trabajo pesado.",
    services: [
      { label: "Implementación de IA en empresas", href: "/servicios/implementacion-ia" },
      { label: "Automatización comercial", href: "/automatizacion-comercial" },
      { label: "Caso: informes técnicos con IA", href: "/casos/automatizacion-informes-inspeccion-ia" },
    ],
  },
  {
    id: "02",
    name: "Marketing",
    title: "Que lleguen las oportunidades correctas",
    body: "Paid media, landing pages y seguimiento automático conectados a ventas. Medimos contactos, reuniones y propuestas, no solo clics.",
    services: [
      { label: "Marketing y ventas B2B", href: "/agencia-marketing-ventas-b2b" },
      { label: "Funnel digital de performance", href: "/servicios/funnel-digital-performance" },
      { label: "Marketing ferial B2B", href: "/marketing-ferias-b2b" },
      { label: "Automatización de marketing", href: "/servicios/automatizacion-marketing" },
    ],
  },
  {
    id: "03",
    name: "Comercial",
    title: "Ordenar cómo vende y decide tu empresa",
    body: "Definimos qué es una oportunidad calificada, quién la mueve y cuándo avanza, y lo medimos en Power BI con tus márgenes, stock y pipeline. El proceso vive en el CRM, no en la cabeza de tu mejor vendedor.",
    services: [
      { label: "Consultoría comercial", href: "/servicios/consultoria-comercial" },
      { label: "Consultoría comercial B2B", href: "/consultoria-comercial-b2b" },
      { label: "Estrategia comercial", href: "/estrategia-comercial" },
      { label: "Procesos comerciales y CRM", href: "/implementacion-procesos-comerciales" },
      { label: "Business Intelligence y Power BI", href: "/servicios/business-intelligence-power-bi" },
      { label: "Power BI para ventas", href: "/power-bi-ventas" },
    ],
  },
  {
    id: "04",
    name: "Operaciones",
    title: "Medir dónde se pierde margen y tiempo",
    body: "Cuando el problema está en la operación, lo medimos con Lean Six Sigma y te damos los números para decidir.",
    services: [{ label: "Consultoría operacional Lean Six Sigma", href: "/servicios/consultoria-operacional" }],
  },
]

const group = (id: string) => serviceGroups.find((g) => g.id === id)!.services

export const PHONE = "+56 9 3650 4772"
export const PHONE_HREF = "tel:+56936504772"
export const WHATSAPP_HREF = "https://wa.me/56936504772"

export const SOCIAL: NavLink[] = [
  { label: "LinkedIn", href: "https://www.linkedin.com/company/the-burn-consultoria-comercial-y-marketing/" },
  { label: "Instagram", href: "https://www.instagram.com/the.burn.cl/" },
]

/** Países donde trabajamos. La sede está en Santiago de Chile. */
export const COUNTRIES: { code: string; name: string; note?: string }[] = [
  { code: "CL", name: "Chile", note: "Sede · Santiago" },
  { code: "AR", name: "Argentina" },
  { code: "MX", name: "México" },
  { code: "PE", name: "Perú" },
  { code: "CO", name: "Colombia" },
  { code: "ES", name: "España" },
]

/** Menús desplegables del header (además de Servicios, que usa `serviceGroups`). */
import { industries } from "@/lib/industry-landings"

export type NavMenu = { id: string; label: string; links: (NavLink & { hint?: string })[] }

export const navMenus: NavMenu[] = [
  {
    id: "nosotros",
    label: "Nosotros",
    links: [
      { label: "Quiénes somos", href: "/nosotros", hint: "Un equipo de más de 20 personas" },
      { label: "Método", href: "/#metodo", hint: "Diagnóstico, implementación y acompañamiento" },
      { label: "Preguntas frecuentes", href: "/preguntas-frecuentes", hint: "Cómo trabajamos, plazos y precios" },
    ],
  },
  {
    id: "ia",
    label: "Implementación de IA",
    links: [
      { label: "Implementación de IA en empresas", href: "/servicios/implementacion-ia", hint: "Sistemas de IA a la medida" },
      { label: "Consultora de IA en Santiago", href: "/consultora-ia-santiago", hint: "Diagnóstico, piloto y escala" },
      { label: "Informes técnicos con IA", href: "/servicios/implementacion-ia/informes-tecnicos-con-ia" },
      { label: "Cotizaciones con IA", href: "/servicios/implementacion-ia/cotizaciones-con-ia" },
      { label: "Seguimiento de clientes con IA", href: "/servicios/implementacion-ia/seguimiento-de-clientes-con-ia" },
      { label: "Caso: informes de inspección con IA", href: "/casos/automatizacion-informes-inspeccion-ia" },
    ],
  },
  {
    id: "industrias",
    label: "Industrias",
    links: [
      ...industries.map((i) => ({ label: i.name, href: `/industrias/${i.slug}` })),
      { label: "Todas las industrias", href: "/industrias" },
    ],
  },
  {
    id: "recursos",
    label: "Recursos",
    links: [
      { label: "Blog", href: "/blog", hint: "Guías de IA, marketing y ventas B2B" },
      { label: "Diagnóstico exprés", href: "/diagnostico-expres", hint: "6 preguntas, resultado inmediato" },
      { label: "Diagnóstico de marketing, ventas e IA", href: "/diagnostico", hint: "3 semanas · $400.000 + IVA" },
    ],
  },
]

/** Enlaces directos del header y del menú móvil. */
export const mainNav: NavLink[] = [
  { label: "Casos", href: "/casos" },
  { label: "Diagnóstico", href: "/diagnostico" },
  { label: "Blog", href: "/blog" },
]

export const footerNav: { label: string; links: NavLink[] }[] = [
  {
    label: "Empresa",
    links: [
      { label: "Inicio", href: "/" },
      { label: "Quiénes somos", href: "/nosotros" },
      { label: "Preguntas frecuentes", href: "/preguntas-frecuentes" },
      { label: "Diagnóstico de marketing, ventas e IA", href: "/diagnostico" },
      { label: "Diagnóstico exprés", href: "/diagnostico-expres" },
      { label: "Casos", href: "/casos" },
      { label: "Industrias", href: "/industrias" },
      { label: "Blog", href: "/blog" },
      { label: "Contacto", href: "/contacto" },
    ],
  },
  {
    label: "IA y marketing",
    links: [...group("01").filter((l) => !l.href.startsWith("/casos")), { label: "Consultora de IA en Santiago", href: "/consultora-ia-santiago" }, ...group("02")],
  },
  {
    label: "Comercial y operaciones",
    links: [{ label: "Consultora comercial en Santiago", href: "/consultora-comercial-santiago" }, ...group("03"), ...group("04")],
  },
]
