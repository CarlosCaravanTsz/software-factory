#!/usr/bin/env node
// PROTOTIPO · Reinstala los bloques Pro de ReUI que usa el prototipo y reaplica los arreglos
// mínimos de compilación. Funciona en Linux, macOS y Windows (solo necesita Node).
// El código Pro es de pago y no se redistribuye: vive en src/components/blocks/ (ignorado por
// git). Necesita REUI_LICENSE_KEY en el entorno o en .env.local; nunca en un archivo versionado.
import { spawnSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const envLocal = path.join(root, ".env.local")
const hasKey =
  !!process.env.REUI_LICENSE_KEY ||
  (existsSync(envLocal) && /^REUI_LICENSE_KEY=.+/m.test(readFileSync(envLocal, "utf8")))
if (!hasKey) {
  console.error("Falta REUI_LICENSE_KEY (plan Pro o superior), en el entorno o en .env.local.")
  process.exit(1)
}

const npx = (args) => {
  const r = spawnSync("npx", args, { cwd: root, stdio: ["ignore", "ignore", "inherit"], shell: process.platform === "win32" })
  if (r.status !== 0) {
    console.error(`Falló: npx ${args.join(" ")}`)
    process.exit(r.status ?? 1)
  }
}

const BLOQUES = [
  "app-shell-18", "kanban-board-2", "agent-activity-1", "solution-agents-5", "solution-agents-1",
  "solution-agents-2", "gantt-1", "event-calendar-2", "flow-1", "solution-files-1",
  "data-grid-filtering-2", "settings-7", "dashboard-7", "ai-chat-9",
]
for (const b of BLOQUES) {
  console.log(`· @reui/${b}`)
  npx(["shadcn@latest", "add", `@reui/${b}`, "-y", "-o"])
}
// flow-1 está escrito para @xyflow/react 12 (la 13 quitó useStore) y el registro no fija versión.
spawnSync("npm", ["i", "-E", "@xyflow/react@12"], { cwd: root, stdio: "ignore", shell: process.platform === "win32" })

// Arreglos con expresiones tolerantes: el registro cambia sus fuentes entre versiones.
const B = path.join(root, "src/components/blocks")
function patch(rel, re, fn) {
  const p = path.join(B, rel)
  const s = readFileSync(p, "utf8")
  const t = s.replace(re, fn)
  if (t !== s) writeFileSync(p, t)
}
const TYPE_ONLY = new Set(["Column", "Row", "ColumnDef", "SortingState", "CSSProperties"])
// verbatimModuleSyntax: los nombres que solo son tipos se importan con `type`.
const typeOnly = (m, names, from) =>
  `import {${names.replace(/(^|,)(\s*)(?!type\s)(\w+)/g, (x, c, sp, n) => (TYPE_ONLY.has(n) ? `${c}${sp}type ${n}` : x))}} from ${from}`
for (const rel of [
  "solution-agents-5/components/approval-queue-columns.tsx",
  "solution-files-1/components/drive-explorer.tsx",
  "dashboard-7/components/analytics-charts.tsx",
]) {
  patch(rel, /import \{([^}]*)\} from ("@tanstack\/react-table"|"react")/g, typeOnly)
}
// La bandeja abría su hoja modal al cargar y tapaba todo el shell.
patch(
  "solution-agents-5/components/approval-inbox.tsx",
  /const \[sheetOpen, setSheetOpen\] = useState\(\s*\(\) => INITIAL_REVIEW_REQUEST !== null\s*\)/,
  () => "const [sheetOpen, setSheetOpen] = useState(false)"
)

console.log("Listo. La vista Kanban usa además una adaptación local (src/prototype/pro/), que no se publica.")
