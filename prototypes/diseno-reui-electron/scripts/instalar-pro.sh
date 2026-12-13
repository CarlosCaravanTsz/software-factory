#!/usr/bin/env bash
# PROTOTIPO · Reinstala los bloques Pro de ReUI que usa el prototipo y reaplica los
# arreglos mínimos de compilación. El código Pro es de pago y no se redistribuye:
# vive en src/components/blocks/ (ignorado por git). Necesita REUI_LICENSE_KEY en el
# entorno o en .env.local; nunca lo escribas en un archivo versionado.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -n "${REUI_LICENSE_KEY:-}" ] || grep -q '^REUI_LICENSE_KEY=' .env.local 2>/dev/null || {
  echo "Falta REUI_LICENSE_KEY (plan Pro o superior)." >&2; exit 1; }

BLOQUES=(app-shell-18 kanban-board-2 agent-activity-1 solution-agents-5 solution-agents-1
  solution-agents-2 gantt-1 event-calendar-2 flow-1 solution-files-1 data-grid-filtering-2
  settings-7 dashboard-7 ai-chat-9)
for b in "${BLOQUES[@]}"; do
  echo "· @reui/$b"
  npx shadcn@latest add "@reui/$b" -y -o </dev/null >/dev/null
done
# flow-1 está escrito para @xyflow/react 12 (la 13 quitó useStore) y el registro no fija versión.
npm i -E @xyflow/react@12 >/dev/null

python3 - <<'PY'
import pathlib, re
B = pathlib.Path("src/components/blocks")
def patch(rel, old, new):
    p = B / rel; s = p.read_text()
    if new in s: return
    assert old in s, f"no encuentro el ancla en {rel}"
    p.write_text(s.replace(old, new, 1))
# verbatimModuleSyntax: reexportaciones de tipos
patch("solution-agents-5/components/approval-queue-columns.tsx",
      'import { Column, Row, type ColumnDef } from "@tanstack/react-table"',
      'import type { Column, Row, ColumnDef } from "@tanstack/react-table"')
patch("solution-files-1/components/drive-explorer.tsx", "\n  SortingState,", "\n  type SortingState,")
patch("dashboard-7/components/analytics-charts.tsx",
      'import { CSSProperties } from "react"', 'import type { CSSProperties } from "react"')
# La bandeja abría su hoja modal al cargar y tapaba todo el shell.
p = B / "solution-agents-5/components/approval-inbox.tsx"; s = p.read_text()
s = re.sub(r"const \[sheetOpen, setSheetOpen\] = useState\(\s*\(\) => INITIAL_REVIEW_REQUEST !== null\s*\)",
           "const [sheetOpen, setSheetOpen] = useState(false)", s, count=1)
p.write_text(s)
PY
echo "Listo. La vista Kanban usa además una adaptación local (src/prototype/pro/), que no se publica."
