"use client"

import { ContactForm } from "@/components/contact-form"

// Antes era el formulario de la home y /diagnostico; ahora se agenda directo con Cal.com.
type Props = {
  necesidad?: string
  telefono?: boolean
  pregunta?: { label: string; opciones: string[] }
}

export function ContactFormHome(_props: Props = {}) {
  return <ContactForm />
}
