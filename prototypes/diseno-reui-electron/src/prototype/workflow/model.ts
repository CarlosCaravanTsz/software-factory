// PROTOTIPO desechable · ticket «Workflow · ¿Cómo se ven el editor, la simulación y el historial de versiones?»
// Modelo en memoria común a las tres variantes: versiones del Workflow, Borrador, validación,
// Recorrido simulado, Ajustes del Project, Adopción, Impacto y «Migrar a vN».
// Las variantes solo cambian la estructura de la pantalla; las reglas son las de la decisión
// «¿Cómo se configura y versiona el pipeline sin alterar el trabajo en curso?».
import { useCallback, useState } from "react"

export type ProjectId = "VE" | "MA"
export type RutaId = "directa" | "producto" | "tecnica"
export type Alcance = "Focused" | "Local" | "Medium" | "Broad" | "Global" | "Specialized/deep"
export type EtapaId =
  | "triage"
  | "refinamiento"
  | "planificacion"
  | "build"
  | "revision"
  | "consejo"
  | "verificacion"
  | "aceptacion"
  | "integracion"
  | "cierre"
  | "cancelacion"

export const RUTAS: { id: RutaId; label: string }[] = [
  { id: "directa", label: "Directa" },
  { id: "producto", label: "Definición de producto" },
  { id: "tecnica", label: "Exploración técnica" },
]
export const ALCANCES: Alcance[] = ["Focused", "Local", "Medium", "Broad", "Global", "Specialized/deep"]

// Catálogo cerrado de etapas: el Workflow elige cuáles usa, no inventa nuevas.
export const CATALOGO: Record<EtapaId, { nombre: string; nivel: "Work Item" | "Task" | "Final" }> = {
  triage: { nombre: "Triage", nivel: "Work Item" },
  refinamiento: { nombre: "Refinamiento", nivel: "Work Item" },
  planificacion: { nombre: "Planificación", nivel: "Work Item" },
  build: { nombre: "Build", nivel: "Task" },
  revision: { nombre: "Revisión independiente", nivel: "Task" },
  consejo: { nombre: "Consejo de revisión", nivel: "Task" },
  verificacion: { nombre: "Verificación", nivel: "Task" },
  aceptacion: { nombre: "Aceptación", nivel: "Task" },
  integracion: { nombre: "Integración", nivel: "Work Item" },
  cierre: { nombre: "Cierre", nivel: "Final" },
  cancelacion: { nombre: "Cancelación", nivel: "Final" },
}

export type Especialidad = "Orchestrator" | "Product Owner" | "Architect" | "Builder" | "Reviewer" | "Verifier" | "Gestor"
export type ConfigRun = { harness: "Claude Code" | "Codex"; modelo: string; esfuerzo: "medio" | "alto" }
export type Donde = "hook" | "run" | "ci"
export type CapaUso = { capa: string; modo: "obligatoria" | "condicional" | "optativa"; cuando?: string }

export const CAPAS: Record<string, { nombre: string; donde: Donde[] }> = {
  "tests": { nombre: "Pruebas del repositorio", donde: ["ci"] },
  "dependency-cruiser": { nombre: "Reglas de dependencias (dependency-cruiser)", donde: ["hook", "ci"] },
  "tla": { nombre: "Verificación formal (TLA+)", donde: ["run"] },
  "axe": { nombre: "Accesibilidad (axe)", donde: ["ci"] },
  "secret-scan": { nombre: "Búsqueda de secretos", donde: ["hook"] },
}

export type Etapa = {
  id: EtapaId
  especialidad?: Especialidad
  cubre: "agente" | "persona" | "ESF"
  config?: ConfigRun
  revisores?: number
  capas: CapaUso[]
  inactividad?: string
  duracion?: string
}

export type Cond = { alcance?: Alcance[]; rutas?: string }
export type Transicion = {
  id: string
  de: EtapaId
  a: EtapaId
  resultado: "aprobado" | "devuelto" | "siempre"
  cond?: Cond
  contador?: number
}

export type Version = {
  n: number
  estado: "Borrador" | "Activa" | "Retirada"
  autor: string
  motivo: string
  fecha: string
  retiradaPorDefecto?: boolean
  rutas: Record<RutaId, EtapaId[]>
  etapas: Partial<Record<EtapaId, Etapa>>
  transiciones: Transicion[]
  ajustables: string[]
  maxCorrecciones: number
}

