'use client'

// Solo casos reales publicados en /casos. No agregar testimonios ni cifras sin verificar.
export function ProofSection() {
  return (
    <section className="bg-[#0A0A0A] py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <p
          className="text-[#B98B2E] text-xs sm:text-sm font-bold uppercase tracking-widest mb-4"
          style={{ fontFamily: 'var(--font-jetbrains-mono)' }}
        >
          Caso real · Implementación de IA
        </p>
        <p
          className="text-[#F5F1EA] font-black uppercase text-3xl sm:text-4xl leading-tight"
          style={{ fontFamily: 'var(--font-barlow-condensed)' }}
        >
          Informes técnicos: de hasta 2 horas de armado a{' '}
          <span className="text-[#FF4500]">10–15 minutos de revisión.</span>
        </p>
        <p className="text-[#F5F1EA]/80 mt-4" style={{ fontFamily: 'var(--font-barlow)' }}>
          Empresa de inspección de soldadura y END: un sistema con IA ordena las fotos de terreno, lee los valores y
          arma el borrador; el jefe técnico revisa y aprueba.
        </p>
        <a
          href="/casos/automatizacion-informes-inspeccion-ia"
          className="inline-block mt-6 text-[#F5F1EA] text-sm uppercase tracking-widest underline decoration-[#FF4500] underline-offset-4 hover:text-[#FF4500]"
          style={{ fontFamily: 'var(--font-jetbrains-mono)' }}
        >
          Leer el caso
        </a>
      </div>
    </section>
  )
}
