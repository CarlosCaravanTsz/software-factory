# Matriz de componentes ReUI por vista · ESF en Electron

Esta matriz responde al ticket «Diseño de ESF · ¿Qué componentes de ReUI y qué estilo visual usaremos en Electron?». Para cada vista recoge el registro, la vista previa, el uso, las alternativas y el motivo de la elección.

- **Estilo:** `base-rhea`, es decir, primitivas de Base UI y la variante compacta de luma. Los controles miden h-7, h-8 o h-9 y los botones llevan `rounded-2xl`.
- **Tokens:** vienen de [`DESIGN.md`](../../DESIGN.md), creado a partir del preset saas-premium.
- **Vistas previas:** `https://reui.io/preview/base/<id>`.
- **Plan:** el plan **Pro** desbloquea los bloques Pro, que son de pago y no se redistribuyen. Los ejemplos `c-*` y las primitivas son gratuitos.

## Profundidad del prototipo

| Nivel | Vistas | Qué contiene |
| --- | --- | --- |
| **Profundo** (las 2 ventanas del ticket) | Agent Board (selector, canal e hilo lateral); Kanban con una intervención pendiente | Datos de ESF, español, todos los estados y las dos direcciones visuales |
| **Cobertura** (el resto) | Las otras 13 vistas | El bloque elegido, montado dentro del shell, con sus datos de ejemplo en inglés. Demuestra el encaje y la densidad, no el contenido final |

## Estructura de ventana y navegación

