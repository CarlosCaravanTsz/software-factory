// PROTOTIPO · expone al renderer la plataforma y el cambio de tema nativo (titleBarOverlay).
const { contextBridge, ipcRenderer } = require("electron")

contextBridge.exposeInMainWorld("esf", {
  platform: process.platform,
  setTheme: (theme) => ipcRenderer.send("esf:theme", theme),
})
