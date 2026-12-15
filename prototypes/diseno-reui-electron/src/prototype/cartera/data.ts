// PROTOTIPO desechable · ticket «¿Cómo se planifica y supervisa la cartera de clientes y proyectos?»
// Datos ficticios del piloto: dos Clientes, un Project cada uno, repositorios separados.
// Hoy es el lunes 14 de diciembre de 2026: el sprint S1 de Ventanilla acaba de cerrarse.

export type ProjectId = "VE" | "MA"
export type PersonaId = "carlos" | "lucia"

export const HOY = new Date(2026, 11, 14)

export const CLIENTES = [
  { id: "norte", name: "Clínica Norte", projects: ["VE"] as ProjectId[] },
  { id: "marea", name: "Grupo Marea", projects: ["MA"] as ProjectId[] },
]

// Cada Project elige su Periodo de planificación: sprint de dos semanas o mes natural.
export type Periodo = { id: string; label: string; start: Date; end: Date /* exclusivo */; estado: "cerrado" | "actual" | "futuro" }

export const PERIODOS: Record<ProjectId, Periodo[]> = {
  VE: [
    { id: "VE-S1", label: "S1 · 30 nov–13 dic", start: new Date(2026, 10, 30), end: new Date(2026, 11, 14), estado: "cerrado" },
    { id: "VE-S2", label: "S2 · 14–27 dic", start: new Date(2026, 11, 14), end: new Date(2026, 11, 28), estado: "actual" },
    { id: "VE-S3", label: "S3 · 28 dic–10 ene", start: new Date(2026, 11, 28), end: new Date(2027, 0, 11), estado: "futuro" },
  ],
  MA: [
    { id: "MA-NOV", label: "Noviembre", start: new Date(2026, 10, 1), end: new Date(2026, 11, 1), estado: "cerrado" },
    { id: "MA-DIC", label: "Diciembre", start: new Date(2026, 11, 1), end: new Date(2027, 0, 1), estado: "actual" },
    { id: "MA-ENE", label: "Enero", start: new Date(2027, 0, 1), end: new Date(2027, 1, 1), estado: "futuro" },
  ],
}

export const PROJECTS: Record<ProjectId, { id: ProjectId; name: string; cliente: string; repo: string; cadencia: "Sprint de 2 semanas" | "Mes"; dot: string; color: string }> = {
  VE: { id: "VE", name: "Ventanilla", cliente: "norte", repo: "org-ficticia/ventanilla", cadencia: "Sprint de 2 semanas", dot: "bg-sky-500 dark:bg-sky-400", color: "var(--color-sky-500)" },
  MA: { id: "MA", name: "Marea", cliente: "marea", repo: "org-ficticia/marea", cadencia: "Mes", dot: "bg-violet-500 dark:bg-violet-400", color: "var(--color-violet-500)" },
}

// Quién mira. Carlos es Superadmin (ve todo). Lucía es Lectora solo de Ventanilla.
export const PERSONAS: Record<PersonaId, { id: PersonaId; name: string; rol: string; acceso: ProjectId[] }> = {
  carlos: { id: "carlos", name: "Carlos", rol: "Superadmin · Gestor", acceso: ["VE", "MA"] },
  lucia: { id: "lucia", name: "Lucía", rol: "Lectora · solo Ventanilla", acceso: ["VE"] },
}

export type EstadoTask = "backlog" | "por-autorizar" | "autorizada" | "en-curso" | "revision" | "verificada"

export type Run = {
  id: string
  etapa: "Build" | "Revisión" | "Verificación"
  intento: number // 1 = primer intento; >1 = reintento o corrección (otro Run)
  resultado: "ok" | "devuelto" | "fallido" | "en-curso"
  agente: string
  inicio: Date
  costo: number | null // USD informado por el Harness; null = el motor no lo informa
}

export type Task = {
  id: string
  workItem: string
  project: ProjectId
  title: string
  obligatoria: boolean
  estado: EstadoTask
  periodo: string | null // null = en el backlog, sin periodo
  periodoOrigen?: string // si se arrastró desde un periodo cerrado sin terminar
  dependeDe?: string[]
  esperaPersona?: string // Asunto abierto en la Cola de atención
  inicioReal?: Date // primer Run
  verificadaEl?: Date
  runs: Run[]
}

