// PROTOTIPO desechable · ESF · ¿Qué componentes de ReUI y qué estilo visual usaremos en Electron?
// Proceso principal mínimo: ventana sin marco con zona arrastrable propia, controles nativos
// (semáforos en macOS, titleBarOverlay en Windows/Linux) y un modo de captura para las comparativas.
const { app, BrowserWindow, nativeTheme, ipcMain } = require("electron")
const path = require("node:path")
const fs = require("node:fs")

const DEV_URL = process.env.ESF_DEV_URL // p. ej. http://localhost:5173
const CAPTURE_DIR = process.env.ESF_CAPTURE_DIR // si existe, recorre las combinaciones y guarda PNG
const isMac = process.platform === "darwin"
const isWin = process.platform === "win32"

function overlayFor(dark) {
  return {
    color: "#00000000",
    symbolColor: dark ? "#f7f8f8" : "#1c1d1f",
    height: 40,
  }
}

function createWindow({ width = 1440, height = 900, show = true } = {}) {
  const dark = nativeTheme.shouldUseDarkColors
  const win = new BrowserWindow({
    width,
    height,
    minWidth: 760,
    minHeight: 520,
    show,
    title: "Enterprise Software Factory · prototipo",
    titleBarStyle: "hidden",
    ...(isMac
      ? { trafficLightPosition: { x: 14, y: 13 }, vibrancy: "sidebar", visualEffectState: "followWindow" }
      : { titleBarOverlay: overlayFor(dark) }),
    ...(isWin ? { backgroundMaterial: "mica" } : {}),
    backgroundColor: isMac || isWin ? "#00000000" : dark ? "#08090a" : "#fafafb",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
    },
  })
  return win
}

function load(win, params) {
  const query = new URLSearchParams(params).toString()
  if (DEV_URL) return win.loadURL(`${DEV_URL}/?${query}`)
  return win.loadFile(path.join(__dirname, "..", "dist", "index.html"), { search: query })
}

ipcMain.on("esf:theme", (event, theme) => {
  nativeTheme.themeSource = theme
  const win = BrowserWindow.fromWebContents(event.sender)
  if (win && !isMac && typeof win.setTitleBarOverlay === "function") {
    win.setTitleBarOverlay(overlayFor(theme === "dark"))
  }
})

async function captureAll() {
  fs.mkdirSync(CAPTURE_DIR, { recursive: true })
  const allSizes = [
    { name: "amplia", width: 1440, height: 900 },
    { name: "compacta", width: 1024, height: 700 },
  ]
  const sizes = process.env.ESF_CAPTURE_SIZES ? allSizes.filter((s) => process.env.ESF_CAPTURE_SIZES.split(",").includes(s.name)) : allSizes
  const shots = JSON.parse(process.env.ESF_CAPTURE_SHOTS || "null") || [
    { view: "board" },
    { view: "kanban" },
  ]
  const dirs = ["solido", "glass"]
  const themes = ["light", "dark"]
  const win = createWindow({ width: sizes[0].width, height: sizes[0].height, show: true })
  for (const size of sizes) {
    win.setContentSize(size.width, size.height)
    for (const shot of shots) {
      for (const dir of shot.dirs || dirs) {
        for (const theme of shot.themes || themes) {
          nativeTheme.themeSource = theme
          try {
            await load(win, { ...shot, dir, theme, capture: "1" })
          } catch {
            await new Promise((r) => setTimeout(r, 500))
            await load(win, { ...shot, dir, theme, capture: "1" })
          }
          await new Promise((r) => setTimeout(r, shot.wait || 1800))
          const image = await win.webContents.capturePage()
          const file = `${shot.view}${shot.suffix ? "-" + shot.suffix : ""}-${dir}-${theme}-${size.name}.png`
          fs.writeFileSync(path.join(CAPTURE_DIR, file), image.toPNG())
          console.log("captura", file)
        }
      }
    }
  }
  win.destroy()
  app.quit()
}

app.whenReady().then(async () => {
  if (CAPTURE_DIR) return captureAll()
  const win = createWindow()
  await load(win, { view: "board", dir: "solido", theme: "light" })
})

app.on("window-all-closed", () => {
  if (!isMac || CAPTURE_DIR) app.quit()
})
