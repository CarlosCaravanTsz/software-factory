// PROTOTIPO · Variante C «Mesa del periodo»: el estado manda.
// Global: un Kanban de Projects por salud (Al día · En riesgo · Con bloqueos), con «Tú decides» a la izquierda.
// Project: mesa de planificación partida: backlog a la izquierda, tablero del periodo a la derecha.
// «Planificar en…» solo propone: mover una Task a un periodo no la autoriza.
import { useState } from "react"
import { toast } from "sonner"
import { ArrowLeftIcon, CalendarPlusIcon, HandIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import { colaDe, metricas, periodoActual, salud, visibles, type Filtro } from "./calc"
import { CLIENTES, ESTADO_LABEL, PERIODOS, PROJECTS, TASKS, type EstadoTask, type ProjectId, type Task } from "./data"
import { TaskDetalleSheet } from "./detalle"
import { Estadisticas, PeriodoResumen } from "./variant-a"
import { AlcanceSelect, Avance, KpiStrip, ProjectDot, TaskCard, TaskLine } from "./shared"

type Props = { f: Filtro; setF: (p: Partial<Filtro>) => void }

const SALUD_COLS = [
  { id: "al-dia", label: "Al día" },
  { id: "riesgo", label: "En riesgo" },
  { id: "bloqueado", label: "Con bloqueos" },
] as const

export function VariantC({ f, setF }: Props) {
  const [open, setOpen] = useState<Task | null>(null)
  return (
    <>
      {f.project === "todos" ? <Mesa f={f} setF={setF} onOpen={setOpen} /> : <PlanProject p={f.project} f={f} setF={setF} onOpen={setOpen} />}
      <TaskDetalleSheet t={open} onClose={() => setOpen(null)} />
    </>
  )
}

function Mesa({ f, setF, onOpen }: Props & { onOpen: (t: Task) => void }) {
  const ps = visibles(f)
  const cola = colaDe(f)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-base font-semibold tracking-tight">Estado de la cartera</h2>
        <AlcanceSelect value={f.alcance} onChange={(alcance) => setF({ alcance })} />
      </div>
      <KpiStrip ms={metricas(f)} compact />
      <div className="grid gap-2 md:grid-cols-4">
        <Frame spacing="sm" className="min-w-0">
          <FrameHeader>
            <FrameTitle className="flex items-center gap-1.5 text-xs">
              <HandIcon className="size-3.5" aria-hidden="true" />
              {f.persona === "lucia" ? "Esperan a un Gestor" : "Tú decides"} · {cola.dentro.length}
            </FrameTitle>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-1 p-1">
            {cola.dentro.map((t) => (
              <TaskCard key={t.id} t={t} onOpen={onOpen} />
            ))}
          </FramePanel>
        </Frame>
        {SALUD_COLS.map((col) => {
          const cards = ps.filter((p) => salud(p).nivel === col.id)
          return (
            <Frame key={col.id} spacing="sm" className="min-w-0">
              <FrameHeader>
                <FrameTitle className="text-xs">
                  {col.label} · {cards.length}
                </FrameTitle>
              </FrameHeader>
              <FramePanel className="flex min-h-32 flex-col gap-2 p-2">
                {cards.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setF({ project: p })}
                    className="hover:bg-muted/50 flex flex-col gap-2 rounded-xl border p-3 text-left transition-colors"
                  >
                    <span className="flex items-center gap-2 text-sm font-medium">
                      <ProjectDot p={p} />
                      {PROJECTS[p].name}
                      <span className="text-muted-foreground ml-auto text-xs font-normal">{CLIENTES.find((c) => c.projects.includes(p))?.name}</span>
                    </span>
                    <span className="text-muted-foreground text-xs">{salud(p).motivo}</span>
                    <Avance ts={TASKS.filter((t) => t.project === p)} />
                    <span className="text-muted-foreground text-xs">{periodoActual(p).label}</span>
                  </button>
                ))}
              </FramePanel>
            </Frame>
          )
        })}
      </div>
    </div>
  )
}

