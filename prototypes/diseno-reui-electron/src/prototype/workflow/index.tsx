// PROTOTIPO desechable · ticket «Workflow · ¿Cómo se ven el editor, la simulación y el historial de versiones?»
// Tres variantes de la vista Workflows en ?view=workflows&variant=A|B|C, sobre el shell de ESF.
// El estado vive en memoria y se comparte entre variantes: lo que publicas en A se ve en B y C.
// «ver como» cambia entre Carlos (Superadmin y Gestor de los dos Projects) e Íñigo (Gestor solo de Marea).
import { useEffect, useState } from "react"
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, ListChecksIcon } from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { SidebarTrigger } from "@/components/ui/sidebar"

import type { ProtoState } from "../proto-state"
import { PanelHeader } from "../shell"
import { PERSONAS, useWorkflowStore, validar, type PersonaId, type WorkflowApi } from "./model"
import type { Ctx } from "./shared"
import { VariantA } from "./variant-a"
import { VariantB } from "./variant-b"
import { VariantC } from "./variant-c"

const VARIANTS = [
  { id: "A", name: "Pestañas" },
  { id: "B", name: "Lienzo e inspector" },
  { id: "C", name: "Ciclo de la versión" },
] as const

export function WorkflowView({ s, set }: { s: ProtoState; set: (p: Partial<ProtoState>) => void }) {
  const api = useWorkflowStore()
  const [persona, setPersona] = useState<PersonaId>("carlos")
  const acceso = PERSONAS[persona].acceso
  const project = s.project !== "todos" && !acceso.includes(s.project) ? "todos" : s.project
  const ctx: Ctx = { api, persona, project, tema: s.theme }
  const v = VARIANTS.find((x) => x.id === s.variant) ?? VARIANTS[0]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PanelHeader trailing>
        <SidebarTrigger className="-ms-1.5" />
        <h1 className="flex-1 truncate text-sm font-semibold tracking-tight">Workflows</h1>
        <span className="text-muted-foreground text-xs">
          {PERSONAS[persona].nombre} · {PERSONAS[persona].rol}
        </span>
      </PanelHeader>
      {v.id === "B" ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <VariantB key={persona} ctx={ctx} />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-24 sm:p-4 sm:pb-24">{v.id === "A" ? <VariantA key={persona} ctx={ctx} /> : <VariantC key={persona} ctx={ctx} />}</div>
      )}
      <WorkflowSwitcher s={s} set={set} api={api} persona={persona} setPersona={setPersona} />
    </div>
  )
}

function guion(api: WorkflowApi) {
  const s = api.s
  const wi = (id: string) => s.workItems.find((w) => w.id === id)!
  const v2 = s.versiones.find((v) => v.n === 2)
  return [
    { t: "Carlos revisa el Borrador v2 (añade el Consejo de revisión), lo simula con Alcance Broad y lo publica", ok: !!v2 && v2.estado !== "Borrador" },
    { t: "Ventanilla mira el Impacto y adopta la v2", ok: s.projects.VE.adoptada === 2 || s.projects.VE.historial.some((h) => h.includes("adoptó la v2")) },
    { t: "WI-12 sigue fijado en la v1 mientras Clef trabaja; su Build termina con la v1 (va a Revisión independiente, no al Consejo)", ok: wi("WI-12").version === 1 && !wi("WI-12").asignacion },
    { t: "WI-15 sale del triage y queda fijado a la v2", ok: wi("WI-15").version === 2 },
    { t: "WI-13 se migra a la v2: sus Tasks vuelven a «sin autorizar»", ok: wi("WI-13").version === 2 },
    { t: "Marea no adopta. Ver como Íñigo: no aparece nada de Ventanilla", ok: s.projects.MA.adoptada === 1 },
    { t: "Fallo: «Nuevo Borrador» v3 y «Caso de fallo»: la ruta sin salida bloquea Publicar", ok: s.borrador?.n === 3 && validar(s.borrador).some((p) => p.nivel === "error") },
    { t: "Ventanilla revierte a la v1; WI-15 sigue con la v2", ok: s.projects.VE.adoptada === 1 && wi("WI-15").version === 2 },
  ]
}

/** Barra de variantes, encima de la barra del comparador. [ y ] alternan la variante. */
function WorkflowSwitcher({
  s,
  set,
  api,
  persona,
  setPersona,
}: {
  s: ProtoState
  set: (p: Partial<ProtoState>) => void
  api: WorkflowApi
  persona: PersonaId
  setPersona: (p: PersonaId) => void
}) {
  const i = VARIANTS.findIndex((x) => x.id === s.variant)
  const cycle = (d: number) => set({ variant: VARIANTS[(Math.max(i, 0) + d + VARIANTS.length) % VARIANTS.length].id })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t?.closest("input, textarea, select, [contenteditable='true']")) return
      if (e.key === "[") cycle(-1)
      if (e.key === "]") cycle(1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })
  if (s.capture) return null
  const pasos = guion(api)
  return (
    <div
      data-no-drag
      className="fixed bottom-14 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-zinc-950 px-2 py-1.5 text-xs text-zinc-50 shadow-lg ring-1 ring-white/15"
      role="toolbar"
      aria-label="Variantes del Workflow"
    >
      <button className="rounded-full p-1 hover:bg-white/15" onClick={() => cycle(-1)} aria-label="Variante anterior">
        <ChevronLeftIcon className="size-4" />
      </button>
      <span className="min-w-40 text-center font-medium">
        {VARIANTS[Math.max(i, 0)].id} · {VARIANTS[Math.max(i, 0)].name}
      </span>
      <button className="rounded-full p-1 hover:bg-white/15" onClick={() => cycle(1)} aria-label="Variante siguiente">
        <ChevronRightIcon className="size-4" />
      </button>
      <span className="mx-1 h-4 w-px bg-white/20" />
      <select className="rounded-full bg-transparent px-1 py-0.5 hover:bg-white/15" value={persona} onChange={(e) => setPersona(e.target.value as PersonaId)} aria-label="Ver como">
        <option value="carlos" className="text-zinc-950">
          ver como: Carlos (Superadmin)
        </option>
        <option value="inigo" className="text-zinc-950">
          ver como: Íñigo (Gestor de Marea)
        </option>
      </select>
      <span className="mx-1 h-4 w-px bg-white/20" />
      <Popover>
        <PopoverTrigger render={<button className="flex items-center gap-1 rounded-full px-2 py-0.5 hover:bg-white/15" />}>
          <ListChecksIcon className="size-3.5" />
          Guion {pasos.filter((p) => p.ok).length}/{pasos.length}
        </PopoverTrigger>
        <PopoverContent className="w-[28rem]" side="top">
          <ol className="flex flex-col gap-1.5 text-sm">
            {pasos.map((p, k) => (
              <li key={k} className="flex gap-2">
                <span className={p.ok ? "text-success" : "text-muted-foreground"}>{p.ok ? <CheckIcon className="size-4" /> : `${k + 1}.`}</span>
                <span className={p.ok ? "text-muted-foreground" : ""}>{p.t}</span>
              </li>
            ))}
          </ol>
        </PopoverContent>
      </Popover>
      <button className="rounded-full px-2 py-0.5 hover:bg-white/15" onClick={api.romperBorrador} disabled={!api.s.borrador}>
        Caso de fallo
      </button>
      <button className="rounded-full px-2 py-0.5 hover:bg-white/15" onClick={api.reiniciar}>
        Reiniciar
      </button>
    </div>
  )
}
