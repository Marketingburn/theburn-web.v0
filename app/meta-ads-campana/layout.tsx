import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'IA, Marketing y Comercial para tu Empresa | The Burn',
  description: 'Conversemos 30 minutos sobre dónde la IA, el marketing y tu proceso comercial pueden hacer crecer tu empresa. Diagnóstico de 3 semanas: $400.000 + IVA.',
  // Landing exclusiva para tráfico pagado de Meta Ads: se mantiene fuera del
  // índice para no competir con /diagnostico-expres por las mismas keywords.
  robots: 'noindex, follow',
  alternates: {
    canonical: 'https://theburn.cl/meta-ads-campana',
  },
  openGraph: {
    title: 'IA, Marketing y Comercial para tu Empresa | The Burn',
    description: 'Implementación de IA a medida, marketing y consultoría comercial para empresas B2B en Chile.',
    type: 'website',
    locale: 'es_CL',
  },
}

export default function MetaAdsCampanaLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