export type WorkItem = {
  id: string
  project: ProjectId
  title: string
  tipo: "Feature" | "Bug" | "Change" | "Incident"
  urgencia: "L0" | "L1" | "L2" | "L3" | "L4"
  fase: "Refinamiento" | "Planificación" | "Build" | "Decisión humana" | "Cerrado"
  fechaObjetivo?: Date // compromiso con el Cliente; sin ella no hay hito en el Gantt
}

const d = (m: number, day: number, y = 2026) => new Date(y, m, day)

export const WORK_ITEMS: WorkItem[] = [
  { id: "VE-W1", project: "VE", title: "Alta de citas por WhatsApp", tipo: "Feature", urgencia: "L1", fase: "Build", fechaObjetivo: d(11, 23) },
  { id: "VE-W2", project: "VE", title: "Panel de recepción", tipo: "Feature", urgencia: "L2", fase: "Build", fechaObjetivo: d(0, 8, 2027) },
  { id: "VE-W3", project: "VE", title: "Recordatorio 24 h antes de la cita", tipo: "Feature", urgencia: "L3", fase: "Refinamiento" },
  { id: "MA-W1", project: "MA", title: "Conciliación de pagos", tipo: "Feature", urgencia: "L2", fase: "Build", fechaObjetivo: d(11, 18) },
  { id: "MA-W2", project: "MA", title: "Exportación contable", tipo: "Feature", urgencia: "L3", fase: "Planificación", fechaObjetivo: d(0, 15, 2027) },
  { id: "MA-W3", project: "MA", title: "Error al importar CSV con BOM", tipo: "Bug", urgencia: "L1", fase: "Planificación" },
]

