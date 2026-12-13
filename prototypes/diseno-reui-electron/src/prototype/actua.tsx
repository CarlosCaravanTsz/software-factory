// PROTOTIPO · «quién debe actuar»: siempre texto + icono + variante de Badge (nunca solo color).
import { Badge } from "@/components/reui/badge"
import { BotIcon, ExternalLinkIcon, HandIcon, LockIcon, MinusIcon } from "lucide-react"

import { ACTUA_LABEL, type Actua } from "./data"

const VARIANT: Record<Actua, "warning-light" | "outline" | "info-light" | "destructive-light" | "secondary"> = {
  tu: "warning-light",
  fuera: "outline",
  agente: "info-light",
  bloqueado: "destructive-light",
  nadie: "secondary",
}

const ICON: Record<Actua, React.ReactNode> = {
  tu: <HandIcon aria-hidden="true" />,
  fuera: <ExternalLinkIcon aria-hidden="true" />,
  agente: <BotIcon aria-hidden="true" />,
  bloqueado: <LockIcon aria-hidden="true" />,
  nadie: <MinusIcon aria-hidden="true" />,
}

export function ActuaBadge({ actua, label }: { actua: Actua; label?: string }) {
  return (
    <Badge variant={VARIANT[actua]} size="sm">
      {ICON[actua]}
      {label ?? ACTUA_LABEL[actua]}
    </Badge>
  )
}
