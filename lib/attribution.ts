/**
 * Origen del contacto: de dónde llegó la persona que llena un formulario.
 *
 * Guarda el primer toque (la primera visita registrada) y el último (la visita
 * con la que convirtió) en localStorage, para saber qué canal trae clientes:
 * UTM, gclid / fbclid, sitio de referencia y página de entrada.
 * Todo es best-effort: si el navegador bloquea el almacenamiento, el formulario
 * se envía igual, sin origen.
 */

const KEY = "tb-origen"
const PARAMS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const

export type Touch = Partial<Record<(typeof PARAMS)[number], string>> & {
  referrer?: string
  landing: string
  fecha: string
}

export type Origen = { primero?: Touch; ultimo?: Touch }

function read(): Origen {
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Origen) : {}
  } catch {
    return {}
  }
}

/** Se llama una vez por carga de página (ver components/attribution-capture.tsx). */
export function captureAttribution() {
  if (typeof window === "undefined") return
  const url = new URL(window.location.href)
  const touch: Touch = { landing: url.pathname, fecha: new Date().toISOString() }
  let hasCampaign = false
  for (const p of PARAMS) {
    const v = url.searchParams.get(p)
    if (v) {
      touch[p] = v.slice(0, 200)
      hasCampaign = true
    }
  }
  let externalReferrer = ""
  try {
    if (document.referrer && new URL(document.referrer).host !== url.host) {
      externalReferrer = new URL(document.referrer).host
      touch.referrer = externalReferrer
    }
  } catch {
    /* referrer inválido */
  }

  const stored = read()
  // Solo una visita nueva desde fuera (campaña o sitio externo) cambia el último toque;
  // navegar dentro del sitio no lo pisa.
  const isNewVisit = hasCampaign || !!externalReferrer
  const next: Origen = {
    primero: stored.primero ?? touch,
    ultimo: isNewVisit || !stored.ultimo ? touch : stored.ultimo,
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* almacenamiento bloqueado */
  }
}

/** Agrega el origen al cuerpo que se envía a /api/contact. */
export function withOrigin<T extends object>(body: T): T & { origen: Origen; pagina: string } {
  const pagina = typeof window === "undefined" ? "" : window.location.pathname
  return { ...body, origen: typeof window === "undefined" ? {} : read(), pagina }
}