// ── v1 publicada ──
const CLAUDE_OPUS: ConfigRun = { harness: "Claude Code", modelo: "claude-opus-5-5", esfuerzo: "alto" }
const CLAUDE_SONNET: ConfigRun = { harness: "Claude Code", modelo: "claude-sonnet-5-5", esfuerzo: "medio" }
const CODEX: ConfigRun = { harness: "Codex", modelo: "gpt-5.5", esfuerzo: "alto" }

export const V1: Version = {
  n: 1,
  estado: "Activa",
  autor: "Carlos",
  motivo: "Workflow del piloto: una Revisión independiente y la Verificación sobre el SHA.",
  fecha: "2 dic 2026",
  rutas: {
    directa: ["triage", "planificacion", "build", "revision", "verificacion", "aceptacion", "integracion", "cierre"],
    producto: ["triage", "refinamiento", "planificacion", "build", "revision", "verificacion", "aceptacion", "integracion", "cierre"],
    tecnica: ["triage", "refinamiento", "planificacion", "build", "revision", "verificacion", "aceptacion", "integracion", "cierre"],
  },
  etapas: {
    triage: { id: "triage", especialidad: "Gestor", cubre: "persona", capas: [] },
    refinamiento: { id: "refinamiento", especialidad: "Product Owner", cubre: "agente", config: CLAUDE_OPUS, capas: [], inactividad: "2 h" },
    planificacion: { id: "planificacion", especialidad: "Orchestrator", cubre: "agente", config: CLAUDE_SONNET, capas: [], inactividad: "1 h" },
    build: {
      id: "build",
      especialidad: "Builder",
      cubre: "agente",
      config: CLAUDE_OPUS,
      capas: [
        { capa: "secret-scan", modo: "obligatoria" },
        { capa: "dependency-cruiser", modo: "obligatoria" },
      ],
      inactividad: "30 min",
      duracion: "4 h",
    },
    revision: { id: "revision", especialidad: "Reviewer", cubre: "agente", config: CODEX, revisores: 1, capas: [], inactividad: "30 min", duracion: "2 h" },
    verificacion: {
      id: "verificacion",
      especialidad: "Verifier",
      cubre: "agente",
      config: CLAUDE_SONNET,
      capas: [
        { capa: "tests", modo: "obligatoria" },
        { capa: "dependency-cruiser", modo: "obligatoria" },
        { capa: "axe", modo: "optativa" },
      ],
      inactividad: "30 min",
      duracion: "1 h",
    },
    aceptacion: { id: "aceptacion", especialidad: "Gestor", cubre: "persona", capas: [] },
    integracion: { id: "integracion", especialidad: "Gestor", cubre: "persona", capas: [] },
    cierre: { id: "cierre", cubre: "ESF", capas: [] },
    cancelacion: { id: "cancelacion", cubre: "ESF", capas: [] },
  },
  transiciones: [
    { id: "t1", de: "triage", a: "planificacion", resultado: "aprobado", cond: { rutas: "Directa" } },
    { id: "t2", de: "triage", a: "refinamiento", resultado: "aprobado", cond: { rutas: "Definición de producto o Exploración técnica" } },
    { id: "t3", de: "triage", a: "cancelacion", resultado: "devuelto" },
    { id: "t4", de: "refinamiento", a: "planificacion", resultado: "aprobado" },
    { id: "t5", de: "planificacion", a: "build", resultado: "aprobado" },
    { id: "t6", de: "build", a: "revision", resultado: "aprobado" },
    { id: "t7", de: "revision", a: "verificacion", resultado: "aprobado" },
    { id: "t8", de: "revision", a: "build", resultado: "devuelto", contador: 2 },
    { id: "t9", de: "verificacion", a: "aceptacion", resultado: "aprobado" },
    { id: "t10", de: "verificacion", a: "build", resultado: "devuelto", contador: 2 },
    { id: "t11", de: "aceptacion", a: "integracion", resultado: "aprobado" },
    { id: "t12", de: "aceptacion", a: "build", resultado: "devuelto", contador: 2 },
    { id: "t13", de: "integracion", a: "cierre", resultado: "aprobado" },
  ],
  ajustables: ["Comprobaciones optativas", "Modelo y esfuerzo del Builder", "Tiempos de inactividad y duración", "Máximo de correcciones automáticas"],
  maxCorrecciones: 2,
}

const clone = <T,>(x: T): T => structuredClone(x)

