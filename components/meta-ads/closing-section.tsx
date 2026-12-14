'use client'

export function ClosingSection() {
  return (
    <section className="bg-[#0A0A0A] py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Manifesto */}
        <h2
          className="font-black uppercase text-4xl sm:text-5xl lg:text-6xl text-white text-center mb-16 leading-tight"
          style={{ fontFamily: 'var(--font-barlow-condensed)', letterSpacing: '-0.02em' }}
        >
          Quemamos los barcos. Avanzamos sin vuelta atrás.
        </h2>

        {/* Lleva al calendario del inicio */}
        <div className="text-center mb-8">
          <a
            href="#agendar"
            className="inline-block bg-[#FF4500] hover:bg-[#A02C00] text-white font-black py-4 px-8 uppercase tracking-widest transition-colors"
            style={{ fontFamily: 'var(--font-barlow-condensed)' }}
          >
            Agendar conversación de 30 minutos
          </a>
        </div>

        {/* Badge */}
        <div className="text-center">
          <p
            className="text-[#FF4500] font-bold text-sm uppercase tracking-widest"
            style={{ fontFamily: 'var(--font-jetbrains-mono)' }}
          >
            Diagnóstico de 3 semanas · $400.000 + IVA
          </p>
        </div>
      </div>
    </section>
  )
}
