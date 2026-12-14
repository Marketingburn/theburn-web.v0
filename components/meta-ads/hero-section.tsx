'use client'

import { CalBooking } from '../cal-booking'

export function HeroSection() {
  return (
    <section className="bg-[#F5F1EA] pt-16 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Headline - Burn reveal animation */}
        <h1
          className="font-black uppercase text-4xl sm:text-5xl lg:text-6xl text-[#0A0A0A] mb-6 leading-tight text-center burn-reveal"
          style={{ fontFamily: 'var(--font-barlow-condensed)', letterSpacing: '-0.02em' }}
        >
          Ordena y escala tu empresa con IA, marketing y un proceso comercial que funcione
        </h1>

        {/* Subtitle */}
        <p
          className="text-center text-lg sm:text-xl text-[#D6862C] font-bold mb-10"
          style={{ fontFamily: 'var(--font-barlow)' }}
        >
          Conversemos 30 minutos, sin costo. Si vemos cómo ayudarte, te proponemos por dónde partir.
        </p>

        {/* Agendamiento directo (Cal.com) */}
        <div id="agendar" className="scroll-mt-16">
          <CalBooking landing="meta-ads-campana" />
        </div>
      </div>
    </section>
  )
}
