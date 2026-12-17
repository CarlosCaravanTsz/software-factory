// PROTOTIPO · piezas comunes a las tres variantes del editor del Workflow. Las variantes
// difieren en estructura y en el gesto principal; estas piezas solo pintan el modelo.
import { useState, type ReactNode } from "react"
import { cn } from "cn"
import { Background, Controls, Handle, MarkerType, Position, ReactFlow, type Edge, type Node, type NodeProps } from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BotIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CogIcon,
  FlagIcon,
  MinusIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
  UserIcon,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

import {
  ALCANCES,
  CAPAS,
  CATALOGO,
  MODELOS_PERMITIDOS,
  PERSONAS,
  PROJECT_NOMBRE,
  RUTAS,
  añadirEtapa,
  capasAplicables,
  conectar,
  configEfectiva,
  diff,
  impacto,
  nuevaTransicionId,
  quitarEtapa,
  simular,
  transicionTexto,
  validar,
  type Alcance,
  type Cambio,
  type ConfigRun,
  type Etapa,
  type EtapaId,
  type PersonaId,
  type ProjectId,
  type RutaId,
  type SimInput,
  type Transicion,
  type Version,
  type WorkItem,
  type WorkflowApi,
} from "./model"

export type Ctx = { api: WorkflowApi; persona: PersonaId; project: ProjectId | "todos"; tema?: "light" | "dark" }

export const cfgTxt = (c?: ConfigRun) => (c ? `${c.harness} · ${c.modelo} · ${c.esfuerzo}` : "—")

/** Versión en pantalla: el Borrador si existe y quien mira es Superadmin; si no, la última Activa. */
export function versionEnFoco(api: WorkflowApi, persona: PersonaId, n?: number) {
  const s = api.s
  if (n !== undefined) return s.versiones.find((v) => v.n === n) ?? (s.borrador?.n === n ? s.borrador : undefined)
  if (s.borrador && PERSONAS[persona].superadmin) return s.borrador
  return s.versiones.filter((v) => v.estado === "Activa").at(-1) ?? s.versiones.at(-1)
}
export const publicada = (api: WorkflowApi) => api.s.versiones.filter((v) => v.estado === "Activa").at(-1) ?? api.s.versiones[0]
export const editable = (v: Version, persona: PersonaId) => v.estado === "Borrador" && PERSONAS[persona].superadmin

export function EstadoBadge({ v }: { v: Version }) {
  if (v.estado === "Borrador") return <Badge variant="warning-light" size="sm">Borrador</Badge>
  if (v.estado === "Activa") return <Badge variant="success-light" size="sm">Activa</Badge>
  return <Badge variant="destructive-light" size="sm">{v.retiradaPorDefecto ? "Retirada · defectuosa" : "Retirada"}</Badge>
}

export function CubreIcon({ e, className }: { e?: Etapa; className?: string }) {
  if (!e) return null
  const I = e.cubre === "agente" ? BotIcon : e.cubre === "persona" ? UserIcon : CogIcon
  return <I className={cn("size-3.5 shrink-0", className)} aria-label={e.cubre} />
}

export function cambiosDe(api: WorkflowApi, v: Version) {
  const base = publicada(api)
  if (v === base || v.estado !== "Borrador") return { cambios: [] as Cambio[], etapas: new Set<EtapaId>(), trans: new Set<string>() }
  const cambios = diff(base, v)
  return {
    cambios,
    etapas: new Set(cambios.filter((c) => c.etapa).map((c) => c.etapa!)),
    trans: new Set(cambios.filter((c) => c.transicion).map((c) => c.transicion!)),
  }
}

export function MarcaCambio({ on, tipo = "cambiada" }: { on: boolean; tipo?: string }) {
  if (!on) return null
  return (
    <Badge variant={tipo === "añadida" ? "success-outline" : tipo === "quitada" ? "destructive-outline" : "info-outline"} size="xs">
      {tipo === "añadida" ? "nueva" : tipo === "quitada" ? "quitada" : "cambia"}
    </Badge>
  )
}

