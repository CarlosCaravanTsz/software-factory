// PROTOTIPO · detalle de una Task desde cualquier vista de la cartera: periodo, dependencias,
// Runs con su costo (o «sin dato») y por qué cuenta o no en cada cifra.
import { Badge } from "@/components/reui/badge"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"

import { bloqueada, periodo } from "./calc"
import { ESTADO_LABEL, PROJECTS, WORK_ITEMS, fmtFecha, fmtUSD, type Task } from "./data"
import { VerEnBoard } from "./shared"

export function TaskDetalleBody({ t }: { t: Task }) {
  const wi = WORK_ITEMS.find((w) => w.id === t.workItem)!
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" size="sm">
          {PROJECTS[t.project].name}
        </Badge>
        <Badge variant="secondary" size="sm">
          {ESTADO_LABEL[t.estado]}
        </Badge>
        {!t.obligatoria ? (
          <Badge variant="outline" size="sm">
            Opcional
          </Badge>
        ) : null}
      </div>
      <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1.5 text-xs">
        <dt className="text-muted-foreground">Work Item</dt>
        <dd>
          {wi.id} · {wi.title}
          {wi.fechaObjetivo ? ` · objetivo ${fmtFecha(wi.fechaObjetivo)}` : ""}
        </dd>
        <dt className="text-muted-foreground">Periodo</dt>
        <dd>
          {t.periodo ? periodo(t.periodo).label : "Backlog (sin periodo)"}
          {t.periodoOrigen ? ` · arrastrada desde ${periodo(t.periodoOrigen).label}` : ""}
        </dd>
        <dt className="text-muted-foreground">Dependencias</dt>
        <dd>{t.dependeDe?.length ? `${t.dependeDe.join(", ")}${bloqueada(t) ? " (pendiente: bloquea)" : " (verificada)"}` : "Ninguna"}</dd>
        <dt className="text-muted-foreground">Inicio real</dt>
        <dd>{t.inicioReal ? fmtFecha(t.inicioReal) : "Sin Runs"}</dd>
        <dt className="text-muted-foreground">Verificada</dt>
        <dd>{t.verificadaEl ? fmtFecha(t.verificadaEl) : "—"}</dd>
      </dl>
      <div>
        <div className="text-muted-foreground mb-1 text-xs font-medium">Runs ({t.runs.length})</div>
        {t.runs.length ? (
          <ul className="flex flex-col gap-1 text-xs">
            {t.runs.map((r) => (
              <li key={r.id} className="flex items-center gap-2 rounded-lg border px-2 py-1">
                <span className="w-24 shrink-0">
                  {r.etapa} #{r.intento}
                </span>
                <span className="text-muted-foreground flex-1">
                  {r.agente} · {fmtFecha(r.inicio)} · {r.resultado}
                </span>
                <span className="tabular-nums">{r.costo === null ? "sin dato" : fmtUSD(r.costo)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-xs">Aún no hay Runs.</p>
        )}
      </div>
      <p className="text-muted-foreground text-xs">
        En las cifras, esta Task cuenta <strong>una vez</strong> en avance y pendientes. Sus {t.runs.length} Runs cuentan en Runs y en costo
        {t.runs.some((r) => r.intento > 1) ? ", reintentos incluidos" : ""}.
      </p>
      <div>
        <VerEnBoard t={t} />
      </div>
    </div>
  )
}

export function TaskDetalleSheet({ t, onClose }: { t: Task | null; onClose: () => void }) {
  return (
    <Sheet open={!!t} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        {t ? (
          <>
            <SheetHeader>
              <SheetTitle>
                {t.id} · {t.title}
              </SheetTitle>
              <SheetDescription>Detalle de planificación y consumo</SheetDescription>
            </SheetHeader>
            <div className="overflow-y-auto px-4 pb-4">
              <TaskDetalleBody t={t} />
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
