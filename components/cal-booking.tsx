'use client'

import { useEffect, useId } from 'react'

// Calendario de Cal.com embebido. Las reuniones quedan en el Google Calendar conectado a la cuenta.
// Cuando alguien agenda, envía `generate_lead` al dataLayer (GTM → GA4 y Meta).

type CalApi = ((...args: unknown[]) => void) & { ns: Record<string, (...args: unknown[]) => void>; q?: unknown[]; loaded?: boolean }
declare global { interface Window { Cal?: CalApi; dataLayer?: Record<string, unknown>[] } }

const CAL_LINK = 'contacto-nueigy/30min'

function loadCal() {
  if (window.Cal) return
  /* Cargador oficial de Cal.com (embed.js) */
  ;(function (C: any, A: string, L: string) {
    const p = (a: any, ar: any) => { a.q.push(ar) }
    const d = C.document
    C.Cal = C.Cal || function (...ar: any[]) {
      const cal = C.Cal
      if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement('script')).src = A; cal.loaded = true }
      if (ar[0] === L) {
        const api: any = function (...a: any[]) { p(api, a) }
        const namespace = ar[1]
        api.q = api.q || []
        if (typeof namespace === 'string') { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ['initNamespace', namespace]) } else p(cal, ar)
        return
      }
      p(cal, ar)
    }
  })(window, 'https://app.cal.com/embed/embed.js', 'init')
}

export function CalBooking({ landing }: { landing: string }) {
  const id = `cal-inline-${useId().replace(/:/g, '')}`

  useEffect(() => {
    loadCal()
    const Cal = window.Cal!
    const ns = `agenda-${landing}`
    Cal('init', ns, { origin: 'https://app.cal.com' })
    const api = Cal.ns[ns]
    api('inline', { elementOrSelector: `#${id}`, calLink: CAL_LINK, config: { layout: 'month_view', theme: 'light', 'metadata[landing]': landing } })
    api('ui', { theme: 'light', layout: 'month_view', hideEventTypeDetails: true, cssVarsPerTheme: { light: { 'cal-brand': '#FF4500', 'cal-brand-text': '#FFFFFF' } } })
    let sent = false
    const onBooked = () => {
      if (sent) return
      sent = true
      window.dataLayer = window.dataLayer ?? []
      window.dataLayer.push({ event: 'generate_lead', landing, form_type: 'agenda_cal' })
    }
    api('on', { action: 'bookingSuccessfulV2', callback: onBooked })
    api('on', { action: 'bookingSuccessful', callback: onBooked })
  }, [id, landing])

  return <div id={id} className="mx-auto min-h-[480px] w-full max-w-[760px] overflow-auto rounded-2xl border border-[#E8E3DA] bg-white" />
}
