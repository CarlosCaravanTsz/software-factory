// PROTOTIPO · hoja de contactos con capturas etiquetadas, renderizada en Electron (offscreen).
// Uso: electron scripts/hoja.cjs <salida.png> "<título>" <columnas> <img1>::<etiqueta1> <img2>::<etiqueta2> ...
const { app, BrowserWindow } = require("electron")
const fs = require("node:fs")
const path = require("node:path")

const [out, title, cols, ...items] = process.argv.slice(process.argv.findIndex((a) => a.endsWith("hoja.cjs")) + 1)
const columns = Number(cols) || 2
const cells = items.map((it) => {
  const [file, label] = it.split("::")
  return { file: path.resolve(file), label: label || path.basename(file) }
})
const cellWidth = 900
const width = columns * cellWidth + (columns + 1) * 24
const rows = Math.ceil(cells.length / columns)
const height = 96 + rows * (cellWidth * 0.625 + 64) + 24

const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#f3f4f6;font:500 20px/1.3 Inter,system-ui,sans-serif;color:#1c1d1f}
h1{font-size:28px;margin:24px 24px 8px;font-weight:600}
.g{display:grid;grid-template-columns:repeat(${columns},${cellWidth}px);gap:24px;padding:16px 24px}
figure{margin:0}figcaption{margin:0 0 8px;font-size:18px}
img{width:${cellWidth}px;border-radius:12px;box-shadow:0 0 0 1px #0002,0 8px 24px #0001;display:block}
</style><h1>${title}</h1><div class="g">${cells
  .map((c) => `<figure><figcaption>${c.label}</figcaption><img src="file://${c.file}"></figure>`)
  .join("")}</div>`

app.disableHardwareAcceleration()
app.whenReady().then(async () => {
  const tmp = path.join(path.dirname(path.resolve(out)), `.hoja-${process.pid}.html`)
  fs.writeFileSync(tmp, html)
  const win = new BrowserWindow({ width, height: Math.ceil(height), show: false, useContentSize: true, enableLargerThanScreen: true, webPreferences: { offscreen: true } })
  await win.loadFile(tmp)
  await new Promise((r) => setTimeout(r, 1500))
  const image = await win.webContents.capturePage()
  fs.writeFileSync(out, image.toPNG())
  fs.unlinkSync(tmp)
  console.log("hoja", out)
  app.quit()
})
