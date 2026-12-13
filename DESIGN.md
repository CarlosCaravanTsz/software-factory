---
version: alpha
name: Enterprise Software Factory
description: Escritorio de operación para coordinar personas y agentes en varios Projects. Tranquilo, denso y preciso; tinta sobre casi blanco o casi negro, un solo acento, bordes finos y movimiento breve. Preset saas-premium sobre ReUI base-rhea.
colors:
  primary: "#171717"
  on-primary: "#FAFAFA"
  accent: "#5266EB"
  on-accent: "#FFFFFF"
  error: "#D92D20"
  success: "#12805C"
  warning: "#B54708"
  background: "#FAFAFB"
  surface: "#FFFFFF"
  surface-muted: "#F3F4F6"
  on-surface: "#1C1D1F"
  on-surface-muted: "#646A75"
  border: "#E6E7EA"
  border-strong: "#E4E7EC"
  dark-background: "#08090A"
  dark-surface: "#101112"
  dark-surface-muted: "#161718"
  dark-on-surface: "#F7F8F8"
  dark-on-surface-muted: "#8A8F98"
  dark-border: "#232427"
  dark-border-strong: "#2E2E32"
  dark-accent: "#8796F7"
  dark-error: "#F97066"
  dark-success: "#3CCB7F"
  dark-warning: "#F5B544"
typography:
  headline-display:
    fontFamily: Inter
    fontSize: 56px
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.33
  mono-sm:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.66
rounded:
  none: 0px
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 1, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 12px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    height: 32px
    padding: 12px
  input-default:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    height: 32px
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 16px
  badge:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.sm}"
  table-header:
    backgroundColor: "{colors.surface-muted}"
    textColor: "{colors.on-surface-muted}"
    typography: "{typography.label-sm}"
    height: 36px
  table-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    height: 40px
---

# Enterprise Software Factory

## Overview

ESF es la aplicación de escritorio (Electron, Windows y macOS; web y móvil como PWA) con la que un operador supervisa durante jornadas largas el trabajo de personas y agentes en varios Projects. Agent Board, Kanban, Agentes, Cola de atención y las vistas de planificación representan el mismo trabajo. La interfaz debe dejar claro de un vistazo **quién debe actuar, en qué Project, qué está bloqueado y cuál es la acción principal**. Los datos aportan el interés visual; la decoración no. Se percibe rápida porque es silenciosa.

Base de gusto: preset `saas-premium` (medido en Linear, Attio, Resend, Mercury, Railway, Vercel, Superhuman y Granola; evidencia en `saas-ui-kickoff/references/saas-premium.md`). El estilo ReUI `base-rhea` define radios, alturas, rellenos y sombras de los componentes; los tokens de este archivo definen el color, la tipografía y el movimiento.

## Colors

