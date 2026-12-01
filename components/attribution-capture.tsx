"use client"

import { useEffect } from "react"
import { captureAttribution } from "@/lib/attribution"

/** Registra el origen de la visita al cargar el sitio. No pinta nada. */
export function AttributionCapture() {
  useEffect(() => {
    captureAttribution()
  }, [])
  return null
}
