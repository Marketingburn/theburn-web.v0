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
  /** Una línea con lo que hicimos, para la tarjeta de la home. */
  queHicimos?: string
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
      "Una empresa chilena de inspección de soldadura y ensayos no destructivos (END) armaba a mano en Word unos 80 informes técnicos al mes, con fotos de terreno que llegaban por WhatsApp. Implementamos un sistema con IA que ordena esas fotos, lee los valores y arma el borrador en la plantilla del cliente; el jefe técnico lo revisa y lo aprueba. En el piloto, el armado de cada informe bajó de entre 20 minutos y 2 horas a 10–15 minutos de revisión, y se liberaron entre 45 y 50 horas de trabajo manual al mes. Redactar cada informe le tomaba al equipo entre 3 y 4 días hábiles; ahora el informe se redacta y se envía al cliente el mismo día.",
    problema:
      "Unos 80 informes técnicos al mes armados a mano en Word, con fotos de terreno que llegaban por WhatsApp.",
    contexto:
      "La empresa inspecciona soldaduras y hace ensayos no destructivos para clientes de minería e industria pesada en Chile: partículas magnéticas (MT), ultrasonido (UT), medición de durezas (MD), alivio de tensiones por vibración (ATV) y tracción de anclajes. Emite unos 80 informes técnicos al mes, de unos 7 tipos, armados a mano en su plantilla Word. El inspector de terreno manda las fotos por WhatsApp y en oficina cada informe toma entre 20 minutos y 2 horas de armado. Las tolvas de clientes mineros son entre 30 y 42 de esos informes al mes, y un informe MT de tolva llega a 32 páginas. El trabajo técnico estaba bien hecho: el tiempo se iba en ordenar fotos, transcribir valores escritos con plumón o en pantallas y pegar todo en la plantilla.",
    diagnostico:
      "En tres semanas revisamos página por página 11 informes reales de dos tolvas: 162 páginas y 179 fotos. Las fotos ya traen la evidencia: cliente, fecha, tolva y los valores escritos con plumón en la pieza o en la pantalla del equipo. Un sistema puede leerlas, ordenarlas y transcribirlas. Además, el largo del informe viene de la repetición: el mismo bloque (foto panorámica, tabla de resultados y foto de evidencia) se repite por cada sector. Por eso el piloto partió por las tolvas, el informe de mayor volumen.",
    estrategia:
      "No. Fue la regla de diseño desde el primer día: el cumplimiento lo declara el inspector y lo aprueba el jefe técnico. Cuando falta un dato o hay que confirmarlo, el sistema lo marca en vez de corregirlo solo. El sistema prepara; las personas deciden y firman.",
    implementacion:
      "El inspector manda las fotos a un bot de Telegram, con texto o notas de voz. La IA ordena las fotos por sector y ensayo, lee los valores escritos con plumón y los de las pantallas de los equipos, y revisa series, fechas, unidades y promedios. Para redactar, el sistema usa los informes anteriores de la empresa y los diagramas que deben seguir los informes y estudios. Con eso arma el borrador por bloques en la plantilla Word del cliente, para 5 tipos de informe: MT, UT, MD, ATV y tracción. El borrador trae una hoja de revisión: en rojo lo que falta y en amarillo lo que hay que confirmar. Cada orden de trabajo tiene estados (abierta, parcial, en revisión, aprobada, enviada) y avisa qué falta. El jefe técnico aprueba desde el celular, el correo al cliente queda en borrador y nada se envía solo. Todo queda archivado en el Drive de la empresa por cliente final y pieza.",
    resultado:
      "El piloto funcionó con informes reales de tolvas y el cliente lo confirmó. El sistema arma el borrador de los informes MT, MD, ATV y tracción a partir de las fotos de terreno, y el jefe técnico lo revisa y aprueba. El armado de cada informe bajó de entre 20 minutos y 2 horas a 10–15 minutos de revisión. Con eso se liberaron entre 45 y 50 horas de trabajo manual al mes en el equipo de oficina. Antes, redactar cada informe tomaba entre 3 y 4 días hábiles; ahora el equipo en terreno toma las fotografías y el informe se redacta y se envía al cliente el mismo día.",
    kpis: [
      "De 20 min–2 h de armado a 10–15 min de revisión por informe",
      "45–50 horas de trabajo manual menos al mes",
      "De 3–4 días hábiles de redacción a envío al cliente el mismo día",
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
      { valor: 3, hasta: 4, unidad: "días", detalle: "hábiles que tomaba redactar cada informe; ahora se envía al cliente el mismo día" },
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
        pregunta: "¿Cuánto se demora ahora la entrega del informe al cliente?",
        respuesta:
          "Antes, redactar cada informe tomaba entre 3 y 4 días hábiles. Ahora el equipo en terreno toma las fotografías, el sistema redacta el informe con los informes anteriores y los diagramas que debe seguir, y el informe se envía al cliente el mismo día, después de la aprobación del jefe técnico.",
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
    dateModifiedISO: "2026-12-12",
    queHicimos: "Sistema con IA que ordena las fotos, lee los valores y arma el borrador; el jefe técnico revisa y aprueba.",
  },

  {
    slug: "implantacion-colombia-maquinaria-envases",
    cliente: "Fabricante de maquinaria de envases",
    industria: "Producción de maquinaria de envases · Chile y Colombia",
    titulo: "Implantación en Colombia: más de 200 contactos de calidad desde la feria de llegada",
    seoTitle: "Implantación en Colombia con una feria B2B | The Burn",
    metaDescription:
      "Caso: un fabricante de maquinaria de envases con base en Chile llegó a Colombia con el lanzamiento de una máquina en una feria y obtuvo más de 200 contactos de calidad.",
    resumen:
      "Una empresa de producción de maquinaria de envases con base en Chile quería implantarse en Colombia con el lanzamiento de una máquina. Preparamos el lanzamiento y planificamos la llegada al mercado a través de una feria, con campañas estratégicas, la disposición de los elementos en la feria y una forma de control de la operación desde Chile hacia Latinoamérica. La feria de llegada generó más de 200 contactos de calidad.",
    problema: "Implantarse en Colombia con el lanzamiento de una máquina, controlando la operación desde Chile.",
    queHicimos: "Lanzamiento de la máquina con una feria como entrada, campañas estratégicas y control de la operación desde Chile.",
    contexto:
      "La empresa produce maquinaria de envases y quería abrir el mercado colombiano con el lanzamiento de una máquina. El desafío era llegar a un país nuevo con contactos de calidad desde el primer momento y mantener el control de la operación desde Chile.",
    diagnostico: "",
    estrategia: "",
    implementacion:
      "Preparamos el lanzamiento de la máquina y usamos una feria como puerta de entrada a Colombia. Diseñamos campañas estratégicas para la llegada, definimos la disposición de los elementos en la feria y dejamos una forma de control para seguir la operación desde Chile hacia Latinoamérica.",
    resultado: "La feria de llegada a Colombia generó más de 200 contactos de calidad.",
    kpis: ["Más de 200 contactos de calidad en la feria de llegada a Colombia"],
    tecnologia: [],
    aprendizajes: "",
    encabezados: {
      contexto: "¿Qué necesitaba la empresa?",
      implementacion: "¿Qué hicimos?",
      resultado: "¿Qué resultado tuvo?",
    },
    marcador: "Colombia · +200 contactos de calidad",
    faqs: [
      {
        pregunta: "¿Cómo entrar a un mercado nuevo como Colombia con una feria?",
        respuesta:
          "Preparando el lanzamiento antes de llegar: campañas estratégicas, la disposición de los elementos en la feria y una forma de controlar la operación desde el país de origen. En este caso, la feria de llegada generó más de 200 contactos de calidad.",
      },
    ],
    serviciosUtilizados: [
      { label: "Marketing ferial B2B", href: "/marketing-ferias-b2b" },
      { label: "Marketing y ventas B2B", href: "/agencia-marketing-ventas-b2b" },
      { label: "Estrategia comercial", href: "/estrategia-comercial" },
    ],
    dateISO: "2026-12-12",
  },
  {
    slug: "ecommerce-retorno-8x-optimizacion-marketing",
    cliente: "Ecommerce",
    industria: "Ecommerce",
    titulo: "Ecommerce: 80 % menos marketing digital y un retorno que pasó de negativo a 8x",
    seoTitle: "Ecommerce: −80 % de marketing digital, retorno 8x | The Burn",
    metaDescription:
      "Caso: un ecommerce que perdía dinero recortó un 80 % su marketing digital, optimizó su estrategia y su pricing, sumó un producto complementario y pasó de retorno negativo a 8x.",
    resumen:
      "Un ecommerce perdía dinero con su inversión en marketing digital. Recortamos un 80 % el marketing digital y optimizamos los recursos que quedaron, la estrategia y el pricing, y agregamos un producto complementario adecuado para su público. Aun con ese recorte, el retorno de la inversión pasó de negativo a 8x.",
    problema: "Un ecommerce que perdía dinero con su inversión en marketing digital.",
    queHicimos: "Recorte del 80 % del marketing digital, optimización de la estrategia y el pricing, y un producto complementario.",
    contexto: "La tienda invertía en marketing digital y perdía dinero: el retorno de la inversión era negativo.",
    diagnostico: "",
    estrategia: "",
    implementacion:
      "Recortamos un 80 % el marketing digital y optimizamos los recursos de marketing que quedaron. Además ajustamos la estrategia y el pricing de la tienda, y agregamos un producto complementario adecuado para su público.",
    resultado: "Aun con un 80 % menos de marketing digital, el retorno de la inversión pasó de negativo a 8x, con el producto adecuado para su público.",
    kpis: ["Retorno de la inversión: de negativo a 8x con un 80 % menos de marketing digital"],
    tecnologia: [],
    aprendizajes: "",
    encabezados: {
      contexto: "¿Qué problema tenía la tienda?",
      implementacion: "¿Qué hicimos?",
      resultado: "¿Qué resultado tuvo?",
    },
    marcador: "Marketing −80 % · Retorno: negativo → 8x",
    faqs: [
      {
        pregunta: "¿Se puede mejorar el retorno de un ecommerce sin invertir más en marketing digital?",
        respuesta:
          "En este caso sí. Recortamos un 80 % el marketing digital, optimizamos la estrategia y el pricing, y agregamos un producto complementario adecuado para el público de la tienda. El retorno de la inversión pasó de negativo a 8x.",
      },
    ],
    serviciosUtilizados: [
      { label: "Estrategia comercial", href: "/estrategia-comercial" },
      { label: "Funnel digital de performance", href: "/servicios/funnel-digital-performance" },
    ],
    dateISO: "2026-12-12",
  },
  {
    slug: "marketing-ferial-b2b-exponor",
    cliente: "Empresa B2B expositora en Exponor",
    industria: "Marketing ferial B2B · Exponor, Chile",
    titulo: "Exponor: marketing digital antes, durante y después de la feria",
    seoTitle: "Marketing ferial B2B en Exponor | The Burn",
    metaDescription:
      "Caso: cómo usamos el marketing digital antes, durante y después de Exponor para aprovechar la feria, conseguir contactos de calidad y seguir trabajándolos.",
    resumen:
      "Una empresa B2B que participa en Exponor quería que la feria rindiera más. Usamos el marketing digital como complemento de la feria en tres momentos: antes, para aprovecharla desde antes de llegar; durante, para conseguir contactos de calidad; y después, para seguir trabajando y mejorando esos contactos.",
    problema: "Sacarle más rendimiento a la participación en Exponor.",
    queHicimos: "Marketing digital antes, durante y después de la feria para conseguir y trabajar contactos de calidad.",
    contexto:
      "Participar en Exponor, la exhibición minera de Antofagasta, es una inversión importante para una empresa B2B. Su rendimiento depende de lo que se hace antes de llegar y de lo que pasa con los contactos después de la feria.",
    diagnostico: "",
    estrategia: "",
    implementacion:
      "Usamos el marketing digital como complemento de la feria en tres momentos. Antes, para aprovechar la feria desde antes de llegar. Durante, para conseguir contactos de calidad. Y después, para seguir trabajando y mejorando esos contactos.",
    resultado:
      "La feria dejó de ser un evento aislado: el marketing digital permitió aprovecharla desde antes de llegar, conseguir contactos de calidad durante la feria y seguir trabajándolos después.",
    kpis: ["Marketing digital antes, durante y después de la feria"],
    tecnologia: [],
    aprendizajes: "",
    encabezados: {
      contexto: "¿Qué buscaba la empresa?",
      implementacion: "¿Qué hicimos?",
      resultado: "¿Qué cambió?",
    },
    faqs: [
      {
        pregunta: "¿Cómo complementar una feria B2B con marketing digital?",
        respuesta:
          "En tres momentos: antes, para aprovechar la feria desde antes de llegar; durante, para conseguir contactos de calidad; y después, para seguir trabajando y mejorando esos contactos.",
      },
    ],
    serviciosUtilizados: [
      { label: "Marketing ferial B2B", href: "/marketing-ferias-b2b" },
      { label: "Marketing y ventas B2B", href: "/agencia-marketing-ventas-b2b" },
      { label: "Funnel digital de performance", href: "/servicios/funnel-digital-performance" },
    ],
    dateISO: "2026-12-12",
  },
  {
    slug: "gestion-de-flota-analisis-de-datos",
    cliente: "Empresa con flota de vehículos",
    industria: "Gestión de flota",
    titulo: "Gestión de flota: el análisis que detectó sobreusos y evitó multas",
    seoTitle: "Gestión de flota con análisis de datos | The Burn",
    metaDescription:
      "Caso: el análisis de una flota detectó kilometraje fuera de horario, kilometraje excesivo y uso excesivo de taxis, y permitió reducir considerablemente su costo.",
    resumen:
      "Una empresa con flota de vehículos no sabía qué vehículos, rutas, horarios y personas concentraban el uso. El análisis detectó usos mayores de producto, kilometraje fuera de horario, kilometraje excesivo y uso excesivo de taxis. Con esos hallazgos implementamos sistemas para regularizar el uso y evitar multas, y el costo de la flota se redujo considerablemente.",
    problema: "Costos de flota altos sin saber dónde se originaban.",
    queHicimos: "Análisis de vehículos, rutas, horarios y personas, y sistemas para regularizar el uso y evitar multas.",
    contexto:
      "La empresa opera una flota de vehículos y no tenía visibilidad de qué vehículos, rutas, horarios y personas concentraban el uso y el costo.",
    diagnostico:
      "El análisis detectó usos mayores de producto, kilometraje fuera de horario, kilometraje excesivo y uso excesivo de taxis. Además identificó qué vehículos, qué rutas, qué horarios y qué personas concentraban el kilometraje.",
    estrategia: "",
    implementacion: "Con esos hallazgos implementamos sistemas para regularizar el uso de la flota y evitar multas.",
    resultado: "El costo de la flota se redujo considerablemente.",
    kpis: ["Costo de la flota reducido considerablemente"],
    tecnologia: [],
    aprendizajes: "",
    encabezados: {
      contexto: "¿Qué problema tenía la empresa?",
      diagnostico: "¿Qué detectó el análisis?",
      implementacion: "¿Qué hicimos?",
      resultado: "¿Qué resultado tuvo?",
    },
    faqs: [
      {
        pregunta: "¿Qué puede detectar un análisis de datos de flota?",
        respuesta:
          "En este caso detectó usos mayores de producto, kilometraje fuera de horario, kilometraje excesivo y uso excesivo de taxis, e identificó qué vehículos, rutas, horarios y personas concentraban el kilometraje.",
      },
    ],
    serviciosUtilizados: [
      { label: "Business Intelligence y Power BI", href: "/servicios/business-intelligence-power-bi" },
      { label: "Consultoría operacional Lean Six Sigma", href: "/servicios/consultoria-operacional" },
    ],
    dateISO: "2026-12-12",
  },
]

/** Casos publicados: los únicos que se muestran y entran al sitemap. */
export const caseStudies: CaseStudy[] = allCaseStudies.filter((c) => !c.borrador)

/** Casos en preparación (uso interno, no se renderizan). Para preparar uno, agrégalo con `borrador: true`. */
export const caseStudyDrafts: CaseStudy[] = allCaseStudies.filter((c) => c.borrador)

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
  return caseStudies.find((c) => c.slug === slug)
}
