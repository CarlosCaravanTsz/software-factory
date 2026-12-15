// PROTOTIPO · Variante A «Cartera → Project»: dos niveles de página.
// Global: Clientes con sus Projects (estado, avance, periodo, cola) y cifras agregadas.
// Elegir un Project es poner el filtro común en ese Project: se abre su página con pestañas
// Resumen · Backlog · Periodo (Kanban) · Gantt · Estadísticas.
import { useState } from "react"
import { ChevronRightIcon, HandIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { colaDe, metricas, periodoActual, resumenPeriodo, visibles, type Filtro } from "./calc"
import { CLIENTES, ESTADO_LABEL, PERIODOS, PERSONAS, PROJECTS, TASKS, WORK_ITEMS, type EstadoTask, type ProjectId, type Task } from "./data"
import { TaskDetalleSheet } from "./detalle"
import { AlcanceSelect, Avance, KpiStrip, Leyenda, PlanGantt, ProjectDot, SaludBadge, TaskCard, TaskLine } from "./shared"

type Props = { f: Filtro; setF: (p: Partial<Filtro>) => void }

export function VariantA({ f, setF }: Props) {
  const [open, setOpen] = useState<Task | null>(null)
  return (
    <div className="flex flex-col gap-4">
      {f.project === "todos" ? <Global f={f} setF={setF} onOpen={setOpen} /> : <ProjectPage p={f.project} f={f} setF={setF} onOpen={setOpen} />}
      <TaskDetalleSheet t={open} onClose={() => setOpen(null)} />
    </div>
  )
}

function Global({ f, setF, onOpen }: Props & { onOpen: (t: Task) => void }) {
  const ps = visibles(f)
  const cola = colaDe(f)
  const lectora = f.persona === "lucia"
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex-1 text-base font-semibold tracking-tight">Cartera</h2>
        <AlcanceSelect value={f.alcance} onChange={(alcance) => setF({ alcance })} />
      </div>
      <KpiStrip ms={metricas(f)} />
      <div className="grid gap-4 xl:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-3">
          {CLIENTES.filter((c) => c.projects.some((p) => ps.includes(p))).map((c) => (
            <Frame key={c.id} spacing="sm">
              <FrameHeader>
                <FrameTitle>{c.name}</FrameTitle>
                <FrameDescription>
                  {c.projects.filter((p) => ps.includes(p)).length} Project · {WORK_ITEMS.filter((w) => c.projects.includes(w.project)).length} Work Items
                </FrameDescription>
              </FrameHeader>
              <FramePanel className="p-0">
                {c.projects
                  .filter((p) => ps.includes(p))
                  .map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setF({ project: p })}
                      className="hover:bg-muted/50 grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-left transition-colors md:grid-cols-[12rem_8rem_1fr_auto]"
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <ProjectDot p={p} />
                        {PROJECTS[p].name}
                      </span>
                      <SaludBadge p={p} />
                      <span className="flex flex-col gap-1">
                        <Avance ts={TASKS.filter((t) => t.project === p)} />
                        <span className="text-muted-foreground text-xs">
                          {PROJECTS[p].cadencia} · {periodoActual(p).label}
                        </span>
                      </span>
                      <ChevronRightIcon className="text-muted-foreground size-4" aria-hidden="true" />
                    </button>
                  ))}
              </FramePanel>
            </Frame>
          ))}
        </div>
        <Frame spacing="sm">
          <FrameHeader>
            <FrameTitle className="flex items-center gap-1.5">
              <HandIcon className="size-4" aria-hidden="true" />
              {lectora ? "Esperan a un Gestor" : "Requiere tu atención"}
            </FrameTitle>
            <FrameDescription>{lectora ? "Solo lectura: no decides en Ventanilla" : "Misma Cola de atención, con el filtro actual"}</FrameDescription>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-1 p-1">
            {cola.dentro.map((t) => (
              <TaskCard key={t.id} t={t} onOpen={onOpen} />
            ))}
          </FramePanel>
        </Frame>
      </div>
    </>
  )
}

const COLUMNAS: EstadoTask[] = ["por-autorizar", "autorizada", "en-curso", "revision", "verificada"]

