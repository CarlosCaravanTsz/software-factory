// PROTOTIPO · resto de vistas: cada una monta su bloque de ReUI tal como se distribuye
// (datos de muestra del bloque), para juzgar cobertura del catálogo, no profundidad.
import type { ReactNode } from "react"
import { AtSignIcon, BellIcon, MessageSquareReplyIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@/components/ui/item"
import { SidebarTrigger } from "@/components/ui/sidebar"

import { AiChat } from "@/components/blocks/ai-chat-9/components/ai-chat"
import { RevenueDashboard } from "@/components/blocks/dashboard-7/components/revenue-dashboard"
import { AutomationLibraryGridView } from "@/components/blocks/data-grid-filtering-2/components/data-grid-view"
import { EventCalendarApp } from "@/components/blocks/event-calendar-2/components/event-calendar-app"
import { WorkflowBuilder } from "@/components/blocks/flow-1/components/workflow-builder"
import { GanttDemo } from "@/components/blocks/gantt-1/components/demo"
import { AccountSettings } from "@/components/blocks/settings-7/components/account-settings"
import { AgentDashboard } from "@/components/blocks/solution-agents-1/components/agent-dashboard"
import { RunQueue } from "@/components/blocks/solution-agents-2/components/run-queue"
import { ApprovalInbox } from "@/components/blocks/solution-agents-5/components/approval-inbox"
import { DriveExplorer } from "@/components/blocks/solution-files-1/components/drive-explorer"
import { Pattern as CodeReview } from "@/components/examples/c-code-block-22"
import { Pattern as GitActivity } from "@/components/examples/c-timeline-4"
import { Pattern as ReviewFindings } from "@/components/examples/c-trace-17"

import { ActuaBadge } from "../actua"
import type { ViewId } from "../proto-state"
import { PanelHeader } from "../shell"

function BlockView({ title, source, children, flush = false }: { title: string; source: string; children: ReactNode; flush?: boolean }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PanelHeader trailing>
        <SidebarTrigger className="-ms-1.5" />
        <h1 className="flex-1 truncate text-sm font-semibold tracking-tight">{title}</h1>
        <Badge variant="outline" size="sm" className="font-mono">
          {source}
        </Badge>
      </PanelHeader>
      <div className={flush ? "flex min-h-0 flex-1 flex-col overflow-hidden" : "min-h-0 flex-1 overflow-y-auto p-3 sm:p-4"}>{children}</div>
    </div>
  )
}

const BANDEJA = [
  { id: 1, who: "Lucía", initials: "LU", icon: <AtSignIcon aria-hidden="true" />, title: "Te mencionó en #ventanilla", text: "¿Podemos aprovechar para revisar el texto de la confirmación?", time: "hace 2 min", unread: true },
  { id: 2, who: "Atlas", initials: "AT", icon: <BellIcon aria-hidden="true" />, title: "PR #88 listo para tu decisión", text: "Ventanilla · VE-41 · Aceptación", time: "hace 4 min", unread: true },
  { id: 3, who: "Pino", initials: "PI", icon: <MessageSquareReplyIcon aria-hidden="true" />, title: "Respondió en un Thread que sigues", text: "Marea · MA-18 · ¿redondeo bancario o comercial?", time: "hace 6 min", unread: true },
  { id: 4, who: "Lumen", initials: "LM", icon: <MessageSquareReplyIcon aria-hidden="true" />, title: "Revisión de VE-44 en curso", text: "Ventanilla · Panel de recepción", time: "hace 9 min", unread: false },
]

function Bandeja() {
  return (
    <Frame spacing="sm" className="mx-auto w-full max-w-3xl">
      <FramePanel className="p-0">
        <ItemGroup>
          {BANDEJA.map((n) => (
            <Item key={n.id} render={<button type="button" />} className="w-full text-left">
              <ItemMedia>
                <Avatar>
                  <AvatarFallback>{n.initials}</AvatarFallback>
                </Avatar>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>
                  {n.title}
                  {n.unread ? (
                    <Badge variant="primary-light" size="xs">
                      Sin leer
                    </Badge>
                  ) : null}
                </ItemTitle>
                <ItemDescription>
                  {n.who} · {n.text}
                </ItemDescription>
              </ItemContent>
              <ItemActions className="text-muted-foreground text-xs tabular-nums">{n.time}</ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </FramePanel>
    </Frame>
  )
}

function Evidencia() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <ActuaBadge actua="tu" />
        <span className="text-sm">PR #88 · Ventanilla · verificado en</span>
        <span className="font-mono text-xs">4c2e9aa</span>
      </div>
      <ReviewFindings />
      <CodeReview />
      <GitActivity />
    </div>
  )
}

export const CATALOG: Partial<Record<ViewId, { title: string; source: string; render: () => ReactNode; flush?: boolean }>> = {
  bandeja: { title: "Bandeja", source: "Frame + Item (shadcn)", render: () => <Bandeja /> },
  cola: { title: "Cola de atención", source: "@reui/solution-agents-5", render: () => <ApprovalInbox /> },
  agentes: { title: "Agentes", source: "@reui/solution-agents-1", render: () => <AgentDashboard /> },
  ejecuciones: { title: "Ejecuciones", source: "@reui/solution-agents-2", render: () => <RunQueue /> },
  evidencia: { title: "Evidencia de PR", source: "c-trace-17 · c-code-block-22 · c-timeline-4", render: () => <Evidencia /> },
  refinamiento: { title: "Refinamiento", source: "@reui/ai-chat-9", render: () => <AiChat />, flush: true },
  cartera: { title: "Cartera", source: "@reui/dashboard-7", render: () => <RevenueDashboard /> },
  calendario: { title: "Calendario", source: "@reui/event-calendar-2", render: () => <EventCalendarApp />, flush: true },
  gantt: { title: "Gantt", source: "@reui/gantt-1", render: () => <GanttDemo />, flush: true },
  conocimiento: { title: "Conocimiento", source: "@reui/solution-files-1", render: () => <DriveExplorer /> },
  recursos: { title: "Recursos", source: "@reui/data-grid-filtering-2", render: () => <AutomationLibraryGridView /> },
  workflows: { title: "Workflows", source: "@reui/flow-1", render: () => <WorkflowBuilder />, flush: true },
  configuracion: { title: "Configuración", source: "@reui/settings-7", render: () => <AccountSettings /> },
}

export function CatalogView({ view }: { view: ViewId }) {
  const entry = CATALOG[view]
  if (!entry) return null
  return (
    <BlockView title={entry.title} source={entry.source} flush={entry.flush}>
      {entry.render()}
    </BlockView>
  )
}

export function ProMissing() {
  return (
    <BlockView title="Kanban" source="@reui/kanban-board-2 (Pro)">
      <p className="text-muted-foreground text-sm">
        Esta vista deriva de un bloque Pro y no está en el repositorio público. Instala los bloques con
        scripts/instalar-pro.sh y coloca la adaptación local en src/prototype/pro/kanban.tsx.
      </p>
    </BlockView>
  )
}
