"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { LoaderCircle } from "lucide-react"
import { pushEvent } from "@/lib/analytics"
import { EMAIL } from "@/lib/site-nav"
import { withOrigin } from "@/lib/attribution"

const field =
  "mt-2 w-full rounded-md border border-[#cfc6b7] bg-paper px-4 py-3 text-base text-ink placeholder:text-smoke/80 transition-[border-color,box-shadow] duration-150 focus:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-burn/40"

const label = "font-mono text-xs tracking-widest text-ink uppercase"

/**
 * Formulario mínimo del home. Usa la misma API que el resto del sitio (/api/contact),
 * registra el evento en GTM y lleva a /gracias, igual que el formulario anterior.
 */
type Props = {
  /** Texto que llega en el correo como "necesidad". */
  necesidad?: string
  /** Pide teléfono o WhatsApp (obligatorio). */
  telefono?: boolean
  /** Pregunta de selección única; la respuesta se suma a "necesidad". */
  pregunta?: { label: string; opciones: string[] }
}

export function ContactFormHome({
  necesidad = "Diagnóstico (formulario del home)",
  telefono = false,
  pregunta,
}: Props = {}) {
  const router = useRouter()
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const respuesta = String(data.get("pregunta") ?? "").trim()
    const necesidadFinal = respuesta ? `${necesidad} · ${pregunta?.label} ${respuesta}` : necesidad
    setStatus("sending")
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(withOrigin({
          nombre: String(data.get("nombre") ?? "").trim(),
          email: String(data.get("email") ?? "").trim(),
          ...(telefono && { whatsapp: String(data.get("whatsapp") ?? "").trim() }),
          comentarios: String(data.get("comentarios") ?? "").trim(),
          necesidad: necesidadFinal,
        })),
      })
      if (!res.ok) throw new Error(String(res.status))
      pushEvent("contact_form_submit", {
        form_type: "contact",
        necesidad: necesidad === "Diagnóstico (formulario del home)" ? "home" : necesidadFinal,
      })
      router.push("/gracias")
    } catch {
      setStatus("error")
    }
  }

  const sending = status === "sending"

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="nombre" className={label}>
            Nombre
          </label>
          <input id="nombre" name="nombre" type="text" autoComplete="name" required className={field} />
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Correo
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required className={field} />
        </div>
      </div>
      {telefono && (
        <div>
          <label htmlFor="whatsapp" className={label}>
            Teléfono o WhatsApp
          </label>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            required
            placeholder="+56 9 1234 5678"
            className={field}
          />
        </div>
      )}
      {pregunta && (
        <fieldset>
          <legend className={label}>{pregunta.label}</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {pregunta.opciones.map((op) => (
              <label
                key={op}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-[#cfc6b7] bg-paper px-4 py-3 text-base transition-colors duration-150 hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-cream"
              >
                <input type="radio" name="pregunta" value={op} className="size-4 accent-[#ff4500]" />
                {op}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label htmlFor="comentarios" className={label}>
          {pregunta ? "Cuéntanos tu caso (opcional)" : "Cuéntanos tu caso"}
        </label>
        <textarea
          id="comentarios"
          name="comentarios"
          rows={5}
          required={!pregunta}
          placeholder="Qué vende tu empresa, cómo llegan hoy los clientes y qué te gustaría ordenar primero."
          className={`${field} resize-y`}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={sending}
          className="btn-press group inline-flex h-13 items-center gap-2 rounded-full bg-ink px-7 font-heading text-lg font-bold tracking-wide text-cream uppercase hover:bg-burn hover:text-ink disabled:cursor-wait disabled:opacity-70"
        >
          {sending ? "Enviando" : "Enviar mensaje"}
          {sending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
        </button>
        <p className="text-sm text-smoke" aria-live="polite">
          {status === "error" ? (
            <span className="text-burn-text">
              No pudimos enviar el mensaje. Escríbenos a{" "}
              <a className="underline underline-offset-4" href={`mailto:${EMAIL}`}>
                {EMAIL}
              </a>
              .
            </span>
          ) : (
            <>
              O escríbenos directo a{" "}
              <a className="text-ink underline underline-offset-4" href={`mailto:${EMAIL}`}>
                {EMAIL}
              </a>
            </>
          )}
        </p>
      </div>
    </form>
  )
}
