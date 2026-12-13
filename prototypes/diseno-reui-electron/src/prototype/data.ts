// PROTOTIPO · datos ficticios compartidos por todas las vistas (mismos nombres que los
// prototipos del Agent Board y de seguimiento entre vistas).

export type ProjectId = "VE" | "MA"

export const PROJECTS: Record<ProjectId, { id: ProjectId; name: string; channel: string; repo: string; dot: string }> = {
  VE: { id: "VE", name: "Ventanilla", channel: "ventanilla", repo: "org-ficticia/ventanilla", dot: "bg-sky-500 dark:bg-sky-400" },
  MA: { id: "MA", name: "Marea", channel: "marea", repo: "org-ficticia/marea", dot: "bg-violet-500 dark:bg-violet-400" },
}

export const ORG_CHANNELS = [
  { id: "architecture", name: "architecture", desc: "Estándares y decisiones transversales" },
  { id: "factory-improvements", name: "factory-improvements", desc: "Mejoras de la propia fábrica" },
]
export const VIEW_CHANNELS = [
  { id: "human-approvals", name: "human-approvals", desc: "Vista de la Cola de atención" },
  { id: "incidents", name: "incidents", desc: "Runs detenidos y Entornos inaccesibles" },
]

export type Actor = {
  id: string
  name: string
  initials: string
  kind: "human" | "agent"
  especialidad?: string
  harness?: string
  presence?: "Disponible" | "Trabajando" | "Esperando" | "Desconectado"
}

export const ACTORS: Record<string, Actor> = {
  carlos: { id: "carlos", name: "Carlos", initials: "CA", kind: "human" },
  lucia: { id: "lucia", name: "Lucía", initials: "LU", kind: "human" },
  atlas: { id: "atlas", name: "Atlas", initials: "AT", kind: "agent", especialidad: "Orchestrator", harness: "Coordinación", presence: "Disponible" },
  clef: { id: "clef", name: "Clef", initials: "CL", kind: "agent", especialidad: "Build", harness: "Claude · claude-opus-5-5 · alto", presence: "Trabajando" },
  pino: { id: "pino", name: "Pino", initials: "PI", kind: "agent", especialidad: "Build", harness: "Codex · gpt-5.5 · medio", presence: "Esperando" },
  lumen: { id: "lumen", name: "Lumen", initials: "LM", kind: "agent", especialidad: "Revisión", harness: "Codex · gpt-5.5 · alto", presence: "Trabajando" },
  bruma: { id: "bruma", name: "Bruma", initials: "BR", kind: "agent", especialidad: "Build", harness: "Claude · claude-sonnet-5-5 · medio", presence: "Desconectado" },
  vera: { id: "vera", name: "Vera", initials: "VE", kind: "agent", especialidad: "Verificación", harness: "Claude · claude-sonnet-5-5 · medio", presence: "Disponible" },
}

export type Actua = "tu" | "fuera" | "agente" | "bloqueado" | "nadie"

export const ACTUA_LABEL: Record<Actua, string> = {
  tu: "Tú decides",
  fuera: "Esperando fuera de ESF",
  agente: "Trabaja un agente",
  bloqueado: "Bloqueado",
  nadie: "Sin acción pendiente",
}

export type Stage = "Spec" | "Build" | "Revisión" | "Verificación" | "Aceptación"

export type Task = {
  id: string
  issue: number
  project: ProjectId
  workItem: string
  title: string
  column: "pendiente" | "autorizada" | "en-curso" | "revision" | "decision" | "hecha"
  stage: Stage
  actua: Actua
  actor?: string
  motivo?: string
  blockedBy?: string
  updated: string
}

