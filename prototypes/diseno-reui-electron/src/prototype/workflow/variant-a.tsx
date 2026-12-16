// PROTOTIPO · Variante A «Pestañas»: una página de configuración clásica. La versión se elige
// arriba, la validación queda siempre a la vista y cada parte del editor es una pestaña.
import { useState } from "react"

import { Badge } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import { PERSONAS, PROJECT_NOMBRE, RUTAS, type EtapaId, type RutaId } from "./model"
import {
  AjustesProject,
  Adopcion,
  AsuntosWorkflow,
  BotonPublicar,
  EstadoBadge,
  Grafo,
  Historial,
  ListaCambios,
  ListaEtapas,
  PanelEtapa,
  Problemas,
  Simulador,
  TablaTransiciones,
  WorkItems,
  proyectosVisibles,
  resumenValidacion,
  useSim,
  versionEnFoco,
  type Ctx,
} from "./shared"

function RutaToggle({ ruta, setRuta }: { ruta: RutaId; setRuta: (r: RutaId) => void }) {
  return (
    <ToggleGroup size="sm" variant="outline" value={[ruta]} onValueChange={(x) => x[0] && setRuta(x[0] as RutaId)}>
      {RUTAS.map((r) => (
        <ToggleGroupItem key={r.id} value={r.id}>
          {r.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function VariantA({ ctx }: { ctx: Ctx }) {
  const { api } = ctx
  const [n, setN] = useState<number | undefined>(undefined)
  const v = versionEnFoco(api, ctx.persona, n) ?? versionEnFoco(api, ctx.persona)!
  const [ruta, setRuta] = useState<RutaId>("directa")
  const [sel, setSel] = useState<EtapaId>("consejo")
  const [tab, setTab] = useState("etapas")
  const [sim, setSim] = useSim()
  const val = resumenValidacion(v)
  const lista = [...(api.s.borrador && PERSONAS[ctx.persona].superadmin ? [api.s.borrador] : []), ...[...api.s.versiones].reverse()]
  const selEtapa = v.etapas[sel] ? sel : v.rutas[ruta][0]

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold tracking-tight">Workflow de la fábrica</h2>
        <Select value={String(v.n)} onValueChange={(x) => setN(Number(x))}>
          <SelectTrigger size="sm" className="w-44" aria-label="Versión">
            <SelectValue>
              v{v.n} · {v.estado}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {lista.map((x) => (
              <SelectItem key={x.n + x.estado} value={String(x.n)}>
                v{x.n} · {x.estado}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <EstadoBadge v={v} />
        {v.estado === "Borrador" ? (
          <Badge variant={val.errores ? "destructive-light" : "success-light"} size="sm">
            {val.errores} {val.errores === 1 ? "error" : "errores"} · {val.avisos} {val.avisos === 1 ? "aviso" : "avisos"}
          </Badge>
        ) : null}
        <div className="ms-auto flex items-center gap-2">
          <BotonPublicar ctx={ctx} v={v} />
          {!api.s.borrador && PERSONAS[ctx.persona].superadmin ? (
            <Button size="sm" variant="outline" onClick={() => (api.nuevoBorrador(), setN(undefined))}>
              Nuevo Borrador
            </Button>
          ) : null}
        </div>
      </div>
      {v.estado === "Borrador" ? <Problemas v={v} compact onPick={(e) => e && (setSel(e), setTab("etapas"))} /> : null}

      <Tabs value={tab} onValueChange={(x) => setTab(x as string)}>
        <TabsList>
          <TabsTrigger value="etapas">Etapas</TabsTrigger>
          <TabsTrigger value="transiciones">Transiciones</TabsTrigger>
          <TabsTrigger value="grafo">Grafo</TabsTrigger>
          <TabsTrigger value="cambios">Cambios</TabsTrigger>
          <TabsTrigger value="simulacion">Simulación</TabsTrigger>
          <TabsTrigger value="versiones">Versiones</TabsTrigger>
          <TabsTrigger value="projects">Projects</TabsTrigger>
        </TabsList>

        <TabsContent value="etapas" className="flex flex-col gap-3 pt-3">
          <RutaToggle ruta={ruta} setRuta={setRuta} />
          <div className="grid gap-3 md:grid-cols-[18rem_1fr]">
            <Frame spacing="sm">
              <FrameHeader>
                <FrameTitle>Etapas · Ruta {RUTAS.find((r) => r.id === ruta)!.label}</FrameTitle>
              </FrameHeader>
              <FramePanel className="p-1">
                <ListaEtapas ctx={ctx} v={v} ruta={ruta} sel={selEtapa} onSel={setSel} />
              </FramePanel>
            </Frame>
            <Frame spacing="sm">
              <FramePanel>
                <PanelEtapa key={`${v.n}-${selEtapa}`} ctx={ctx} v={v} id={selEtapa} />
              </FramePanel>
              <FramePanel>
                <div className="text-muted-foreground mb-2 text-xs font-medium">Transiciones de esta etapa</div>
                <TablaTransiciones ctx={ctx} v={v} filtro={selEtapa} onSel={setSel} />
              </FramePanel>
            </Frame>
          </div>
        </TabsContent>

        <TabsContent value="transiciones" className="pt-3">
          <Frame spacing="sm">
            <FramePanel>
              <TablaTransiciones ctx={ctx} v={v} onSel={(e) => (setSel(e), setTab("etapas"))} />
            </FramePanel>
          </Frame>
        </TabsContent>

        <TabsContent value="grafo" className="flex flex-col gap-3 pt-3">
          <div className="flex items-center gap-2">
            <RutaToggle ruta={ruta} setRuta={setRuta} />
            <span className="text-muted-foreground text-xs">Generado a partir de las etapas y las transiciones. No se edita aquí.</span>
          </div>
          <Frame spacing="xs">
            <FramePanel className="h-[28rem] overflow-hidden p-0">
              <Grafo ctx={ctx} v={v} ruta={ruta} sel={selEtapa} onSel={(e) => (setSel(e), setTab("etapas"))} />
            </FramePanel>
          </Frame>
        </TabsContent>

        <TabsContent value="cambios" className="pt-3">
          <Frame spacing="sm">
            <FramePanel>
              <ListaCambios api={api} v={v} base={v.estado === "Borrador" ? undefined : api.s.versiones.find((x) => x.n === v.n - 1)} />
            </FramePanel>
          </Frame>
        </TabsContent>

        <TabsContent value="simulacion" className="pt-3">
          <Frame spacing="sm">
            <FramePanel>
              <Simulador ctx={ctx} v={v} sim={sim} setSim={setSim} horizontal />
            </FramePanel>
          </Frame>
        </TabsContent>

        <TabsContent value="versiones" className="pt-3">
          <Historial ctx={ctx} sel={v.n} onSel={(x) => (setN(x), setTab("cambios"))} />
        </TabsContent>

        <TabsContent value="projects" className="flex flex-col gap-3 pt-3">
          <Frame spacing="sm">
            <FrameHeader>
              <FrameTitle>Asuntos en la Cola de atención</FrameTitle>
            </FrameHeader>
            <FramePanel>
              <AsuntosWorkflow ctx={ctx} />
            </FramePanel>
          </Frame>
          {proyectosVisibles(ctx).map((p) => (
            <Frame key={p} spacing="sm">
              <FrameHeader>
                <FrameTitle>{PROJECT_NOMBRE[p]}</FrameTitle>
              </FrameHeader>
              <FramePanel>
                <Adopcion ctx={ctx} p={p} />
              </FramePanel>
              <FramePanel>
                <div className="text-muted-foreground mb-2 text-xs font-medium">Work Items</div>
                <WorkItems ctx={ctx} p={p} />
              </FramePanel>
              <FramePanel>
                <div className="text-muted-foreground mb-2 text-xs font-medium">Ajustes del Project</div>
                <AjustesProject ctx={ctx} p={p} />
              </FramePanel>
            </Frame>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
