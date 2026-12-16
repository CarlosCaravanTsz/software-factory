// PROTOTIPO · Variante C «Ciclo de la versión»: la pantalla sigue la vida de una versión,
// de Borrador a Migrar. Las versiones van a la izquierda como línea de tiempo y el editor es
// una matriz etapa × Ruta con las reglas escritas como frases.
import { Fragment, useState } from "react"
import { cn } from "cn"
import { CheckIcon, ChevronRightIcon, Trash2Icon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"

import { CATALOGO, PERSONAS, PROJECT_NOMBRE, RUTAS, transicionTexto, validar, type EtapaId, type Version } from "./model"
import {
  AjustesProject,
  Adopcion,
  AsuntosWorkflow,
  BotonPublicar,
  CubreIcon,
  Grafo,
  Historial,
  ListaCambios,
  MarcaCambio,
  PanelEtapa,
  Problemas,
  Simulador,
  WorkItems,
  cambiosDe,
  cfgTxt,
  condTxt,
  editable,
  proyectosVisibles,
  resumenValidacion,
  useSim,
  versionEnFoco,
  type Ctx,
} from "./shared"

const PASOS = ["Editar", "Validar", "Simular", "Publicar", "Adoptar", "Migrar"] as const
type Paso = (typeof PASOS)[number]
const ORDEN = Object.keys(CATALOGO) as EtapaId[]

export function VariantC({ ctx }: { ctx: Ctx }) {
  const { api } = ctx
  const [n, setN] = useState<number | undefined>(undefined)
  const v = versionEnFoco(api, ctx.persona, n) ?? versionEnFoco(api, ctx.persona)!
  const [paso, setPaso] = useState<Paso>(PERSONAS[ctx.persona].superadmin ? "Editar" : "Adoptar")
  const [sim, setSim] = useSim()
  const val = resumenValidacion(v)
  const vis = proyectosVisibles(ctx)
  const ultima = api.s.versiones.filter((x) => x.estado === "Activa").at(-1)!

  const estado: Record<Paso, "hecho" | "pendiente" | "bloqueado"> = {
    Editar: v.estado === "Borrador" ? "pendiente" : "hecho",
    Validar: v.estado !== "Borrador" ? "hecho" : val.errores ? "bloqueado" : "hecho",
    Simular: v.estado !== "Borrador" ? "hecho" : "pendiente",
    Publicar: v.estado !== "Borrador" ? "hecho" : val.errores ? "bloqueado" : "pendiente",
    Adoptar: v.estado === "Borrador" ? "pendiente" : vis.every((p) => api.s.projects[p].adoptada === ultima.n) ? "hecho" : "pendiente",
    Migrar: v.estado === "Borrador" ? "pendiente" : api.s.workItems.some((w) => vis.includes(w.project) && w.version !== undefined && w.version !== api.s.projects[w.project].adoptada && w.fase !== "terminado") ? "pendiente" : "hecho",
  }

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-4 lg:grid-cols-[17rem_1fr]">
      <aside className="flex flex-col gap-2">
        <div className="text-muted-foreground text-xs font-medium">Versiones</div>
        <Historial ctx={ctx} sel={v.n} onSel={setN} />
        {!api.s.borrador && PERSONAS[ctx.persona].superadmin ? (
          <Button size="sm" variant="outline" onClick={() => (api.nuevoBorrador(), setN(undefined), setPaso("Editar"))}>
            Nuevo Borrador
          </Button>
        ) : null}
      </aside>

      <div className="flex min-w-0 flex-col gap-4">
        {/* Ciclo */}
        <ol className="flex flex-wrap items-center gap-1">
          {PASOS.map((x, i) => (
            <Fragment key={x}>
              <li>
                <button
                  type="button"
                  onClick={() => setPaso(x)}
                  className={cn(
                    "hover:bg-muted/60 flex items-center gap-2 rounded-full border px-3 py-1 text-sm transition-colors",
                    paso === x && "border-primary bg-primary/5 font-medium"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full text-xs tabular-nums",
                      estado[x] === "hecho" ? "bg-success/15 text-success" : estado[x] === "bloqueado" ? "bg-destructive/15 text-destructive" : "bg-muted"
                    )}
                  >
                    {estado[x] === "hecho" ? <CheckIcon className="size-3" /> : i + 1}
                  </span>
                  {x}
                </button>
              </li>
              {i < PASOS.length - 1 ? <ChevronRightIcon className="text-muted-foreground size-3.5" aria-hidden="true" /> : null}
            </Fragment>
          ))}
        </ol>

        {paso === "Editar" ? <Matriz ctx={ctx} v={v} /> : null}

        {paso === "Validar" ? (
          <div className="flex flex-col gap-3">
            {v.estado === "Borrador" ? <Problemas v={v} /> : <p className="text-muted-foreground text-sm">La v{v.n} está publicada: se validó al publicarla.</p>}
            <div className="grid gap-3 xl:grid-cols-3">
              {RUTAS.map((r) => (
                <Frame key={r.id} spacing="xs">
                  <FramePanel className="flex flex-col gap-1 p-0">
                    <div className="px-2 pt-1 text-xs font-medium">{r.label}</div>
                    <Grafo ctx={ctx} v={v} ruta={r.id} className="h-56 min-h-0" />
                  </FramePanel>
                </Frame>
              ))}
            </div>
          </div>
        ) : null}

        {paso === "Simular" ? (
          <Frame spacing="sm">
            <FramePanel>
              <Simulador ctx={ctx} v={v} sim={sim} setSim={setSim} horizontal />
            </FramePanel>
          </Frame>
        ) : null}

        {paso === "Publicar" ? (
          <Frame spacing="sm">
            <FramePanel className="flex flex-col gap-3">
              <ListaCambios api={api} v={v} base={v.estado === "Borrador" ? undefined : api.s.versiones.find((x) => x.n === v.n - 1)} />
              {v.estado === "Borrador" ? (
                <>
                  <p className="text-muted-foreground text-xs">Publicar no adopta. Cada Project recibe un Asunto «Nueva versión disponible» con este diff y su Impacto.</p>
                  <BotonPublicar ctx={ctx} v={v} />
                </>
              ) : null}
            </FramePanel>
          </Frame>
        ) : null}

        {paso === "Adoptar" ? (
          <div className="flex flex-col gap-3">
            <Frame spacing="sm">
              <FramePanel>
                <AsuntosWorkflow ctx={ctx} />
              </FramePanel>
            </Frame>
            {vis.map((p) => (
              <Frame key={p} spacing="sm">
                <FramePanel>
                  <Adopcion ctx={ctx} p={p} />
                </FramePanel>
                <FramePanel>
                  <div className="text-muted-foreground mb-2 text-xs font-medium">Ajustes de {PROJECT_NOMBRE[p]}</div>
                  <AjustesProject ctx={ctx} p={p} />
                </FramePanel>
              </Frame>
            ))}
          </div>
        ) : null}

        {paso === "Migrar" ? (
          <div className="flex flex-col gap-3">
            {vis.map((p) => (
              <Frame key={p} spacing="sm">
                <FramePanel>
                  <div className="mb-2 text-sm font-medium">
                    {PROJECT_NOMBRE[p]} · adopta v{api.s.projects[p].adoptada}
                  </div>
                  <WorkItems ctx={ctx} p={p} />
                </FramePanel>
              </Frame>
            ))}
            <p className="text-muted-foreground text-xs">«Migrar a vN» es un acto del Gestor sobre un Work Item sin Asignación activa. No hay migración automática ni masiva.</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function Matriz({ ctx, v }: { ctx: Ctx; v: Version }) {
  const [abierta, setAbierta] = useState<EtapaId | null>("consejo")
  const ed = editable(v, ctx.persona)
  const ch = cambiosDe(ctx.api, v)
  const ps = validar(v)
  const usadas = ORDEN.filter((e) => v.etapas[e] && CATALOGO[e].nivel !== "Final")
  const libres = ORDEN.filter((e) => !v.etapas[e])
  const toggleRuta = (e: EtapaId, r: (typeof RUTAS)[number]["id"], on: boolean) =>
    ctx.api.editarBorrador((b) => {
      const l = b.rutas[r].filter((x) => x !== e)
      if (on) {
        l.push(e)
        l.sort((a, c) => ORDEN.indexOf(a) - ORDEN.indexOf(c))
      }
      b.rutas[r] = l
    }, `${on ? "añade" : "quita"} ${CATALOGO[e].nombre} en la Ruta ${RUTAS.find((x) => x.id === r)!.label}`)

  return (
    <div className="flex flex-col gap-4">
      <Frame spacing="xs">
        <FramePanel className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="text-muted-foreground text-xs">
              <tr className="border-b">
                <th className="px-3 py-2 text-left font-medium">Etapa</th>
                {RUTAS.map((r) => (
                  <th key={r.id} className="px-2 py-2 text-center font-medium">
                    {r.label}
                  </th>
                ))}
                <th className="px-2 py-2 text-left font-medium">Especialidad</th>
                <th className="px-2 py-2 text-left font-medium">Configuración de Run</th>
                <th className="px-2 py-2 text-left font-medium">Capas</th>
                <th className="px-2 py-2 text-left font-medium">Tiempos</th>
              </tr>
            </thead>
            <tbody>
              {usadas.map((id) => {
                const e = v.etapas[id]!
                const err = ps.some((p) => p.etapa === id && p.nivel === "error")
                return (
                  <Fragment key={id}>
                    <tr
                      className={cn(
                        "hover:bg-muted/40 cursor-pointer border-b transition-colors",
                        ch.etapas.has(id) && "bg-success/5",
                        err && "bg-destructive/5",
                        abierta === id && "bg-muted/50"
                      )}
                      onClick={() => setAbierta(abierta === id ? null : id)}
                    >
                      <td className="px-3 py-1.5">
                        <span className="flex items-center gap-2">
                          <ChevronRightIcon className={cn("text-muted-foreground size-3.5 transition-transform", abierta === id && "rotate-90")} aria-hidden="true" />
                          <CubreIcon e={e} className="text-muted-foreground" />
                          <span className="font-medium">{CATALOGO[id].nombre}</span>
                          <MarcaCambio on={ch.etapas.has(id)} tipo={ch.cambios.find((c) => c.etapa === id)?.tipo} />
                        </span>
                      </td>
                      {RUTAS.map((r) => (
                        <td key={r.id} className="px-2 py-1.5 text-center" onClick={(x) => x.stopPropagation()}>
                          <Checkbox disabled={!ed} checked={v.rutas[r.id].includes(id)} onCheckedChange={(on) => toggleRuta(id, r.id, !!on)} aria-label={`${CATALOGO[id].nombre} en ${r.label}`} />
                        </td>
                      ))}
                      <td className="px-2 py-1.5">
                        {e.especialidad ?? "ESF"}
                        {e.revisores && e.revisores > 1 ? ` ×${e.revisores}` : ""}
                      </td>
                      <td className="text-muted-foreground px-2 py-1.5 font-mono text-xs">{e.cubre === "agente" ? cfgTxt(e.config) : e.cubre}</td>
                      <td className="px-2 py-1.5">
                        <span className="flex flex-wrap gap-1">
                          {e.capas.map((c) => (
                            <Badge key={c.capa} variant="secondary" size="xs">
                              {c.capa}
                              {c.modo !== "obligatoria" ? ` · ${c.modo}` : ""}
                            </Badge>
                          ))}
                        </span>
                      </td>
                      <td className="text-muted-foreground px-2 py-1.5 text-xs tabular-nums">{[e.inactividad, e.duracion].filter(Boolean).join(" / ")}</td>
                    </tr>
                    {abierta === id ? (
                      <tr className="border-b">
                        <td colSpan={7} className="bg-muted/20 px-4 py-3">
                          <PanelEtapa key={`${v.n}-${id}`} ctx={ctx} v={v} id={id} />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </FramePanel>
      </Frame>
      {ed && libres.length ? (
        <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
          Del catálogo, sin usar:
          {libres.map((e) => (
            <Badge key={e} variant="outline" size="sm">
              {CATALOGO[e].nombre}
            </Badge>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold tracking-tight">Reglas de avance</h3>
          <span className="text-muted-foreground text-xs">{v.transiciones.length} transiciones · predicados cerrados, sin código</span>
        </div>
        <Frame spacing="xs">
          <FramePanel className="p-0">
            <ul className="divide-y">
              {v.transiciones.map((t) => (
                <li key={t.id} className={cn("flex items-center gap-2 px-3 py-1.5 text-sm", ch.trans.has(t.id) && "bg-success/5")}>
                  <span className="flex-1">
                    Cuando <b className="font-medium">{CATALOGO[t.de].nombre}</b> termina{" "}
                    <Badge variant={t.resultado === "devuelto" ? "warning-light" : "secondary"} size="xs">
                      {t.resultado}
                    </Badge>
                    {condTxt(t) !== "siempre" ? <span className="text-muted-foreground"> y {condTxt(t)}</span> : null} → pasa a <b className="font-medium">{CATALOGO[t.a].nombre}</b>
                    {t.contador ? <span className="text-muted-foreground"> (máx. {t.contador} veces)</span> : null}
                  </span>
                  <MarcaCambio on={ch.trans.has(t.id)} tipo={ch.cambios.find((c) => c.transicion === t.id)?.tipo} />
                  {ed ? (
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      aria-label="Quitar regla"
                      onClick={() => ctx.api.editarBorrador((b) => (b.transiciones = b.transiciones.filter((x) => x.id !== t.id)), `quita ${transicionTexto(t)}`)}
                    >
                      <Trash2Icon />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </FramePanel>
        </Frame>
      </div>
    </div>
  )
}
