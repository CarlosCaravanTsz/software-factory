#!/usr/bin/env node
// PROTOTIPO · Arranca el prototipo en Electron (o en el navegador con --web) y, antes de
// hacerlo, comprueba lo que suele fallar: bloques Pro sin instalar, Linux sin pantalla o sin GTK.
// Uso: node scripts/esf.mjs [--dev | --web]   (vía npm run esf | esf:dev | web)
import { spawn, spawnSync } from "node:child_process"
import { existsSync, statSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const mode = process.argv.includes("--web") ? "web" : process.argv.includes("--dev") ? "dev" : "app"
const isWin = process.platform === "win32"

function fail(lines) {
  console.error(["", ...lines.map((l) => `  ${l}`), ""].join("\n"))
  process.exit(1)
}

function run(cmd, args, opts = {}) {
  return spawn(cmd, args, { cwd: root, stdio: "inherit", shell: isWin, ...opts })
}

if (!existsSync(path.join(root, "src/components/blocks"))) {
  fail([
    "Faltan los bloques Pro de ReUI (no se publican en el repositorio).",
    "Instálalos con tu licencia:  npm run instalar-pro",
  ])
}
if (!existsSync(path.join(root, "src/prototype/pro/kanban.tsx"))) {
  console.warn(
    "Aviso: falta src/prototype/pro/ (adaptación local del Kanban). La vista Kanban mostrará un aviso.\n" +
      "Cópiala desde la máquina donde está, p. ej.:\n" +
      "  scp -r <usuario>@<máquina>:<ruta>/prototypes/diseno-reui-electron/src/prototype/pro src/prototype/\n"
  )
}

if (mode === "web") {
  // Navegador: sirve solo en la IP de Tailscale (o en localhost), nunca en todas las interfaces.
  const ts = spawnSync("tailscale", ["ip", "-4"], { encoding: "utf8" })
  const host = process.env.ESF_HOST || (ts.status === 0 && ts.stdout.trim().split("\n")[0]) || "127.0.0.1"
  console.log(`\n  Abre http://${host}:5173 en tu navegador (zona de arrastre y controles nativos solo en Electron).\n`)
  run("npx", ["vite", "--host", host, "--port", "5173", "--strictPort"]).on("exit", (c) => process.exit(c ?? 0))
} else {
  if (process.platform === "linux") {
    if (!process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
      fail([
        "Esta máquina no tiene pantalla (ni DISPLAY ni WAYLAND_DISPLAY): Electron no puede abrir una ventana.",
        "Opciones:",
        "  · Ejecútalo en tu equipo con escritorio (Windows, macOS o Linux): ver README, «Ejecutar en tu equipo».",
        "  · Pruébalo en el navegador desde aquí:  npm run web",
      ])
    }
    const ld = spawnSync("sh", ["-c", "ldconfig -p 2>/dev/null | grep -q libgtk-3.so.0"])
    const local = (process.env.LD_LIBRARY_PATH || "")
      .split(":")
      .some((d) => d && existsSync(path.join(d, "libgtk-3.so.0")))
    if (ld.status !== 0 && !local) {
      fail(["Electron necesita GTK 3 y no está instalado.", "Instálalo:  sudo apt install libgtk-3-0 libnss3 libasound2t64"])
    }
  }

  const electron = createRequire(import.meta.url)("electron") // ruta al binario
  const flags = []
  if (process.platform === "linux") {
    // npm instala chrome-sandbox sin setuid root; Chromium aborta sin él. El prototipo solo carga
    // su propio HTML local, así que aquí basta con desactivarlo (avisando).
    const sb = path.join(path.dirname(electron), "chrome-sandbox")
    const st = existsSync(sb) ? statSync(sb) : null
    if (!st || st.uid !== 0 || (st.mode & 0o4000) === 0) {
      flags.push("--no-sandbox")
      console.warn(`Aviso: arranco con --no-sandbox. Para evitarlo: sudo chown root ${sb} && sudo chmod 4755 ${sb}`)
    }
  }
  const start = () => {
    const env = { ...process.env }
    if (mode === "dev") env.ESF_DEV_URL = env.ESF_DEV_URL || "http://localhost:5173"
    run(electron, ["electron/main.cjs", ...flags], { env, shell: false }).on("exit", (c) => process.exit(c ?? 0))
  }
  if (mode === "dev") start()
  else run("npx", ["vite", "build"]).on("exit", (c) => (c === 0 ? start() : process.exit(c ?? 1)))
}
