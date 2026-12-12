import { TransactionalLanding } from "@/components/transactional-landing"
import { transactionalLandingBySlug } from "@/lib/transactional-landings"

export default function Page() {
  return <TransactionalLanding landing={transactionalLandingBySlug["seguimiento-de-clientes-con-ia"]} />
}
