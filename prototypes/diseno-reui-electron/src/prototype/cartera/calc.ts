// PROTOTIPO · cómo se calculan las cifras de la cartera. Cada cifra devuelve su valor y las
// Tasks o Runs que la explican, para el «¿Cómo se calcula?» de cada indicador.
import { HOY, PERIODOS, PERSONAS, PROJECTS, TASKS, WORK_ITEMS, fmtUSD, type PersonaId, type ProjectId, type Run, type Task } from "./data"

// Alcance temporal de las cifras. Cada Project tiene su propia cadencia, así que «periodo actual»
// es el sprint de Ventanilla y el mes de Marea a la vez.
export type Alcance = "abierto" | "periodo-actual" | "mes-calendario"

export const ALCANCE_LABEL: Record<Alcance, string> = {
  abierto: "Todo el trabajo abierto",
  "periodo-actual": "Periodo actual de cada Project",
  "mes-calendario": "Diciembre (calendario)",
}

export type Filtro = { persona: PersonaId; project: "todos" | ProjectId; alcance: Alcance }

/** Projects visibles: Project Access ∩ filtro. Lo que no se ve no se cuenta ni se menciona. */
export function visibles(f: Filtro): ProjectId[] {
  const acceso = PERSONAS[f.persona].acceso
  return f.project === "todos" ? acceso : acceso.filter((p) => p === f.project)
}

export const periodoActual = (p: ProjectId) => PERIODOS[p].find((x) => x.estado === "actual")!
export const periodo = (id: string) => Object.values(PERIODOS).flat().find((x) => x.id === id)!

const DIC = { start: new Date(2026, 11, 1), end: new Date(2027, 0, 1) }
const dentro = (x: Date | undefined, r: { start: Date; end: Date }) => !!x && x >= r.start && x < r.end

/** Tasks que entran en el alcance. Una Task cuenta una sola vez aunque tenga varios Runs. */
export function tasksEnAlcance(f: Filtro): Task[] {
  const ps = visibles(f)
  return TASKS.filter((t) => {
    if (!ps.includes(t.project)) return false
    if (f.alcance === "abierto") {
      const wi = WORK_ITEMS.find((w) => w.id === t.workItem)!
      return wi.fase !== "Cerrado"
    }
    if (f.alcance === "periodo-actual") return t.periodo === periodoActual(t.project).id
    // Mes de calendario: Tasks cuyo periodo se solapa con diciembre.
    if (!t.periodo) return false
    const p = periodo(t.periodo)
    return p.start < DIC.end && p.end > DIC.start
  })
}

/** Runs que entran en el consumo: por fecha de inicio del Run, no por la Task. */
export function runsEnAlcance(f: Filtro): { task: Task; run: Run }[] {
  const ps = visibles(f)
  const out: { task: Task; run: Run }[] = []
  for (const t of TASKS) {
    if (!ps.includes(t.project)) continue
    for (const r of t.runs) {
      if (f.alcance === "periodo-actual" && !dentro(r.inicio, periodoActual(t.project))) continue
      if (f.alcance === "mes-calendario" && !dentro(r.inicio, DIC)) continue
      out.push({ task: t, run: r })
    }
  }
  return out
}

const verificada = (id: string) => TASKS.find((t) => t.id === id)?.estado === "verificada"
export const bloqueada = (t: Task) => t.estado !== "verificada" && (t.dependeDe ?? []).some((d) => !verificada(d))

export type Metrica = {
  id: string
  label: string
  valor: string
  detalle?: string
  formula: string
  cuenta: string[] // líneas «qué se contó»
  excluye?: string[] // líneas «qué no se contó y por qué»
}

