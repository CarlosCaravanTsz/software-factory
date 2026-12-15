// PROTOTIPO · Variante B «Línea de tiempo primero»: una sola superficie.
// El Gantt de toda la cartera (Project › Work Item › Task) es la vista principal; el filtro común
// solo recorta filas. Las cifras van en una franja arriba y el detalle a la derecha, sin cambiar de página.
// El backlog (sin periodo) queda debajo del Gantt porque no tiene fechas.
import { useState } from "react"
import { InfoIcon } from "lucide-react"

import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"

import { metricas, visibles, type Filtro } from "./calc"
import { CLIENTES, PROJECTS, TASKS, WORK_ITEMS, type Task } from "./data"
import { TaskDetalleBody } from "./detalle"
import { AlcanceSelect, KpiStrip, Leyenda, PlanGantt, ProjectDot, SaludBadge, TaskLine } from "./shared"

type Props = { f: Filtro; setF: (p: Partial<Filtro>) => void }

export function VariantB({ f, setF }: Props) {
  const ps = visibles(f)
  const [sel, setSel] = useState<Task | null>(TASKS.find((t) => t.id === "VE-42") ?? null)
  const selVisible = sel && ps.includes(sel.project) ? sel : null
  const backlog = TASKS.filter((t) => ps.includes(t.project) && !t.periodo)
  const sinTasks = WORK_ITEMS.filter((w) => ps.includes(w.project) && !TASKS.some((t) => t.workItem === w.id))
  return (
    <div className="grid min-h-0 gap-4 xl:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            {CLIENTES.filter((c) => c.projects.some((p) => ps.includes(p))).map((c) =>
              c.projects
                .filter((p) => ps.includes(p))
                .map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setF({ project: f.project === p ? "todos" : p })}
                    className="hover:bg-muted/60 flex items-center gap-2 rounded-lg px-2 py-1 text-sm transition-colors"
                    aria-pressed={f.project === p}
                  >
                    <ProjectDot p={p} />
                    <span className="text-muted-foreground">{c.name} ›</span>
                    <span className="font-medium">{PROJECTS[p].name}</span>
                    <SaludBadge p={p} />
                  </button>
                ))
            )}
          </div>
          <AlcanceSelect value={f.alcance} onChange={(alcance) => setF({ alcance })} />
        </div>
        <KpiStrip ms={metricas(f)} compact />
        <PlanGantt projects={ps} onOpen={setSel} height="h-[480px]" />
        <Leyenda />
        <Frame spacing="sm">
          <FrameHeader>
            <FrameTitle>Sin fechas</FrameTitle>
            <FrameDescription>Backlog sin periodo y Work Items aún en Refinamiento: no aparecen en el Gantt.</FrameDescription>
          </FrameHeader>
          <FramePanel className="p-1">
            {backlog.map((t) => (
              <TaskLine key={t.id} t={t} onOpen={setSel} />
            ))}
            {sinTasks.map((w) => (
              <p key={w.id} className="text-muted-foreground px-2 py-1.5 text-sm">
                {w.id} · {w.title} — {w.fase}, sin Tasks
              </p>
            ))}
          </FramePanel>
        </Frame>
      </div>
      <Frame spacing="sm" className="xl:sticky xl:top-0 xl:self-start">
        <FrameHeader>
          <FrameTitle>{selVisible ? `${selVisible.id} · ${selVisible.title}` : "Detalle"}</FrameTitle>
        </FrameHeader>
        <FramePanel>
          {selVisible ? (
            <TaskDetalleBody t={selVisible} />
          ) : (
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              <InfoIcon className="size-4" aria-hidden="true" />
              Pulsa una barra del Gantt.
            </p>
          )}
        </FramePanel>
      </Frame>
    </div>
  )
}
