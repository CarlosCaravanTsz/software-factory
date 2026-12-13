# PROTOTIPO · Diseño de ESF en Electron con ReUI

Este prototipo es desechable. Responde al ticket «Diseño de ESF · ¿Qué componentes de ReUI y qué estilo visual usaremos en Electron?».

No es código de producción: no se fusiona y vive solo en la rama `prototype/diseno-reui-electron`.

- La matriz de componentes por vista está en [MATRIZ.md](MATRIZ.md).
- Las capturas comparables están en [capturas/](capturas/), con hojas de contacto en [capturas/hojas/](capturas/hojas/).
- Los tokens están en [DESIGN.md](../../DESIGN.md), en la raíz del repositorio.

## Qué hay

Una ventana de Electron sin marco con el shell de ESF y dos direcciones visuales: **A · Sólido tonal** y **B · Glass sutil**. Cada dirección tiene tema claro y oscuro.

Dos ventanas tienen profundidad completa:
- Agent Board: selector, canal e hilo lateral.
- Kanban con una intervención pendiente.

Las demás vistas montan su bloque de ReUI para comprobar la cobertura.

## Barra del prototipo

La barra flotante está abajo en el centro:
- `←` / `→`: cambia de dirección.
- `T`: cambia el tema.
- Selectores de vista y de estado (normal, cargando, vacío, error, desconectado, largo).
- Casilla «opaco»: prueba el respaldo sin transparencia.

## Ejecutar en tu equipo (Windows, macOS o Linux con escritorio)

Electron necesita una pantalla. En un servidor sin escritorio, `npm run esf` se detiene y explica por qué (ver más abajo).

```bash
git clone <repo> && cd software-factory && git switch prototype/diseno-reui-electron
cd prototypes/diseno-reui-electron
npm install
# Licencia ReUI Pro: en .env.local (ignorado por git) o en el entorno de la terminal
#   PowerShell:  $env:REUI_LICENSE_KEY = "…"      bash:  export REUI_LICENSE_KEY=…
npm run instalar-pro        # reinstala los bloques Pro y reaplica los arreglos (solo necesita Node)
# Adaptación local del Kanban (no se publica): cópiala desde la máquina donde está
scp -r <usuario>@<máquina>:<ruta>/prototypes/diseno-reui-electron/src/prototype/pro src/prototype/
npm run esf                 # compila con Vite y abre la ventana de Electron
```

Hay otros dos comandos:
- `npm run esf:dev`: abre Electron contra `npm run dev`, con recarga en caliente.
- `npm run capturar -- <carpeta>`: genera las capturas con Xvfb (solo Linux).

## Probar desde un servidor sin escritorio

`npm run web` sirve el prototipo en el navegador, solo en la IP de Tailscale de la máquina (o en `127.0.0.1`), nunca en todas las interfaces. Así se pueden probar el teclado, el foco, el zoom, el redimensionado, el contenido largo y la desconexión. La zona de arrastre, los controles nativos y el material de ventana (mica o vibrancy) solo se ven en Electron.

## Si `npm run esf` falla

`npm run esf` comprueba esto antes de abrir la ventana:

| Mensaje | Causa | Solución |
| --- | --- | --- |
| «Faltan los bloques Pro» | No se ejecutó `instalar-pro` | `npm run instalar-pro` con la licencia |
| «no tiene pantalla» | Servidor sin escritorio (sin `DISPLAY` ni `WAYLAND_DISPLAY`) | Ejecutarlo en tu equipo, o usar `npm run web` |
| «necesita GTK 3» | Linux sin las librerías de escritorio | `sudo apt install libgtk-3-0 libnss3 libasound2t64` |
| «arranco con --no-sandbox» (aviso) | npm instala `chrome-sandbox` sin setuid root | Aceptable en el prototipo. Para quitarlo: `chown root` y `chmod 4755` |

## Código de pago

El repositorio es público. Los bloques Pro de ReUI son de pago y **no se redistribuyen**:

- `src/components/blocks/` está en `.gitignore`. `npm run instalar-pro` lo reinstala con tu licencia y reaplica los arreglos mínimos de compilación.
- La adaptación del Kanban (`src/prototype/pro/`: el tablero y la intervención de Pino traducida) deriva de `kanban-board-2` y `agent-activity-1` y tampoco se publica. Sin ella, la vista Kanban muestra un aviso. Sus capturas sí están en `capturas/`.
- `REUI_LICENSE_KEY` se lee del entorno o de `.env.local`, que también está ignorado. Nunca va en un archivo versionado.

Las primitivas de ReUI (`src/components/reui/`), los ejemplos `c-*` (`src/components/examples/`) y los componentes de shadcn (`src/components/ui/`) son gratuitos.