export const TASKS: Task[] = [
  // ── Ventanilla · Alta de citas por WhatsApp
  {
    id: "VE-40", workItem: "VE-W1", project: "VE", title: "Recibir el webhook de WhatsApp", obligatoria: true, estado: "verificada", periodo: "VE-S1",
    inicioReal: d(11, 1), verificadaEl: d(11, 3),
    runs: [
      { id: "r1", etapa: "Build", intento: 1, resultado: "ok", agente: "Clef", inicio: d(11, 1), costo: 1.8 },
      { id: "r2", etapa: "Revisión", intento: 1, resultado: "ok", agente: "Lumen", inicio: d(11, 2), costo: null },
      { id: "r3", etapa: "Verificación", intento: 1, resultado: "ok", agente: "Vera", inicio: d(11, 3), costo: 0.4 },
    ],
  },
  {
    id: "VE-41", workItem: "VE-W1", project: "VE", title: "Validar el número antes de crear la cita", obligatoria: true, estado: "verificada", periodo: "VE-S1",
    inicioReal: d(11, 4), verificadaEl: d(11, 11),
    runs: [
      { id: "r4", etapa: "Build", intento: 1, resultado: "ok", agente: "Clef", inicio: d(11, 4), costo: 2.1 },
      { id: "r5", etapa: "Revisión", intento: 1, resultado: "devuelto", agente: "Lumen", inicio: d(11, 7), costo: null },
      { id: "r6", etapa: "Build", intento: 2, resultado: "ok", agente: "Clef", inicio: d(11, 8), costo: 1.2 },
      { id: "r7", etapa: "Revisión", intento: 2, resultado: "ok", agente: "Lumen", inicio: d(11, 9), costo: null },
      { id: "r8", etapa: "Verificación", intento: 1, resultado: "ok", agente: "Vera", inicio: d(11, 11), costo: 0.5 },
    ],
  },
  {
    // El caso del ticket: empezó en S1, no terminó, se arrastró a S2.
    id: "VE-42", workItem: "VE-W1", project: "VE", title: "Plantilla de confirmación con horario local", obligatoria: true, estado: "en-curso", periodo: "VE-S2", periodoOrigen: "VE-S1",
    inicioReal: d(11, 8),
    runs: [
      { id: "r9", etapa: "Build", intento: 1, resultado: "fallido", agente: "Clef", inicio: d(11, 8), costo: 3.4 },
      { id: "r10", etapa: "Build", intento: 2, resultado: "en-curso", agente: "Clef", inicio: d(11, 14), costo: 0.9 },
    ],
  },
  { id: "VE-43", workItem: "VE-W1", project: "VE", title: "Reintentos cuando el proveedor responde 429", obligatoria: true, estado: "autorizada", periodo: "VE-S2", dependeDe: ["VE-42"], runs: [] },
  { id: "VE-46", workItem: "VE-W1", project: "VE", title: "Texto de bienvenida con emoji", obligatoria: false, estado: "por-autorizar", periodo: "VE-S2", runs: [] },
  // ── Ventanilla · Panel de recepción
  {
    id: "VE-44", workItem: "VE-W2", project: "VE", title: "Columna de llegada estimada en la agenda", obligatoria: true, estado: "revision", periodo: "VE-S2",
    inicioReal: d(11, 14),
    runs: [
      { id: "r11", etapa: "Build", intento: 1, resultado: "ok", agente: "Bruma", inicio: d(11, 14), costo: 1.6 },
      { id: "r12", etapa: "Revisión", intento: 1, resultado: "en-curso", agente: "Lumen", inicio: d(11, 14), costo: null },
    ],
  },
  { id: "VE-45", workItem: "VE-W2", project: "VE", title: "Filtro por consultorio", obligatoria: true, estado: "por-autorizar", periodo: "VE-S3", dependeDe: ["VE-44"], runs: [] },
  // ── Marea · Conciliación de pagos
  {
    id: "MA-17", workItem: "MA-W1", project: "MA", title: "Importar extractos CSV del banco", obligatoria: true, estado: "verificada", periodo: "MA-DIC",
    inicioReal: d(11, 2), verificadaEl: d(11, 4),
    runs: [
      { id: "r13", etapa: "Build", intento: 1, resultado: "ok", agente: "Pino", inicio: d(11, 2), costo: null },
      { id: "r14", etapa: "Revisión", intento: 1, resultado: "ok", agente: "Lumen", inicio: d(11, 3), costo: null },
      { id: "r15", etapa: "Verificación", intento: 1, resultado: "ok", agente: "Vera", inicio: d(11, 4), costo: 0.3 },
    ],
  },
  {
    id: "MA-18", workItem: "MA-W1", project: "MA", title: "Emparejar movimientos con facturas abiertas", obligatoria: true, estado: "en-curso", periodo: "MA-DIC",
    inicioReal: d(11, 9), esperaPersona: "Pino pregunta: ¿redondeo bancario o comercial?",
    runs: [{ id: "r16", etapa: "Build", intento: 1, resultado: "en-curso", agente: "Pino", inicio: d(11, 9), costo: null }],
  },
  { id: "MA-19", workItem: "MA-W1", project: "MA", title: "Informe de diferencias sin emparejar", obligatoria: true, estado: "autorizada", periodo: "MA-DIC", dependeDe: ["MA-18"], runs: [] },
  // ── Marea · Exportación contable
  {
    id: "MA-21", workItem: "MA-W2", project: "MA", title: "Pruebas con 10 000 movimientos", obligatoria: true, estado: "verificada", periodo: "MA-NOV",
    inicioReal: d(10, 24), verificadaEl: d(10, 27),
    runs: [
      { id: "r17", etapa: "Build", intento: 1, resultado: "ok", agente: "Pino", inicio: d(10, 24), costo: null },
      { id: "r18", etapa: "Verificación", intento: 1, resultado: "ok", agente: "Vera", inicio: d(10, 27), costo: 0.6 },
    ],
  },
  { id: "MA-20", workItem: "MA-W2", project: "MA", title: "Exportar pólizas en el formato del SAT", obligatoria: true, estado: "por-autorizar", periodo: "MA-ENE", runs: [] },
  // ── Marea · Bug sin planificar
  { id: "MA-22", workItem: "MA-W3", project: "MA", title: "Reproducir el error con un CSV con BOM", obligatoria: true, estado: "backlog", periodo: null, runs: [] },
]

export const ESTADO_LABEL: Record<EstadoTask, string> = {
  backlog: "Backlog",
  "por-autorizar": "Por autorizar",
  autorizada: "Autorizada",
  "en-curso": "En curso",
  revision: "Revisión y verificación",
  verificada: "Verificada",
}

export const fmtFecha = (x: Date) => x.toLocaleDateString("es-MX", { day: "numeric", month: "short" })
export const fmtUSD = (n: number) => `US$${n.toFixed(2)}`