// ── Borrador de la v2: añade el Consejo de revisión para Alcance amplio ──
export function borradorV2(): Version {
  const v = clone(V1)
  v.n = 2
  v.estado = "Borrador"
  v.motivo = "Añadir el Consejo de revisión para los cambios de Alcance Broad, Global o Specialized/deep."
  v.fecha = "15 dic 2026"
  for (const r of ["directa", "producto", "tecnica"] as RutaId[]) {
    const i = v.rutas[r].indexOf("revision")
    v.rutas[r].splice(i + 1, 0, "consejo")
  }
  v.etapas.consejo = {
    id: "consejo",
    especialidad: "Reviewer",
    cubre: "agente",
    config: CODEX,
    revisores: 3,
    capas: [{ capa: "tla", modo: "condicional", cuando: "rutas src/reservas/**" }],
    inactividad: "30 min",
    duracion: "3 h",
  }
  const t6 = v.transiciones.find((t) => t.id === "t6")!
  t6.cond = { alcance: ["Focused", "Local", "Medium"] }
  v.transiciones.splice(
    v.transiciones.indexOf(t6) + 1,
    0,
    { id: "t20", de: "build", a: "consejo", resultado: "aprobado", cond: { alcance: ["Broad", "Global", "Specialized/deep"] } },
    { id: "t21", de: "consejo", a: "verificacion", resultado: "aprobado" },
    { id: "t22", de: "consejo", a: "build", resultado: "devuelto", contador: 2 },
  )
  return v
}

// ── Edición desde el grafo ──
// Plantilla de una etapa del catálogo cuando el Superadmin la añade a una Ruta: la última
// configuración conocida de esa etapa, o una vacía que la validación señalará.
export function plantillaEtapa(id: EtapaId): Etapa {
  const conocida = V1.etapas[id] ?? borradorV2().etapas[id]
  return conocida ? clone(conocida) : { id, cubre: "agente", capas: [] }
}

export function nuevaTransicionId(v: Version) {
  return `t${Math.max(0, ...v.transiciones.map((t) => Number(t.id.slice(1)) || 0)) + 1}`
}

// Añadir una etapa a la Ruta la coloca en su sitio del catálogo; las transiciones las traza el Superadmin.
export function añadirEtapa(v: Version, ruta: RutaId, id: EtapaId) {
  const orden = v.rutas[ruta]
  if (orden.includes(id)) return
  const cat = Object.keys(CATALOGO) as EtapaId[]
  const i = orden.findIndex((e) => cat.indexOf(e) > cat.indexOf(id))
  orden.splice(i < 0 ? orden.length : i, 0, id)
  if (!v.etapas[id]) v.etapas[id] = plantillaEtapa(id)
}

// Quitar una etapa de la Ruta; si ninguna otra Ruta la usa, se borran su configuración y sus transiciones.
export function quitarEtapa(v: Version, ruta: RutaId, id: EtapaId) {
  v.rutas[ruta] = v.rutas[ruta].filter((e) => e !== id)
  if (Object.values(v.rutas).some((o) => o.includes(id))) return
  delete v.etapas[id]
  v.transiciones = v.transiciones.filter((t) => t.de !== id && t.a !== id)
}

// Conectar dos etapas en el grafo: hacia atrás en la Ruta es una devolución con contador.
export function conectar(v: Version, ruta: RutaId, de: EtapaId, a: EtapaId): Transicion | undefined {
  const orden = v.rutas[ruta]
  const atras = a !== "cancelacion" && orden.indexOf(a) >= 0 && orden.indexOf(a) < orden.indexOf(de)
  const resultado: Transicion["resultado"] = a === "cancelacion" ? "siempre" : atras ? "devuelto" : "aprobado"
  if (v.transiciones.some((t) => t.de === de && t.a === a && t.resultado === resultado)) return
  const t: Transicion = { id: nuevaTransicionId(v), de, a, resultado, ...(atras ? { contador: 2 } : {}) }
  v.transiciones.push(t)
  return t
}

// ── Validación ──
export type Problema = { nivel: "error" | "aviso"; texto: string; etapa?: EtapaId; transicion?: string }

