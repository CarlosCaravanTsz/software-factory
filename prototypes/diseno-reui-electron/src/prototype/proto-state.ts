// PROTOTIPO · estado de la comparativa en la URL (?view=&dir=&theme=&state=&project=)
import { useCallback, useEffect, useState } from "react"

export type Dir = "solido" | "glass"
export type ThemeName = "light" | "dark"
export type DemoState = "normal" | "cargando" | "vacio" | "error" | "desconectado" | "largo"
export type ViewId =
  | "board"
  | "bandeja"
  | "cola"
  | "kanban"
  | "agentes"
  | "ejecuciones"
  | "evidencia"
  | "refinamiento"
  | "cartera"
  | "calendario"
  | "gantt"
  | "conocimiento"
  | "recursos"
  | "workflows"
  | "configuracion"

export type ProjectFilter = "todos" | "VE" | "MA"

export type ProtoState = {
  view: ViewId
  dir: Dir
  theme: ThemeName
  state: DemoState
  project: ProjectFilter
  opaque: boolean
  capture: boolean
  // Cartera (ticket de planificación de la cartera)
  variant: "A" | "B" | "C"
  persona: "carlos" | "lucia"
  alcance: "abierto" | "periodo-actual" | "mes-calendario"
}

const DEFAULTS: ProtoState = {
  view: "board",
  dir: "solido",
  theme: "light",
  state: "normal",
  project: "todos",
  opaque: false,
  capture: false,
  variant: "A",
  persona: "carlos",
  alcance: "abierto",
}

function read(): ProtoState {
  const p = new URLSearchParams(window.location.search)
  return {
    view: (p.get("view") as ViewId) || DEFAULTS.view,
    dir: (p.get("dir") as Dir) || DEFAULTS.dir,
    theme: (p.get("theme") as ThemeName) || DEFAULTS.theme,
    state: (p.get("state") as DemoState) || DEFAULTS.state,
    project: (p.get("project") as ProjectFilter) || DEFAULTS.project,
    opaque: p.get("opaque") === "1",
    capture: p.get("capture") === "1",
    variant: (p.get("variant") as ProtoState["variant"]) || DEFAULTS.variant,
    persona: (p.get("persona") as ProtoState["persona"]) || DEFAULTS.persona,
    alcance: (p.get("alcance") as ProtoState["alcance"]) || DEFAULTS.alcance,
  }
}

export function useProtoState() {
  const [state, setState] = useState<ProtoState>(read)

  useEffect(() => {
    const onPop = () => setState(read())
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  const update = useCallback((patch: Partial<ProtoState>) => {
    setState((current) => {
      const next = { ...current, ...patch }
      const p = new URLSearchParams()
      p.set("view", next.view)
      p.set("dir", next.dir)
      p.set("theme", next.theme)
      if (next.state !== "normal") p.set("state", next.state)
      if (next.project !== "todos") p.set("project", next.project)
      if (next.opaque) p.set("opaque", "1")
      if (next.capture) p.set("capture", "1")
      if (next.view === "cartera" || next.view === "workflows") p.set("variant", next.variant)
      if (next.view === "cartera") {
        if (next.persona !== "carlos") p.set("persona", next.persona)
        if (next.alcance !== "abierto") p.set("alcance", next.alcance)
      }
      window.history.replaceState(null, "", `?${p.toString()}`)
      return next
    })
  }, [])

  return [state, update] as const
}

declare global {
  interface Window {
    esf?: { platform: string; setTheme: (theme: ThemeName) => void }
  }
}

export const platform = typeof window !== "undefined" ? (window.esf?.platform ?? "web") : "web"
