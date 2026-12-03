import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Diagnóstico de Marketing, Ventas e IA para Empresas | The Burn",
  description:
    "En 3 semanas revisamos marketing, proceso comercial y tareas que la IA puede automatizar. Roadmap con datos reales. $500.000 CLP + IVA.",
  alternates: {
    canonical: "https://theburn.cl/diagnostico",
  },
}

export default function DiagnosticoLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