export function validar(v: Version): Problema[] {
  const out: Problema[] = []
  const usadas = new Set<EtapaId>(Object.values(v.rutas).flat())
  usadas.add("cancelacion")
  const sal = (e: EtapaId) => v.transiciones.filter((t) => t.de === e)
  // Alcanzables desde el triage
  const alc = new Set<EtapaId>(["triage"])
  let changed = true
  while (changed) {
    changed = false
    for (const t of v.transiciones) if (alc.has(t.de) && !alc.has(t.a)) {
        alc.add(t.a)
        changed = true
      }
  }
  for (const e of usadas) {
    if (!alc.has(e) && e !== "cancelacion") out.push({ nivel: "error", etapa: e, texto: `«${CATALOGO[e].nombre}» es inalcanzable: ninguna transición llega a ella.` })
  }
  // Alcanzables dentro de cada Ruta: solo cuentan sus etapas y las transiciones que valen para ella.
  // Con el grafo editable es el error típico: añadir una etapa a una Ruta y no trazarle entrada.
  for (const r of RUTAS) {
    const en = new Set<EtapaId>([...v.rutas[r.id], "cancelacion"])
    const vale = (t: Transicion) => en.has(t.de) && en.has(t.a) && (!t.cond?.rutas || t.cond.rutas.includes(r.label))
    const ra = new Set<EtapaId>(["triage"])
    let mas = true
    while (mas) {
      mas = false
      for (const t of v.transiciones)
        if (vale(t) && ra.has(t.de) && !ra.has(t.a)) {
          ra.add(t.a)
          mas = true
        }
    }
    for (const e of v.rutas[r.id])
      if (alc.has(e) && !ra.has(e)) out.push({ nivel: "error", etapa: e, texto: `«${CATALOGO[e].nombre}» es inalcanzable en la Ruta ${r.label}: ninguna transición de esa Ruta llega a ella.` })
  }
  // Rutas sin salida: etapas no finales que no llegan a Cierre ni a Cancelación
  const llega = new Set<EtapaId>(["cierre", "cancelacion"])
  changed = true
  while (changed) {
    changed = false
    for (const t of v.transiciones) if (llega.has(t.a) && !llega.has(t.de)) {
        llega.add(t.de)
        changed = true
      }
  }
  for (const e of usadas) {
    if (CATALOGO[e].nivel === "Final") continue
    if (!sal(e).length) out.push({ nivel: "error", etapa: e, texto: `Ruta sin salida: «${CATALOGO[e].nombre}» no tiene ninguna transición.` })
    else if (!llega.has(e)) out.push({ nivel: "error", etapa: e, texto: `Ruta sin salida: desde «${CATALOGO[e].nombre}» no se llega a Cierre ni a Cancelación.` })
    else if (!sal(e).some((t) => t.resultado !== "devuelto") ) out.push({ nivel: "error", etapa: e, texto: `Ruta sin salida: «${CATALOGO[e].nombre}» solo tiene salida cuando devuelve.` })
  }
  for (const t of v.transiciones) {
    const ia = Object.values(v.rutas)[0].indexOf(t.a)
    const id = Object.values(v.rutas)[0].indexOf(t.de)
    if (ia >= 0 && id >= 0 && ia < id && !t.contador)
      out.push({ nivel: "error", transicion: t.id, texto: `Ciclo sin contador: ${CATALOGO[t.de].nombre} → ${CATALOGO[t.a].nombre}.` })
    if (!usadas.has(t.a)) out.push({ nivel: "error", transicion: t.id, texto: `La transición ${CATALOGO[t.de].nombre} → ${CATALOGO[t.a].nombre} apunta a una etapa que ninguna Ruta usa.` })
  }
  // Invariantes: revisión y verificación mínimas en cada Ruta
  for (const r of RUTAS) {
    const et = v.rutas[r.id]
    if (!et.includes("revision") && !et.includes("consejo"))
      out.push({ nivel: "error", texto: `La Ruta ${r.label} no tiene Revisión independiente: es una invariante y no se puede quitar.` })
    if (!et.includes("verificacion")) out.push({ nivel: "error", texto: `La Ruta ${r.label} no tiene Verificación sobre el commit actual: es una invariante.` })
  }
  // Aprobación circular
  for (const e of Object.values(v.etapas)) {
    if (e && (e.id === "revision" || e.id === "consejo") && e.especialidad === "Builder")
      out.push({ nivel: "error", etapa: e.id, texto: `Aprobación circular: el Builder revisaría su propio resultado en «${CATALOGO[e.id].nombre}».` })
    for (const c of e?.capas ?? []) if (!CAPAS[c.capa]) out.push({ nivel: "error", etapa: e!.id, texto: `La Capa «${c.capa}» no existe.` })
  }
  // Avisos
  const b = v.etapas.build?.config
  for (const id of ["revision", "consejo"] as EtapaId[]) {
    const r = v.etapas[id]?.config
    if (b && r && usadas.has(id) && b.modelo === r.modelo)
      out.push({ nivel: "aviso", etapa: id, texto: `«${CATALOGO[id].nombre}» usa el mismo modelo que el Builder (${b.modelo}).` })
  }
  for (const e of Object.values(v.etapas)) {
    for (const c of e?.capas ?? []) {
      const d = CAPAS[c.capa]?.donde
      if (c.modo === "obligatoria" && d && d.every((x) => x === "hook"))
        out.push({ nivel: "aviso", etapa: e!.id, texto: `«${CAPAS[c.capa].nombre}» es obligatoria pero solo corre en un hook: no es verificable sobre el SHA.` })
    }
  }
  return out
}

