// PROTOTIPO · barra flotante del comparador (no forma parte del diseño evaluado).
// ← / → alternan la dirección (sólido ↔ glass). T alterna el tema. Oculta en capturas.
import { useEffect } from "react"
import { ChevronLeftIcon, ChevronRightIcon, MoonIcon, SunIcon } from "lucide-react"

import type { DemoState, Dir, ProtoState, ViewId } from "./proto-state"

const DIRS: Dir[] = ["solido", "glass"]
const DIR_LABEL: Record<Dir, string> = { solido: "A · Sólido tonal", glass: "B · Glass sutil" }
const STATES: DemoState[] = ["normal", "cargando", "vacio", "error", "desconectado", "largo"]
const VIEWS: ViewId[] = ["board", "kanban", "cola", "bandeja", "agentes", "ejecuciones", "evidencia", "refinamiento", "cartera", "calendario", "gantt", "conocimiento", "recursos", "workflows", "configuracion"]

function editable(t: EventTarget | null) {
  return t instanceof HTMLElement && (t.isContentEditable || !!t.closest("input, textarea, select, [contenteditable='true']"))
}

export function ProtoBar({ s, set }: { s: ProtoState; set: (p: Partial<ProtoState>) => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editable(e.target) || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const i = DIRS.indexOf(s.dir)
        set({ dir: DIRS[(i + (e.key === "ArrowRight" ? 1 : DIRS.length - 1)) % DIRS.length] })
      } else if (e.key.toLowerCase() === "t") {
        set({ theme: s.theme === "dark" ? "light" : "dark" })
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [s, set])

  if (s.capture) return null
  const cycle = (d: 1 | -1) => set({ dir: DIRS[(DIRS.indexOf(s.dir) + d + DIRS.length) % DIRS.length] })

  return (
    <div
      data-no-drag
      className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-zinc-950 px-2 py-1.5 text-xs text-zinc-50 shadow-lg ring-1 ring-white/15"
      role="toolbar"
      aria-label="Comparador del prototipo"
    >
      <button className="rounded-full p-1 hover:bg-white/15" onClick={() => cycle(-1)} aria-label="Dirección anterior">
        <ChevronLeftIcon className="size-4" />
      </button>
      <span className="min-w-28 text-center font-medium">{DIR_LABEL[s.dir]}</span>
      <button className="rounded-full p-1 hover:bg-white/15" onClick={() => cycle(1)} aria-label="Dirección siguiente">
        <ChevronRightIcon className="size-4" />
      </button>
      <span className="mx-1 h-4 w-px bg-white/20" />
      <button className="rounded-full p-1 hover:bg-white/15" onClick={() => set({ theme: s.theme === "dark" ? "light" : "dark" })} aria-label="Cambiar tema">
        {s.theme === "dark" ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
      </button>
      <select
        className="rounded-full bg-transparent px-1 py-0.5 hover:bg-white/15"
        value={s.view}
        onChange={(e) => set({ view: e.target.value as ViewId })}
        aria-label="Vista"
      >
        {VIEWS.map((v) => (
          <option key={v} value={v} className="text-zinc-950">
            {v}
          </option>
        ))}
      </select>
      <select
        className="rounded-full bg-transparent px-1 py-0.5 hover:bg-white/15"
        value={s.state}
        onChange={(e) => set({ state: e.target.value as DemoState })}
        aria-label="Estado"
      >
        {STATES.map((v) => (
          <option key={v} value={v} className="text-zinc-950">
            estado: {v}
          </option>
        ))}
      </select>
      {s.dir === "glass" ? (
        <label className="flex items-center gap-1 rounded-full px-1.5 py-0.5 hover:bg-white/15">
          <input type="checkbox" checked={s.opaque} onChange={(e) => set({ opaque: e.target.checked })} />
          opaco
        </label>
      ) : null}
    </div>
  )
}
