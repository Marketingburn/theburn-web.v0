export interface CaseFaq {
  pregunta: string
  respuesta: string
}

export interface CaseStudy {
  slug: string
  /**
   * Caso en preparación. No aparece en /casos, en la home, en el sitemap ni tiene página.
   * Se quita cuando el cliente confirma los datos y autoriza publicar.
   */
  borrador?: boolean
  cliente: string
  industria: string
  problema: string
  contexto: string
  diagnostico: string
  estrategia: string
  implementacion: string
  tecnologia: string[]
  resultado: string
  kpis: string[]
  aprendizajes: string
  serviciosUtilizados: { label: string; href: string }[]
  dateISO: string
  dateModifiedISO?: string
  /** H1 de la página y titular del Article. Si falta, se usa `cliente`. */
  titulo?: string
  /** <title> de la página. Si falta, se usa "Caso de éxito: {cliente} | The Burn". */
  seoTitle?: string
  /** Meta description. Si falta, se usa `resultado`. */
  metaDescription?: string
  /** Párrafo-resumen inicial que se entiende solo (respuesta primero). */
  resumen?: string
  /** H2 por sección (por ejemplo en forma de pregunta). Si falta, se usa el rótulo por defecto. */
  encabezados?: Partial<
    Record<"contexto" | "diagnostico" | "estrategia" | "implementacion" | "resultado" | "aprendizajes", string>
  >
  /** Preguntas frecuentes: se muestran en la página y generan FAQPage. */
  faqs?: CaseFaq[]
  /** Marcador corto bajo el H1 (mono, animado). Solo cifras ya publicadas en el caso. */
  marcador?: string
  /** Cifras para los contadores animados. Si falta, se muestran los `kpis` como texto. */
  cifras?: CaseCifra[]
  /** Gráfico antes/después en minutos. Solo datos medidos. */
  comparacion?: CaseComparacion
  /** Pasos del sistema para el diagrama de flujo. `destacado` marca el paso humano. */
  flujo?: { titulo: string; detalle: string; destacado?: boolean }[]
}

export type CaseCifra = {
  valor: number
  /** Extremo superior si la cifra es un rango (por ejemplo 10–15). */
  hasta?: number
  unidad: string
  detalle: string
}

export type CaseComparacion = {
  titulo: string
  /** Máximo del eje, en minutos. */
  escalaMax: number
  antes: { etiqueta: string; desde: number; hasta: number; texto: string }
  despues: { etiqueta: string; valor: number; hasta?: number; texto: string }
  nota?: string
}

/**
 * Casos de éxito publicados. Cada caso usa solo datos reales confirmados por el
 * cliente. NO agregar casos con datos inventados, aproximados o de ejemplo, y
 * no publicar el nombre del cliente sin su autorización.
 */
