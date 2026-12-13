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

## Ejecutar

```bash
npm install
./scripts/instalar-pro.sh   # necesita REUI_LICENSE_KEY (plan Pro); ver más abajo
npm run esf                 # compila con Vite y abre Electron
npm run esf:dev             # con `npm run dev` en otra terminal: recarga en caliente
npm run capturar -- <carpeta> [shotsJSON] [tamaños]   # capturas con Xvfb si no hay pantalla
```

En Linux, Electron necesita GTK 3 (`libgtk-3-0`).

## Código de pago

El repositorio es público. Los bloques Pro de ReUI son de pago y **no se redistribuyen**:

- `src/components/blocks/` está en `.gitignore`. `scripts/instalar-pro.sh` lo reinstala con tu licencia y reaplica los arreglos mínimos de compilación.
- La adaptación del Kanban, `src/prototype/pro/kanban.tsx`, deriva de `kanban-board-2` y `agent-activity-1` y tampoco se publica. Sin ella, la vista Kanban muestra un aviso. Sus capturas sí están en `capturas/`.
- `REUI_LICENSE_KEY` se lee del entorno o de `.env.local`, que también está ignorado. Nunca va en un archivo versionado.

Las primitivas de ReUI (`src/components/reui/`), los ejemplos `c-*` (`src/components/examples/`) y los componentes de shadcn (`src/components/ui/`) son gratuitos.
