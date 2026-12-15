// PROTOTIPO desechable · ticket «¿Cómo se planifica y supervisa la cartera de clientes y proyectos?»
// Tres variantes de la vista Cartera, en ?view=cartera&variant=A|B|C, sobre el shell de ESF.
// El filtro de Project es el común del shell (decisión de «Kanban, canal y cola»).
// ?persona=lucia mira como Lectora de solo Ventanilla: Marea no aparece ni en nombres ni en recuentos.
import { useEffect } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { SidebarTrigger } from "@/components/ui/sidebar"

import type { ProtoState } from "../proto-state"
import { PanelHeader } from "../shell"
import { PERSONAS } from "./data"
import { VariantA } from "./variant-a"
import { VariantB } from "./variant-b"
import { VariantC } from "./variant-c"

const VARIANTS = [
  { id: "A", name: "Cartera → Project" },
  { id: "B", name: "Línea de tiempo primero" },
  { id: "C", name: "Mesa del periodo" },
] as const

export function CarteraView({ s, set }: { s: ProtoState; set: (p: Partial<ProtoState>) => void }) {
  // Lucía solo tiene acceso a Ventanilla: si el filtro apunta a otro Project, se reinicia.
  const acceso = PERSONAS[s.persona].acceso
  const project = s.project !== "todos" && !acceso.includes(s.project) ? "todos" : s.project
  const f = { persona: s.persona, project, alcance: s.alcance }
  const setF = (p: Partial<typeof f>) => set(p)
  const v = VARIANTS.find((x) => x.id === s.variant) ?? VARIANTS[0]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PanelHeader trailing>
        <SidebarTrigger className="-ms-1.5" />
        <h1 className="flex-1 truncate text-sm font-semibold tracking-tight">Cartera</h1>
        <span className="text-muted-foreground text-xs">
          {PERSONAS[s.persona].name} · {PERSONAS[s.persona].rol}
        </span>
      </PanelHeader>
      <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-20 sm:p-4 sm:pb-20">
        {v.id === "A" ? <VariantA f={f} setF={setF} /> : v.id === "B" ? <VariantB f={f} setF={setF} /> : <VariantC f={f} setF={setF} />}
      </div>
    </div>
  )
}

/** Barra de variantes, encima de la barra del comparador. [ y ] alternan la variante. */
export function CarteraSwitcher({ s, set }: { s: ProtoState; set: (p: Partial<ProtoState>) => void }) {
  const i = VARIANTS.findIndex((x) => x.id === s.variant)
  const cycle = (d: number) => set({ variant: VARIANTS[(i + d + VARIANTS.length) % VARIANTS.length].id })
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
  if (s.capture || s.view !== "cartera") return null
  return (
    <div
      data-no-drag
      className="fixed bottom-14 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-zinc-950 px-2 py-1.5 text-xs text-zinc-50 shadow-lg ring-1 ring-white/15"
      role="toolbar"
      aria-label="Variantes de la cartera"
    >
      <button className="rounded-full p-1 hover:bg-white/15" onClick={() => cycle(-1)} aria-label="Variante anterior">
        <ChevronLeftIcon className="size-4" />
      </button>
      <span className="min-w-48 text-center font-medium">
        {VARIANTS[Math.max(i, 0)].id} · {VARIANTS[Math.max(i, 0)].name}
      </span>
      <button className="rounded-full p-1 hover:bg-white/15" onClick={() => cycle(1)} aria-label="Variante siguiente">
        <ChevronRightIcon className="size-4" />
      </button>
      <span className="mx-1 h-4 w-px bg-white/20" />
      <select
        className="rounded-full bg-transparent px-1 py-0.5 hover:bg-white/15"
        value={s.persona}
        onChange={(e) => set({ persona: e.target.value as ProtoState["persona"] })}
        aria-label="Ver como"
      >
        <option value="carlos" className="text-zinc-950">
          ver como: Carlos (Superadmin)
        </option>
        <option value="lucia" className="text-zinc-950">
          ver como: Lucía (Lectora, solo Ventanilla)
        </option>
      </select>
    </div>
  )
}
