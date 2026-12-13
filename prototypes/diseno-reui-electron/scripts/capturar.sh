#!/usr/bin/env bash
# PROTOTIPO · captura en Electron real (Xvfb en Linux) las combinaciones de la comparativa.
# Uso: scripts/capturar.sh <carpeta-salida> [ESF_CAPTURE_SHOTS JSON] [amplia,compacta]
# En Linux sin GTK instalado: exporta LD_LIBRARY_PATH con una copia local de libgtk-3.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:?carpeta de salida}"
export ESF_CAPTURE_DIR="$OUT"
[ -n "${2:-}" ] && export ESF_CAPTURE_SHOTS="$2"
[ -n "${3:-}" ] && export ESF_CAPTURE_SIZES="$3"
npx vite build >/dev/null
if command -v xvfb-run >/dev/null && [ -z "${DISPLAY:-}" ]; then
  xvfb-run -a -s "-screen 0 1600x1000x24" npx electron electron/main.cjs --no-sandbox
else
  npx electron electron/main.cjs
fi
