# T3 Code como orchestrator y runner

Investigación para el ticket [#2](https://github.com/CarlosCaravanTsz/software-factory/issues/2) (parte del mapa #1). Fecha: 2026-11-16.

**Pregunta:** ¿Qué puede hacer hoy T3 Code (orchestrator v2, nightly y stable) como orchestrator y runner de la fábrica?

Los términos en negrita siguen [GLOSSARY.md](../../GLOSSARY.md): task, trigger, run, runner, orchestrator, host, provider, harness, operator bot.

## Fuentes

Todas son primarias:

- Repo [`pingdotgg/t3code`](https://github.com/pingdotgg/t3code), leído en el commit `9e32c955` de `main` (2026-11-17). Abreviado **[D:ruta]** para docs y **[S:ruta]** para código fuente, ambos relativos a la raíz del repo.
- Release notes de GitHub Releases, abreviadas **[R:tag]**.
- **Evidencia en vivo [L:tool]**: esquemas de las herramientas MCP `t3-code` que expone esta misma sesión, que corre dentro de T3 Code. Se leyeron con ToolSearch. También se hicieron dos llamadas de solo lectura: `orchestrator_capabilities` y `t3_environment_links`. No se lanzaron threads ni se programaron tasks.

Base de URLs: `https://github.com/pingdotgg/t3code/blob/9e32c95576f75c45d543778900b2186ece9c6711/<ruta>`.

## Resumen

T3 Code ya trae casi todo el **orchestrator** que pide la fábrica:

- **Triggers.** Reloj (interval, hora fija, una vez) y webhook HTTP, con firma HMAC, filtros y dedupe.
- **Runs.** Cada run es un thread de un provider, con cola en el servidor que sobrevive reinicios.
- **Fan-out entre providers.** `delegate_task`, con un child thread por task.
- **Vigilancia de PR.** `watch_pull_request`, que despierta al agente en cada evento.
- **Varios hosts.** Linked environments y `delegate_task` con `target.environmentId`.

Lo que **no** es: un **runner** en el sentido del glosario. Los runs corren en el **host** como el usuario del servidor. La única aislación es un git worktree. El proyecto no es un sandbox del filesystem, y nada se destruye al terminar el run.

Tampoco hay un trigger nativo por label de GitHub. Se arma con un webhook de GitHub hacia un task "On webhook" con filtros sobre `body.label.name`.

## 1. Orchestrator v2: nightly vs stable

- **Orchestrator V2 es stable desde v0.1.0** (2026-10-15). Antes estuvo en Nightly "desde principios de octubre". V2 reescribe cómo arrancan, se detienen, se encolan y se reanudan los turnos, más los subagentes, el trabajo en background, el cambio de provider y la persistencia. En v0.1.0 llegaron `delegate_task`, el MCP de T3 Code, los scheduled tasks y la cola en el servidor. [R:v0.1.0]
- **Stable es un nightly promovido.** "A manual stable release builds the commit of the latest published nightly, not `main` HEAD. Nightly is the release candidate". Nightly se publica con un check programado cada 30 minutos. [D:docs/operations/release.md]
  - Hoy stable **v0.1.10** (publicado 2026-11-17 01:44 UTC) apunta al commit `7d32075e`, el mismo que el nightly `0.1.10-nightly.20261116.4800`. **En este momento nightly y stable son el mismo build.** [R:v0.1.10, R:v0.1.10-nightly.20261116.4800, tag v0.1.10]
- **Hitos por versión stable que importan aquí:**
  - Linked environments y `delegate_task` a otro host en **v0.1.4**, como beta de Labs. Ahí también subió el límite de T3 Connect con T3 Chat Pro y Premier. [R:v0.1.4]
  - Schedules de una sola vez en **v0.1.7**. [R:v0.1.7]
  - Aprobación con T3 Connect del sign-in de agentes externos en **v0.1.9**. [R:v0.1.9]
  - Aprobación de dispositivos nuevos en T3 Connect en **v0.1.10**. [R:v0.1.10]
- **Compatibilidad entre hosts.** Cliente y servidor deben hablar el mismo `ORCHESTRATION_PROTOCOL_VERSION` (hoy 2). Si no, el socket se rechaza con HTTP 426. [D:docs/internals/legacy-orchestration-migration.md]
  - Cambiar de canal (Settings → About → Update track) mueve todas las máquinas conectadas de una vez. Un background service no puede bajar de versión de forma remota: `t3 update --channel stable --allow-downgrade`. [D:docs/user/updating.md]
  - Mezclar canales entre los 4 hosts funciona mientras el protocolo coincida. **No verificado** si hay otras incompatibilidades cuando un nightly adelanta al stable.
- **Las betas de Labs no dependen del canal.** Linked environments sigue como beta en Labs y hay que activarlo en **ambas** máquinas. [D:docs/user/remote-access.md#link-another-environment]

## 2. `delegate_task` entre providers

- **Qué hace.** Crea un child thread propiedad de T3 en cualquier provider o modelo y despacha el prompt. El child recibe **solo** `task` y, opcionalmente, un `role`; el historial del padre no se copia. [D:docs/orchestration-v2/orchestrator-mcp-server.md]
  - Es "the recommended way to combine harnesses", por ejemplo Claude para planear y Codex para implementar. Cambiar de provider a mitad de un thread pierde información. [R:v0.1.0]
- **Parámetros** [L:delegate_task]:
  - `target`: `providerInstanceId`, `driverKind`, `model`, `options` (por ejemplo `{effort:'max'}`), `environmentId` y `projectId`.
  - `mode`: `async` (por defecto) o `wait`, con `timeoutMs` de 10 min por defecto. Un timeout no cancela al child.
  - `isolation`: `shared` (por defecto, el checkout del padre) o `worktree` (un checkout nuevo desde el commit del padre).
  - `runtimeMode`, `interactionMode`, `role` y `clientRequestId` (para idempotencia).
- **Seguimiento.** `task_status` y `task_cancel`. El padre despierta cuando el child termina, con los resultados agrupados. Las preguntas del child llegan al padre por `t3_pending_request`. [D:docs/orchestration-v2/orchestrator-mcp-server.md]
- **No escala privilegios.** El modo del child es igual o más estrecho que el del padre (`runtime_mode_escalation_denied`). Si el provider destino no ofrece el modo pedido, baja al más amplio que sí ofrezca. [D:docs/orchestration-v2/orchestrator-mcp-server.md]
- **Providers de Carlos**, según `orchestrator_capabilities` en vivo en este host [L:orchestrator_capabilities]:

  | Provider (instance) | `canRunChildTask` | Cross-provider | Runtime modes ofrecidos |
  | --- | --- | --- | --- |
  | Claude (`claudeAgent`) | sí | sí | todos |
  | Codex (`codex`) | sí | sí | todos |
  | Cursor (`cursor`) | sí | sí | todos |
  | OpenCode (`opencode`) | sí | sí | approval-required, auto-accept-edits, auto, full-access |
  | Muse Code (`muse`) | sí | sí | approval-required, full-access |

  Grok, Antigravity, fx, Kiro y Pi salen deshabilitados en este host. El doc de diseño enumera los providers con adaptador V2: Codex, Claude Agent SDK, Cursor Agent SDK, Grok, ACP Registry, OpenCode, OpenCode 2, Pi y Antigravity. [D:docs/orchestration-v2/orchestrator-mcp-server.md#provider-support]

  Muse no aparece en esa lista, pero en vivo reporta `canRunChildTask: true`. Su guía dice que "Muse can use T3 Code's tools. If Muse cannot reach them, the turn continues without them". [D:docs/user/providers-muse.md]
- **Límites que importan:**
  - `delegate_task` solo existe para un agente **dentro** de un thread. Requiere un run activo del padre (`parent_not_active`). Un agente externo por MCP no lo tiene: debe usar `t3_thread_launch` más `t3_thread_wait` o `t3_thread_read`. [D:docs/user/outside-agents.md, D:docs/internals/environment-auth.md]
  - Con `target.environmentId` (otro host), el task corre en el checkout del proyecto remoto y **rechaza `isolation: worktree`**. Para tener un worktree en otro host se usa `t3_thread_launch` con `environmentId` y `workspaceStrategy: worktree`. [D:docs/orchestration-v2/orchestrator-mcp-server.md]
  - En OpenCode, **Auto** se comporta como **Supervised**, porque no hay revisor automático. [D:docs/user/providers-opencode.md, D:docs/user/permission-modes.md]
  - Muse solo ofrece **Supervised** y **Full access**. [D:docs/user/providers-muse.md]
  - Cursor en full access desactiva su sandbox. Los modos restringidos lo activan, y en Windows algunos no arrancan. [D:docs/user/cursor.md]

## 3. `schedule_task`: triggers de reloj y webhook

- **Triggers soportados.** `{type:'interval', everyMs}` (mínimo 60 000 ms), `{type:'fixed_time', timeOfDay, weekdays?}` (en la zona horaria del servidor), `{type:'once', runAt}` y `{type:'webhook'}`. Corren "even when no turn is active". [L:schedule_task, D:docs/orchestration-v2/orchestrator-mcp-server.md]
- **Destino de cada run.** `bindToCurrentThread` publica todos los runs en un mismo thread. Con `false`, cada run abre un thread nuevo en el proyecto. `freshSession` comparte el thread pero cada run arranca sin el contexto anterior. [L:schedule_task, D:docs/user/project-settings.md#scheduled-tasks-on-mobile]
- **Configuración guardada.** Cada task guarda `workspaceStrategy` (puede ser `worktree`), `modelSelection`, `runtimeMode` e `interactionMode`. [S:apps/server/src/scheduledTasks/ScheduledTaskService.ts]
  - El tool MCP no expone esos campos: desde MCP se heredan del agente que crea el task. Inferido del esquema [L:schedule_task]; **no verificado** en código del handler.
  - Desde la UI, "Each task runs on the environment you choose, using its project, model, and workspace settings". [D:docs/user/project-settings.md]
- **Si el host está apagado.** Un task `once` corre cuando el host vuelve. Un slot de hora fija que se perdió aparece como fallido. [D:docs/user/project-settings.md, R:v0.1.10 (#34815)]
- **Ejecutar ahora.** `run_scheduled_task_now` requiere un caller full-access o default. Los tasks de webhook no se pueden ejecutar a mano. [L:run_scheduled_task_now, D:docs/user/project-settings.md]
- **Política administrada.** `webhookTasks: false` desactiva los triggers de webhook. [D:docs/user/managed-policy.md]

### Webhook: la puerta de entrada para triggers externos

- **URL pública.** Requiere un túnel administrado de **T3 Connect**: "A public URL needs a T3 Connect managed tunnel; without one, the editor shows only the URL's path". La herramienta lo confirma: "No `webhookUrl`: T3 Connect remote access is off". [D:docs/user/project-settings.md#webhook-automations, L:schedule_task]
  - El relay reenvía `/v1/hooks/:endpointKey/:hookId/:token` al túnel del environment y no verifica ni token ni firma; eso lo hace el environment. [D:docs/internals/t3-connect.md]
  - **No verificado:** si ese path se puede exponer sin T3 Connect, por ejemplo con Tailscale Funnel o un reverse proxy propio.
- **Autenticación del emisor:**
  - El token va en la URL. "Without a signature, anyone with the URL can start a run with any content." **Rotate** reemplaza la URL.
  - Firma HMAC opcional. Para GitHub: header `x-hub-signature-256`, encoding hex, prefijo `sha256=` y el mismo secreto en la configuración del webhook del repo.
  - Ojo: "A signature only proves which service sent the request: a GitHub payload still carries text written by any GitHub user." [D:docs/user/project-settings.md]
- **Prompt con placeholders.** `{{body.path}}`, `{{headers.name}}`, `{{query.name}}`, `{{body}}` y `{{request}}`.
  - Cada valor llega envuelto en `<webhook-data-…>` y marcado como dato no confiable.
  - Los `$`, `@` y `/comando` dentro de los valores se neutralizan con un carácter invisible. [D:docs/user/project-settings.md]
- **Filtros (máx. 16, todos deben cumplirse).** Operadores `equals`, `notEquals`, `startsWith`, `in` y `exists`. Rutas como `headers.x-github-event` o `body.action`, con el comodín `[]` para arrays. [L:schedule_task, D:docs/user/project-settings.md]
  - Los tests incluyen filtros sobre labels de GitHub, por ejemplo `body.issue.labels[].name` con `equals`, `in` y `startsWith`. [S:apps/server/src/scheduledTasks/webhookFilter.test.ts]
- **Dedupe.** Una "Duplicate request key", como `{{headers.delivery-id}}`, ignora repeticiones durante 7 días. Una "Coalesce key" con ventana de 10 a 3600 s agrupa ráfagas. Hay rate limits por task. [D:docs/user/project-settings.md]
- **Host offline.** El emisor recibe un error y nada corre. Con **Hold webhooks while offline**, T3 Connect guarda los requests hasta 24 h y los entrega al volver; el cuerpo queda almacenado fuera de la máquina, en un Durable Object. `maxDeliveryAgeMinutes` descarta los que esperaron demasiado. [D:docs/user/project-settings.md, D:docs/internals/t3-connect.md]

## 4. `watch_pull_request` y auto-settle

- **Cuándo despierta al agente.** Cuando un check falla o espera aprobación de un maintainer, cuando pasan los checks requeridos, cuando otra persona comenta o hace review, cuando hay conflicto, y en github.com cuando la merge queue saca el PR sin mergearlo. Los comentarios de la propia cuenta no lo despiertan. [D:docs/user/source-control.md#linked-pull-requests]
  - Revisa cada 2 minutos. Desde v0.1.9 y v0.1.10 también reacciona a eventos del host y a check suites completados. [D:docs/user/source-control.md, R:v0.1.9 (#33548), R:v0.1.10 (#35709)]
- **Contrato con el agente.** El agente llama `watch_pull_request` y termina su turno. El watch sigue activo después de cada wake. "A wake is not a merge decision. Check readiness yourself." [L:watch_pull_request]
- **Cuándo termina.** Al mergear o cerrar el PR, tras 10 wakes seguidos que solo traen comentarios, tras 8 lecturas fallidas o con Stop. Settle o archive también lo terminan. **Los subagentes no pueden vigilar PRs**; lo hace el thread que delegó. [D:docs/user/source-control.md]
- **Estado del thread.** Un thread vigilado cuenta como "working" mientras haya checks corriendo. Cuando terminan todos, el thread vuelve al inbox: "what happens next is up to a person". Un thread vigilado **nunca** hace auto-settle. [D:docs/user/source-control.md]
- **Auto-settle.** Por defecto un thread se asienta tras 7 días inactivo o cuando se mergea su PR; un PR cerrado también puede asentarlo. Con **Auto-settle merged threads**, un thread se asienta cuando todos sus PRs vinculados son terminales.
  - El trabajo pendiente, las preguntas o aprobaciones abiertas y el trabajo en background lo impiden.
  - Se puede fijar **Never** por thread.
  - Las reglas corren en el servidor aunque las apps estén cerradas. [D:docs/user/thread-sidebar.md, D:docs/user/source-control.md]
- **Merge desde T3.** GitHub, GitLab y Azure DevOps soportan auto-merge con checks pendientes. [D:docs/user/source-control.md]
  - **No encontré** un tool MCP de merge para agentes. El agente puede usar `gh pr merge` en su shell, por inferencia del modo full-access; **no verificado** como flujo soportado.
- **Limpieza al asentar.** Las acciones de proyecto con `runOnSettle` / `stopOnSettle` corren al asentar el thread. Sirven para limpiar el worktree o detener servidores. [D:docs/user/thread-sidebar.md]

## 5. Environments remotos en varios hosts

- **Cómo se conecta un host:**
  - **T3 Connect**: túnel Cloudflare, sin abrir puertos.
  - **LAN**: `t3 up --lan` o `t3 serve --lan`.
  - **Tailscale HTTPS**: `t3 serve --tailscale-serve`.
  - **SSH administrado por el desktop**: inicia o reutiliza un servidor remoto y hace el port forward.
  - Una máquina puede tener varias rutas, y T3 usa la primera que responde. [D:docs/user/remote-access.md]
- **Host headless (VPS).** `t3 up` lo instala como background service. En Linux usa systemd de usuario con lingering, así que arranca al boot y sigue tras cerrar la sesión. [D:docs/user/remote-access.md, D:docs/user/background-service.md]
- **Linked environments (beta de Labs).** Los agentes de un host pueden lanzar, mensajear, esperar y detener threads en otro, responder sus preguntas, y gestionar sus colas, proyectos y scheduled tasks. Se configura con:
  - la UI: Settings → Environments → Linked environments;
  - la CLI: `t3 environment link <address> --pairing-code <code> --access <mode>`;
  - o pidiéndoselo al agente, que muestra una tarjeta con `t3_environment_link`. [D:docs/user/remote-access.md, L:t3_environment_link]
- **Reglas de acceso de un link:**
  - El nivel de acceso del link es el techo. Además, "An agent also never gets more there than its own mode here".
  - Debajo de full access, el link solo puede tocar threads que él mismo inició, ni proyectos ni settings. Tampoco puede crear o cambiar scheduled tasks en el host remoto: `assertNotLinked` lo rechaza. [D:docs/user/remote-access.md, S:apps/server/src/mcp/linkOrigin.ts, S:apps/server/src/mcp/McpToolAccess.ts]
  - Un link full access no tiene esa barrera: "agents still run as this environment's user". [S:apps/server/src/mcp/linkOrigin.ts]
  - Los links duran **30 días** y se renuevan con un pairing code nuevo. [D:docs/user/remote-access.md]
- **Estado en vivo de este host** [L:t3_environment_links]: 3 environments vinculados (`alpha-lab`, `alphabet`, `beta-lab`), los tres `reachable`, `access: full-access` y con expiración 2026-12-12. Con este host suman 4 máquinas, lo que coincide con 3 locales + 1 VPS. **No verificado** cuál es el VPS ni por qué ruta se vinculó cada uno.
- **Load balancing entre hosts.** Existe, apagado por defecto, pero es una preferencia **del cliente** (composer) para threads nuevos creados por un humano. "Preferences are saved separately in each client." No aplica a `delegate_task`, webhooks ni schedules. Esos eligen host explícitamente con `environmentId`; **no verificado** si existe otro mecanismo. [D:docs/user/remote-access.md#balance-new-threads-across-machines]

## 6. ¿Puede un webhook, un label de GitHub o un operator bot abrir un thread? ¿Con qué auth?

Hay cuatro vías, todas documentadas.

| Vía | Quién la usa | Auth | Qué puede hacer | Fuente |
| --- | --- | --- | --- | --- |
| **Webhook de scheduled task** | GitHub, CI o cualquier servicio, incluido un operator bot que hace un POST | Token en la URL, más firma HMAC opcional (recomendada). La URL pública requiere T3 Connect | Inicia un run con el prompt fijo del task y los placeholders del request. Se configura proyecto, modelo, modo y workspace por task. No elige provider por request (el prompt puede pedir que el agente delegue) | [D:docs/user/project-settings.md#webhook-automations] |
| **MCP remoto con OAuth** | Operator bot que hable MCP por HTTP con OAuth (Claude, ChatGPT, Poke, bots propios) | OAuth authorization-code con PKCE, client público. El dueño aprueba en la web de T3 con su cuenta de T3 Connect o con un pairing code de un solo uso (5 min). El nivel es **Read only**, o un techo de runtime mode de Supervised a **Full access**. El sign-in dura **30 días** y se revoca en Settings → Sharing & access. Los agentes sin OAuth o que exigen su propio client ID **no pueden conectarse** | `t3_thread_launch` (con `environmentId`, `projectId` y `workspaceStrategy`), `t3_thread_send`, `t3_thread_wait`, `t3_thread_read`, `t3_thread_list` y `schedule_task`. **Sin** `delegate_task` | [D:docs/user/outside-agents.md, D:docs/internals/environment-auth.md] |
| **CLI `t3 thread` en el host** | Script o bot con shell en el host (por ejemplo vía SSH) | Ninguna: la CLI emite localmente una sesión MCP **full-access** y la revoca al terminar | `t3 thread start <proyecto> "<msg>" [--provider --model --worktree <base> --branch] [--wait --json]`, `send`, `show` y `list` | [D:docs/user/outside-agents.md#scripts-on-the-host, S:apps/server/src/cli/thread.ts] |
| **Humano en un thread** (incluso desde el teléfono) | Carlos | Sesión del dispositivo emparejado | Todo | [D:docs/user/remote-access.md] |

- **Label de GitHub.** **No hay trigger nativo por label.** El código del servidor no tiene integración que escuche labels. Se arma con un webhook del repo hacia un task "On webhook":
  - eventos `issues` o `pull_request`;
  - filtros como `headers.x-github-event` `equals` `issues`, `body.action` `equals` `labeled` y `body.label.name` `equals` `factory:implement`;
  - firma `x-hub-signature-256`;
  - dedupe por `{{headers.x-github-delivery}}`.

  La sintaxis de filtros y los filtros sobre labels están documentados y probados [D:docs/user/project-settings.md, S:apps/server/src/scheduledTasks/webhookFilter.test.ts]. Los nombres exactos de los campos del payload de GitHub (`body.label.name`) vienen de la documentación de GitHub, no de T3, y **no los verifiqué** en una ejecución real.
- **Operator bot vía "T3 Connect".** T3 Connect no tiene una API propia para abrir threads; es el transporte. Hace dos cosas:
  - da la URL pública del webhook y la del endpoint `/mcp`, alcanzable desde la nube;
  - desde v0.1.9 permite aprobar el sign-in OAuth del agente con la cuenta de T3 Connect, sin código. [D:docs/user/outside-agents.md, R:v0.1.9]

  Un bot alojado en la nube **debe** usar la dirección de T3 Connect, porque una dirección Tailscale solo funciona dentro del tailnet. [D:docs/user/outside-agents.md]
- **Superficie de riesgo:**
  - Un pairing token sin `--scope` da **todos** los permisos.
  - `terminal:operate` y `orchestration:operate` equivalen a poder emitirse una sesión completa.
  - Una sesión MCP de cliente externo (`mcp-client`) solo es aceptada en `/mcp`. [D:docs/user/remote-access.md#manage-or-revoke-access, D:docs/internals/environment-auth.md]

## 7. Límite de máquinas de T3 Connect

- **3 máquinas por cuenta** en el plan gratuito; teléfonos y browsers no cuentan. Vincular T3 Chat sube el límite a **10 con Pro** o **100 con Premier**. "T3 Connect is free too, for now." [D:docs/user/faq.md, D:docs/user/remote-access.md#more-machines-with-t3-chat]
- **Consecuencia para Carlos (4 hosts).** Con la cuenta gratis, como máximo 3 hosts tienen T3 Connect. Opciones:
  - T3 Chat Pro.
  - Dejar el cuarto host sin T3 Connect y alcanzarlo por Tailscale, LAN o SSH. `t3_environment_link` acepta "https, Tailscale, LAN or loopback" [L:t3_environment_link]. Ese host no tendría URL pública de webhook ni `/mcp` alcanzable desde la nube.
  - "Deregister" libera el cupo. [D:docs/user/remote-access.md]
- **Disponibilidad.** T3 Connect elimina el túnel de un environment offline tras 5 a 10 minutos, y lo recrea solo cuando el host vuelve, con la misma dirección. [D:docs/user/remote-access.md]

## 8. Modos de permiso y aislamiento de worktrees

- **Modos.** **Supervised**, **Auto-accept edits**, **Auto** (revisión automática del provider) y **Full access**. El valor inicial para threads nuevos es **Full access**. Se puede cambiar por environment o proyecto. [D:docs/user/permission-modes.md]
  - Una managed policy puede poner un techo. [D:docs/user/managed-policy.md]
  - Los modos no impiden que el agente pregunte. [D:docs/user/permission-modes.md]
  - Claude puede pedir aprobación aun en Full access si su configuración lo exige. [D:docs/user/permission-modes.md]
  - "Agents can't approve their own permission requests." [R:v0.1.0]
- **Un run que no espera a un humano (definición de run).** Requiere Full access, o Auto en providers con revisor (Codex, Claude, Cursor). Aun así puede quedar esperando por una pregunta. Si el child pregunta, el padre se entera y puede responder con `t3_pending_request`. [D:docs/orchestration-v2/orchestrator-mcp-server.md]
- **Worktrees.** Un thread puede vivir en su propio worktree:
  - `t3_thread_launch` con `workspaceStrategy: worktree` y `baseRef`;
  - `delegate_task` con `isolation: worktree` (solo en el host local);
  - `t3 thread start --worktree <base>`;
  - `t3_worktree_handoff` para mover el thread actual. [L:t3_thread_launch, L:delegate_task, L:t3_worktree_handoff]

  Los worktrees van en `~/.t3/worktrees`, o en la ruta configurada. Hay limpieza automática por inactividad, settle o merge, apagada por defecto. Los nombres de branch se pueden configurar, con prefijo `t3/` por defecto. [D:docs/user/project-settings.md]
- **El worktree no es un sandbox.**
  - "Projects are organizational boundaries, not filesystem sandboxes." [D:docs/internals/environment-auth.md]
  - Los agentes corren como el usuario del servidor. [S:apps/server/src/mcp/linkOrigin.ts]
  - `source-control:write` "does not restrict what a task does". [D:docs/user/remote-access.md]
  - Solo algunos providers usan su propio sandbox en modos restringidos, por ejemplo Cursor. [D:docs/user/cursor.md]

  Por eso un host con T3 Code **no** cumple la definición de **runner** del glosario: no es desechable y lo que pasa en el run puede sobrevivirlo.
- **Bajar privilegios.** Ningún thread, child o link puede correr con un modo más amplio que el de quien lo inicia. [D:docs/orchestration-v2/orchestrator-mcp-server.md#policy-and-idempotency, D:docs/user/remote-access.md]

## 9. Encaje con el glosario

| Rol de la fábrica | ¿T3 Code lo cubre? | Notas |
| --- | --- | --- |
| **Orchestrator** | Sí, en gran parte | Recibe triggers (reloj, webhook, MCP y humano), arranca runs como threads y registra el estado: cola en el servidor, working, waiting, limited, failed y settled. [R:v0.1.0] Sin dashboard de "runs por task" más allá de **Deliveries** por webhook y el historial de cada scheduled task. **No verificado** si hay una vista agregada. |
| **Trigger** | Sí | Reloj (`interval`, `fixed_time`, `once`), webhook (incluye GitHub con label vía filtros), otro run (`delegate_task`, `t3_thread_launch`) y humano. |
| **Run** | Sí, como thread o child thread | Sobrevive reinicios ("Continue threads after restarts"). Reanuda al resetear un límite de uso. [D:docs/user/updating.md, R:v0.1.0] |
| **Runner** | **No** | Corre en el host, con aislamiento solo de git worktree. Un runner desechable necesita otra capa: contenedor o VM por run. |
| **Host** | Sí | Cada host corre un servidor T3 (environment). Se enlazan con linked environments. |
| **Provider / harness** | Sí | Claude, Codex, Cursor, OpenCode y Muse, todos con `canRunChildTask` en vivo. |
| **Operator bot** | Sí, vía webhook o MCP con OAuth | Grok Bot y Muse pueden poner un label (webhook de GitHub) o abrir un thread por MCP con OAuth. Esto último requiere que el bot soporte MCP remoto con OAuth; **no verificado** para Grok Bot ni para Muse como bot. |

## No verificado

- Si el path del webhook se puede exponer sin T3 Connect (Tailscale Funnel o un proxy propio).
- Si `schedule_task` desde MCP hereda `workspaceStrategy`, `modelSelection` y `runtimeMode` del caller. El código guarda esos campos, pero no leí el handler de servicio completo.
- Que un webhook real de GitHub `issues.labeled` con filtro `body.label.name` dispare un run. No se ejecutó.
- Si Grok Bot o Muse (como operator bot) soportan MCP remoto con OAuth.
- Qué ruta (T3 Connect, Tailscale o LAN) usa cada uno de los 3 links actuales, y cuál es el VPS.
- Si existe un tool MCP o un flujo soportado para que un agente mergee un PR (fuera de `gh` en su shell).
- Si mezclar nightly y stable entre hosts tiene incompatibilidades más allá del protocolo de orquestación.
