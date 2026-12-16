// PROTOTIPO desechable · ESF en Electron con ReUI base-rhea.
// Pregunta: ¿qué componentes de ReUI y qué estilo visual usaremos? Dos direcciones
// (?dir=solido | glass) sobre el mismo contenido ficticio, en claro y oscuro (?theme=).
import { useEffect } from "react"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

import { ProtoBar } from "./prototype/proto-bar"
import { useProtoState } from "./prototype/proto-state"
import { Shell } from "./prototype/shell"
import { BoardMain, ThreadPanel } from "./prototype/views/board"
import { CatalogView, ProMissing } from "./prototype/views/catalog"
import { CarteraSwitcher, CarteraView } from "./prototype/cartera"
import { WorkflowView } from "./prototype/workflow"

// La vista Kanban deriva del bloque Pro @reui/kanban-board-2: vive en src/prototype/pro/
// (fuera del repositorio público). Si falta, se muestra un aviso en su lugar.
const pro = import.meta.glob<typeof import("./prototype/pro/kanban")>("./prototype/pro/kanban.tsx", { eager: true })
const kanbanModule = Object.values(pro)[0]

export function App() {
  const [s, set] = useProtoState()

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove("light", "dark")
    root.classList.add(s.theme)
    root.dataset.dir = s.dir
    root.dataset.opaque = String(s.opaque)
    window.esf?.setTheme(s.theme)
  }, [s.theme, s.dir, s.opaque])

  const key = s.view === "cartera" || s.view === "workflows" ? s.view : `${s.view}-${s.state}-${s.project}`
  let main = <CatalogView view={s.view} />
  let panel: React.ReactNode = undefined
  let panelTitle: string | undefined
  if (s.view === "board") {
    main = <BoardMain state={s.state} />
    panel = <ThreadPanel state={s.state} />
    panelTitle = "Thread"
  } else if (s.view === "kanban" && kanbanModule) {
    const { KanbanMain, InterventionPanel } = kanbanModule
    main = <KanbanMain state={s.state} project={s.project} />
    panel = <InterventionPanel />
    panelTitle = "Intervención pendiente"
  } else if (s.view === "kanban") {
    main = <ProMissing />
  } else if (s.view === "cartera") {
    main = <CarteraView s={s} set={set} />
  } else if (s.view === "workflows") {
    main = <WorkflowView s={s} set={set} />
  }

  return (
      <TooltipProvider>
        <Shell key={key} s={s} set={set} panel={panel} panelTitle={panelTitle}>
          {main}
        </Shell>
        <CarteraSwitcher s={s} set={set} />
        <ProtoBar s={s} set={set} />
        <Toaster position="bottom-right" theme={s.theme} />
      </TooltipProvider>
  )
}

export default App