// ── Diff entre versiones ──
export type Cambio = { tipo: "añadida" | "quitada" | "cambiada"; que: string; detalle?: string; etapa?: EtapaId; transicion?: string }

const tTxt = (t: Transicion) =>
  `${CATALOGO[t.de].nombre} → ${CATALOGO[t.a].nombre} · ${t.resultado}${t.cond?.alcance ? ` · Alcance ${t.cond.alcance.join(", ")}` : ""}${t.cond?.rutas ? ` · Ruta ${t.cond.rutas}` : ""}${t.contador ? ` · máx. ${t.contador}` : ""}`
export const transicionTexto = tTxt

export function diff(base: Version, v: Version): Cambio[] {
  const out: Cambio[] = []
  for (const id of Object.keys(CATALOGO) as EtapaId[]) {
    const a = base.etapas[id]
    const b = v.etapas[id]
    if (!a && b) out.push({ tipo: "añadida", que: `Etapa ${CATALOGO[id].nombre}`, etapa: id, detalle: resumenEtapa(b) })
    else if (a && !b) out.push({ tipo: "quitada", que: `Etapa ${CATALOGO[id].nombre}`, etapa: id })
    else if (a && b && JSON.stringify(a) !== JSON.stringify(b))
      out.push({ tipo: "cambiada", que: `Etapa ${CATALOGO[id].nombre}`, etapa: id, detalle: `${resumenEtapa(a)}  →  ${resumenEtapa(b)}` })
  }
  for (const r of RUTAS) {
    if (base.rutas[r.id].join() !== v.rutas[r.id].join())
      out.push({ tipo: "cambiada", que: `Ruta ${r.label}`, detalle: v.rutas[r.id].map((e) => CATALOGO[e].nombre).join(" → ") })
  }
  const bt = new Map(base.transiciones.map((t) => [t.id, t]))
  const vt = new Map(v.transiciones.map((t) => [t.id, t]))
  for (const [id, t] of vt) {
    const o = bt.get(id)
    if (!o) out.push({ tipo: "añadida", que: "Transición", detalle: tTxt(t), transicion: id })
    else if (tTxt(o) !== tTxt(t)) out.push({ tipo: "cambiada", que: "Transición", detalle: `${tTxt(o)}  →  ${tTxt(t)}`, transicion: id })
  }
  for (const [id, t] of bt) if (!vt.has(id)) out.push({ tipo: "quitada", que: "Transición", detalle: tTxt(t), transicion: id })
  return out
}

export function resumenEtapa(e: Etapa) {
  const parts = [e.especialidad ?? "ESF", e.cubre]
  if (e.config) parts.push(`${e.config.harness} · ${e.config.modelo} · ${e.config.esfuerzo}`)
  if (e.revisores && e.revisores > 1) parts.push(`${e.revisores} revisores`)
  if (e.capas.length) parts.push(e.capas.map((c) => `${c.capa} (${c.modo})`).join(", "))
  return parts.join(" · ")
}

// ── Recorrido simulado ──
export type SimInput = { ruta: RutaId; alcance: Alcance; resultados: Partial<Record<EtapaId, "aprobado" | "devuelto">> }
export type SimPaso = { etapa: EtapaId; intento: number; resultado: "aprobado" | "devuelto" | "fin"; via?: Transicion; nota?: string }

export function simular(v: Version, ajustes: Ajustes | undefined, input: SimInput): { pasos: SimPaso[]; fin: string } {
  const pasos: SimPaso[] = []
  const max = Math.min(ajustes?.maxCorrecciones ?? v.maxCorrecciones, v.maxCorrecciones)
  const devueltas: Partial<Record<EtapaId, number>> = {}
  const intentos: Partial<Record<EtapaId, number>> = {}
  let cur: EtapaId = "triage"
  for (let guard = 0; guard < 40; guard++) {
    intentos[cur] = (intentos[cur] ?? 0) + 1
    if (CATALOGO[cur].nivel === "Final") {
      pasos.push({ etapa: cur, intento: 1, resultado: "fin" })
      return { pasos, fin: cur === "cierre" ? "Cerrado" : "Cancelado" }
    }
    // «devuelto» solo la primera vez: la corrección vuelve aprobada
    let res: "aprobado" | "devuelto" = input.resultados[cur] ?? "aprobado"
    if (res === "devuelto" && (devueltas[cur] ?? 0) >= 1) res = "aprobado"
    const cands: Transicion[] = v.transiciones.filter((t) => t.de === cur && (t.resultado === res || t.resultado === "siempre"))
    const ok = cands.filter((t) => cumple(t, input))
    const t: Transicion | undefined = ok[0]
    if (!t) {
      pasos.push({ etapa: cur, intento: intentos[cur]!, resultado: res, nota: "Ninguna transición sale de aquí con este resultado: el Work Item se quedaría parado." })
      return { pasos, fin: "Atascado" }
    }
    if (res === "devuelto") {
      devueltas[cur] = (devueltas[cur] ?? 0) + 1
      const total = Object.values(devueltas).reduce((a, b) => a + (b ?? 0), 0)
      if (total > max) {
        pasos.push({ etapa: cur, intento: intentos[cur]!, resultado: res, nota: `Supera el máximo de ${max} correcciones automáticas: pasa a la Cola de atención.` })
        return { pasos, fin: "En la Cola de atención" }
      }
    }
    pasos.push({ etapa: cur, intento: intentos[cur]!, resultado: res, via: t, nota: res === "devuelto" ? "Devolución: corrección automática (otro Run)." : undefined })
    cur = t.a
  }
  return { pasos, fin: "Ciclo" }
}

