"use client"

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react"

/** Línea naranja fina arriba de la pantalla que avanza con la lectura. */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll()
  const reduce = useReducedMotion()
  const smooth = useSpring(scrollYProgress, { stiffness: 220, damping: 40, restDelta: 0.001 })
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-burn"
      style={{ scaleX: reduce ? scrollYProgress : smooth }}
    />
  )
}