// ── Validación ──
export function Problemas({ v, onPick, compact = false }: { v: Version; onPick?: (e?: EtapaId) => void; compact?: boolean }) {
  const ps = validar(v)
  const errores = ps.filter((p) => p.nivel === "error")
  const avisos = ps.filter((p) => p.nivel === "aviso")
  if (!ps.length)
    return (
      <Alert variant="success">
        <CircleCheckIcon />
        <AlertTitle>Validación sin errores ni avisos</AlertTitle>
        {!compact && <AlertDescription>ESF valida en cada cambio. Se puede publicar.</AlertDescription>}
      </Alert>
    )
  return (
    <div className="flex flex-col gap-2">
      {errores.length ? (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>
            {errores.length} {errores.length === 1 ? "error bloquea" : "errores bloquean"} la publicación
          </AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-1">
              {errores.map((p, i) => (
                <li key={i}>
                  <button type="button" className="text-left hover:underline" onClick={() => onPick?.(p.etapa)}>
                    {p.texto}
                  </button>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}
      {avisos.length ? (
        <Alert variant="warning">
          <AlertTriangleIcon />
          <AlertTitle>
            {avisos.length} {avisos.length === 1 ? "aviso" : "avisos"} · no bloquean
          </AlertTitle>
          <AlertDescription>
            <ul className="flex flex-col gap-1">
              {avisos.map((p, i) => (
                <li key={i}>
                  <button type="button" className="text-left hover:underline" onClick={() => onPick?.(p.etapa)}>
                    {p.texto}
                  </button>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}

export function resumenValidacion(v: Version) {
  const ps = validar(v)
  return { errores: ps.filter((p) => p.nivel === "error").length, avisos: ps.filter((p) => p.nivel === "aviso").length }
}

// ── Panel de una etapa ──
export function PanelEtapa({ ctx, v, id }: { ctx: Ctx; v: Version; id: EtapaId }) {
  const e = v.etapas[id]
  const ed = editable(v, ctx.persona)
  const ch = cambiosDe(ctx.api, v)
  if (!e) return <p className="text-muted-foreground text-sm">La etapa no está en esta versión.</p>
  const set = (fn: (x: Etapa) => void, texto: string) =>
    ctx.api.editarBorrador((b) => {
      const x = b.etapas[id]
      if (x) fn(x)
    }, `${CATALOGO[id].nombre}: ${texto}`)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <CubreIcon e={e} className="size-4" />
        <h3 className="text-sm font-semibold tracking-tight">{CATALOGO[id].nombre}</h3>
        <Badge variant="outline" size="xs">
          {CATALOGO[id].nivel}
        </Badge>
        <MarcaCambio on={ch.etapas.has(id)} tipo={ch.cambios.find((c) => c.etapa === id)?.tipo} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Especialidad</FieldLabel>
          <Select
            disabled={!ed || e.cubre === "ESF"}
            value={e.especialidad ?? "—"}
            onValueChange={(x) => set((y) => (y.especialidad = x as Etapa["especialidad"]), `Especialidad ${x}`)}
          >
            <SelectTrigger size="sm">
              <SelectValue>{e.especialidad ?? "ESF (mecánica)"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {["Orchestrator", "Product Owner", "Architect", "Builder", "Reviewer", "Verifier", "Gestor"].map((x) => (
                <SelectItem key={x} value={x}>
                  {x}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>La cubre</FieldLabel>
          <ToggleGroup
            size="sm"
            variant="outline"
            disabled={!ed || e.cubre === "ESF"}
            value={[e.cubre]}
            onValueChange={(x) => x[0] && set((y) => (y.cubre = x[0] as Etapa["cubre"]), `la cubre ${x[0]}`)}
          >
            <ToggleGroupItem value="agente">Agente</ToggleGroupItem>
            <ToggleGroupItem value="persona">Persona</ToggleGroupItem>
          </ToggleGroup>
        </Field>
        {e.cubre === "agente" ? (
          <Field className="sm:col-span-2">
            <FieldLabel>Configuración de Run</FieldLabel>
            <Select
              disabled={!ed}
              value={e.config?.modelo + "|" + e.config?.esfuerzo}
              onValueChange={(x) => {
                const c = [...MODELOS_PERMITIDOS, { harness: "Codex", modelo: "gpt-5.5", esfuerzo: "alto" } as ConfigRun].find((m) => m.modelo + "|" + m.esfuerzo === x)
                if (c) set((y) => (y.config = c), `Configuración de Run ${cfgTxt(c)}`)
              }}
            >
              <SelectTrigger size="sm">
                <SelectValue>{cfgTxt(e.config)}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {[...MODELOS_PERMITIDOS, { harness: "Codex", modelo: "gpt-5.5", esfuerzo: "alto" } as ConfigRun].map((m) => (
                  <SelectItem key={m.modelo + m.esfuerzo} value={m.modelo + "|" + m.esfuerzo}>
                    {cfgTxt(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldDescription>Harness, modelo y esfuerzo para esta Especialidad. Los Ajustes del Project solo pueden elegir de la lista permitida.</FieldDescription>
          </Field>
        ) : null}
        {e.revisores ? (
          <Field>
            <FieldLabel>Revisores en paralelo</FieldLabel>
            <Input value={String(e.revisores)} disabled readOnly className="tabular-nums" />
          </Field>
        ) : null}
        {e.cubre !== "ESF" ? (
          <>
            <Field>
              <FieldLabel>Inactividad</FieldLabel>
              <Input disabled={!ed} defaultValue={e.inactividad ?? ""} placeholder="sin límite" onBlur={(x) => x.target.value !== (e.inactividad ?? "") && set((y) => (y.inactividad = x.target.value), `inactividad ${x.target.value}`)} />
            </Field>
            <Field>
              <FieldLabel>Duración máxima</FieldLabel>
              <Input disabled={!ed} defaultValue={e.duracion ?? ""} placeholder="sin límite" onBlur={(x) => x.target.value !== (e.duracion ?? "") && set((y) => (y.duracion = x.target.value), `duración ${x.target.value}`)} />
            </Field>
          </>
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <div className="text-muted-foreground text-xs font-medium">Capas de verificación</div>
        {Object.entries(CAPAS).map(([k, c]) => {
          const uso = e.capas.find((u) => u.capa === k)
          return (
            <div key={k} className="flex flex-wrap items-center gap-2 text-sm">
              <Checkbox
                disabled={!ed}
                checked={!!uso}
                onCheckedChange={(on) =>
                  set((y) => (y.capas = on ? [...y.capas, { capa: k, modo: "obligatoria" }] : y.capas.filter((u) => u.capa !== k)), `${on ? "activa" : "quita"} ${c.nombre}`)
                }
                aria-label={c.nombre}
              />
              <span className={cn("flex-1", !uso && "text-muted-foreground")}>{c.nombre}</span>
              <span className="text-muted-foreground font-mono text-xs">{c.donde.join(" · ")}</span>
              {uso ? (
                <Select disabled={!ed} value={uso.modo} onValueChange={(m) => set((y) => (y.capas.find((u) => u.capa === k)!.modo = m as typeof uso.modo), `${c.nombre} ${m}`)}>
                  <SelectTrigger size="sm" className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="obligatoria">obligatoria</SelectItem>
                    <SelectItem value="condicional">condicional</SelectItem>
                    <SelectItem value="optativa">optativa</SelectItem>
                  </SelectContent>
                </Select>
              ) : null}
            </div>
          )
        })}
        <p className="text-muted-foreground text-xs">Solo cuenta como Evidencia lo reproducible sobre el SHA (CI o Run del Verifier). Crear una Capa es un Work Item del Project de ESF.</p>
      </div>
    </div>
  )
}

// ── Lista de etapas por Ruta ──
export function ListaEtapas({ ctx, v, ruta, sel, onSel }: { ctx: Ctx; v: Version; ruta: RutaId; sel?: EtapaId; onSel: (e: EtapaId) => void }) {
  const ch = cambiosDe(ctx.api, v)
  const ps = validar(v)
  return (
    <ol className="flex flex-col gap-0.5">
      {v.rutas[ruta].map((id, i) => {
        const e = v.etapas[id]
        const err = ps.some((p) => p.etapa === id && p.nivel === "error")
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onSel(id)}
              className={cn("hover:bg-muted/60 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors", sel === id && "bg-muted")}
            >
              <span className="text-muted-foreground w-4 text-xs tabular-nums">{i + 1}</span>
              <CubreIcon e={e} className="text-muted-foreground" />
              <span className="flex-1 truncate">{CATALOGO[id].nombre}</span>
              {err ? <CircleAlertIcon className="text-destructive size-3.5" aria-label="Con error" /> : null}
              <MarcaCambio on={ch.etapas.has(id)} tipo={ch.cambios.find((c) => c.etapa === id)?.tipo} />
              <span className="text-muted-foreground hidden truncate text-xs lg:inline">{e?.especialidad}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

// ── Tabla de transiciones ──
export function TablaTransiciones({ ctx, v, filtro, onSel }: { ctx: Ctx; v: Version; filtro?: EtapaId; onSel?: (e: EtapaId) => void }) {
  const ed = editable(v, ctx.persona)
  const ch = cambiosDe(ctx.api, v)
  const base = publicada(ctx.api)
  const quitadas = v.estado === "Borrador" ? base.transiciones.filter((t) => !v.transiciones.some((x) => x.id === t.id)) : []
  const rows = v.transiciones.filter((t) => !filtro || t.de === filtro || t.a === filtro)
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-muted-foreground text-xs">
          <tr className="border-b">
            <th className="py-1.5 pe-2 text-left font-medium">De</th>
            <th className="py-1.5 pe-2 text-left font-medium">Resultado</th>
            <th className="py-1.5 pe-2 text-left font-medium">A</th>
            <th className="py-1.5 pe-2 text-left font-medium">Condición</th>
            <th className="py-1.5 pe-2 text-left font-medium">Contador</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => (
            <FilaTransicion key={t.id} t={t} ed={ed} nueva={ch.trans.has(t.id) ? ch.cambios.find((c) => c.transicion === t.id)!.tipo : undefined} ctx={ctx} onSel={onSel} />
          ))}
          {quitadas
            .filter((t) => !filtro || t.de === filtro || t.a === filtro)
            .map((t) => (
              <tr key={t.id} className="text-muted-foreground border-b line-through">
                <td className="py-1.5 pe-2">{CATALOGO[t.de].nombre}</td>
                <td className="py-1.5 pe-2">{t.resultado}</td>
                <td className="py-1.5 pe-2">{CATALOGO[t.a].nombre}</td>
                <td className="py-1.5 pe-2">{condTxt(t)}</td>
                <td />
                <td className="py-1 text-right">
                  {ed ? (
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={() => ctx.api.editarBorrador((b) => b.transiciones.push(structuredClone(t)), `restaura ${transicionTexto(t)}`)}
                    >
                      <RotateCcwIcon /> Restaurar
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  )
}

export const condTxt = (t: Transicion) =>
  [t.cond?.alcance ? `Alcance ∈ ${t.cond.alcance.join(", ")}` : "", t.cond?.rutas ? `Ruta = ${t.cond.rutas}` : ""].filter(Boolean).join(" Y ") || "siempre"

function FilaTransicion({ t, ed, nueva, ctx, onSel }: { t: Transicion; ed: boolean; nueva?: string; ctx: Ctx; onSel?: (e: EtapaId) => void }) {
  const [editando, setEditando] = useState(false)
  return (
    <tr className={cn("border-b align-top", nueva === "añadida" && "bg-success/5", nueva === "cambiada" && "bg-info/5")}>
      <td className="py-1.5 pe-2">
        <button type="button" className="hover:underline" onClick={() => onSel?.(t.de)}>
          {CATALOGO[t.de].nombre}
        </button>
      </td>
      <td className="py-1.5 pe-2">
        <Badge variant={t.resultado === "devuelto" ? "warning-light" : "secondary"} size="xs">
          {t.resultado}
        </Badge>
      </td>
      <td className="py-1.5 pe-2">
        <span className="inline-flex items-center gap-1">
          <ArrowRightIcon className="text-muted-foreground size-3" aria-hidden="true" />
          <button type="button" className="hover:underline" onClick={() => onSel?.(t.a)}>
            {CATALOGO[t.a].nombre}
          </button>
        </span>
      </td>
      <td className="py-1.5 pe-2">
        {editando ? (
          <div className="flex flex-wrap gap-1">
            {ALCANCES.map((a) => {
              const on = t.cond?.alcance?.includes(a) ?? false
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() =>
                    ctx.api.editarBorrador((b) => {
                      const x = b.transiciones.find((y) => y.id === t.id)!
                      const cur = x.cond?.alcance ?? []
                      const next = on ? cur.filter((y) => y !== a) : [...cur, a]
                      x.cond = { ...x.cond, alcance: next.length ? (ALCANCES.filter((y) => next.includes(y)) as Alcance[]) : undefined }
                    }, `condición de ${CATALOGO[t.de].nombre} → ${CATALOGO[t.a].nombre}: ${on ? "sin" : "con"} ${a}`)
                  }
                >
                  <Badge variant={on ? "primary-light" : "outline"} size="xs">
                    {a}
                  </Badge>
                </button>
              )
            })}
          </div>
        ) : (
          <span className="text-muted-foreground text-xs">{condTxt(t)}</span>
        )}
      </td>
      <td className="py-1.5 pe-2 tabular-nums">{t.contador ? `máx. ${t.contador}` : ""}</td>
      <td className="flex items-center justify-end gap-1 py-1">
        <MarcaCambio on={!!nueva} tipo={nueva} />
        {ed ? (
          <>
            <Tooltip>
              <TooltipTrigger render={<Button size="icon-xs" variant="ghost" aria-label="Editar condición" onClick={() => setEditando(!editando)} />}>
                <PencilIcon />
              </TooltipTrigger>
              <TooltipContent>Condición: predicados cerrados (Alcance, Ruta, Urgencia, Especialidad, rutas de archivos, etiquetas, resultado)</TooltipContent>
            </Tooltip>
            <Button
              size="icon-xs"
              variant="ghost"
              aria-label="Quitar transición"
              onClick={() => ctx.api.editarBorrador((b) => (b.transiciones = b.transiciones.filter((x) => x.id !== t.id)), `quita ${transicionTexto(t)}`)}
            >
              <Trash2Icon />
            </Button>
          </>
        ) : null}
      </td>
    </tr>
  )
}

// ── Grafo: de solo lectura, o editable sobre un Borrador (Superadmin) ──
type NodeData = { label: string; e?: Etapa; cambio?: string; error?: boolean; sel?: boolean; paso?: number; vertical?: boolean; ed?: boolean }

function NodoEtapa({ data }: NodeProps<Node<NodeData>>) {
  const punto = data.ed ? "!size-2.5 !border-2 !border-background !bg-primary" : "!size-1.5 !border-0 !bg-muted-foreground/50"
  return (
    <div
      className={cn(
        "bg-card text-card-foreground flex min-w-36 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs shadow-xs",
        data.ed && "cursor-grab active:cursor-grabbing",
        data.cambio === "añadida" && "border-success ring-success/30 ring-2",
        data.cambio === "cambiada" && "border-info ring-info/20 ring-2",
        data.error && "border-destructive ring-destructive/30 ring-2",
        data.sel && "ring-primary ring-2",
        data.paso === 0 && "opacity-40"
      )}
    >
      <Handle type="target" position={data.vertical ? Position.Top : Position.Left} className={punto} />
      <Handle type="target" id="t" position={data.vertical ? Position.Left : Position.Top} className="!size-1.5 !border-0 !bg-transparent" />
      <CubreIcon e={data.e} className="text-muted-foreground" />
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-medium">{data.label}</span>
        {data.e?.especialidad ? (
          <span className="text-muted-foreground truncate">
            {data.e.especialidad}
            {data.e.revisores && data.e.revisores > 1 ? ` ×${data.e.revisores}` : ""}
          </span>
        ) : null}
      </div>
      {data.paso ? (
        <Badge variant="primary-light" size="xs" className="ms-auto tabular-nums">
          {data.paso}
        </Badge>
      ) : null}
      <Handle type="source" position={data.vertical ? Position.Bottom : Position.Right} className={punto} />
      <Handle type="source" id="b" position={data.vertical ? Position.Left : Position.Bottom} className="!size-1.5 !border-0 !bg-transparent" />
    </div>
  )
}
const nodeTypes = { etapa: NodoEtapa }
const FIJAS: EtapaId[] = ["triage", "cierre", "cancelacion"]

export function Grafo({
  ctx,
  v,
  ruta,
  sel,
  onSel,
  selTrans,
  onSelTrans,
  recorrido,
  className,
  vertical = false,
  editar = false,
}: {
  ctx: Ctx
  v: Version
  ruta: RutaId
  sel?: EtapaId
  onSel?: (e: EtapaId) => void
  selTrans?: string
  onSelTrans?: (id?: string) => void
  recorrido?: EtapaId[]
  className?: string
  vertical?: boolean
  editar?: boolean
}) {
  const ed = editar && editable(v, ctx.persona) && !recorrido
  // Posiciones movidas a mano: son de la vista, no del Workflow, y no entran en la versión.
  const [movidas, setMovidas] = useState<Record<string, { x: number; y: number }>>({})
  const clave = (id: string) => `${v.n}:${ruta}:${vertical ? "v" : "h"}:${id}`
  const ch = cambiosDe(ctx.api, v)
  const ps = validar(v)
  const orden = v.rutas[ruta]
  const pos: Partial<Record<EtapaId, { x: number; y: number }>> = {}
  let col = 0
  for (const id of orden) {
    if (id === "consejo" && orden.includes("revision")) pos[id] = vertical ? { x: 230, y: pos.revision!.y } : { x: pos.revision!.x, y: 110 }
    else pos[id] = vertical ? { x: 0, y: col++ * 72 } : { x: col++ * 200, y: 0 }
  }
  pos.cancelacion = vertical ? { x: 230, y: 0 } : { x: 200, y: -110 }
  const ids = [...orden, "cancelacion" as EtapaId]
  const nodes: Node<NodeData>[] = ids.map((id) => ({
    id,
    type: "etapa",
    position: movidas[clave(id)] ?? pos[id]!,
    selected: sel === id && !selTrans,
    deletable: ed && !FIJAS.includes(id),
    data: {
      label: CATALOGO[id].nombre,
      e: v.etapas[id],
      cambio: ch.etapas.has(id) ? ch.cambios.find((c) => c.etapa === id)?.tipo : undefined,
      error: ps.some((p) => p.etapa === id && p.nivel === "error"),
      sel: sel === id && !selTrans,
      paso: recorrido ? (recorrido.includes(id) ? recorrido.indexOf(id) + 1 : 0) : undefined,
      vertical,
      ed,
    },
  }))
  const rutaLabel = RUTAS.find((r) => r.id === ruta)!.label
  const edges: Edge[] = v.transiciones
    .filter((t) => ids.includes(t.de) && ids.includes(t.a) && (!t.cond?.rutas || t.cond.rutas.includes(rutaLabel)))
    .map((t) => {
      const back = t.resultado === "devuelto" && t.a !== "cancelacion"
      const nueva = ch.trans.has(t.id)
      const elegida = selTrans === t.id
      const err = ps.some((p) => p.transicion === t.id && p.nivel === "error")
      return {
        id: t.id,
        source: t.de,
        target: t.a,
        sourceHandle: back || (vertical && t.a === "cancelacion") ? "b" : undefined,
        targetHandle: back ? "t" : undefined,
        type: "smoothstep",
        selected: elegida,
        deletable: ed,
        label: t.cond?.alcance ? t.cond.alcance.join(" · ") : t.contador ? `devuelto · máx. ${t.contador}` : undefined,
        labelStyle: { fontSize: 10, fill: "var(--muted-foreground)" },
        labelShowBg: true,
        labelBgPadding: [4, 2],
        labelBgBorderRadius: 4,
        labelBgStyle: { fill: "var(--background)", fillOpacity: 0.9 },
        animated: back,
        markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14 },
        style: {
          strokeDasharray: back ? "4 3" : undefined,
          stroke: elegida
            ? "var(--color-primary, #2563eb)"
            : err
              ? "var(--color-destructive, #dc2626)"
              : nueva
                ? "var(--color-success, #16a34a)"
                : back
                  ? "var(--color-warning, #d97706)"
                  : undefined,
          strokeWidth: elegida ? 2.5 : nueva ? 2 : 1.25,
        },
      } satisfies Edge
    })

  const faltan = (Object.keys(CATALOGO) as EtapaId[]).filter((id) => !orden.includes(id) && id !== "cancelacion")
  const edita = ctx.api.editarBorrador
  return (
    <div className={cn("bg-muted/30 relative h-full min-h-72 w-full", className)}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        colorMode={ctx.tema ?? "light"}
        nodesDraggable
        nodesConnectable={ed}
        elementsSelectable
        edgesFocusable={ed}
        deleteKeyCode={ed ? ["Backspace", "Delete"] : null}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        onNodesChange={(cs) => {
          const m: Record<string, { x: number; y: number }> = {}
          for (const c of cs) if (c.type === "position" && c.position) m[clave(c.id)] = c.position
          if (Object.keys(m).length) setMovidas((x) => ({ ...x, ...m }))
        }}
        onNodeClick={(_, n) => (onSelTrans?.(undefined), onSel?.(n.id as EtapaId))}
        onEdgeClick={(_, e) => onSelTrans?.(e.id)}
        onPaneClick={() => onSelTrans?.(undefined)}
        isValidConnection={(c) => c.source !== c.target && CATALOGO[c.source as EtapaId].nivel !== "Final"}
        onConnect={(c) => {
          const de = c.source as EtapaId
          const a = c.target as EtapaId
          // El id que recibirá la transición nueva: se selecciona para editar su condición enseguida.
          const id = nuevaTransicionId(v)
          edita((b) => void conectar(b, ruta, de, a), `traza en el grafo ${CATALOGO[de].nombre} → ${CATALOGO[a].nombre}`)
          onSelTrans?.(id)
        }}
        onEdgesDelete={(es) => {
          const quitar = new Set(es.map((e) => e.id))
          const txt = v.transiciones.filter((t) => quitar.has(t.id)).map(transicionTexto).join("; ")
          edita((b) => (b.transiciones = b.transiciones.filter((t) => !quitar.has(t.id))), `quita en el grafo ${txt}`)
          onSelTrans?.(undefined)
        }}
        onNodesDelete={(ns) => {
          for (const n of ns) edita((b) => quitarEtapa(b, ruta, n.id as EtapaId), `quita ${CATALOGO[n.id as EtapaId].nombre} de la Ruta ${rutaLabel}`)
        }}
        proOptions={{ hideAttribution: true }}
        minZoom={0.3}
      >
        <Background gap={16} size={1} />
        <Controls showInteractive={false} position="bottom-right" />
      </ReactFlow>
      {ed ? (
        <div className="absolute top-2 right-2 flex flex-col items-end gap-1.5">
          <Select
            value={null}
            onValueChange={(x) => {
              if (!x) return
              const id = x as EtapaId
              edita((b) => añadirEtapa(b, ruta, id), `añade ${CATALOGO[id].nombre} a la Ruta ${rutaLabel}`)
              onSelTrans?.(undefined)
              onSel?.(id)
            }}
          >
            <SelectTrigger size="sm" className="bg-background/80 backdrop-blur" aria-label="Añadir etapa del catálogo">
              <PlusIcon />
              <span>Añadir etapa</span>
            </SelectTrigger>
            <SelectContent>
              {faltan.length ? (
                faltan.map((id) => (
                  <SelectItem key={id} value={id}>
                    {CATALOGO[id].nombre}
                  </SelectItem>
                ))
              ) : (
                <SelectItem value="" disabled>
                  Esta Ruta ya usa todo el catálogo
                </SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {ed ? (
        <div className="text-muted-foreground bg-background/80 absolute bottom-2 left-2 max-w-[calc(100%-6rem)] rounded-lg border px-2 py-1 text-xs backdrop-blur">
          Arrastra del punto inferior de una etapa a otra para trazar una transición · Supr quita la selección
        </div>
      ) : editar && v.estado !== "Borrador" ? (
        <div className="text-muted-foreground bg-background/80 absolute bottom-2 left-2 rounded-lg border px-2 py-1 text-xs backdrop-blur">
          v{v.n} {v.estado.toLowerCase()} · inmutable: abre un Borrador para cambiarla
        </div>
      ) : null}
    </div>
  )
}

// ── Inspector de una transición elegida en el grafo ──
export function EditorTransicion({ ctx, v, id, onCerrar }: { ctx: Ctx; v: Version; id: string; onCerrar: () => void }) {
  const t = v.transiciones.find((x) => x.id === id)
  if (!t) return null
  const ed = editable(v, ctx.persona)
  const nombre = `${CATALOGO[t.de].nombre} → ${CATALOGO[t.a].nombre}`
  const cambia = (fn: (x: Transicion) => void, texto: string) =>
    ctx.api.editarBorrador((b) => {
      const x = b.transiciones.find((y) => y.id === id)
      if (x) fn(x)
    }, `${nombre}: ${texto}`)
  const ch = cambiosDe(ctx.api, v)
  const problemas = validar(v).filter((p) => p.transicion === id)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="min-w-0">
          <div className="text-muted-foreground text-xs">Transición {t.id}</div>
          <div className="truncate font-medium">{nombre}</div>
        </div>
        <MarcaCambio on={ch.trans.has(t.id)} tipo={ch.cambios.find((c) => c.transicion === t.id)?.tipo} />
        <Button size="xs" variant="ghost" className="ms-auto" onClick={onCerrar}>
          Cerrar
        </Button>
      </div>
      {problemas.map((p, i) => (
        <Alert key={i} variant={p.nivel === "error" ? "destructive" : "warning"}>
          <CircleAlertIcon />
          <AlertDescription>{p.texto}</AlertDescription>
        </Alert>
      ))}
      <Field>
        <FieldLabel>Resultado que la dispara</FieldLabel>
        <div className="flex gap-1">
          {(["aprobado", "devuelto", "siempre"] as const).map((r) => (
            <Button
              key={r}
              size="xs"
              variant={t.resultado === r ? "default" : "outline"}
              aria-pressed={t.resultado === r}
              disabled={!ed}
              onClick={() => {
                if (r === t.resultado) return
                cambia((y) => {
                  y.resultado = r
                  if (r === "devuelto" && !y.contador) y.contador = 2
                  if (r !== "devuelto") delete y.contador
                }, `resultado ${r}`)
              }}
            >
              {r}
            </Button>
          ))}
        </div>
      </Field>
      <Field>
        <FieldLabel>Condición · Alcance</FieldLabel>
        <div className="flex flex-wrap gap-1">
          {ALCANCES.map((a) => {
            const on = t.cond?.alcance?.includes(a) ?? false
            return (
              <button
                key={a}
                type="button"
                disabled={!ed}
                onClick={() =>
                  cambia((x) => {
                    const cur = x.cond?.alcance ?? []
                    const next = on ? cur.filter((y) => y !== a) : [...cur, a]
                    x.cond = { ...x.cond, alcance: next.length ? (ALCANCES.filter((y) => next.includes(y)) as Alcance[]) : undefined }
                  }, `${on ? "sin" : "con"} Alcance ${a}`)
                }
              >
                <Badge variant={on ? "primary-light" : "outline"} size="xs">
                  {a}
                </Badge>
              </button>
            )
          })}
        </div>
        <FieldDescription>{t.cond?.alcance ? condTxt(t) : "Sin Alcance marcado: se aplica siempre que salga con ese resultado."}</FieldDescription>
      </Field>
      {t.resultado === "devuelto" ? (
        <Field>
          <FieldLabel>Máximo de devoluciones</FieldLabel>
          <Input
            type="number"
            min={1}
            max={v.maxCorrecciones}
            value={t.contador ?? ""}
            disabled={!ed}
            className="w-24"
            onChange={(e) => {
              const n = Math.max(1, Math.min(v.maxCorrecciones, Number(e.target.value) || 1))
              cambia((x) => (x.contador = n), `máx. ${n} devoluciones`)
            }}
          />
          <FieldDescription>No puede superar el máximo de correcciones de la fábrica ({v.maxCorrecciones}).</FieldDescription>
        </Field>
      ) : null}
      {ed ? (
        <Button
          size="sm"
          variant="outline"
          className="self-start"
          onClick={() => {
            ctx.api.editarBorrador((b) => (b.transiciones = b.transiciones.filter((x) => x.id !== id)), `quita ${transicionTexto(t)}`)
            onCerrar()
          }}
        >
          <Trash2Icon /> Quitar transición
        </Button>
      ) : null}
    </div>
  )
}

// ── Diff con la versión publicada ──
export function ListaCambios({ api, v, base }: { api: WorkflowApi; v: Version; base?: Version }) {
  const b = base ?? publicada(api)
  const cambios = b === v ? [] : diff(b, v)
  if (!cambios.length) return <p className="text-muted-foreground text-sm">Sin cambios respecto de la v{b.n}.</p>
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-muted-foreground text-xs">
        v{b.n} → v{v.n} · {cambios.length} cambios
      </div>
      {cambios.map((c, i) => (
        <div key={i} className="flex items-start gap-2 text-sm">
          {c.tipo === "añadida" ? (
            <PlusIcon className="text-success mt-0.5 size-3.5 shrink-0" aria-label="añadida" />
          ) : c.tipo === "quitada" ? (
            <MinusIcon className="text-destructive mt-0.5 size-3.5 shrink-0" aria-label="quitada" />
          ) : (
            <PencilIcon className="text-info mt-0.5 size-3.5 shrink-0" aria-label="cambiada" />
          )}
          <div className="min-w-0">
            <div className="font-medium">{c.que}</div>
            {c.detalle ? <div className="text-muted-foreground font-mono text-xs break-words">{c.detalle}</div> : null}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Recorrido simulado ──
export function useSim() {
  return useState<SimInput>({ ruta: "directa", alcance: "Broad", resultados: {} })
}

export function Simulador({ ctx, v, sim, setSim, horizontal = false }: { ctx: Ctx; v: Version; sim: SimInput; setSim: (s: SimInput) => void; horizontal?: boolean }) {
  const p: ProjectId = ctx.project === "todos" ? "VE" : ctx.project
  const ajustes = ctx.api.s.projects[p].ajustes[0]
  const r = simular(v, ajustes, sim)
  return (
    <div className={cn("flex gap-4", horizontal ? "flex-col lg:flex-row" : "flex-col")}>
      <div className={cn("flex flex-col gap-3", horizontal && "lg:w-72 lg:shrink-0")}>
        <div className="grid grid-cols-2 gap-2">
          <Field>
            <FieldLabel>Ruta</FieldLabel>
            <Select value={sim.ruta} onValueChange={(x) => setSim({ ...sim, ruta: x as RutaId })}>
              <SelectTrigger size="sm">
                <SelectValue>{RUTAS.find((x) => x.id === sim.ruta)!.label}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {RUTAS.map((x) => (
                  <SelectItem key={x.id} value={x.id}>
                    {x.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel>Alcance</FieldLabel>
            <Select value={sim.alcance} onValueChange={(x) => setSim({ ...sim, alcance: x as Alcance })}>
              <SelectTrigger size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALCANCES.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <div className="flex flex-col gap-1">
          <div className="text-muted-foreground text-xs font-medium">Resultado de cada etapa</div>
          {v.rutas[sim.ruta]
            .filter((e) => CATALOGO[e].nivel !== "Final")
            .map((e) => (
              <div key={e} className="flex items-center gap-2 text-sm">
                <span className="flex-1 truncate">{CATALOGO[e].nombre}</span>
                <ToggleGroup
                  size="sm"
                  variant="outline"
                  value={[sim.resultados[e] ?? "aprobado"]}
                  onValueChange={(x) => x[0] && setSim({ ...sim, resultados: { ...sim.resultados, [e]: x[0] as "aprobado" | "devuelto" } })}
                >
                  <ToggleGroupItem value="aprobado" aria-label={`${CATALOGO[e].nombre} aprobado`}>
                    <CircleCheckIcon />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="devuelto" aria-label={`${CATALOGO[e].nombre} devuelto`}>
                    <RotateCcwIcon />
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
            ))}
        </div>
        <p className="text-muted-foreground text-xs">
          Con los Ajustes {ajustes.n} de {PROJECT_NOMBRE[p]} · máx. {Math.min(ajustes.maxCorrecciones, v.maxCorrecciones)} correcciones automáticas. No se lanza ningún Run.
        </p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center gap-2 text-sm">
          <FlagIcon className="size-4" aria-hidden="true" />
          <span className="font-medium">Final: {r.fin}</span>
          <span className="text-muted-foreground text-xs">· {r.pasos.length} pasos · v{v.n}</span>
        </div>
        <ol className="flex flex-col gap-1.5">
          {r.pasos.map((s, i) => {
            const e = v.etapas[s.etapa]
            const cfg = configEfectiva(v, s.etapa, ajustes)
            const capas = capasAplicables(v, s.etapa, ajustes)
            return (
              <li key={i} className="flex gap-2 text-sm">
                <span className="text-muted-foreground w-5 shrink-0 text-right text-xs tabular-nums">{i + 1}</span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 border-s ps-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CubreIcon e={e} className="text-muted-foreground" />
                    <span className="font-medium">{CATALOGO[s.etapa].nombre}</span>
                    {s.intento > 1 ? (
                      <Badge variant="outline" size="xs">
                        intento {s.intento}
                      </Badge>
                    ) : null}
                    {s.resultado === "devuelto" ? (
                      <Badge variant="warning-light" size="xs">
                        devuelto
                      </Badge>
                    ) : null}
                    {e?.especialidad ? <span className="text-muted-foreground text-xs">{e.especialidad}{e.revisores && e.revisores > 1 ? ` ×${e.revisores} (veredictos reservados)` : ""}</span> : null}
                  </div>
                  {cfg ? <div className="text-muted-foreground font-mono text-xs">{cfgTxt(cfg)}</div> : null}
                  {capas.length ? (
                    <div className="flex flex-wrap gap-1">
                      {capas.map((c) => (
                        <Badge key={c.capa} variant={CAPAS[c.capa].donde.includes("ci") || s.etapa === "verificacion" ? "info-light" : "secondary"} size="xs">
                          {c.capa} · {c.modo}
                          {c.cuando ? ` (${c.cuando})` : ""}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                  {s.nota ? <div className="text-xs">{s.nota}</div> : null}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

// ── Historial de versiones ──
export function Historial({ ctx, sel, onSel }: { ctx: Ctx; sel?: number; onSel?: (n: number) => void }) {
  const api = ctx.api
  const s = api.s
  const vis = proyectosVisibles(ctx)
  const acciones = PERSONAS[ctx.persona].superadmin
  const lista = [...(s.borrador ? [s.borrador] : []), ...[...s.versiones].reverse()]
  return (
    <ol className="flex flex-col gap-2">
      {lista.map((v) => {
        const adopt = vis.filter((p) => s.projects[p].adoptada === v.n)
        const fijados = s.workItems.filter((w) => vis.includes(w.project) && w.version === v.n && w.fase !== "terminado")
        return (
          <li key={`${v.n}-${v.estado}`}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSel?.(v.n)}
              onKeyDown={(e) => e.key === "Enter" && onSel?.(v.n)}
              className={cn("hover:bg-muted/60 flex flex-col gap-1 rounded-lg border px-3 py-2 transition-colors", sel === v.n && "border-primary bg-muted/40")}
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold tabular-nums">v{v.n}</span>
                <EstadoBadge v={v} />
                <span className="text-muted-foreground ms-auto text-xs">
                  {v.autor} · {v.fecha}
                </span>
              </div>
              <p className="text-sm">{v.motivo || <span className="text-muted-foreground">Sin motivo todavía</span>}</p>
              <div className="text-muted-foreground flex flex-wrap gap-x-3 text-xs">
                <span>Adoptada por: {adopt.length ? adopt.map((p) => PROJECT_NOMBRE[p]).join(", ") : vis.length < 2 ? "no la usa tu Project" : "ningún Project"}</span>
                <span>Work Items fijados: {fijados.length}</span>
              </div>
              {acciones && v.estado === "Activa" && s.versiones.filter((x) => x.estado === "Activa").length > 1 ? (
                <div className="flex gap-1 pt-1">
                  <Button size="xs" variant="outline" onClick={(e) => (e.stopPropagation(), api.retirar(v.n, false))}>
                    Retirar
                  </Button>
                  <Button size="xs" variant="outline" onClick={(e) => (e.stopPropagation(), api.retirar(v.n, true))}>
                    Retirar por defectuosa
                  </Button>
                </div>
              ) : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

// ── Project: Adopción, Impacto, Ajustes y Work Items ──
export function proyectosVisibles(ctx: Ctx): ProjectId[] {
  const acc = PERSONAS[ctx.persona].acceso
  const ps = ctx.project === "todos" ? acc : acc.filter((p) => p === ctx.project)
  return ps
}

export function Impacto({ api, p, n }: { api: WorkflowApi; p: ProjectId; n: number }) {
  const im = impacto(api.s, p, n)
  return (
    <div className="flex flex-col gap-1 text-xs">
      <div className="font-medium">Impacto de adoptar la v{n} en {PROJECT_NOMBRE[p]}</div>
      <div>
        <span className="text-muted-foreground">Siguen en su versión:</span> {im.quedan.map((w) => `${w.id} (v${w.version})`).join(", ") || "ninguno"}
      </div>
      <div>
        <span className="text-muted-foreground">Se pueden migrar:</span> {im.migrables.map((w) => w.id).join(", ") || "ninguno"}
      </div>
      <div>
        <span className="text-muted-foreground">No se pueden migrar ahora (Asignación activa):</span> {im.noMigrables.map((w) => w.id).join(", ") || "ninguno"}
      </div>
      <div>
        <span className="text-muted-foreground">Usarán la v{n} al salir del triage:</span> {im.usaran.map((w) => w.id).join(", ") || "ninguno"}
      </div>
    </div>
  )
}

export function Adopcion({ ctx, p, compact = false }: { ctx: Ctx; p: ProjectId; compact?: boolean }) {
  const s = ctx.api.s
  const pe = s.projects[p]
  const activas = s.versiones.filter((v) => v.estado === "Activa")
  const [ver, setVer] = useState<number | null>(null)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium">{PROJECT_NOMBRE[p]}</span>
        <Badge variant="outline" size="sm">
          adopta v{pe.adoptada}
        </Badge>
        <Badge variant="outline" size="sm">
          Ajustes {pe.ajustes[0].n}
        </Badge>
        <span className="ms-auto flex gap-1">
          {activas
            .filter((v) => v.n !== pe.adoptada)
            .map((v) => (
              <Button key={v.n} size="xs" variant={ver === v.n ? "default" : "outline"} onClick={() => setVer(ver === v.n ? null : v.n)}>
                {v.n > pe.adoptada ? "Adoptar" : "Revertir a"} v{v.n}…
              </Button>
            ))}
        </span>
      </div>
      {ver !== null ? (
        <div className="bg-muted/40 flex flex-col gap-2 rounded-lg border p-3">
          <Impacto api={ctx.api} p={p} n={ver} />
          {!compact ? <ListaCambios api={ctx.api} v={s.versiones.find((v) => v.n === ver)!} base={s.versiones.find((v) => v.n === pe.adoptada)} /> : null}
          <div className="flex gap-2">
            <Button size="sm" onClick={() => (ctx.api.adoptar(p, ver), setVer(null))}>
              {ver > pe.adoptada ? "Adoptar" : "Revertir a"} v{ver}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setVer(null)}>
              Cancelar
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">Se recomienda adoptar primero en un Project de prueba. Revertir no cambia los Work Items ya fijados.</p>
        </div>
      ) : null}
    </div>
  )
}

export function AjustesProject({ ctx, p }: { ctx: Ctx; p: ProjectId }) {
  const s = ctx.api.s
  const a = s.projects[p].ajustes[0]
  const v = s.versiones.find((x) => x.n === s.projects[p].adoptada)!
  const optativas = Object.values(v.etapas).flatMap((e) => e?.capas.filter((c) => c.modo === "optativa").map((c) => c.capa) ?? [])
  return (
    <div className="flex flex-col gap-3">
      <div className="text-muted-foreground text-xs">
        Ajustes {a.n} · solo lo que la v{v.n} declara ajustable: {v.ajustables.join(", ")}.
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Modelo del Builder</FieldLabel>
          <Select
            value={a.builder?.modelo + "|" + a.builder?.esfuerzo}
            onValueChange={(x) => {
              const c = MODELOS_PERMITIDOS.find((m) => m.modelo + "|" + m.esfuerzo === x)
              if (c) ctx.api.cambiarAjustes(p, { builder: c })
            }}
          >
            <SelectTrigger size="sm">
              <SelectValue>{cfgTxt(a.builder)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {MODELOS_PERMITIDOS.map((m) => (
                <SelectItem key={m.modelo + m.esfuerzo} value={m.modelo + "|" + m.esfuerzo}>
                  {cfgTxt(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel>Máx. correcciones automáticas</FieldLabel>
          <ToggleGroup size="sm" variant="outline" value={[String(a.maxCorrecciones)]} onValueChange={(x) => x[0] && ctx.api.cambiarAjustes(p, { maxCorrecciones: Number(x[0]) })}>
            {Array.from({ length: v.maxCorrecciones + 1 }, (_, i) => (
              <ToggleGroupItem key={i} value={String(i)}>
                {i}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <FieldDescription>No supera el de la fábrica ({v.maxCorrecciones}).</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>Inactividad</FieldLabel>
          <Input defaultValue={a.inactividad} key={a.n} onBlur={(e) => e.target.value !== a.inactividad && ctx.api.cambiarAjustes(p, { inactividad: e.target.value })} />
        </Field>
        <Field>
          <FieldLabel>Comprobaciones optativas activas</FieldLabel>
          <div className="flex flex-col gap-1">
            {[...new Set(optativas)].map((c) => (
              <label key={c} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={a.optativas.includes(c)}
                  onCheckedChange={(on) => ctx.api.cambiarAjustes(p, { optativas: on ? [...a.optativas, c] : a.optativas.filter((x) => x !== c) })}
                />
                {CAPAS[c].nombre}
              </label>
            ))}
          </div>
        </Field>
      </div>
    </div>
  )
}

export function WorkItems({ ctx, p }: { ctx: Ctx; p: ProjectId }) {
  const s = ctx.api.s
  const pe = s.projects[p]
  const wis = s.workItems.filter((w) => w.project === p)
  return (
    <div className="flex flex-col gap-1.5">
      {wis.map((w) => (
        <FilaWorkItem key={w.id} ctx={ctx} w={w} adoptada={pe.adoptada} />
      ))}
    </div>
  )
}

function FilaWorkItem({ ctx, w, adoptada }: { ctx: Ctx; w: WorkItem; adoptada: number }) {
  const s = ctx.api.s
  const target = s.versiones.filter((v) => v.estado === "Activa" && v.n !== w.version).map((v) => v.n)
  const desfasado = w.version !== undefined && w.version !== adoptada
  return (
    <div className="flex flex-col gap-1 rounded-lg border px-3 py-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground font-mono text-xs">{w.id}</span>
        <span className="min-w-0 flex-1 truncate font-medium">{w.titulo}</span>
        <Badge variant="outline" size="xs">
          {w.alcance}
        </Badge>
        {w.version !== undefined ? (
          <Badge variant={desfasado ? "warning-light" : "secondary"} size="xs">
            v{w.version} · Ajustes {w.ajustes}
          </Badge>
        ) : (
          <Badge variant="outline" size="xs">
            en triage · sin versión
          </Badge>
        )}
      </div>
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        {w.etapa ? <span>Etapa: {CATALOGO[w.etapa].nombre}</span> : null}
        {w.asignacion ? <span>Asignación activa: {w.asignacion}</span> : null}
        {w.tasks.length ? <span>Tasks: {w.tasks.map((t) => `${t.id} ${t.estado}`).join(" · ")}</span> : null}
      </div>
      {w.nota ? <div className="text-xs">{w.nota}</div> : null}
      <div className="flex flex-wrap gap-1 pt-0.5">
        {w.fase === "triage" ? (
          <Button size="xs" variant="outline" onClick={() => ctx.api.salirTriage(w.id)}>
            Salir del triage (fija v{adoptada})
          </Button>
        ) : null}
        {w.asignacion ? (
          <Button size="xs" variant="ghost" onClick={() => ctx.api.terminarAsignacion(w.id)}>
            Simular: el Builder termina
          </Button>
        ) : null}
        {w.version !== undefined &&
          target.map((n) => (
            <Tooltip key={n}>
              <TooltipTrigger render={<span />}>
                <Button size="xs" variant={desfasado && n === adoptada ? "default" : "outline"} disabled={!!w.asignacion} onClick={() => ctx.api.migrar(w.id, n)}>
                  Migrar a v{n}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {w.asignacion
                  ? "Tiene una Asignación activa: se puede migrar cuando termine."
                  : "Mueve juntas la versión y los Ajustes, invalida la autorización de las Tasks pendientes y conserva los Resultados de etapa."}
              </TooltipContent>
            </Tooltip>
          ))}
      </div>
    </div>
  )
}

export function AsuntosWorkflow({ ctx }: { ctx: Ctx }) {
  const vis = proyectosVisibles(ctx)
  const as = ctx.api.s.asuntos.filter((a) => vis.includes(a.project))
  if (!as.length) return <p className="text-muted-foreground text-sm">Sin Asuntos del Workflow en la Cola de atención.</p>
  return (
    <ul className="flex flex-col gap-1.5">
      {as.map((a) => (
        <li key={a.id} className="flex items-start gap-2 text-sm">
          <Badge variant="warning-light" size="xs" className="mt-0.5">
            {PROJECT_NOMBRE[a.project]}
          </Badge>
          <div>
            <div className="font-medium">{a.titulo}</div>
            <div className="text-muted-foreground text-xs">{a.detalle}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Registro({ api, max = 8 }: { api: WorkflowApi; max?: number }) {
  return (
    <ol className="flex flex-col gap-1 text-xs">
      {api.s.registro.slice(0, max).map((r, i) => (
        <li key={i} className="flex gap-2">
          <span className="text-muted-foreground shrink-0 font-mono">{r.t}</span>
          <span>{r.texto}</span>
        </li>
      ))}
    </ol>
  )
}

export function BotonPublicar({ ctx, v }: { ctx: Ctx; v: Version }) {
  const [motivo, setMotivo] = useState("")
  if (v.estado !== "Borrador" || !PERSONAS[ctx.persona].superadmin) return null
  const { errores } = resumenValidacion(v)
  return (
    <div className="flex items-center gap-2">
      <Input className="w-64" placeholder={v.motivo || "Motivo de la versión"} value={motivo} onChange={(e) => setMotivo(e.target.value)} aria-label="Motivo" />
      <Tooltip>
        <TooltipTrigger render={<span />}>
          <Button size="sm" disabled={errores > 0} onClick={() => ctx.api.publicar(motivo)}>
            Publicar v{v.n}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{errores ? `${errores} errores de validación bloquean la publicación` : "Publicar no adopta: cada Project decide"}</TooltipContent>
      </Tooltip>
    </div>
  )
}

export function Seccion({ titulo, children, accion, className }: { titulo: ReactNode; children: ReactNode; accion?: ReactNode; className?: string }) {
  return (
    <section className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-semibold tracking-tight">{titulo}</h2>
        <div className="ms-auto">{accion}</div>
      </div>
      {children}
    </section>
  )
}
