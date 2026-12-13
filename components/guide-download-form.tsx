"use client"

import { useState } from "react"
import { Download, LoaderCircle } from "lucide-react"
import { pushEvent } from "@/lib/analytics"
import { EMAIL } from "@/lib/site-nav"
import { withOrigin } from "@/lib/attribution"

const field =
  "mt-2 w-full rounded-md border border-[#cfc6b7] bg-[#f5f1ea] px-4 py-3 text-base text-[#171717] placeholder:text-[#78716c] transition-[border-color,box-shadow] duration-150 focus:border-[#171717] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e5532d]/40"

const label = "font-mono text-xs uppercase tracking-widest text-[#171717]"

type Props = {
  /** Nombre de la guía; llega en el correo como "necesidad". */
  guia: string
  /** Ruta pública del PDF. */
  pdf: string
}

/**
 * Formulario de descarga de una guía. Envía los datos a /api/contact (igual que el resto
 * del sitio), registra el evento en GTM y muestra el botón de descarga en la misma página.
 */
export function GuideDownloadForm({ guia, pdf }: Props) {
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle")

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const acepta = data.get("comunicaciones") === "si"
    const feria = String(data.get("feria") ?? "").trim()
    setStatus("sending")
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          withOrigin({
            nombre: String(data.get("nombre") ?? "").trim(),
            email: String(data.get("email") ?? "").trim(),
            empresa: String(data.get("empresa") ?? "").trim(),
            comentarios: `Cargo: ${String(data.get("cargo") ?? "").trim() || "No indicado"} · Próxima feria: ${feria || "No indicada"} · Acepta recibir comunicaciones: ${acepta ? "sí" : "no"}`,
            necesidad: `Descarga de guía: ${guia}`,
          }),
        ),
      })
      if (!res.ok) throw new Error(String(res.status))
      pushEvent("generate_lead", { form_type: "guia", guia })
      setStatus("done")
    } catch {
      setStatus("error")
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-lg border border-[#171717]/15 bg-white p-8" aria-live="polite">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#e5532d]">Listo</p>
        <h3 className="mt-3 text-3xl font-semibold tracking-[-0.04em]">Tu guía está lista para descargar.</h3>
        <p className="mt-4 leading-7 text-[#57534e]">Si tienes una feria en el calendario y quieres planificarla con nosotros, responde el correo que te llegó o escríbenos a {EMAIL}.</p>
        <a
          href={pdf}
          download
          onClick={() => pushEvent("file_download", { guia })}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#171717] px-6 py-3 text-sm font-semibold text-[#f5f1ea] transition hover:bg-[#e5532d]"
        >
          <Download aria-hidden className="size-4" />
          Descargar la guía (PDF)
        </a>
      </div>
    )
  }

  const sending = status === "sending"

  return (
    <form onSubmit={onSubmit} className="grid gap-5 rounded-lg border border-[#171717]/15 bg-white p-6 md:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="g-nombre" className={label}>Nombre</label>
          <input id="g-nombre" name="nombre" type="text" autoComplete="name" required className={field} />
        </div>
        <div>
          <label htmlFor="g-email" className={label}>Correo de trabajo</label>
          <input id="g-email" name="email" type="email" autoComplete="email" required className={field} />
        </div>
        <div>
          <label htmlFor="g-empresa" className={label}>Empresa</label>
          <input id="g-empresa" name="empresa" type="text" autoComplete="organization" required className={field} />
        </div>
        <div>
          <label htmlFor="g-cargo" className={label}>Cargo</label>
          <input id="g-cargo" name="cargo" type="text" autoComplete="organization-title" className={field} />
        </div>
      </div>
      <div>
        <label htmlFor="g-feria" className={label}>Próxima feria (opcional)</label>
        <input id="g-feria" name="feria" type="text" placeholder="Por ejemplo, Expomin 2027" className={field} />
      </div>
      <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-[#57534e]">
        <input type="checkbox" name="comunicaciones" value="si" className="mt-1 size-4 shrink-0 accent-[#e5532d]" />
        Acepto recibir contenidos y novedades de The Burn por correo. Puedo darme de baja cuando quiera.
      </label>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-6 py-3 text-sm font-semibold text-[#f5f1ea] transition hover:bg-[#e5532d] disabled:cursor-wait disabled:opacity-70"
        >
          {sending ? "Enviando" : "Descargar la guía"}
          {sending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
        </button>
        {status === "error" && (
          <p className="text-sm text-[#b83a1c]" aria-live="polite">
            No pudimos registrar tus datos. Escríbenos a{" "}
            <a className="underline underline-offset-4" href={`mailto:${EMAIL}`}>{EMAIL}</a> y te enviamos la guía.
          </p>
        )}
      </div>
      <p className="text-xs leading-5 text-[#78716c]">
        Usamos tus datos solo para enviarte la guía y, si lo aceptas, contenidos de The Burn. No los compartimos con terceros. Para pedir su eliminación, escríbenos a {EMAIL}.
      </p>
    </form>
  )
}