- Los neutros ocupan el 95 % de cada pantalla. `primary` es tinta (#171717): el botón principal es negro en claro y se invierte en oscuro.
- `accent` (#5266EB) marca una sola cosa por vista: anillo de foco, elemento de navegación seleccionado, enlaces o una serie de gráfico. Nunca rellena superficies grandes.
- Los colores de estado (`error`, `success`, `warning`) solo aparecen en estados, mediante variantes de `Badge` y `Alert` de ReUI. Cada estado lleva además icono o texto: nunca se distingue solo por color.
- **Quién debe actuar** es el estado más importante: «Tú decides» usa `warning` con el icono de mano o de alerta; «Esperando fuera de ESF» usa neutro con icono de enlace externo; «Bloqueado» usa `error` con candado. Los agentes y las personas se distinguen por avatar y etiqueta, no por color.
- El texto atenuado usa `on-surface-muted` y cumple 4.5:1. No hay texto más claro.
- El modo oscuro usa los tokens `dark-*`, no una paleta invertida; los bordes pasan a blanco con baja opacidad.
- La identidad de cada Project puede usar un color categórico de la paleta solo en un punto de 8px junto a su nombre, siempre con su par `dark:`.

## Typography

- Una familia: Inter Variable. Mono (JetBrains Mono) solo para código, SHA, ramas, números de issue e identificadores.
- Las pantallas de la aplicación van de 12 a 24px. `headline-display` no se usa en la aplicación.
- Pesos: 400 en el cuerpo, 500 en etiquetas y botones y 600 en encabezados. Nada de 700 o más.
- Los números de tablas, contadores y duraciones usan `tabular-nums`.
- Jerarquía por vista: título de vista `headline-md`, título de sección `label-md` en 600, cuerpo `body-md`, metadatos `label-sm` atenuado.

## Layout

- Unidad de 4px. Controles de 28 a 32px (`size="sm"` en vistas densas; rhea: `h-7` / `h-8`).
- Ventana: barra de título propia de 40px que actúa como zona arrastrable (`-webkit-app-region: drag`); los controles interactivos dentro de ella son `no-drag`. En macOS se reserva el hueco de los semáforos a la izquierda (78px); en Windows los controles nativos superpuestos (`titleBarOverlay`) ocupan 138px a la derecha.
- Shell: barra lateral flotante de 256px (selector de Project, navegación, Channels), panel principal inset y panel lateral derecho redimensionable de 360 a 560px para el hilo o el detalle. Por debajo de 1100px el panel derecho pasa a `Sheet`; por debajo de 860px la barra lateral se pliega a iconos.
- Se agrupa primero con espacio, después con bordes y, en último lugar, con superficies. Nunca se anida una Card en un Frame ni un Frame en una Card.
- Los datos tabulares se muestran siempre con `data-grid` de ReUI, nunca con tablas a mano. Cabecera de 36px y filas de 40px.

## Elevation & Depth

Plano por defecto. La separación viene de bordes de 1px y escalones de superficie (`background` → `surface` → `surface-muted`). Las sombras quedan para las capas flotantes (menús, popovers, diálogos y avisos) y para las Cards de rhea, que ya traen `shadow-sm`.

**Transparencia: dirección B, «glass sutil».** El operador la eligió en el ticket «Diseño de ESF · ¿Qué componentes de ReUI y qué estilo visual usaremos en Electron?». Es una excepción deliberada al preset saas-premium, que no usa glassmorphism.

- **Dónde se permite:**
  - En el marco de navegación, es decir, la barra lateral y la barra de título: fondo `background` al 58 % con `backdrop-filter: blur(28px) saturate(1.5)`.
  - En las capas flotantes (menús, popovers y selects): `popover` al 72 % con desenfoque.
  - Detrás de ellas, el fondo de la ventana es `muted` con degradados radiales muy tenues de `info`, `success` y `warning`. En Electron se usa el material nativo: vibrancy `sidebar` en macOS y Mica en Windows.
- **Dónde no, nunca:** texto, ítems activos de navegación, tarjetas de trabajo, tablas, evidencia, decisiones críticas, diálogos y hojas modales. Todo eso es sólido.
- **Por qué:** el glass solo da profundidad al marco y mantiene el contenido legible. Nada que haya que leer o decidir queda sobre un fondo variable.
- **Respaldo opaco:** con `prefers-reduced-transparency: reduce`, `prefers-contrast: more` o la preferencia del usuario, todo vuelve a ser opaco.
- **Cómo se aplica:** ReUI no tiene variante glass. Se aplica con CSS global sobre los `data-slot` (`sidebar-inner`, `dropdown-menu-content`, `popover-content`, `select-content`), sin tocar el radio, la altura ni el movimiento de los componentes. La referencia es `prototype.css` del prototipo.

## Shapes

- Los radios los define el estilo `base-rhea` (botones `rounded-2xl`, Cards con radio de hasta 24px). No se cambian en los componentes instalados.
- Para elementos propios junto a un control se copian la altura y el radio de ese control. `rounded-full` solo para avatares, puntos de presencia y píldoras.

## Motion & Micro-interaction

- Hover y pulsación: `transition-colors` (150ms). Aparición de capas: 200ms con `cubic-bezier(0.22, 1, 0.36, 1)`. Salida: 150ms.
- Los componentes instalados conservan su movimiento. Como máximo, una entrada por vista y sin escalonar filas.
- Se anima solo `transform` y `opacity`. Hay que respetar `prefers-reduced-motion`, que se traduce en un fundido breve y no en la ausencia total de movimiento.
- Arrastrar en Kanban usa el spring de ReUI (`visualDuration 0.25`, `bounce 0`). Una propuesta ilegal vuelve a su sitio con su motivo en un aviso.

## Voice & Content Strategy

- **Idioma:** español, con los términos de dominio del glosario tal como están (Project, Work Item, Task, Run, Channel, Thread, Agent Board, Cola de atención, Bandeja, Intervención externa, Evidencia).
- **Tono:** preciso, tranquilo y llano. Sin exclamaciones ni entusiasmo de marketing.
- **Mayúsculas:** solo la inicial en encabezados, botones, etiquetas y menús, salvo los términos de dominio.
- **Acciones:** verbo + objeto («Aprobar PR», «Responder y continuar el Run», «Autorizar Task»), nunca «Enviar» ni «OK».
- **Quién actúa:** cada cabecera de hilo, tarjeta y asunto dice quién debe actuar («Tú decides», «Esperando a Orchestrator · Atlas», «Esperando fuera de ESF · T3 Code»).
- **Estados vacíos:** qué va aquí y una acción. **Errores:** qué falló y qué hacer después, junto a la acción.
- **Números y fechas:** separador de miles, unidades con espacio, tiempo relativo en los feeds («hace 3 min») y fechas absolutas en las tablas.

## Components

- **Library:** ReUI (registro shadcn, estilo `base-rhea`). Una sola biblioteca por proyecto; no añadir HeroUI.
- **Surface:** Frame para paneles de herramienta y tablas; Card solo donde el bloque elegido ya la trae (tarjetas de Kanban, Cards del shell rhea). Nunca anidar una en la otra.
- **Icons:** `lucide-react` (iconLibrary de `components.json`). Los Motion Icons de Ultimate solo se usan en la acción principal, si alguna vez se usan.
- **Buttons:** un `primary` por vista para la acción principal; `outline` para el resto; `ghost` en barras de herramientas.
- **Badges:** variantes `-light` de `@reui/badge` para los estados, con icono.
- **Data grid:** `@reui/data-grid` con `@reui/filters`; números alineados a la derecha con `tabular-nums`; cabeceras ordenables con `aria-sort`.
- **Conversación:** `message`, `bubble`, `message-scroller` y `marker` del registro (vía ejemplos `c-message-*` y `c-bubble-*`).

## Composition

Vistas clave elegidas en el prototipo de este ticket (ver la matriz en `prototypes/diseno-reui-electron/MATRIZ.md` de la rama `prototype/diseno-reui-electron`).

| View | Choice | Source | Rejected | Why |
| --- | --- | --- | --- | --- |
| Estructura de ventana | Sidebar flotante de 256 px y cabecera arrastrable, compuestas con `sidebar` | `app-shell-18` (patrón) | `app-shell-21`, `app-shell-10`, `app-shell-4`, `c-sidebar-1` | Une canales de trabajo y panel lateral sin chrome de página web |
| Agent Board | Canal con `message` + `bubble`, hilo en `frame` con `c-timeline-4` | `c-message-6`, `c-bubble-2` | `ai-chat-9`, `agent-activity-2` | Es un canal entre personas y agentes, no un chat con IA |
| Kanban | `kanban-board-2`; mover una tarjeta solo propone el cambio | `kanban-board-2` | `c-kanban-3`, `kanban-board-1`, `-5`, `-6` | Columnas plegables y tarjetas densas |
| Intervención | `agent-activity-1` en el panel lateral | `agent-activity-1` | `ai-chat-6` | Se detiene en preguntas y aprobaciones con Aprobar, Pedir cambios o Rechazar |
| Cola de atención | `solution-agents-5` (la hoja de detalle empieza cerrada) | `solution-agents-5` | `agent-activity-1` | Cola por riesgo con aprobación en lote |
| Evidencia de PR | `c-trace-17` + `c-code-block-22` + `c-timeline-4` | ejemplos gratuitos | `solution-dev-ops-*` | Las piezas gratuitas bastan |
| Resto de vistas | Ver la matriz | — | — | — |

## Do's and Don'ts

- Do: un uso del acento y un botón primario por vista.
- Do: decir siempre quién debe actuar, en qué Project y qué está bloqueado, con texto e icono además del color.
- Do: estados de carga, vacío, sin resultados, error y desconexión en cada región de datos, con texto y datos reales.
- Don't: degradados, brillos ni texto con degradado. La única excepción es el tinte tenue del fondo de ventana detrás del glass (ver Elevation). La transparencia solo se permite donde lo diga esa sección.
- Don't: etiquetas sobre los encabezados ni barras de color en el lateral de las tarjetas.
- Don't: cambiar el radio, la altura, el relleno o el movimiento de un componente instalado.
- Don't: animar propiedades de layout ni superar 250ms en la respuesta a una interacción.