const COLUMNAS: EstadoTask[] = ["por-autorizar", "autorizada", "en-curso", "revision", "verificada"]

function PlanProject({ p, f, setF, onOpen }: Props & { p: ProjectId; onOpen: (t: Task) => void }) {
  const [per, setPer] = useState(periodoActual(p).id)
  const [modo, setModo] = useState<"tablero" | "estadisticas">("tablero")
  const ts = TASKS.filter((t) => t.project === p)
  const futuros = PERIODOS[p].filter((x) => x.estado !== "cerrado")
  const backlog = ts.filter((t) => !t.periodo || (t.periodo !== per && PERIODOS[p].find((x) => x.id === t.periodo)?.estado === "futuro"))
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ghost" onClick={() => setF({ project: "todos" })}>
          <ArrowLeftIcon />
          Cartera
        </Button>
        <ProjectDot p={p} />
        <h2 className="text-base font-semibold tracking-tight">{PROJECTS[p].name}</h2>
        <Badge variant="outline" size="sm">
          {PROJECTS[p].cadencia}
        </Badge>
        <div className="flex-1" />
        <ToggleGroup value={[per]} onValueChange={(v) => v[0] && setPer(v[0] as string)} size="sm" variant="outline">
          {PERIODOS[p].map((x) => (
            <ToggleGroupItem key={x.id} value={x.id}>
              {x.label.split(" ·")[0]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ToggleGroup value={[modo]} onValueChange={(v) => v[0] && setModo(v[0] as typeof modo)} size="sm" variant="outline">
          <ToggleGroupItem value="tablero">Tablero</ToggleGroupItem>
          <ToggleGroupItem value="estadisticas">Estadísticas</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <KpiStrip ms={metricas({ ...f, project: p })} compact />
      {modo === "estadisticas" ? (
        <Estadisticas p={p} />
      ) : (
        <div className="grid gap-3 xl:grid-cols-[20rem_1fr]">
          <Frame spacing="sm">
            <FrameHeader>
              <FrameTitle>Backlog</FrameTitle>
              <FrameDescription>Sin periodo o planificado más adelante</FrameDescription>
            </FrameHeader>
            <FramePanel className="flex flex-col gap-1 p-1">
              {backlog.map((t) => (
                <div key={t.id} className="flex items-center gap-1">
                  <div className="min-w-0 flex-1">
                    <TaskLine t={t} onOpen={onOpen} />
                  </div>
                  {f.persona === "carlos" && futuros.some((x) => x.id === per) ? (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Planificar ${t.id} en ${per}`}
                      title="Planificar en el periodo elegido (no autoriza)"
                      onClick={() => toast(`${t.id} se planificaría en ${PERIODOS[p].find((x) => x.id === per)?.label}. Sigue sin autorizar.`)}
                    >
                      <CalendarPlusIcon />
                    </Button>
                  ) : null}
                </div>
              ))}
            </FramePanel>
          </Frame>
          <div className="flex min-w-0 flex-col gap-2">
            <PeriodoResumen pid={per} />
            <div className="grid gap-2 md:grid-cols-5">
              {COLUMNAS.map((c) => {
                const col = ts.filter((t) => t.periodo === per && t.estado === c)
                return (
                  <Frame key={c} spacing="sm" className="min-w-0">
                    <FrameHeader>
                      <FrameTitle className="text-xs">
                        {ESTADO_LABEL[c]} · {col.length}
                      </FrameTitle>
                    </FrameHeader>
                    <FramePanel className="flex min-h-24 flex-col gap-1 p-1">
                      {col.map((t) => (
                        <TaskCard key={t.id} t={t} onOpen={onOpen} />
                      ))}
                      {c === "en-curso"
                        ? TASKS.filter((t) => t.periodoOrigen === per).map((t) => (
                            <p key={t.id} className="text-muted-foreground rounded-lg border border-dashed px-2 py-1.5 text-xs">
                              {t.id} no terminó aquí: sigue en {PERIODOS[p].find((x) => x.id === t.periodo)?.label.split(" ·")[0]}
                            </p>
                          ))
                        : null}
                    </FramePanel>
                  </Frame>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