function ProjectPage({ p, f, setF, onOpen }: Props & { p: ProjectId; onOpen: (t: Task) => void }) {
  const cliente = CLIENTES.find((c) => c.projects.includes(p))!
  const [per, setPer] = useState(periodoActual(p).id)
  const ts = TASKS.filter((t) => t.project === p)
  const fuera = colaDe({ ...f, project: p }).fuera
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Breadcrumb className="flex-1">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<button type="button" onClick={() => setF({ project: "todos" })} />}>Cartera</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>{cliente.name}</BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="flex items-center gap-1.5">
                <ProjectDot p={p} />
                {PROJECTS[p].name}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <SaludBadge p={p} />
        <AlcanceSelect value={f.alcance} onChange={(alcance) => setF({ alcance })} />
      </div>
      {fuera && PERSONAS[f.persona].acceso.length > 1 ? (
        <Alert variant="info">
          <AlertTitle>{fuera} asuntos más en otros Projects</AlertTitle>
          <AlertDescription>La Cola sigue el filtro. Vuelve a «Cartera» para verlos.</AlertDescription>
        </Alert>
      ) : null}
      <KpiStrip ms={metricas(f)} compact />
      <Tabs defaultValue="periodo">
        <TabsList>
          <TabsTrigger value="backlog">Backlog</TabsTrigger>
          <TabsTrigger value="periodo">{PROJECTS[p].cadencia === "Mes" ? "Mes" : "Sprint"}</TabsTrigger>
          <TabsTrigger value="gantt">Gantt</TabsTrigger>
          <TabsTrigger value="estadisticas">Estadísticas</TabsTrigger>
        </TabsList>
        <TabsContent value="backlog" className="flex flex-col gap-3">
          {WORK_ITEMS.filter((w) => w.project === p).map((w) => {
            const wts = ts.filter((t) => t.workItem === w.id)
            return (
              <Frame key={w.id} spacing="sm">
                <FrameHeader className="flex-row items-center gap-2">
                  <FrameTitle className="flex-1">
                    {w.id} · {w.title}
                  </FrameTitle>
                  <Badge variant="outline" size="sm">
                    {w.tipo} · {w.urgencia}
                  </Badge>
                  <Badge variant="secondary" size="sm">
                    {w.fase}
                  </Badge>
                </FrameHeader>
                <FramePanel className="flex flex-col gap-1 p-1">
                  {wts.length ? <Avance ts={wts} className="px-2 py-1" /> : null}
                  {wts.length ? wts.map((t) => <TaskLine key={t.id} t={t} onOpen={onOpen} />) : <p className="text-muted-foreground px-2 py-1.5 text-sm">Sin Tasks: está en {w.fase}.</p>}
                </FramePanel>
              </Frame>
            )
          })}
        </TabsContent>
        <TabsContent value="periodo" className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Select value={per} onValueChange={(v) => setPer(v as string)}>
              <SelectTrigger size="sm" className="w-56" aria-label="Periodo">
                <SelectValue>{PERIODOS[p].find((x) => x.id === per)?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PERIODOS[p].map((x) => (
                  <SelectItem key={x.id} value={x.id}>
                    {x.label} · {x.estado}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <PeriodoResumen pid={per} />
          </div>
          <div className="grid gap-2 md:grid-cols-5">
            {COLUMNAS.map((c) => {
              const col = ts.filter((t) => t.periodo === per && t.estado === c)
              const salieron = c === "en-curso" ? TASKS.filter((t) => t.periodoOrigen === per) : []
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
                    {salieron.map((t) => (
                      <p key={t.id} className="text-muted-foreground rounded-lg border border-dashed px-2 py-1.5 text-xs">
                        {t.id} no terminó aquí: sigue en {PERIODOS[p].find((x) => x.id === t.periodo)?.label.split(" ·")[0]}
                      </p>
                    ))}
                  </FramePanel>
                </Frame>
              )
            })}
          </div>
        </TabsContent>
        <TabsContent value="gantt" className="flex flex-col gap-2">
          <PlanGantt projects={[p]} onOpen={onOpen} />
          <Leyenda />
        </TabsContent>
        <TabsContent value="estadisticas">
          <Estadisticas p={p} />
        </TabsContent>
      </Tabs>
    </>
  )
}

export function PeriodoResumen({ pid }: { pid: string }) {
  const r = resumenPeriodo(pid)
  return (
    <span className="text-muted-foreground text-xs">
      Comprometidas {r.comprometidas.length} · terminadas {r.terminadas.length} · arrastradas {r.arrastradas.length}
    </span>
  )
}

export function Estadisticas({ p }: { p: ProjectId }) {
  return (
    <Frame spacing="sm">
      <FrameHeader>
        <FrameTitle>Por periodo</FrameTitle>
        <FrameDescription>Una Task arrastrada cuenta como no terminada en su periodo original y solo se completa en el siguiente.</FrameDescription>
      </FrameHeader>
      <FramePanel className="p-0">
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-xs">
            <tr className="border-b">
              <th className="px-3 py-2 text-left font-medium">Periodo</th>
              <th className="px-3 py-2 text-right font-medium">Comprometidas</th>
              <th className="px-3 py-2 text-right font-medium">Terminadas</th>
              <th className="px-3 py-2 text-right font-medium">Arrastradas</th>
              <th className="px-3 py-2 text-right font-medium">Runs (reintentos)</th>
            </tr>
          </thead>
          <tbody>
            {PERIODOS[p].map((x) => {
              const r = resumenPeriodo(x.id)
              const runs = TASKS.filter((t) => t.project === p).flatMap((t) => t.runs).filter((run) => run.inicio >= x.start && run.inicio < x.end)
              return (
                <tr key={x.id} className="border-b last:border-0">
                  <td className="px-3 py-2">
                    {x.label} <span className="text-muted-foreground text-xs">· {x.estado}</span>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.comprometidas.length}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.terminadas.length}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.arrastradas.map((t) => t.id).join(", ") || "0"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {runs.length} ({runs.filter((run) => run.intento > 1).length})
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </FramePanel>
    </Frame>
  )
}