export function metricas(f: Filtro): Metrica[] {
  const ts = tasksEnAlcance(f)
  const obl = ts.filter((t) => t.obligatoria)
  const ver = obl.filter((t) => t.estado === "verificada")
  const opc = ts.filter((t) => !t.obligatoria)
  const pend = obl.filter((t) => t.estado !== "verificada")
  const bloq = ts.filter(bloqueada)
  const esperan = ts.filter((t) => t.esperaPersona || t.estado === "por-autorizar")
  const runs = runsEnAlcance(f)
  const activos = runs.filter((x) => x.run.resultado === "en-curso")
  const enEspera = ts.filter((t) => t.estado === "autorizada")
  const conDato = runs.filter((x) => x.run.costo !== null)
  const sinDato = runs.filter((x) => x.run.costo === null)
  const total = conDato.reduce((s, x) => s + (x.run.costo ?? 0), 0)
  const reintentos = runs.filter((x) => x.run.intento > 1)
  const pct = obl.length ? Math.round((ver.length / obl.length) * 100) : 0
  const line = (t: Task) => `${t.id} · ${t.title}`

  return [
    {
      id: "avance",
      label: "Avance",
      valor: obl.length ? `${pct} %` : "—",
      detalle: `${ver.length} de ${obl.length} Tasks obligatorias verificadas`,
      formula: "Tasks obligatorias verificadas ÷ Tasks obligatorias del alcance. Cada Task pesa lo mismo; el global suma Tasks, no promedia porcentajes.",
      cuenta: ver.map((t) => `✓ ${line(t)}`).concat(pend.map((t) => `· ${line(t)} (${t.estado})`)),
      excluye: [
        ...opc.map((t) => `${line(t)}: opcional, no cierra el Work Item`),
        ...(runs.length > ts.filter((t) => t.runs.length).length ? ["Los reintentos no suman avance: una Task cuenta una vez"] : []),
      ],
    },
    {
      id: "pendientes",
      label: "Pendientes",
      valor: String(pend.length),
      detalle: `${pend.filter((t) => t.estado === "backlog" || t.estado === "por-autorizar").length} sin autorizar`,
      formula: "Tasks obligatorias del alcance que aún no están verificadas.",
      cuenta: pend.map((t) => `${line(t)} · ${t.estado}`),
    },
    {
      id: "bloqueos",
      label: "Bloqueadas",
      valor: String(bloq.length),
      detalle: `${esperan.length} esperan a una persona`,
      formula: "Bloqueada: tiene una dependencia que no está verificada. Lo que espera a una persona va aparte: es la Cola de atención, no un bloqueo.",
      cuenta: [
        ...bloq.map((t) => `${line(t)} → espera a ${(t.dependeDe ?? []).join(", ")}`),
        ...esperan.map((t) => `Cola: ${t.id} · ${t.esperaPersona ?? "Autorizar"}`),
      ],
    },
    {
      id: "carga",
      label: "Carga",
      valor: String(activos.length),
      detalle: `Runs activos · ${enEspera.length} Tasks autorizadas esperando`,
      formula: "Runs en curso ahora mismo. Debajo, las Tasks autorizadas que aún no tienen Run (esperan dependencia o cuota de la Cuenta del Harness).",
      cuenta: [...activos.map((x) => `${x.task.id} · ${x.run.etapa} #${x.run.intento} · ${x.run.agente}`), ...enEspera.map((t) => `En espera: ${line(t)}`)],
    },
    {
      id: "costo",
      label: "Costo informado",
      valor: fmtUSD(total),
      detalle: sinDato.length ? `+ ${sinDato.length} Runs sin dato` : "todos los Runs informan",
      formula: "Suma del costo que informa el Harness por cada Run iniciado en el alcance, reintentos incluidos (sí consumen). Un Run sin dato no cuenta como cero: se indica aparte.",
      cuenta: conDato.map((x) => `${x.task.id} · ${x.run.etapa} #${x.run.intento} · ${fmtUSD(x.run.costo!)}`),
      excluye: sinDato.map((x) => `${x.task.id} · ${x.run.etapa} #${x.run.intento} · ${x.run.agente}: sin dato`),
    },
    {
      id: "runs",
      label: "Runs",
      valor: String(runs.length),
      detalle: `${reintentos.length} reintentos o correcciones`,
      formula: "Runs iniciados en el alcance. Un reintento es otro Run de la misma Task y etapa: suma aquí y en costo, nunca en Tasks ni en avance.",
      cuenta: runs.map((x) => `${x.task.id} · ${x.run.etapa} #${x.run.intento} · ${x.run.resultado}`),
    },
  ]
}

/** Avance de un Work Item o de un Project (abierto), mismo cálculo que el indicador. */
export function avanceDe(ts: Task[]) {
  const obl = ts.filter((t) => t.obligatoria)
  const ver = obl.filter((t) => t.estado === "verificada").length
  return { ver, total: obl.length, pct: obl.length ? Math.round((ver / obl.length) * 100) : 0 }
}

/** Resumen de un periodo cerrado o abierto: comprometido, terminado, arrastrado. */
export function resumenPeriodo(pid: string) {
  const en = TASKS.filter((t) => t.periodo === pid)
  const arrastradas = TASKS.filter((t) => t.periodoOrigen === pid)
  const comprometidas = [...en, ...arrastradas].filter((t) => t.obligatoria)
  const terminadas = en.filter((t) => t.obligatoria && t.estado === "verificada")
  return { en, arrastradas, comprometidas, terminadas }
}

/** Salud de un Project para la vista global (sin contenido: solo estado y recuentos). */
export function salud(p: ProjectId): { nivel: "al-dia" | "riesgo" | "bloqueado"; motivo: string } {
  const ts = TASKS.filter((t) => t.project === p)
  const wis = WORK_ITEMS.filter((w) => w.project === p && w.fechaObjetivo)
  for (const w of wis) {
    const a = avanceDe(ts.filter((t) => t.workItem === w.id))
    const dias = Math.round((w.fechaObjetivo!.getTime() - HOY.getTime()) / 864e5)
    if (dias <= 10 && a.pct < 60) return { nivel: "riesgo", motivo: `${w.id} vence en ${dias} días con ${a.pct} %` }
  }
  if (ts.some(bloqueada)) return { nivel: "bloqueado", motivo: `${ts.filter(bloqueada).length} Tasks esperan una dependencia` }
  return { nivel: "al-dia", motivo: "Sin riesgos de fecha" }
}

export const colaDe = (f: Filtro) => {
  const dentroFiltro = TASKS.filter((t) => visibles(f).includes(t.project) && (t.esperaPersona || t.estado === "por-autorizar"))
  // Asuntos de otros Projects a los que sí tiene acceso: solo el recuento, según la decisión de Kanban/Cola.
  const fuera = TASKS.filter((t) => PERSONAS[f.persona].acceso.includes(t.project) && !visibles(f).includes(t.project) && (t.esperaPersona || t.estado === "por-autorizar"))
  return { dentro: dentroFiltro, fuera: fuera.length }
}

export const projectName = (p: ProjectId) => PROJECTS[p].name