function cumple(t: Transicion, input: SimInput) {
  if (t.cond?.alcance && !t.cond.alcance.includes(input.alcance)) return false
  if (t.cond?.rutas) {
    const label = RUTAS.find((r) => r.id === input.ruta)!.label
    if (!t.cond.rutas.includes(label)) return false
  }
  return true
}

export function capasAplicables(v: Version, e: EtapaId, ajustes?: Ajustes) {
  const et = v.etapas[e]
  if (!et) return []
  return et.capas.filter((c) => c.modo !== "optativa" || ajustes?.optativas.includes(c.capa))
}

export function configEfectiva(v: Version, e: EtapaId, ajustes?: Ajustes): ConfigRun | undefined {
  const c = v.etapas[e]?.config
  if (!c) return undefined
  if (e === "build" && ajustes?.builder) return ajustes.builder
  return c
}

// ── Projects, Ajustes y Work Items ──
export type Ajustes = { n: number; optativas: string[]; builder?: ConfigRun; inactividad: string; maxCorrecciones: number }
export const MODELOS_PERMITIDOS: ConfigRun[] = [CLAUDE_OPUS, CLAUDE_SONNET, { harness: "Codex", modelo: "gpt-5.5", esfuerzo: "medio" }]

export type WorkItem = {
  id: string
  project: ProjectId
  titulo: string
  alcance: Alcance
  ruta: RutaId
  fase: "triage" | "en-curso" | "terminado"
  version?: number
  ajustes?: number
  etapa?: EtapaId
  asignacion?: string
  tasks: { id: string; estado: "autorizada" | "sin autorizar" | "verificada" | "en curso" }[]
  resultados: number
  nota?: string
}

export type Asunto = { id: string; project: ProjectId; titulo: string; detalle: string }

export type ProjectEstado = { adoptada: number; ajustes: Ajustes[]; historial: string[] }

export type Store = {
  versiones: Version[]
  borrador?: Version
  projects: Record<ProjectId, ProjectEstado>
  workItems: WorkItem[]
  asuntos: Asunto[]
  registro: { t: string; texto: string }[]
}

const INICIAL: Store = {
  versiones: [V1],
  borrador: borradorV2(),
  projects: {
    VE: { adoptada: 1, ajustes: [{ n: 3, optativas: ["axe"], builder: CLAUDE_OPUS, inactividad: "30 min", maxCorrecciones: 2 }], historial: ["2 dic · adoptó la v1 al crearse"] },
    MA: { adoptada: 1, ajustes: [{ n: 1, optativas: [], builder: CLAUDE_SONNET, inactividad: "45 min", maxCorrecciones: 1 }], historial: ["3 dic · adoptó la v1 al crearse"] },
  },
  workItems: [
    {
      id: "WI-12",
      project: "VE",
      titulo: "Alta de citas por WhatsApp",
      alcance: "Broad",
      ruta: "directa",
      fase: "en-curso",
      version: 1,
      ajustes: 3,
      etapa: "build",
      asignacion: "Build · Clef · run-311",
      tasks: [
        { id: "VE-41", estado: "verificada" },
        { id: "VE-42", estado: "en curso" },
        { id: "VE-43", estado: "autorizada" },
      ],
      resultados: 5,
    },
    {
      id: "WI-13",
      project: "VE",
      titulo: "Panel de recepción",
      alcance: "Medium",
      ruta: "producto",
      fase: "en-curso",
      version: 1,
      ajustes: 3,
      etapa: "planificacion",
      tasks: [
        { id: "VE-46", estado: "autorizada" },
        { id: "VE-47", estado: "autorizada" },
      ],
      resultados: 2,
    },
    { id: "WI-15", project: "VE", titulo: "Recordatorio 24 h antes de la cita", alcance: "Global", ruta: "directa", fase: "triage", tasks: [], resultados: 0 },
    {
      id: "WI-7",
      project: "MA",
      titulo: "Conciliación de pagos",
      alcance: "Broad",
      ruta: "directa",
      fase: "en-curso",
      version: 1,
      ajustes: 1,
      etapa: "build",
      asignacion: "Build · Pino · run-307",
      tasks: [
        { id: "MA-17", estado: "autorizada" },
        { id: "MA-18", estado: "en curso" },
      ],
      resultados: 3,
    },
  ],
  asuntos: [],
  registro: [{ t: "09:00", texto: "Carlos abrió el Borrador de la v2 a partir de la v1." }],
}

