"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import * as Dialog from "@radix-ui/react-dialog"
import { ChevronDown, Mail, MapPin, Menu, MessageCircle, Phone, X } from "lucide-react"
import { Logo } from "@/components/site/logo"
import { TrackedLink } from "@/components/tracked-link"
import {
  EMAIL,
  PHONE,
  PHONE_HREF,
  WHATSAPP_HREF,
  mainNav,
  navMenus,
  serviceGroups,
  type NavMenu,
} from "@/lib/site-nav"
import { cn } from "@/lib/utils"

type HeaderProps = {
  /** Fondo transparente mientras no hay scroll (solo en páginas con hero claro). */
  transparentAtTop?: boolean
  /** Destino del botón principal. En el home baja al formulario. */
  ctaHref?: string
}

/**
 * Header en dos niveles (desde lg): barra superior de contacto y barra principal con
 * menús desplegables. La barra superior mide h-8; el espaciador del mismo alto empuja
 * el contenido para que las páginas, pensadas para un header de h-16, no queden tapadas.
 */
export function SiteHeader({ transparentAtTop = false, ctaHref = "/diagnostico" }: HeaderProps) {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Cerrar menús al cambiar de página
  useEffect(() => {
    setOpen(null)
    setMenuOpen(false)
  }, [pathname])

  // Desplegables: cerrar con clic afuera o Escape
  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpen(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const id = open
        setOpen(null)
        navRef.current?.querySelector<HTMLButtonElement>(`[aria-controls="menu-${id}"]`)?.focus()
      }
    }
    document.addEventListener("pointerdown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const solid = !transparentAtTop || scrolled || open !== null
  const linkClass =
    "font-mono text-[11px] tracking-wide text-ink/75 uppercase xl:text-xs xl:tracking-wider transition-colors duration-150 hover:text-ink"
  const toggle = (id: string) => setOpen((v) => (v === id ? null : id))
  const panelClass =
    "tb-pop absolute top-full mt-3 overflow-hidden rounded-lg border border-chart-line bg-paper shadow-[0_24px_48px_-24px_rgb(10_10_10/0.35)]"

  const trigger = (id: string, label: string) => (
    <button
      type="button"
      aria-expanded={open === id}
      aria-controls={`menu-${id}`}
      onClick={() => toggle(id)}
      className={cn(linkClass, "inline-flex h-10 cursor-pointer items-center gap-1 whitespace-nowrap")}
    >
      {label}
      <ChevronDown aria-hidden className={cn("size-3.5 transition-transform duration-200", open === id && "rotate-180")} />
    </button>
  )

  const simpleMenu = (menu: NavMenu) => (
    <div className="relative">
      {trigger(menu.id, menu.label)}
      <div id={`menu-${menu.id}`} data-open={open === menu.id} className={cn(panelClass, "left-[-1.25rem] w-[22rem] p-2")}>
        <ul>
          {menu.links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                tabIndex={open === menu.id ? undefined : -1}
                className="flex flex-col rounded-md px-3 py-2.5 transition-colors duration-150 hover:bg-cream hover:text-burn-text"
              >
                <span className="text-[15px] leading-snug font-medium">{l.label}</span>
                {l.hint && <span className="mt-0.5 text-[13px] leading-snug text-smoke">{l.hint}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )

  const [nosotros, ia, industriasMenu, recursos] = navMenus

  return (
    <>
      {/* Espaciador para la barra superior (solo desde lg) */}
      <div aria-hidden className="hidden h-8 lg:block" />
      <header
        data-tb
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-200",
          solid ? "border-chart-line bg-cream/90 backdrop-blur-md" : "border-transparent bg-transparent",
        )}
      >
        {/* Barra superior */}
        <div className="hidden h-8 border-b border-cream/10 bg-ink text-cream lg:block">
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-5 font-mono text-[11px] tracking-wider uppercase md:px-8">
            <p className="flex items-center gap-2 text-cream/70">
              <MapPin aria-hidden className="size-3.5 text-burn" />
              Santiago, Chile · IA, marketing y comercial B2B
            </p>
            <ul className="flex items-center gap-6">
              <li>
                <a href={PHONE_HREF} className="flex items-center gap-1.5 text-cream/80 transition-colors hover:text-burn">
                  <Phone aria-hidden className="size-3.5" />
                  {PHONE}
                </a>
              </li>
              <li>
                <a href={`mailto:${EMAIL}`} className="flex items-center gap-1.5 normal-case text-cream/80 transition-colors hover:text-burn">
                  <Mail aria-hidden className="size-3.5" />
                  {EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Barra principal */}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
          <div className="shrink-0 whitespace-nowrap">
            <Logo />
          </div>

          <nav ref={navRef} aria-label="Principal" className="hidden items-center gap-4 lg:flex xl:gap-7">
            {simpleMenu(nosotros)}

            <div className="relative">
              {trigger("servicios", "Servicios")}
              <div id="menu-servicios" data-open={open === "servicios"} className={cn(panelClass, "left-[-1.5rem] w-[54rem]")}>
                <div className="grid grid-cols-2 gap-px bg-chart-line">
                  {serviceGroups.map((g) => (
                    <div key={g.id} className="bg-paper p-5">
                      <p className="font-mono text-[11px] tracking-widest text-smoke uppercase">
                        {g.id} · {g.name}
                      </p>
                      <ul className="mt-3">
                        {g.services.map((s) => (
                          <li key={s.href}>
                            <Link
                              href={s.href}
                              tabIndex={open === "servicios" ? undefined : -1}
                              className="flex min-h-10 items-center py-1.5 text-[15px] leading-snug font-medium transition-colors duration-150 hover:text-burn-text"
                            >
                              {s.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <Link
                  href="/diagnostico"
                  tabIndex={open === "servicios" ? undefined : -1}
                  className="flex items-center justify-between border-t border-chart-line bg-ink px-5 py-4 text-cream"
                >
                  <span>
                    <span className="block font-heading text-xl font-bold tracking-wide uppercase">
                      Diagnóstico de marketing, ventas e IA
                    </span>
                    <span className="font-mono text-[11px] tracking-widest text-cream/65 uppercase">
                      3 semanas · $500.000 + IVA
                    </span>
                  </span>
                </Link>
              </div>
            </div>

            {simpleMenu(ia)}

            {simpleMenu(industriasMenu)}

            <Link href="/casos" className={linkClass}>
              Casos
            </Link>

            {simpleMenu(recursos)}
          </nav>

          <div className="flex items-center gap-2">
            <TrackedLink
              href={WHATSAPP_HREF}
              target="_blank"
              rel="noopener noreferrer"
              event="whatsapp_click"
              eventParams={{ location: "header" }}
              className="btn-press hidden h-10 items-center gap-2 rounded-full border border-ink/20 px-4 font-heading text-base font-bold tracking-wide uppercase hover:border-ink xl:inline-flex"
            >
              <MessageCircle aria-hidden className="size-4" />
              WhatsApp
            </TrackedLink>
            <Link
              href={ctaHref}
              className="btn-press hidden h-10 shrink-0 items-center rounded-full bg-burn px-4 font-heading xl:px-5 text-base font-bold tracking-wide whitespace-nowrap text-ink uppercase hover:bg-ink hover:text-cream sm:inline-flex"
            >
              Agendar Diagnóstico
            </Link>

            <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
              <Dialog.Trigger
                className="btn-press inline-flex size-11 items-center justify-center rounded-full border border-ink/15 lg:hidden"
                aria-label="Abrir menú"
              >
                <Menu className="size-5" aria-hidden />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="tb-overlay fixed inset-0 z-[10000] bg-ink/40" />
                <Dialog.Content
                  data-tb
                  className="tb-sheet fixed inset-y-0 right-0 z-[10001] flex w-[88vw] max-w-sm flex-col overflow-y-auto border-l border-chart-line bg-cream"
                >
                  <Dialog.Title className="sr-only">Menú</Dialog.Title>
                  <Dialog.Description className="sr-only">Navegación principal de The Burn</Dialog.Description>
                  <div className="flex h-16 shrink-0 items-center justify-between px-6">
                    <span className="font-mono text-xs tracking-widest text-smoke uppercase">Menú</span>
                    <Dialog.Close
                      className="btn-press inline-flex size-11 items-center justify-center rounded-full border border-ink/15"
                      aria-label="Cerrar menú"
                    >
                      <X className="size-5" aria-hidden />
                    </Dialog.Close>
                  </div>

                  <nav aria-label="Menú móvil" className="chart-grid flex flex-1 flex-col px-6 pb-8">
                    {mainNav.map((item, i) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-baseline gap-4 border-b border-chart-line py-4 font-heading text-4xl font-extrabold uppercase"
                      >
                        <span className="font-mono text-xs font-normal text-smoke">0{i + 1}</span>
                        {item.label}
                      </Link>
                    ))}

                    {[
                      { label: "Implementación de IA", links: ia.links },
                      { label: "Servicios", links: serviceGroups.flatMap((g) => g.services) },
                      { label: "Industrias", links: industriasMenu.links },
                      { label: "Nosotros", links: nosotros.links },
                    ].map((section) => (
                      <div key={section.label}>
                        <p className="mt-8 font-mono text-xs tracking-widest text-smoke uppercase">{section.label}</p>
                        <ul className="mt-2">
                          {section.links
                            .filter((l, i, arr) => arr.findIndex((x) => x.href === l.href) === i)
                            .map((s) => (
                              <li key={s.href}>
                                <Link
                                  href={s.href}
                                  onClick={() => setMenuOpen(false)}
                                  className="flex min-h-11 items-center border-b border-chart-line/70 py-2 font-medium"
                                >
                                  {s.label}
                                </Link>
                              </li>
                            ))}
                        </ul>
                      </div>
                    ))}

                    <Link
                      href={ctaHref}
                      onClick={() => setMenuOpen(false)}
                      className="btn-press mt-8 inline-flex h-14 shrink-0 items-center justify-center rounded-full bg-burn font-heading text-lg font-bold tracking-wide text-ink uppercase"
                    >
                      Agendar Diagnóstico
                    </Link>
                    <a
                      href={WHATSAPP_HREF}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-press mt-3 inline-flex h-14 shrink-0 items-center justify-center gap-2 rounded-full border border-ink/20 font-heading text-lg font-bold tracking-wide uppercase"
                    >
                      <MessageCircle aria-hidden className="size-5" />
                      WhatsApp
                    </a>
                    <a href={PHONE_HREF} className="mt-6 font-mono text-xs tracking-wider text-ink/70 uppercase">
                      {PHONE} · {EMAIL}
                    </a>
                  </nav>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </div>
      </header>
    </>
  )
}
