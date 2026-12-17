// PROTOTIPO · Variante B «Lienzo e inspector» (elegida por el operador, con estilo Glass sutil):
// el grafo del centro es editable sobre un Borrador — trazar y quitar transiciones, añadir y
// quitar etapas del catálogo, mover nodos — y el inspector de la derecha edita la etapa o la
// transición elegida. Abajo, un panel tipo IDE con Problemas, Simulación (que pinta el
// recorrido sobre el grafo), Cambios, Versiones y Projects.
import { useState } from "react"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import { CATALOGO, PERSONAS, PROJECT_NOMBRE, RUTAS, simular, type EtapaId, type RutaId } from "./model"
import {
  AjustesProject,
  Adopcion,
  AsuntosWorkflow,
  BotonPublicar,
  EditorTransicion,
  Grafo,
  Historial,
  ListaCambios,
  ListaEtapas,
  PanelEtapa,
  Problemas,
  Registro,
  Simulador,
  TablaTransiciones,
  WorkItems,
  proyectosVisibles,
  resumenValidacion,
  useSim,
  versionEnFoco,
  type Ctx,
} from "./shared"

export function VariantB({ ctx }: { ctx: Ctx }) {
  const { api } = ctx
  const [n, setN] = useState<number | undefined>(undefined)
  const v = versionEnFoco(api, ctx.persona, n) ?? versionEnFoco(api, ctx.persona)!
  const [ruta, setRuta] = useState<RutaId>("directa")
  const [sel, setSel] = useState<EtapaId>("consejo")
  const [selTrans, setSelTrans] = useState<string | undefined>(undefined)
  const [dock, setDock] = useState("problemas")
  const [abierto, setAbierto] = useState(true)
  const [sim, setSim] = useSim()
  const val = resumenValidacion(v)
  const selEtapa = v.etapas[sel] ? sel : v.rutas[ruta][0]
  const transElegida = selTrans && v.transiciones.some((t) => t.id === selTrans) ? selTrans : undefined
  const lista = [...(api.s.borrador && PERSONAS[ctx.persona].superadmin ? [api.s.borrador] : []), ...[...api.s.versiones].reverse()]
  const p = ctx.project === "todos" ? "VE" : ctx.project
  const recorrido = dock === "simulacion" && abierto ? simular(v, api.s.projects[p].ajustes[0], { ...sim, ruta }).pasos.map((x) => x.etapa) : undefined

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Barra del documento */}
      <div className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <ToggleGroup size="sm" variant="outline" value={[String(v.n)]} onValueChange={(x) => x[0] && setN(Number(x[0]))} aria-label="Versión">
          {lista.map((x) => (
            <ToggleGroupItem key={x.n + x.estado} value={String(x.n)}>
              v{x.n}
              <span className="text-muted-foreground text-xs">{x.estado === "Borrador" ? "borrador" : x.estado === "Retirada" ? "retirada" : ""}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ToggleGroup size="sm" variant="outline" value={[ruta]} onValueChange={(x) => x[0] && setRuta(x[0] as RutaId)} aria-label="Ruta">
          {RUTAS.map((r) => (
            <ToggleGroupItem key={r.id} value={r.id}>
              {r.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {v.estado === "Borrador" ? (
          <button type="button" onClick={() => (setDock("problemas"), setAbierto(true))}>
            <Badge variant={val.errores ? "destructive-light" : val.avisos ? "warning-light" : "success-light"} size="sm">
              {val.errores} {val.errores === 1 ? "error" : "errores"} · {val.avisos} {val.avisos === 1 ? "aviso" : "avisos"}
            </Badge>
          </button>
        ) : (
          <Badge variant="outline" size="sm">
            solo lectura
          </Badge>
        )}
        <div className="ms-auto flex items-center gap-2">
          <BotonPublicar ctx={ctx} v={v} />
          {!api.s.borrador && PERSONAS[ctx.persona].superadmin ? (
            <Button size="sm" variant="outline" onClick={() => (api.nuevoBorrador(), setN(undefined))}>
              Nuevo Borrador
            </Button>
          ) : null}
        </div>
      </div>

      {/* Tres paneles */}
      <div className="grid min-h-0 flex-1 grid-cols-[13rem_1fr_24rem]">
        <aside className="flex min-h-0 flex-col gap-2 overflow-y-auto border-e p-2">
          <div className="text-muted-foreground px-2 text-xs font-medium">Etapas · {RUTAS.find((r) => r.id === ruta)!.label}</div>
          <ListaEtapas ctx={ctx} v={v} ruta={ruta} sel={selEtapa} onSel={(e) => (setSelTrans(undefined), setSel(e))} />
          <div className="text-muted-foreground mt-2 px-2 text-xs">
            {v.transiciones.length} transiciones · {Object.keys(v.etapas).length} etapas del catálogo
          </div>
        </aside>
        <div className="relative min-h-0">
          <Grafo ctx={ctx} v={v} ruta={ruta} sel={selEtapa} onSel={setSel} selTrans={transElegida} onSelTrans={setSelTrans} recorrido={recorrido} vertical editar />
          {recorrido ? (
            <div className="bg-background/90 absolute top-2 left-2 rounded-lg border px-2 py-1 text-xs">
              Recorrido simulado · {sim.alcance} · los números son el orden de paso
            </div>
          ) : null}
        </div>
        <aside className="flex min-h-0 flex-col gap-4 overflow-y-auto border-s p-3">
          {transElegida ? (
            <EditorTransicion ctx={ctx} v={v} id={transElegida} onCerrar={() => setSelTrans(undefined)} />
          ) : (
            <>
              <PanelEtapa key={`${v.n}-${selEtapa}`} ctx={ctx} v={v} id={selEtapa} />
              <div className="flex flex-col gap-1">
                <div className="text-muted-foreground text-xs font-medium">Transiciones de {CATALOGO[selEtapa].nombre}</div>
                <TablaTransiciones ctx={ctx} v={v} filtro={selEtapa} onSel={setSel} />
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Panel inferior */}
      <div className="border-t">
        <Tabs value={dock} onValueChange={(x) => (setDock(x as string), setAbierto(true))}>
          <div className="flex items-center gap-2 px-2 py-1">
            <TabsList>
              <TabsTrigger value="problemas">
                Problemas
                {v.estado === "Borrador" && val.errores + val.avisos ? (
                  <Badge variant={val.errores ? "destructive-light" : "warning-light"} size="xs">
                    {val.errores + val.avisos}
                  </Badge>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="simulacion">Simulación</TabsTrigger>
              <TabsTrigger value="cambios">Cambios</TabsTrigger>
              <TabsTrigger value="versiones">Versiones</TabsTrigger>
              <TabsTrigger value="projects">
                Projects
                {api.s.asuntos.filter((a) => proyectosVisibles(ctx).includes(a.project)).length ? (
                  <Badge variant="warning-light" size="xs">
                    {api.s.asuntos.filter((a) => proyectosVisibles(ctx).includes(a.project)).length}
                  </Badge>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="registro">Registro</TabsTrigger>
            </TabsList>
            <Button size="icon-xs" variant="ghost" className="ms-auto" aria-label={abierto ? "Plegar" : "Desplegar"} onClick={() => setAbierto(!abierto)}>
              {abierto ? <ChevronDownIcon /> : <ChevronUpIcon />}
            </Button>
          </div>
          {abierto ? (
            <div className="h-56 overflow-y-auto px-3 pb-16">
              <TabsContent value="problemas">{v.estado === "Borrador" ? <Problemas v={v} onPick={(e) => e && setSel(e)} /> : <p className="text-muted-foreground text-sm">Versión publicada: se validó al publicarla.</p>}</TabsContent>
              <TabsContent value="simulacion">
                <Simulador ctx={ctx} v={v} sim={{ ...sim, ruta }} setSim={(x) => (setSim(x), setRuta(x.ruta))} horizontal />
              </TabsContent>
              <TabsContent value="cambios">
                <ListaCambios api={api} v={v} base={v.estado === "Borrador" ? undefined : api.s.versiones.find((x) => x.n === v.n - 1)} />
              </TabsContent>
              <TabsContent value="versiones">
                <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                  <Historial ctx={ctx} sel={v.n} onSel={setN} />
                </div>
              </TabsContent>
              <TabsContent value="projects" className="flex flex-col gap-4">
                <AsuntosWorkflow ctx={ctx} />
                {proyectosVisibles(ctx).map((pp) => (
                  <div key={pp} className="grid gap-4 border-t pt-3 xl:grid-cols-[1fr_1fr]">
                    <div className="flex flex-col gap-2">
                      <Adopcion ctx={ctx} p={pp} />
                      <WorkItems ctx={ctx} p={pp} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="text-muted-foreground text-xs font-medium">Ajustes de {PROJECT_NOMBRE[pp]}</div>
                      <AjustesProject ctx={ctx} p={pp} />
                    </div>
                  </div>
                ))}
              </TabsContent>
              <TabsContent value="registro">
                <Registro api={api} max={30} />
              </TabsContent>
            </div>
          ) : null}
        </Tabs>
      </div>
    </div>
  )
}