export const PERSONAS = {
  carlos: { id: "carlos", nombre: "Carlos", rol: "Superadmin · Gestor de Ventanilla y Marea", acceso: ["VE", "MA"] as ProjectId[], superadmin: true },
  inigo: { id: "inigo", nombre: "Íñigo", rol: "Gestor de Marea", acceso: ["MA"] as ProjectId[], superadmin: false },
} as const
export type PersonaId = keyof typeof PERSONAS

export const PROJECT_NOMBRE: Record<ProjectId, string> = { VE: "Ventanilla", MA: "Marea" }

export function impacto(s: Store, p: ProjectId, n: number) {
  const wis = s.workItems.filter((w) => w.project === p && w.fase !== "terminado")
  return {
    quedan: wis.filter((w) => w.version !== undefined && w.version !== n),
    migrables: wis.filter((w) => w.version !== undefined && w.version !== n && !w.asignacion),
    noMigrables: wis.filter((w) => w.version !== undefined && w.version !== n && !!w.asignacion),
    usaran: wis.filter((w) => w.fase === "triage"),
  }
}

let clock = 9 * 60 + 5
const ahora = () => {
  clock += 3
  return `${String(Math.floor(clock / 60)).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}`
}

export function useWorkflowStore() {
  const [s, setS] = useState<Store>(() => clone(INICIAL))
  const log = (st: Store, texto: string) => st.registro.unshift({ t: ahora(), texto })

  const act = useCallback((fn: (st: Store) => void) => setS((cur) => {
    const next = clone(cur)
    fn(next)
    return next
  }), [])

  const api = {
    s,
    reiniciar: () => setS(clone(INICIAL)),
    editarBorrador: (fn: (v: Version) => void, texto: string) =>
      act((st) => {
        if (!st.borrador) return
        fn(st.borrador)
        log(st, `Borrador v${st.borrador.n}: ${texto}`)
      }),
    nuevoBorrador: () =>
      act((st) => {
        const ult = st.versiones.filter((v) => v.estado === "Activa").at(-1)!
        const b = clone(ult)
        b.n = Math.max(...st.versiones.map((v) => v.n)) + 1
        b.estado = "Borrador"
        b.motivo = ""
        b.fecha = "15 dic 2026"
        st.borrador = b
        log(st, `Carlos abrió el Borrador de la v${b.n} a partir de la v${ult.n}.`)
      }),
    romperBorrador: () =>
      act((st) => {
        if (!st.borrador) return
        st.borrador.transiciones = st.borrador.transiciones.filter((t) => !(t.de === "consejo" && t.resultado === "aprobado"))
        log(st, `Borrador v${st.borrador.n}: se quitó la transición Consejo de revisión → Verificación (caso de fallo).`)
      }),
    publicar: (motivo: string) =>
      act((st) => {
        const b = st.borrador
        if (!b || validar(b).some((p) => p.nivel === "error")) return
        b.estado = "Activa"
        b.motivo = motivo || b.motivo
        st.versiones.push(b)
        st.borrador = undefined
        for (const p of ["VE", "MA"] as ProjectId[])
          st.asuntos.push({ id: `nv-${b.n}-${p}`, project: p, titulo: `Nueva versión disponible · Workflow v${b.n}`, detalle: b.motivo })
        log(st, `Carlos publicó la v${b.n}: «${b.motivo}». Ningún Project la adopta todavía; cada uno recibe un Asunto con el diff y el Impacto.`)
      }),
    adoptar: (p: ProjectId, n: number) =>
      act((st) => {
        const v = st.versiones.find((x) => x.n === n)
        if (!v || v.estado === "Retirada") return
        const antes = st.projects[p].adoptada
        st.projects[p].adoptada = n
        st.projects[p].historial.unshift(`15 dic · ${n < antes ? "revirtió" : "adoptó"} la v${n} (antes v${antes})`)
        st.asuntos = st.asuntos.filter((a) => !(a.project === p && a.id.startsWith(`nv-${n}`)))
        log(st, `${PROJECT_NOMBRE[p]} ${n < antes ? "revierte" : "adopta"} la v${n}. Los Work Items ya fijados no cambian; los que salgan del triage usarán la v${n}.`)
      }),
    retirar: (n: number, defectuosa: boolean) =>
      act((st) => {
        const v = st.versiones.find((x) => x.n === n)
        if (!v) return
        v.estado = "Retirada"
        v.retiradaPorDefecto = defectuosa
        if (defectuosa) {
          for (const p of ["VE", "MA"] as ProjectId[]) {
            const afect = st.workItems.filter((w) => w.project === p && w.version === n && w.fase !== "terminado")
            if (afect.length)
              st.asuntos.push({ id: `ret-${n}-${p}`, project: p, titulo: `La v${n} se retiró por defectuosa`, detalle: `Decide si migras: ${afect.map((w) => w.id).join(", ")}. Nunca se migran solos.` })
          }
        }
        log(st, `Carlos retiró la v${n}${defectuosa ? " por defectuosa" : ""}. Ya no admite nuevas Adopciones.`)
      }),
    migrar: (wid: string, n: number) =>
      act((st) => {
        const w = st.workItems.find((x) => x.id === wid)
        if (!w || w.asignacion) return
        const de = w.version
        w.version = n
        w.ajustes = st.projects[w.project].ajustes[0].n
        let inval = 0
        for (const t of w.tasks) if (t.estado === "autorizada") {
          t.estado = "sin autorizar"
          inval++
        }
        w.nota = `Migrado de v${de} a v${n}. ${inval} autorizaciones invalidadas; ${w.resultados} Resultados de etapa conservados.`
        log(st, `Gestor migró ${w.id} de la v${de} a la v${n}: ${inval} Tasks vuelven a «sin autorizar» y se conservan ${w.resultados} Resultados de etapa.`)
      }),
    salirTriage: (wid: string) =>
      act((st) => {
        const w = st.workItems.find((x) => x.id === wid)
        if (!w || w.fase !== "triage") return
        w.fase = "en-curso"
        w.version = st.projects[w.project].adoptada
        w.ajustes = st.projects[w.project].ajustes[0].n
        w.etapa = "planificacion"
        w.tasks = [{ id: `VE-5${w.id.slice(-1)}`, estado: "sin autorizar" }]
        log(st, `${w.id} sale del triage y queda fijado a la v${w.version} con los Ajustes ${w.ajustes} de ${PROJECT_NOMBRE[w.project]}.`)
      }),
    terminarAsignacion: (wid: string) =>
      act((st) => {
        const w = st.workItems.find((x) => x.id === wid)
        if (!w?.asignacion) return
        const v = st.versiones.find((x) => x.n === w.version)!
        const sig = v.transiciones.find((t) => t.de === "build" && t.resultado === "aprobado" && (!t.cond?.alcance || t.cond.alcance.includes(w.alcance)))!
        log(st, `${w.asignacion} termina con la v${w.version}: la Task pasa a ${CATALOGO[sig.a].nombre}, como dice su versión, aunque ${PROJECT_NOMBRE[w.project]} ya use la v${st.projects[w.project].adoptada}.`)
        w.asignacion = undefined
        w.etapa = sig.a
        w.tasks = w.tasks.map((t) => (t.estado === "en curso" ? { ...t, estado: "verificada" as const } : t))
        w.nota = `Build terminó con la v${w.version}; siguiente etapa: ${CATALOGO[sig.a].nombre}.`
      }),
    cambiarAjustes: (p: ProjectId, patch: Partial<Ajustes>) =>
      act((st) => {
        const cur = st.projects[p].ajustes[0]
        const v = st.versiones.find((x) => x.n === st.projects[p].adoptada)!
        const next = { ...cur, ...patch, n: cur.n + 1 }
        next.maxCorrecciones = Math.min(next.maxCorrecciones, v.maxCorrecciones)
        st.projects[p].ajustes.unshift(next)
        log(st, `${PROJECT_NOMBRE[p]} publica sus Ajustes ${next.n}. Los Work Items ya fijados siguen con los Ajustes ${cur.n}.`)
      }),
  }
  return api
}
export type WorkflowApi = ReturnType<typeof useWorkflowStore>
