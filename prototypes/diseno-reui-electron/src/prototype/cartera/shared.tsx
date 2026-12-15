// PROTOTIPO · piezas comunes a las tres variantes: indicadores con su explicación, Gantt del plan,
// filas de Task y selectores de alcance. Las variantes difieren en estructura, no en el cálculo.
import { useMemo, type ReactNode } from "react"
import { cn } from "cn"
import { AlertTriangleIcon, CalculatorIcon, CircleCheckIcon, CircleDashedIcon, CircleDotIcon, LockIcon, HandIcon, ArrowRightIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Gantt, type GanttColumn } from "@/components/reui/gantt/gantt"
import { GanttNav, GanttNavNext, GanttNavPrev, GanttNavToday, GanttScaleSwitcher, GanttTitle } from "@/components/reui/gantt/gantt-nav"
import type { GanttEvent, GanttResource } from "@/components/reui/gantt/gantt-types"
import { GanttView } from "@/components/reui/gantt/gantt-view"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import { ALCANCE_LABEL, avanceDe, bloqueada, periodo, salud, type Alcance, type Metrica } from "./calc"
import { ESTADO_LABEL, HOY, PROJECTS, TASKS, WORK_ITEMS, fmtFecha, type ProjectId, type Task } from "./data"

// ── Indicador con «¿Cómo se calcula?» ──
export function Kpi({ m, compact = false }: { m: Metrica; compact?: boolean }) {
  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              "hover:bg-muted/60 group flex min-w-0 flex-col items-start gap-0.5 rounded-xl border bg-background px-3 py-2 text-left transition-colors",
              compact && "py-1.5"
            )}
          />
        }
      >
        <span className="text-muted-foreground flex items-center gap-1 text-xs">
          {m.label}
          <CalculatorIcon className="size-3 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
        </span>
        <span className={cn("font-semibold tabular-nums tracking-tight", compact ? "text-base" : "text-xl")}>{m.valor}</span>
        {m.detalle ? <span className="text-muted-foreground truncate text-xs">{m.detalle}</span> : null}
      </PopoverTrigger>
      <PopoverContent className="w-96" align="start">
        <PopoverHeader>
          <PopoverTitle>¿Cómo se calcula «{m.label}»?</PopoverTitle>
          <PopoverDescription>{m.formula}</PopoverDescription>
        </PopoverHeader>
        <div className="flex max-h-64 flex-col gap-2 overflow-y-auto text-xs">
          <div>
            <div className="text-muted-foreground mb-1 font-medium">Se cuenta</div>
            {m.cuenta.length ? (
              <ul className="flex flex-col gap-0.5 font-mono">
                {m.cuenta.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">Nada en este alcance.</p>
            )}
          </div>
          {m.excluye?.length ? (
            <div>
              <div className="text-muted-foreground mb-1 font-medium">No se cuenta</div>
              <ul className="flex flex-col gap-0.5 font-mono">
                {m.excluye.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function KpiStrip({ ms, compact }: { ms: Metrica[]; compact?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      {ms.map((m) => (
        <Kpi key={m.id} m={m} compact={compact} />
      ))}
    </div>
  )
}

export function AlcanceSelect({ value, onChange }: { value: Alcance; onChange: (a: Alcance) => void }) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Alcance)}>
      <SelectTrigger size="sm" className="w-60" aria-label="Alcance de las cifras">
        <SelectValue>{ALCANCE_LABEL[value]}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(ALCANCE_LABEL) as Alcance[]).map((a) => (
          <SelectItem key={a} value={a}>
            {ALCANCE_LABEL[a]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function ProjectDot({ p }: { p: ProjectId }) {
  return <span className={cn("inline-block size-2 shrink-0 rounded-full", PROJECTS[p].dot)} aria-hidden="true" />
}

export function SaludBadge({ p }: { p: ProjectId }) {
  const s = salud(p)
  const v = s.nivel === "al-dia" ? "success-light" : s.nivel === "riesgo" ? "warning-light" : "destructive-light"
  const icon = s.nivel === "al-dia" ? <CircleCheckIcon /> : s.nivel === "riesgo" ? <AlertTriangleIcon /> : <LockIcon />
  const label = s.nivel === "al-dia" ? "Al día" : s.nivel === "riesgo" ? "En riesgo" : "Con bloqueos"
  return (
    <Badge variant={v} size="sm" title={s.motivo}>
      {icon}
      {label}
    </Badge>
  )
}

export function Avance({ ts, className }: { ts: Task[]; className?: string }) {
  const a = avanceDe(ts)
  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <Progress value={a.pct} className="flex-1" aria-label={`Avance ${a.pct} %`} />
      <span className="text-muted-foreground w-24 shrink-0 text-right text-xs tabular-nums">
        {a.ver}/{a.total} · {a.pct} %
      </span>
    </div>
  )
}

const ESTADO_ICON: Record<Task["estado"], ReactNode> = {
  backlog: <CircleDashedIcon aria-hidden="true" />,
  "por-autorizar": <CircleDashedIcon aria-hidden="true" />,
  autorizada: <CircleDotIcon aria-hidden="true" />,
  "en-curso": <CircleDotIcon aria-hidden="true" />,
  revision: <CircleDotIcon aria-hidden="true" />,
  verificada: <CircleCheckIcon aria-hidden="true" />,
}

function TaskBadges({ t }: { t: Task }) {
  return (
    <>
      {!t.obligatoria ? (
        <Badge variant="outline" size="xs">
          Opcional
        </Badge>
      ) : null}
      {t.periodoOrigen ? (
        <Badge variant="info-light" size="xs" title={`No terminó en ${periodo(t.periodoOrigen).label}`}>
          <ArrowRightIcon />
          viene de {periodo(t.periodoOrigen).label.split(" ·")[0]}
        </Badge>
      ) : null}
      {bloqueada(t) ? (
        <Badge variant="destructive-light" size="xs">
          <LockIcon />
          espera {t.dependeDe?.join(", ")}
        </Badge>
      ) : null}
      {t.esperaPersona || t.estado === "por-autorizar" ? (
        <Badge variant="warning-light" size="xs">
          <HandIcon />
          {t.esperaPersona ? "Pregunta" : "Autorizar"}
        </Badge>
      ) : null}
    </>
  )
}

/** Tarjeta compacta para columnas estrechas (Kanban del periodo, Cola). */
export function TaskCard({ t, onOpen }: { t: Task; onOpen?: (t: Task) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen?.(t)}
      className="hover:bg-muted/60 flex w-full min-w-0 flex-col gap-1 rounded-lg border bg-background px-2 py-1.5 text-left transition-colors"
    >
      <span className="text-muted-foreground flex items-center gap-1.5 font-mono text-xs [&>svg]:size-3.5">
        {ESTADO_ICON[t.estado]}
        {t.id}
        {t.runs.length > 1 ? <span className="ml-auto font-sans tabular-nums">{t.runs.length} Runs</span> : null}
      </span>
      <span className="line-clamp-2 text-sm">{t.title}</span>
      <span className="flex flex-wrap gap-1 empty:hidden">
        <TaskBadges t={t} />
      </span>
    </button>
  )
}

export function TaskLine({ t, onOpen }: { t: Task; onOpen?: (t: Task) => void }) {
  const retries = t.runs.filter((r) => r.intento > 1).length
  return (
    <button
      type="button"
      onClick={() => onOpen?.(t)}
      className="hover:bg-muted/60 flex w-full min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors [&>svg]:size-3.5 [&>svg]:shrink-0"
    >
      {ESTADO_ICON[t.estado]}
      <span className="text-muted-foreground w-12 shrink-0 font-mono text-xs">{t.id}</span>
      <span className="min-w-0 flex-1 truncate">{t.title}</span>
      <TaskBadges t={t} />
      {retries ? (
        <span className="text-muted-foreground text-xs tabular-nums" title="Runs adicionales: suman en Runs y costo, no en avance">
          {t.runs.length} Runs
        </span>
      ) : null}
      <span className="text-muted-foreground hidden w-28 shrink-0 text-right text-xs lg:inline">{ESTADO_LABEL[t.estado]}</span>
    </button>
  )
}

// ── Gantt del plan (ReUI gantt, solo lectura) ──
// Barra = ejecución real (primer Run → verificación; en curso, hasta hoy).
// Fantasma = plan: el periodo al que se asignó la Task. Fila del Work Item = hasta su fecha objetivo.
// Flechas = dependencias entre Tasks. Una Task arrastrada muestra el plan de su periodo original.
export function PlanGantt({ projects, onOpen, height = "h-[420px]" }: { projects: ProjectId[]; onOpen?: (t: Task) => void; height?: string }) {
  const { resources, events } = useMemo(() => {
    const resources: GanttResource[] = []
    const events: GanttEvent<Task>[] = []
    for (const p of projects) {
      const wis = WORK_ITEMS.filter((w) => w.project === p)
      resources.push({
        id: p,
        title: PROJECTS[p].name,
        children: wis.map((w) => {
          const ts = TASKS.filter((t) => t.workItem === w.id && t.periodo)
          const starts = ts.map((t) => periodo(t.periodoOrigen ?? t.periodo!).start.getTime())
          return {
            id: w.id,
            title: w.title,
            baselineStart: starts.length && w.fechaObjetivo ? new Date(Math.min(...starts)) : undefined,
            baselineEnd: w.fechaObjetivo,
            children: TASKS.filter((t) => t.workItem === w.id).map((t) => ({ id: `row-${t.id}`, title: `${t.id} ${t.title}`, scheduleMode: "single" as const })),
          }
        }),
      })
      for (const t of TASKS.filter((x) => x.project === p)) {
        if (!t.periodo) continue
        const plan = periodo(t.periodoOrigen ?? t.periodo)
        const start = t.inicioReal ?? periodo(t.periodo).start
        const end = t.verificadaEl ? new Date(t.verificadaEl.getTime() + 864e5) : t.inicioReal ? new Date(HOY.getTime() + 864e5) : periodo(t.periodo).end
        events.push({
          id: t.id,
          title: t.id,
          start,
          end,
          allDay: true,
          resourceId: `row-${t.id}`,
          color: t.estado === "verificada" ? "var(--color-emerald-500)" : t.inicioReal ? PROJECTS[p].color : "var(--color-zinc-400)",
          progress: t.estado === "verificada" ? 100 : t.estado === "revision" ? 70 : t.inicioReal ? 30 : 0,
          baselineStart: plan.start,
          baselineEnd: plan.end,
          dependencies: t.dependeDe,
          readOnly: true,
          data: t,
        })
      }
    }
    return { resources, events }
  }, [projects])

  const columns: GanttColumn[] = [
    {
      id: "avance",
      title: "Avance",
      width: 72,
      align: "end",
      render: ({ resource }) => {
        const ts = TASKS.filter((t) => t.workItem === resource.id || (t.project === resource.id && projects.includes(resource.id as ProjectId)))
        if (!ts.length) return null
        return <span className="text-muted-foreground text-xs tabular-nums">{avanceDe(ts).pct} %</span>
      },
    },
    {
      id: "objetivo",
      title: "Objetivo",
      width: 72,
      render: ({ resource }) => {
        const w = WORK_ITEMS.find((x) => x.id === resource.id)
        return w?.fechaObjetivo ? <span className="text-xs tabular-nums">{fmtFecha(w.fechaObjetivo)}</span> : null
      },
    },
  ]

  return (
    <div className={cn("flex min-h-0 flex-col overflow-hidden rounded-xl border", height)}>
      <Gantt
        events={events}
        resources={resources}
        defaultScale="month"
        defaultDate={HOY}
        interactions={{ drag: false, resize: false, selectSlot: false }}
        columns={columns}
        treePanel={{ width: 340 }}
        onEventClick={(occ) => onOpen?.(occ.event.data as Task)}
        className="min-h-0 flex-1"
      >
        <GanttNav>
          <GanttNavToday />
          <GanttScaleSwitcher />
          <div className="flex items-center">
            <GanttNavPrev />
            <GanttNavNext />
          </div>
          <GanttTitle />
        </GanttNav>
        <GanttView />
      </Gantt>
    </div>
  )
}

export function Leyenda() {
  return (
    <p className="text-muted-foreground text-xs">
      Barra: ejecución real (primer Run → verificada; en curso, hasta hoy). Sombra: periodo planificado. Fila del Work Item: hasta su fecha
      objetivo. Flecha: dependencia. Verde: verificada · gris: sin empezar.
    </p>
  )
}

export function VerEnBoard({ t }: { t: Task }) {
  return (
    <Button size="sm" variant="outline" onClick={() => alert(`Salta al Thread de ${t.id} en el Agent Board (decidido en «Kanban, canal y cola»)`)}>
      Abrir el hilo
    </Button>
  )
}
