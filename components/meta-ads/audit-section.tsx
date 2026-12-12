'use client'

export function AuditSection() {
  return (
    <section className="bg-[#0A0A0A] py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <h2
          className="font-black uppercase text-4xl sm:text-5xl text-[#F5F1EA] mb-12 text-center"
          style={{ fontFamily: 'var(--font-barlow-condensed)' }}
        >
          Lo que revisamos en el diagnóstico
        </h2>

        {/* Bitácora List */}
        <div className="space-y-6 mb-12">
          {[
            'BITÁCORA 01 // Implementación de IA (tareas repetitivas que hoy hace tu equipo y que la IA puede hacer por él)',
            'BITÁCORA 02 // Consultoría marketing y comercial',
            'BITÁCORA 03 // Power BI y datos (dashboards de ventas, costos y márgenes conectados a fuentes reales)',
            'BITÁCORA 04 // Publicidad digital (Meta, Google, LinkedIn)',
            'BITÁCORA 05 // Funnel de venta y automatización (roadmap de los primeros 30 días y 3 acciones de mejora priorizadas)',
            'BITÁCORA 06 // Mejora de procesos internos',
          ].map((item, idx) => (
            <div key={idx} className="flex gap-4">
              <span
                className="text-[#B98B2E] font-mono text-sm font-bold flex-shrink-0"
                style={{ fontFamily: 'var(--font-jetbrains-mono)' }}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>
              <p className="text-[#F5F1EA]" style={{ fontFamily: 'var(--font-barlow)' }}>
                {item}
              </p>
            </div>
          ))}
        </div>

        {/* Highlight Case */}
        <div className="bg-[#FF4500] p-8 sm:p-10 mt-12">
          <p className="text-[#0A0A0A] font-bold" style={{ fontFamily: 'var(--font-barlow)' }}>
            <span className="font-black" style={{ fontFamily: 'var(--font-barlow-condensed)' }}>
              Un retail especializado
            </span>
            {' '}que no sabía qué producto realmente dejaba margen hoy tiene un dashboard con ventas, stock y campañas conectados en un solo lugar.
          </p>
        </div>
      </div>
    </section>
  )
}