export const TASKS: Task[] = [
  { id: "VE-41", issue: 41, project: "VE", workItem: "Alta de citas por WhatsApp", title: "Validar el número antes de crear la cita", column: "decision", stage: "Aceptación", actua: "tu", actor: "carlos", motivo: "PR #88 verificado en 4c2e9aa · falta tu aprobación", updated: "hace 4 min" },
  { id: "VE-42", issue: 42, project: "VE", workItem: "Alta de citas por WhatsApp", title: "Plantilla de confirmación con horario local", column: "en-curso", stage: "Build", actua: "agente", actor: "clef", updated: "hace 1 min" },
  { id: "VE-43", issue: 43, project: "VE", workItem: "Alta de citas por WhatsApp", title: "Reintentos cuando el proveedor responde 429", column: "pendiente", stage: "Build", actua: "bloqueado", blockedBy: "VE-42", motivo: "Depende de «Plantilla de confirmación con horario local»", updated: "hace 2 h" },
  { id: "VE-44", issue: 44, project: "VE", workItem: "Panel de recepción", title: "Columna de llegada estimada en la agenda", column: "revision", stage: "Revisión", actua: "agente", actor: "lumen", updated: "hace 6 min" },
  { id: "VE-45", issue: 45, project: "VE", workItem: "Panel de recepción", title: "Renovar el token OAuth del Entorno escritorio-carlos", column: "en-curso", stage: "Build", actua: "fuera", actor: "carlos", motivo: "Intervención externa en T3 Code", updated: "hace 12 min" },
  { id: "MA-17", issue: 17, project: "MA", workItem: "Conciliación de pagos", title: "Importar extractos CSV del banco", column: "autorizada", stage: "Build", actua: "nadie", updated: "hace 25 min" },
  { id: "MA-18", issue: 18, project: "MA", workItem: "Conciliación de pagos", title: "Emparejar movimientos con facturas abiertas", column: "en-curso", stage: "Build", actua: "agente", actor: "pino", updated: "hace 3 min" },
  { id: "MA-19", issue: 19, project: "MA", workItem: "Conciliación de pagos", title: "Responder la pregunta de Pino sobre el redondeo", column: "en-curso", stage: "Build", actua: "tu", actor: "carlos", motivo: "Pino pregunta: ¿redondeo bancario o comercial?", updated: "ahora" },
  { id: "MA-20", issue: 20, project: "MA", workItem: "Exportación contable", title: "Exportar pólizas en formato del SAT", column: "pendiente", stage: "Spec", actua: "nadie", updated: "ayer" },
  { id: "MA-21", issue: 21, project: "MA", workItem: "Exportación contable", title: "Pruebas de la exportación con 10 000 movimientos", column: "hecha", stage: "Aceptación", actua: "nadie", updated: "hace 2 días" },
]

export type Message = {
  id: string
  author: string
  time: string
  text: string
  kind?: "decision" | "evidencia" | "sistema" | "pregunta"
  replies?: number
}

export const CHANNEL_MESSAGES: Message[] = [
  { id: "m1", author: "atlas", time: "09:12", text: "Asigné «Validar el número antes de crear la cita» a Clef en la etapa Build. Encargo congelado en el Thread de la Task.", kind: "sistema", replies: 4 },
  { id: "m2", author: "clef", time: "09:58", text: "PR #88 abierto. CI en verde sobre 4c2e9aa. Paso la Task a Revisión.", kind: "evidencia", replies: 2 },
  { id: "m3", author: "lumen", time: "10:21", text: "Revisión independiente: sin hallazgos bloqueantes. Un comentario menor sobre el mensaje de error del número inválido.", replies: 1 },
  { id: "m4", author: "vera", time: "10:34", text: "Verificación sobre 4c2e9aa: 3 de 3 comprobaciones superadas. Evidencia ligada al SHA.", kind: "evidencia" },
  { id: "m5", author: "atlas", time: "10:35", text: "@Carlos el PR #88 queda listo para tu decisión. Aprobar PR incluye la instrucción de merge del SHA aprobado.", kind: "decision", replies: 3 },
  { id: "m6", author: "lucia", time: "10:40", text: "¿Podemos aprovechar para revisar el texto de la confirmación? El de ahora mezcla tuteo y usted, y en recepción nos lo han señalado varias veces esta semana.", replies: 0 },
]

export const THREAD_MESSAGES: Message[] = [
  { id: "t1", author: "atlas", time: "10:35", text: "El PR #88 queda listo para tu decisión. Aprobar PR incluye la instrucción de merge del SHA aprobado (4c2e9aa).", kind: "decision" },
  { id: "t2", author: "vera", time: "10:34", text: "Comprobaciones: validación E.164 · mensaje de error · prueba de regresión del alta. 3/3 en 4c2e9aa.", kind: "evidencia" },
  { id: "t3", author: "lucia", time: "10:41", text: "Por mi parte bien. El texto del error se entiende en recepción." },
]

export const AGENT_RUNS = [
  { id: "run-311", task: "VE-42", agent: "clef", stage: "Build", status: "Trabajando", entorno: "escritorio-carlos", started: "hace 18 min" },
  { id: "run-309", task: "VE-44", agent: "lumen", stage: "Revisión", status: "Trabajando", entorno: "escritorio-carlos", started: "hace 9 min" },
  { id: "run-307", task: "MA-18", agent: "pino", stage: "Build", status: "Esperando respuesta", entorno: "escritorio-carlos", started: "hace 41 min" },
  { id: "run-302", task: "VE-45", agent: "bruma", stage: "Build", status: "En espera · Entorno inaccesible", entorno: "mini-oficina (Tailscale)", started: "hace 1 h" },
  { id: "run-298", task: "VE-41", agent: "vera", stage: "Verificación", status: "Completado", entorno: "escritorio-carlos", started: "hace 2 h" },
]