| Vista / estado | Registry id | Vista previa | Uso en ESF | Alternativas evaluadas | Por qué |
| --- | --- | --- | --- | --- | --- |
| Shell de ventana | `app-shell-18` (Pro) solo como patrón; se compone con `sidebar` de shadcn | [app-shell-18](https://reui.io/preview/base/app-shell-18) | Sidebar flotante de 256 px, que se colapsa a iconos; cabecera de 52 px que sirve de zona de arrastre; panel derecho | `app-shell-21`, `app-shell-10`, `app-shell-4`, `c-sidebar-1` (gratuito) | Es el único shell que reúne la sidebar flotante, los canales de trabajo y el panel lateral de tareas sin un chrome de página web. El shell del prototipo se compone con primitivas gratuitas (`sidebar`, `collapsible`, `dropdown-menu`) para no publicar código Pro |
| Selector de proyecto | `dropdown-menu` + `avatar` (shadcn) | — | Elegir «Todos», VE o MA en la cabecera de la sidebar | `combobox`, `@reui/cascader` | Con pocos proyectos, un menú basta. `combobox` queda para cuando haya más de 8 |
| Árbol de canales | `collapsible` + `sidebar-menu-sub` | — | Un Channel por Project y sus Work Items, con la marca «!» cuando hay intervención | `@reui/tree` | `tree` añade selección múltiple que no hace falta. El patrón de `app-shell-18` ya lo resuelve |
| Estado del entorno | `badge` (`success-light`/`warning-light`) | — | Pie de la sidebar: «En línea» o «Sin conexión» | `marker` | Un Badge *light* es la convención de estado de ReUI |
| Panel lateral | `sheet` (por debajo de 1100 px) o columna en flujo | — | Hilo, intervención, evidencia | `resizable` | Se mantuvo sin redimensionar para no introducir controles propios |
| Zona de arrastre y controles nativos | CSS `-webkit-app-region` + `env(titlebar-area-*)` | — | Cabeceras arrastrables y botones *no-drag*. En macOS se reserva un hueco de 78 px para los semáforos; en Windows y Linux, 138 px para `titleBarOverlay` | — | Es nativo de Electron, no un componente. Se documenta en `prototype.css` |

## Agent Board · conversaciones e hilos (ventana 1)

| Vista / estado | Registry id | Vista previa | Uso en ESF | Alternativas | Por qué |
| --- | --- | --- | --- | --- | --- |
| Canal | `message`, `bubble`, `c-message-6`, `c-bubble-2` (gratuitos) | [c-message-6](https://reui.io/preview/base/c-message-6) | Feed del canal #ventanilla con grupos por autor | `ai-chat-9`, `agent-activity-2` | Un canal entre personas y agentes no es un chat con IA. `message` + `bubble` permite tres tonos: ghost para lo normal, tintado para las decisiones y outline para la evidencia |
| Hilo lateral | `frame` + `collapsible` + `c-timeline-4` | [c-timeline-4](https://reui.io/preview/base/c-timeline-4) | «Tarjeta de la Task», «Evidencia vigente» y los mensajes del hilo | `solution-agents-5` (hoja de detalle) | Frame es la superficie de herramienta y no se anida Card dentro de Frame |
| Decisión | `frame` + `button` (un solo primario) + `sonner` | — | «Aprobar PR» o «Pedir cambios» | `alert-dialog` | La decisión es reversible hasta la fusión, así que basta un toast de confirmación |
| Quién actúa | `badge` `-light` + icono lucide | — | «Tú decides» (warning + mano), «Esperando fuera de ESF» (outline + enlace externo), «Bloqueado» (destructive + candado) | `marker` | El texto y el icono acompañan siempre al color, así que el significado no depende solo del color |
| Cargando | `skeleton` | — | Feed con esqueletos | `c-skeleton-5` | El componente de serie basta |
| Vacío | `empty` + `c-empty-1` | [c-empty-1](https://reui.io/preview/base/c-empty-1) | Canal sin mensajes | `empty-state-*` (Pro) | La versión gratuita basta |
| Error | `@reui/alert` destructive + «Reintentar» | — | No se pudo cargar el canal | — | — |
| Sin conexión | `@reui/alert` warning; acciones deshabilitadas | — | Se puede leer, pero no decidir | — | Un estado explícito evita decisiones que se pierden |
| Contenido largo | `message-scroller` | — | Mensajes y nombres largos | — | Probado con la variante `largo` |
| Composer | `input-group` | — | Escribir en el canal | `attachment`, token input (UI SDK) | Aún no se necesitan menciones con fichas |

## Kanban + intervención pendiente (ventana 2)

| Vista / estado | Registry id | Vista previa | Uso en ESF | Alternativas | Por qué |
| --- | --- | --- | --- | --- | --- |
| Tablero | `kanban-board-2` (Pro) sobre `@reui/kanban` | [kanban-board-2](https://reui.io/preview/base/kanban-board-2) | Seis columnas: Pendiente, Autorizada, En curso, Revisión y verificación, Decisión humana y Hecha. Pendiente, Autorizada y Hecha empiezan plegadas | `c-kanban-3` (gratuito), `kanban-board-1`, `-5`, `-6` | Tiene columnas plegables y tarjetas densas. Arrastrar **propone** un cambio y no lo aplica: o se convierte en una propuesta o se revierte con un motivo |
| Tarjeta | `card` + `badge` + `avatar` | — | Proyecto, id mono, quién actúa, etapa, motivo y actor | — | Ordenadas por prioridad: «Tú decides» primero |
| Intervención | `agent-activity-1` (Pro) | [agent-activity-1](https://reui.io/preview/base/agent-activity-1) | Ejecución de Pino en MA-18: una pregunta (redondeo) y una aprobación de riesgo en GitHub | `ai-chat-6`, `agent-activity-2` | Para en los pasos de aprobación con Aprobar, Pedir cambios o Rechazar. Es exactamente la intervención de ESF |
| Aviso | `@reui/alert` warning | — | «N intervenciones esperan tu decisión» | — | — |
| Cargando / sin conexión | `skeleton` / alert, y mover queda bloqueado | — | — | — | — |

## Resto de vistas (cobertura)

| Vista | Registry id | Vista previa | Uso en ESF | Alternativas | Por qué |
| --- | --- | --- | --- | --- | --- |
| Bandeja | `frame` + `item` (composición propia, gratuita) | — | Solicitudes entrantes por Fuente y Remitente | `solution-agents-5` | La Bandeja clasifica y no aprueba. Una lista de Items es más ligera que una cola de aprobación |
| Cola de atención | `solution-agents-5` (Pro) | [solution-agents-5](https://reui.io/preview/base/solution-agents-5) | Todo lo que espera a una persona, filtrado por riesgo, con aprobación en lote | `agent-activity-1` | Combina DataGrid, filtros de riesgo y hoja de detalle. Se le quitó la apertura automática de la hoja |
| Agentes | `solution-agents-1` (Pro) | [solution-agents-1](https://reui.io/preview/base/solution-agents-1) | Estado de la flota de agentes | `solution-agents-3` | — |
| Ejecuciones | `solution-agents-2` (Pro) | [solution-agents-2](https://reui.io/preview/base/solution-agents-2) | Cola de ejecuciones con su estado | `data-grid-*` | — |
| Evidencia de PR | `c-trace-17` + `c-code-block-22` + `c-timeline-4` (gratuitos) | [c-trace-17](https://reui.io/preview/base/c-trace-17) | Traza, diff y cronología de la evidencia vigente | `solution-dev-ops-*` | Con piezas gratuitas basta y no hace falta una consola completa |
| Refinamiento | `ai-chat-9` (Pro) | [ai-chat-9](https://reui.io/preview/base/ai-chat-9) | Conversación de refinamiento con el agente | `ai-chat-6` | **Limitación:** asume `h-svh` y recorta el composer dentro del shell. Se ajustará al aplicarlo |
| Cartera | `dashboard-7` (Pro) | [dashboard-7](https://reui.io/preview/base/dashboard-7) | KPIs y avance por Project | `dashboard-1`, `solution-crm-7` | — |
| Calendario | `event-calendar-2` (Pro) | [event-calendar-2](https://reui.io/preview/base/event-calendar-2) | Hitos y Reuniones | `event-calendar-1` | — |
| Gantt | `gantt-1` (Pro) | [gantt-1](https://reui.io/preview/base/gantt-1) | Plan por fases | `gantt-4` | — |
| Conocimiento | `solution-files-1` (Pro) | [solution-files-1](https://reui.io/preview/base/solution-files-1) | Documentos, ADR y glosario | `rich-text-editor-*` | — |
| Recursos | `data-grid-filtering-2` (Pro) | [data-grid-filtering-2](https://reui.io/preview/base/data-grid-filtering-2) | Catálogo filtrable de recursos | `@reui/data-grid` (gratuito) | — |
| Workflows | `flow-1` (Pro) + `@xyflow/react@12` | [flow-1](https://reui.io/preview/base/flow-1) | Editor de flujos | — | **Limitación:** hay que fijar `@xyflow/react` a la versión 12 |
| Configuración | `settings-7` (Pro) | [settings-7](https://reui.io/preview/base/settings-7) | Cuenta, Harness y entornos | `settings-1`…`16` | — |

## Direcciones visuales

**Veredicto del operador: B · Glass sutil**, con la transparencia limitada al marco de navegación y a las capas flotantes (ver `DESIGN.md`, Elevation). No se descarta ningún bloque de la matriz.

| | A · Sólido tonal | B · Glass sutil |
| --- | --- | --- |
| Fondo de ventana | `muted` plano | `muted` con degradados radiales tenues de `info`, `success` y `warning` |
| Sidebar | `sidebar` opaca | `background` al 58 %, `blur(28px) saturate(1.5)`; el ítem activo sigue sólido |
| Menús y popovers | Opacos | `popover` al 72 % con desenfoque |
| Texto, tarjetas, tablas, evidencia y decisiones | Sólidos | **Sólidos** (el glass nunca llega a ellos) |
| Respaldo | — | Opaco con `prefers-reduced-transparency`, `prefers-contrast: more` o el interruptor «opaco» |
| Nativo | — | macOS `vibrancy: "sidebar"`; Windows `backgroundMaterial: "mica"` |

ReUI no tiene una variante glass: la dirección B se aplica con CSS global sobre los `data-slot` y sin tocar los componentes.

## Pruebas realizadas

| Prueba | Resultado |
| --- | --- |
| `validate_usage` (MCP) | `ok: true`. Todos los items y props existen. `message`, `bubble`, `sidebar`, `empty` e `input-group` son de shadcn y no se comprueban |
| `get_audit_checklist` (MCP) | Revisado: un primario por vista, Badge *light* para los estados, tokens semánticos, `transition-colors`, sin Card dentro de Frame en el código propio |
| Teclado y foco | **Correcto** en la prueba del operador en el navegador (`npm run web`). Las primitivas de Base UI y `@reui/kanban` (dnd-kit) aportan la navegación por teclado y el foco usa el `ring` del token |
| Contraste | Lint de `DESIGN.md`: 0 avisos de contraste. Los estados llevan siempre texto e icono además del color |
| Zoom y redimensionado | **Correcto** en la prueba del operador en el navegador. Ventana mínima de 760×520; por debajo de 1100 px el panel pasa a `Sheet`. Capturas a 1440×900 y 1024×700 |
| Contenido largo, desconexión, carga, vacío y error | Variantes `?state=` capturadas en `capturas/hojas/estados.png` |
| Zona de arrastre y controles nativos | Las cabeceras arrastran y los controles son *no-drag*. Se reservan 146 px a la derecha en Windows y Linux. `capturePage` **no** incluye los controles nativos, así que las capturas no los muestran. **Pendiente** de comprobarlo con la ventana real de Windows y macOS: el operador probó en el navegador, donde no existen |

## Limitaciones encontradas

1. **Versiones sin fijar en el registro.** `flow-1` necesita `@xyflow/react@12`, porque la 13 quitó `useStore`.
2. **TypeScript estricto.** `tsc` sobre todo el proyecto da unos 50 errores, todos en código instalado del registro (tipos `process`, variables sin usar, tipos de `solution-files-1`). El código propio (`src/prototype`, `App.tsx`) compila sin errores y pasa eslint.
3. **`solution-agents-5` abría su hoja modal al cargar.** Ahora empieza cerrada (parche en `scripts/instalar-pro.mjs`).
4. **`ai-chat-9` asume `h-svh`.** Recorta el composer dentro del shell.
5. **`kanban-board-2` anida Card dentro de la columna.** Choca con la regla de no anidar Frame y Card; hay que revisarlo al implementarlo.
6. **Glass.** No existe una variante en ReUI; requiere CSS global sobre los slots.
7. **Linux.** Electron necesita GTK 3. En la máquina de pruebas se extrajo localmente, sin sudo.
8. **Licencia.** El repositorio es público. Los bloques Pro y la adaptación del Kanban (derivada de `kanban-board-2` y `agent-activity-1`) no se publican. `npm run instalar-pro` los reinstala con `REUI_LICENSE_KEY`.
