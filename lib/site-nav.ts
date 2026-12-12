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

export const mainNav: NavLink[] = [
  { label: "Método", href: "/#metodo" },
  { label: "Diagnóstico", href: "/diagnostico" },
  { label: "Casos", href: "/casos" },
  { label: "Blog", href: "/blog" },
]

export const footerNav: { label: string; links: NavLink[] }[] = [
  {
    label: "Empresa",
    links: [
      { label: "Inicio", href: "/" },
      { label: "Diagnóstico de marketing, ventas e IA", href: "/diagnostico" },
      { label: "Diagnóstico exprés", href: "/diagnostico-expres" },
      { label: "Casos", href: "/casos" },
      { label: "Blog", href: "/blog" },
      { label: "Contacto", href: "/contacto" },
    ],
  },
  {
    label: "IA y marketing",
    links: [...group("01").filter((l) => !l.href.startsWith("/casos")), ...group("02")],
  },
  {
    label: "Comercial y operaciones",
    links: [{ label: "Consultora comercial en Santiago", href: "/consultora-comercial-santiago" }, ...group("03"), ...group("04")],
  },
]
