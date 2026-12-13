import type { Metadata } from "next"
import { buildLandingMetadata } from "@/lib/transactional-landings"

export const metadata: Metadata = buildLandingMetadata("marketing-ferias-b2b")
export default function Layout({ children }: { children: React.ReactNode }) { return children }