const allCaseStudies: CaseStudy[] = [
  {
    slug: "automatizacion-informes-inspeccion-ia",
    cliente: "Empresa de inspección de soldadura y END",
    industria: "Inspección de soldadura y ensayos no destructivos (END) · Minería e industria pesada · Chile",
    titulo: "Informes de inspección con IA: de hasta 2 horas de armado a 10–15 minutos de revisión",
    seoTitle: "Automatización de informes de inspección con IA | The Burn",
    metaDescription:
      "Caso: una empresa chilena de inspección de soldadura y END pasó de 20 min–2 h de armado por informe a 10–15 min de revisión con IA.",
    resumen:
      "Una empresa chilena de inspección de soldadura y ensayos no destructivos (END) armaba a mano en Word unos 80 informes técnicos al mes, con fotos de terreno que llegaban por WhatsApp. Implementamos un sistema con IA que ordena esas fotos, lee los valores y arma el borrador en la plantilla del cliente; el jefe técnico lo revisa y lo aprueba. En el piloto, el armado de cada informe bajó de entre 20 minutos y 2 horas a 10–15 minutos de revisión, y se liberaron entre 45 y 50 horas de trabajo manual al mes.",
    problema:
      "Unos 80 informes técnicos al mes armados a mano en Word, con fotos de terreno que llegaban por WhatsApp.",
    contexto:
      "La empresa inspecciona soldaduras y hace ensayos no destructivos para clientes de minería e industria pesada en Chile: partículas magnéticas (MT), ultrasonido (UT), medición de durezas (MD), alivio de tensiones por vibración (ATV) y tracción de anclajes. Emite unos 80 informes técnicos al mes, de unos 7 tipos, armados a mano en su plantilla Word. El inspector de terreno manda las fotos por WhatsApp y en oficina cada informe toma entre 20 minutos y 2 horas de armado. Las tolvas de clientes mineros son entre 30 y 42 de esos informes al mes, y un informe MT de tolva llega a 32 páginas. El trabajo técnico estaba bien hecho: el tiempo se iba en ordenar fotos, transcribir valores escritos con plumón o en pantallas y pegar todo en la plantilla.",
    diagnostico:
      "En tres semanas revisamos página por página 11 informes reales de dos tolvas: 162 páginas y 179 fotos. Las fotos ya traen la evidencia: cliente, fecha, tolva y los valores escritos con plumón en la pieza o en la pantalla del equipo. Un sistema puede leerlas, ordenarlas y transcribirlas. Además, el largo del informe viene de la repetición: el mismo bloque (foto panorámica, tabla de resultados y foto de evidencia) se repite por cada sector. Por eso el piloto partió por las tolvas, el informe de mayor volumen.",
    estrategia:
      "No. Fue la regla de diseño desde el primer día: el cumplimiento lo declara el inspector y lo aprueba el jefe técnico. Cuando falta un dato o hay que confirmarlo, el sistema lo marca en vez de corregirlo solo. El sistema prepara; las personas deciden y firman.",
    implementacion:
      "El inspector manda las fotos a un bot de Telegram, con texto o notas de voz. La IA ordena las fotos por sector y ensayo, lee los valores escritos con plumón y los de las pantallas de los equipos, y revisa series, fechas, unidades y promedios. Con eso arma el borrador por bloques en la plantilla Word del cliente, para 5 tipos de informe: MT, UT, MD, ATV y tracción. El borrador trae una hoja de revisión: en rojo lo que falta y en amarillo lo que hay que confirmar. Cada orden de trabajo tiene estados (abierta, parcial, en revisión, aprobada, enviada) y avisa qué falta. El jefe técnico aprueba desde el celular, el correo al cliente queda en borrador y nada se envía solo. Todo queda archivado en el Drive de la empresa por cliente final y pieza.",
    resultado:
      "El piloto funcionó con informes reales de tolvas y el cliente lo confirmó. El sistema arma el borrador de los informes MT, MD, ATV y tracción a partir de las fotos de terreno, y el jefe técnico lo revisa y aprueba. El armado de cada informe bajó de entre 20 minutos y 2 horas a 10–15 minutos de revisión. Con eso se liberaron entre 45 y 50 horas de trabajo manual al mes en el equipo de oficina.",
    kpis: [
      "De 20 min–2 h de armado a 10–15 min de revisión por informe",
      "45–50 horas de trabajo manual menos al mes",
      "5 tipos de informe en la plantilla Word del cliente",
      "162 páginas y 179 fotos analizadas en el diagnóstico",
    ],
    tecnologia: [
      "Telegram",
      "IA de visión para leer fotos",
      "Transcripción de voz",
      "Python",
      "Word (plantillas del cliente)",
      "Google Drive",
      "Gmail (borradores)",
    ],
    aprendizajes:
      "Lo caro no era la parte técnica, sino el armado repetitivo. Conviene partir por el informe de mayor volumen antes que por todos los tipos. Y la confianza del cliente sube cuando la IA marca dudas en vez de corregir sola, y cuando nada sale sin aprobación humana.",
    encabezados: {
      contexto: "¿Qué problema tenía la empresa?",
      diagnostico: "¿Qué encontramos en el diagnóstico?",
      estrategia: "¿La IA decide si un informe cumple?",
      implementacion: "¿Cómo funciona el sistema?",
      resultado: "¿Qué resultados dio el piloto?",
      aprendizajes: "¿Qué aprendimos?",
    },
    marcador: "Armado: hasta 2 h · Revisión: 10–15 min",
    cifras: [
      { valor: 10, hasta: 15, unidad: "min", detalle: "de revisión por informe, antes de 20 min a 2 h de armado" },
      { valor: 45, hasta: 50, unidad: "h", detalle: "de trabajo manual menos al mes" },
      { valor: 5, unidad: "tipos", detalle: "de informe en la plantilla Word del cliente" },
      { valor: 179, unidad: "fotos", detalle: "y 162 páginas analizadas en el diagnóstico" },
    ],
    comparacion: {
      titulo: "Tiempo por informe",
      escalaMax: 120,
      antes: { etiqueta: "Antes · armado a mano", desde: 20, hasta: 120, texto: "20 min – 2 h" },
      despues: { etiqueta: "Después · revisión del borrador", valor: 10, hasta: 15, texto: "10–15 min" },
      nota: "Medido en el piloto con informes reales. Antes se armaba el informe completo; ahora el jefe técnico revisa el borrador que arma el sistema.",
    },
    flujo: [
      { titulo: "Fotos de terreno", detalle: "El inspector manda las fotos a un bot de Telegram, con texto o notas de voz." },
      { titulo: "La IA ordena y lee", detalle: "Ordena las fotos por sector y ensayo, lee los valores y revisa series, fechas, unidades y promedios." },
      { titulo: "Borrador en la plantilla", detalle: "Arma el informe en la plantilla Word del cliente, con lo que falta en rojo y lo que hay que confirmar en amarillo." },
      { titulo: "El jefe técnico aprueba", detalle: "Revisa y aprueba desde el celular. El correo al cliente queda en borrador y nada se envía solo.", destacado: true },
    ],
    faqs: [
      {
        pregunta: "¿Se puede automatizar un informe de inspección con IA sin perder control técnico?",
        respuesta:
          "Sí, si la IA solo prepara el borrador. En este caso ordena las fotos, lee los valores y arma el Word; el inspector declara el resultado y el jefe técnico aprueba y firma.",
      },
      {
        pregunta: "¿Qué tipos de informe se pueden automatizar?",
        respuesta:
          "El sistema arma informes de partículas magnéticas (MT), ultrasonido (UT), medición de durezas (MD), alivio de tensiones por vibración (ATV) y tracción de anclajes, en la plantilla Word que la empresa ya usaba. Rinde más en informes que repiten el mismo bloque por sector, como los de tolvas mineras.",
      },
      {
        pregunta: "¿Cuánto tiempo ahorra automatizar los informes técnicos?",
        respuesta:
          "En el piloto, el armado de cada informe pasó de entre 20 minutos y 2 horas a 10–15 minutos de revisión. En total se liberaron entre 45 y 50 horas de trabajo manual al mes en el equipo de oficina.",
      },
      {
        pregunta: "¿Qué cambia para el inspector de terreno?",
        respuesta:
          "Manda las fotos a un bot de Telegram, con texto o notas de voz. El sistema lee lo escrito con plumón en la pieza y en las pantallas de los equipos.",
      },
    ],
    serviciosUtilizados: [
      { label: "Implementación de IA en empresas", href: "/servicios/implementacion-ia" },
      { label: "Consultoría operacional Lean Six Sigma", href: "/servicios/consultoria-operacional" },
      { label: "Automatización comercial", href: "/automatizacion-comercial" },
    ],
    dateISO: "2026-12-02",
  },

  // ── Casos en preparación (borrador: true) ─────────────────────────────────
  // Estructura lista para completar con las respuestas del cliente.
  // NO agregar cifras, nombres ni resultados hasta tenerlos confirmados.
  ...(
    [
      ["empresa-migra-a-colombia", "Expansión de una empresa a Colombia", "Comercial e internacionalización"],
      ["informes-y-analisis-con-ia", "Informes y análisis con IA, con mejoras implementadas", "IA y datos"],
      ["rentabilidad-marketing-ferial-exponor", "Rentabilidad del marketing ferial B2B en Exponor", "Marketing B2B y ferias"],
      ["mas-ventas-con-menos-marketing-digital", "Más ventas recortando el marketing digital y enfocándose en la oferta", "Estrategia comercial"],
      ["informes-que-detectan-perdidas-y-multas", "Informes que detectan a tiempo pérdidas de presupuestos, contratos y multas de flota", "IA, datos y operaciones"],
    ] as const
  ).map(([slug, titulo, industria]) => ({
    slug,
    borrador: true,
    titulo,
    cliente: "PENDIENTE",
    industria,
    problema: "PENDIENTE",
    contexto: "PENDIENTE",
    diagnostico: "PENDIENTE",
    estrategia: "PENDIENTE",
    implementacion: "PENDIENTE",
    tecnologia: [],
    resultado: "PENDIENTE",
    kpis: [],
    aprendizajes: "PENDIENTE",
    serviciosUtilizados: [],
    dateISO: "2026-12-12",
  })),
]

/** Casos publicados: los únicos que se muestran y entran al sitemap. */
export const caseStudies: CaseStudy[] = allCaseStudies.filter((c) => !c.borrador)

/** Casos en preparación (uso interno, no se renderizan). */
export const caseStudyDrafts: CaseStudy[] = allCaseStudies.filter((c) => c.borrador)

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
  return caseStudies.find((c) => c.slug === slug)
}
