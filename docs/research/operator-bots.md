# Operator bots: qué pueden hacer Grok Bot y Muse sobre GitHub y T3

Ticket: #7 (parte del mapa #1). Investigado el 2026-11-16. Fuentes primarias: docs de xAI Grok Bot, docs de Meta Muse Code, docs de T3 Code (`pingdotgg/t3code` en `main`, commit `9e32c95576`), el código de `CarlosCaravanTsz/t3-tots` y `CarlosCaravanTsz/t3-done-notify` leído con `gh api`, y una observación de solo lectura en el host `jarvis`. Lo que no se pudo confirmar en una fuente primaria está marcado **no verificado**. Las fuentes secundarias se marcan como tales.

## Resumen

- **Grok Bot** corre en la nube, en un computer compartido por todos los bots de la cuenta. También puede ejecutar comandos en los hosts de Carlos si se instala su app de escritorio y se permite "Execution on this computer". Tiene routines programadas y routines por evento (GitHub, Slack, webhook) y acepta servidores MCP propios. [1][2][3][8]
- **GitHub y Grok Bot:** las routines pueden dispararse con eventos de GitHub, y existe un conector o plugin de GitHub. Ninguna doc de xAI dice si ese conector crea issues, pone labels o comenta: **no verificado**. Sí puede hacerlo con `gh` en una terminal (la del cloud computer o la de un host), pero eso es inferencia, no algo documentado. [3][9][10]
- **Muse** (el agente personal de Meta) y **Muse Code** (el harness de terminal) son productos distintos. Según el glosario, Muse es operator bot y Muse Code es harness. Muse Code ya es provider en T3. [13][14]
- **GitHub y Muse:** según fuentes secundarias, Muse tiene conector de GitHub para leer repos, hacer triage de issues y revisar PRs. Si puede escribir (crear issues, poner labels, comentar): **no verificado**. Las tareas programadas existen; que haya triggers por webhook o por evento de GitHub: **no verificado**. [19][20][22]
- **T3 desde fuera:** T3 expone un MCP en `https://<environment>/mcp` que solo acepta OAuth. Un bot en la nube solo lo alcanza por **T3 Connect**. Al aprobar el sign-in se elige el nivel: Read only, o de Supervised a Full access. El sign-in dura 30 días y se revoca en **Settings → Sharing & access**. [11][12]
- **¿Pueden Grok Bot o Muse usar ese MCP?** Grok Bot acepta MCP remoto con OAuth Client ID opcional, y T3 rechaza a los clientes que exigen su propio client ID. Si encajan: **no verificado**. Fuentes secundarias dicen que Muse usa registro dinámico (DCR + PKCE), que es lo que T3 espera. Que funcione con T3: **no verificado**. [2][11][23]
- **`t3-tots` no usa el MCP ni T3 Connect.** Son skills de Grok Bot que corren `t3ctl`, `t3q.py` y `t3listen` en cada host a través de la ejecución local de Grok Bot. Hablan con la API interna de T3 en `127.0.0.1` con un token `orchestration:read` + `orchestration:operate` de 90 días. `t3listen` empuja eventos a una routine-webhook de Grok Bot. [24][26][27][28][29]
- **`t3-done-notify`** es un watcher de solo lectura. Cada 60 s revisa threads de T3, Claude Code y Codex, escribe un daybook y manda POST a un webhook cuando algo parece necesitar a una persona. Usa un token `orchestration:read` y nunca despacha mensajes. [30][31][32]
- **Ninguno de los dos repos tiene código propio de Carlos.** Ambos son forks públicos, no privados, sin commits propios y atrasados respecto a upstream (`Deepusleepy/t3-tots`, `TayHCode/t3-done-notify`). En `jarvis` no está instalado ninguno. [33][34]
- **El riesgo mayor:** aprobar a un bot hosted en el MCP de T3 le da esa capacidad a quien opera el servicio ("Anyone who runs that service gets the access"). Con Supervised o más, el bot puede arrancar threads en *todos* los proyectos, y eso equivale a ejecutar código en el host. La alternativa más segura es que el operator bot sea **ticket source** (crea el issue y el label en GitHub) y no trigger directo en T3. [11]

---

## 0. Aclaraciones antes de empezar

- **Muse ≠ Muse Code.** Muse es el agente personal de Meta en app y web, con conectores y tareas programadas. Muse Code es "Meta's coding agent for the terminal and CI": un binario `muse` que corre en un host. [14][18] En la fábrica, Muse es operator bot y Muse Code es harness (GLOSSARY.md).
- **Grok Bot corre sobre infraestructura de Cursor.** Sus docs dicen "OAuth tokens are held on Cursor's connector backend", y la retención de datos sigue los términos de Cursor. [2][4]
- **Los repos "propios" son forks sin cambios.** `CarlosCaravanTsz/t3-tots` es un fork de `Deepusleepy/t3-tots`, creado el 2026-11-13: 0 commits adelante y 3 atrás. `CarlosCaravanTsz/t3-done-notify` es un fork de `TayHCode/t3-done-notify`, creado el 2026-10-19: 0 adelante y 2 atrás. Los dos son **públicos**, aunque el mapa los llama privados. Lo que sigue describe el código upstream tal como está en los forks. [33]

---

## 1. Grok Bot (xAI)

### Dónde corre

- **Cloud computer:** "Your Bots share a persistent cloud computer with a browser, filesystem, and terminal." El computer pertenece a la cuenta, no a cada bot. Archivos, sesiones del navegador y credenciales de CLI se comparten entre todos los bots. El trabajo compartido vive en `/workspace`. [1][2]
- **Hosts propios:** la app de escritorio corre en macOS, Windows y Linux (x64 y Arm64; `.deb`, `.rpm` o AppImage). Un bot ejecuta comandos en un host solo si **Execution on this computer** lo permite. Las opciones son "Ask every time" (default), "Always allow" y "Never allow", y se fijan por host. [6][7][8][4]
- **Planes:** viene con Premium, Super y Ultra de The X Subscription. También se puede vincular SuperGrok, SuperGrok Plus, SuperGrok Heavy o X Premium+, o usar un plan pagado legacy de Cursor. Consume del mismo pool semanal que Cursor y las apps de Grok. [6][7]

### GitHub: issues, labels, comentarios

| Capacidad | Estado | Fuente |
|---|---|---|
| Iniciar una routine con un evento de GitHub | **Sí.** "GitHub, Linear, Sentry, and PagerDuty events" están entre los triggers de routine. Solo dispara la actividad nueva. | [3] |
| Conector o plugin de GitHub | **Existe.** Un foro de Cursor con respuestas de staff habla de un conector de GitHub con PAT y de errores con repos privados; la prensa dice "manage your PRs with GitHub and Origin plugins". Las docs de xAI no lo documentan. | [9][10] (secundarias) |
| Crear issues, poner labels o comentar con el conector | **No verificado.** Ninguna página de docs.x.ai describe las acciones del conector de GitHub. | [2][5] |
| Hacerlo con `gh` en una terminal | **Inferencia, no documentado.** El cloud computer tiene terminal y guarda credenciales de CLI. En un host con ejecución local permitida, el bot corre comandos de shell. Con `gh` autenticado, `gh issue create`, `gh issue edit --add-label` y `gh issue comment` funcionarían, pero ninguna doc de Grok Bot lo describe. | [2][8] |
| Pasar código a un agente | **Sí.** Los bots "hand coding work to Cursor Cloud Agents and attach the results to their reply". | [5] |

### T3: MCP, T3 Connect y CLI en el host

Grok Bot tiene tres caminos posibles hacia T3:

1. **MCP de T3 por T3 Connect.** Grok Bot puede agregar un servidor MCP remoto por HTTPS con *Server URL*, *HTTP headers* opcionales y un *OAuth Client ID* opcional. [2] T3 acepta "Any agent that supports remote MCP servers over HTTP with OAuth", pero "Apps that require their own client ID cannot connect". Un agente hosted debe usar la dirección de T3 Connect. [11] Si Grok Bot completa el OAuth de T3 sin client ID (por discovery o DCR): **no verificado**. Tampoco está verificado que T3 acepte un bearer fijo en *headers* en lugar de OAuth; sus docs solo describen OAuth.
2. **Ejecución local en el host.** Es lo que hace `t3-tots` (§3). En el host, `t3 thread start|send|show|list` usa las mismas herramientas que el MCP "without a sign-in". [11] Un bot con shell en el host puede usarlo sin token. `t3-tots` usa en cambio su propio cliente `t3ctl` contra la API interna. [24]
3. **Webhook de entrada (T3 hacia Grok Bot).** Las routines aceptan `POST` con `Authorization: Bearer <key>`. Un `200` significa que la run arrancó, no que terminó. [3] Este es el canal que usa `t3listen`, y es compatible con el formato de `t3-done-notify`, que también manda `Authorization: Bearer <WEBHOOK_KEY>`. [28][30]

### Routines programadas

- Los horarios se escriben en lenguaje natural ("every weekday at 8:00 AM", "every 2 hours"). Mínimo cinco minutos entre runs. Una routine nueva espera a su primera hora y no corre al crearse. [3]
- Corren en la nube con la laptop cerrada. Tras una ausencia larga, Grok Bot puede preguntar si seguir y pausarlas si nadie responde. [3]
- Límites: 300 runs por hora entre todas las routines, 200 por hora por routine, 50 routines por bot y los 20 registros más recientes por routine. Al pasarse falla con "Automation run rate limit exceeded". Cada run consume uso. [3]
- En trabajo de fondo, las tarjetas de aprobación expiran a los 30 minutos y los correos de una routine quedan como borrador. [4]

### Alcance de permisos

- **Auto Review** revisa cada acción con un modelo. Las reglas son *Allow*, *Ask first* y *Deny*, con un máximo de 20 Allow y 20 Ask first. Para Auto Review, el texto que llega de fuera (correo, web) "doesn't count as your request". [4]
- Los conectores pueden "only what that account can already do". La recomendación es usar cuentas de servicio con alcance acotado. Los secretos van en una tarjeta enmascarada que el modelo no ve. [2][4]
- "Do not use separate Bots as a security boundary." El cloud computer y sus credenciales de CLI se comparten entre bots. [4]
- Un admin de equipo puede exigir Auto Review, imponer reglas y poner un techo a la ejecución local. [4]

---

## 2. Muse (Meta) y Muse Code

### Muse, el agente personal (candidato a operator bot)

Las páginas de Meta (`ai.meta.com/muse` y los artículos del Help Center) se generan en el cliente y no se pudieron leer completas. Lo que sigue sale de extractos del buscador sobre esas páginas, o de fuentes secundarias marcadas.

| Capacidad | Estado | Fuente |
|---|---|---|
| Conector de GitHub | **Existe** según fuentes secundarias: activo desde el 2026-09-29, lee repos, hace triage de issues y revisa PRs. | [22] (secundaria) |
| Crear issues, poner labels o comentar | **No verificado.** La misma fuente dice que Meta "has not published whether Muse can merge a pull request, close an issue, push a change, or create a branch". | [22] |
| Tareas programadas | **Sí**, con un artículo de ayuda dedicado. Las tareas aparecen en *Upcoming* y las aprobaciones se gestionan por tarea. | [20][21] (extracto de buscador) |
| Trigger por evento de GitHub o webhook | **No verificado.** | — |
| Conectores personalizados | **Existen.** Meta no revisa los conectores personalizados ni cómo usan tus datos. | [19] (extracto de buscador) |
| MCP remoto con OAuth | **No verificado en docs de Meta.** Un issue de terceros documenta que Muse se conecta a MCP remotos con DCR (RFC 7591), PKCE S256 y el callback `https://agent.meta.ai/api/hatch/oauth/callback`. Se conecta desde la nube de Meta, así que el servidor debe ser público por HTTPS. | [23] (secundaria) |
| Aprobaciones | Permitir una vez, permitir para esta tarea o permitir siempre esa acción del conector. | [21] (extracto de buscador) |

**Muse y T3:** si Muse hace DCR, cumple lo que pide T3 ("Give it the MCP URL and choose OAuth, and the agent finds the sign-in settings itself"). La URL tendría que ser la de T3 Connect, y la aprobación iría a `agent.meta.ai`, es decir, a Meta. Que funcione: **no verificado**. [11][23]

### Muse Code, el harness (no es operator bot)

- Se instala en un host como binario `muse`. Inicia sesión con `muse login` o con `META_API_KEY`. Tiene un modo headless, `muse exec "<prompt>"` (con `--json` para eventos JSONL). [14][15]
- MCP: `mcp_servers` en settings, con transporte `stdio` o `streamable_http` (`url`, `headers`), y OAuth 2.1 con `muse mcp login <server>`. "MCP tools are not sandboxed." [15]
- Permisos: `--approval-mode` (`on-request`, `untrusted`, `never`). El sandbox deja escribir solo en el workspace y en temp, y la red pasa por proxy por default. `--yolo` quita aprobación y sandbox. [16]
- Las docs no mencionan integración con GitHub ni runs programadas. Programarlo le toca al orchestrator (cron, Actions). [14][15]
- En T3 es un provider: se instala y se hace `muse login` en cada host, y ofrece solo los modos Supervised y Full access. [13] En `jarvis`, `muse` está instalado en `~/.local/bin/muse`. [34]
- Plan: suscripciones de Muse Code (Everyday, High, Power y Maximum Usage) atadas a la API key de la Meta Model API. Solo sirven dentro del CLI. [17]

---

## 3. Qué hacen hoy los repos propios

### `t3-tots` ("Grok Bot companion for T3 Code"), v1.4.34

**Qué es.** Un conjunto de 23 skills (`skills/t3-*`) más herramientas. Las skills están pensadas para Grok Bot; otros agentes (Claude Code, Codex, Cursor) pueden instalarlas con `t3ctl skills install`. [24][25] El README dice: "T3 Tots is unofficial. `t3ctl` and `t3listen` use T3 Code's internal local websocket API, which isn't public or stable". Explica que el MCP oficial todavía no cubre aprobaciones, eventos a webhook, reanudar colas ni recuperación tras límite de uso. [24]

**Qué hace.**

- Estado de threads, preguntas pendientes, threads nuevos, follow-ups, respuestas, reportes, watches, digests y actualizaciones de T3. [24]
- Comandos de `t3ctl`: `new`, `send`, `answer`, `queue`, acciones de thread (`settle`, `archive`, `interrupt`, `stop`, `fork`, `model`, `snooze`, `resume-at-reset`…), tareas programadas de T3 (`tasks --upsert|--enable|--run|--delete`) y lectura de PRs (`prs`, `pr`). [26]
- Ninguna skill ni herramienta crea issues, pone labels ni comenta en GitHub. Solo lee PRs a través de T3. [26]
- Trae siete routines de Grok Bot, todas pausadas: Daily digest, Weekly wrap-up, Waiting-on-you check, Weekly health check, Out-of-date check, Weekly usage estimate y T3 Tots weekly update. [27]
- **Phone answers:** `t3listen` corre en cada host como LaunchAgent, logon task o unidad `systemd --user`. Sigue el stream de eventos de T3 y hace POST a la routine-webhook "T3 questions to chat" de Grok Bot. Los eventos son `request.opened` y `request.resolved`, `thread.finished`, `thread.failed` y `thread.cancelled`, más resúmenes y lotes. La routine contesta desde el chat con `t3ctl answer`. [24][28]

**Dónde corre.**

- Las skills y una "master copy" de las herramientas viven en el box de Grok Bot (`/workspace/t3-tots-tools/`). [26]
- Las herramientas se instalan en cada host con T3 (`~/t3-tots`). Grok Bot las ejecuta ahí con su shell remoto (`ListMachines`, ejecución local). Si no hay host conectado, la skill pide "Install the Grok Bot desktop app on the computer that runs T3 Code". [26][27]

**Cómo autentica.**

- **Con T3:** `t3ctl` lee `server-runtime.json` (solo `host`, `port` y `pid`) y habla con `http://127.0.0.1:<port>`. Usa `Authorization: Bearer <token>`, `/api/orchestration/...` y un websocket en `/ws?orchestrationProtocol=2`. [29]
- El token se emite en el host, tras un sí explícito, con `t3 auth session issue --scope orchestration:read --scope orchestration:operate --ttl 90d --label t3-tots`. Se guarda en un archivo `token` con `umask 077` y se revoca con `t3 auth session revoke <id>`. Esos scopes no alcanzan para settings, archivos, terminales ni para gestionar worktrees. [26]
- `t3q.py` lee `statev2.sqlite` en solo lectura, sin token. [24]
- **Con Grok Bot:** la URL del webhook y el header `Authorization` de la routine se pegan en una ventana de setup en el host y quedan en `listen.json`. Nunca pasan por el chat. [28]
- **Reglas de seguridad propias:** nunca abrir `secrets/`, `*token*`, `*auth*` ni `.env` de T3. En modo delegado, nunca aceptar una aprobación: sin `--user-approved`, `t3ctl answer` responde `NEEDS_USER_APPROVAL`. Instalar solo desde un tag y verificar cada archivo con SHA-256. [24][25][26]
- Los threads que arranca `t3ctl new` corren en **full access** salvo que se pase `--runtime`. [24]

### `t3-done-notify`

**Qué hace.** Un watcher en Python que revisa cada 60 s los threads de T3 listados en `watch.txt` y las sesiones de Claude Code y Codex leídas de sus archivos `.jsonl`. Registra "done" tras 120 s detenido, y "stalled" tras 45 min sin actividad. Escribe un daybook en Markdown. Si la sesión falló, o si el último mensaje parece pregunta o bloqueo (heurística de texto), hace POST JSON al webhook. La entrega es at-least-once, con `Idempotency-Key`. [30]

**Dónde corre.** En cada host, como servicio de usuario: `systemd --user` con `NoNewPrivileges` y `UMask=0077`, o launchd en macOS. [31]

**Cómo autentica.**

- **Con T3:** `T3_URL` (default `http://localhost:3773`; para un servidor remoto pide HTTPS) más un token **solo** `orchestration:read` ya existente. Lo cambia por un ticket en `/api/auth/websocket-ticket` y se suscribe con `orchestration.subscribeShell`. "This tool never dispatches a message, starts a run, or issues or renews a token." [30][32]
- **Con el receptor:** `Authorization: Bearer <WEBHOOK_KEY>`, con el archivo `env` en modo 600. [30][31]
- No toca GitHub. [30]

**Estado en los hosts.** En `jarvis` no hay instalación de `t3-tots` (`~/t3-tots`) ni de `t3-done-notify` (`~/.config/t3-done`, unidad systemd). Corre `t3code.service`, con T3 Connect activado y LAN desactivado. Los otros tres hosts no se revisaron: **no verificado**. [34]

---

## 4. Las rutas de un operator bot hacia la fábrica

| Ruta | Rol en el glosario | Auth | Qué alcanza | Riesgo |
|---|---|---|---|---|
| **A. GitHub:** el bot crea el issue y pone el label | Ticket source | Conector de GitHub o `gh` con PAT | Solo GitHub. El orchestrator decide qué corre. | Bajo: un PAT de grano fino limitado a issues de repos concretos. |
| **B. MCP de T3 por T3 Connect** | Trigger directo | OAuth de T3 con nivel elegido, 30 días | Read only: leer todo. Supervised o más: arrancar, mandar y detener threads en **todos** los proyectos. | Alto: el token lo guarda el servicio del bot. [11] |
| **C. Shell en el host** (`t3-tots`, `t3 thread`) | Trigger directo | Ejecución local de Grok Bot más un token `orchestration:operate`, o ningún token con `t3 thread` | Todo lo que el usuario del host puede hacer en una shell. | Máximo: shell remota desde la nube. |
| **D. Webhook T3 → bot** (`t3listen`, `t3-done-notify`) | Observabilidad / notificación | Bearer de la routine | Saca contenido de threads hacia la nube del bot. | Medio: fuga de contenido, no de control. |

---

## 5. Riesgos de dejar que un bot en la nube llegue a un T3 privado

1. **El operador del servicio hereda el acceso.** En T3: "For a hosted agent, approval goes to that service… Anyone who runs that service gets the access." Con Grok Bot, el token OAuth queda en el backend de conectores de Cursor. Con Muse, en Meta (`agent.meta.ai`, no verificado). [2][11][23]
2. **Desde Supervised, un thread equivale a ejecutar código en el host.** El nivel elegido limita el modo de permisos de los threads que el bot arranca, pero el alcance cubre todos los proyectos del environment. [11] `t3ctl new` arranca en full access por default. [24]
3. **Prompt injection en cadena.** Texto de un issue, un correo o Slack llega al bot, el bot lo manda a un thread de T3, y el thread lo ejecuta. Auto Review de Grok Bot está basado en un modelo: "should complement, not replace, least privilege". [4] `t3-tots` trata el texto de threads y eventos como datos, no como instrucciones. [26]
4. **Ejecución local "Always allow".** Le da al bot una shell sin preguntar en el host. xAI recomienda **Never allow** salvo que haga falta. [4] `t3-tots` necesita esta ejecución para funcionar. [27]
5. **El cloud computer no aísla a los bots entre sí.** Un PAT de GitHub guardado como credencial de CLI lo ven todos los bots de la cuenta. [4]
6. **T3 Connect sin aprobación de dispositivos.** Por default, "any device signed in to your T3 Connect account can open a linked machine". Quien tome la cuenta de T3 Connect entra a todos los hosts vinculados, salvo que se active **Require approval for new devices**. [12] En `jarvis`, T3 Connect está activo. Si la aprobación de dispositivos está activa: **no verificado**. [34]
7. **Contenido de threads hacia terceros.** Los webhooks llevan el último mensaje completo (`t3-done-notify`) o hasta 600 caracteres más metadatos (`t3listen`) a la nube del bot. Grok Bot no soporta Legacy Privacy Mode, y su retención sigue los términos de Cursor. [4][24][30]
8. **Tokens largos.** El token de `t3-tots` (`operate`) dura 90 días; el sign-in MCP, 30 días. Ambos se revocan en el host. [11][26]
9. **API interna inestable.** `t3-tots` y `t3-done-notify` dependen de interfaces internas de T3 que una actualización puede romper. [24][30]
10. **Conectores personalizados de Muse sin revisión de Meta.** [19]

**Mitigaciones que salen de las fuentes:**

- Bots hosted en el MCP con **Read only**, o como mucho Supervised. [11]
- **Require approval for new devices** activado en T3 Connect. [12]
- Ejecución local en "Ask every time" o "Never allow". [4]
- PAT de GitHub de grano fino y conectores con cuentas de servicio. [4]
- Revisar **Settings → Sharing & access** y `t3 auth session list` para revocar accesos. [11][26]

---

## 6. Lectura para la fábrica

- Para la ruta **B** del mapa (label `ready-for-agent`), un operator bot solo necesita escribir en GitHub. Esa es la capacidad menos documentada de los dos bots, y conviene probarla antes de diseñar sobre ella. Un PAT de grano fino con `gh` en el cloud computer de Grok Bot es el camino que menos depende de lo no verificado.
- Para la ruta **A** (thread en T3), el camino oficial es el MCP por T3 Connect. `t3-tots` resuelve el mismo problema con más poder (shell en el host) y con API interna. Hoy no está instalado en `jarvis`.
- `t3-done-notify` cabe como pieza de observability platform o de notificación, y su webhook con Bearer encaja con las routines-webhook de Grok Bot.

---

## No verificado (lista consolidada)

- Las acciones exactas del conector de GitHub de Grok Bot: crear issues, labels, comentarios.
- Si Grok Bot completa el OAuth del MCP de T3 sin client ID propio, o si T3 acepta un bearer fijo por header.
- Las acciones de escritura del conector de GitHub de Muse, y si hay triggers de Muse por evento o webhook.
- Si Muse puede usar el MCP de T3 (DCR y callback reportados solo por terceros).
- Si `t3-tots` o `t3-done-notify` están instalados en los otros tres hosts, y si la aprobación de dispositivos de T3 Connect está activa.

---

## Fuentes

1. xAI, Grok Bot overview: https://docs.x.ai/grok-bot/overview
2. xAI, Computer and apps: https://docs.x.ai/grok-bot/computer-and-apps
3. xAI, Skills, routines and automations: https://docs.x.ai/grok-bot/skills-routines-and-automations
4. xAI, Approvals, security and privacy: https://docs.x.ai/grok-bot/approvals-security-and-privacy
5. xAI, How Grok Bot works: https://docs.x.ai/grok-bot/how-grok-bot-works
6. xAI, Grok Bot FAQ: https://docs.x.ai/grok-bot/faq
7. xAI, Get started: https://docs.x.ai/grok-bot/get-started
8. xAI, Settings and notifications: https://docs.x.ai/grok-bot/settings-and-notifications
9. Foro de Cursor, "Grokbot and GitHub" (secundaria, con respuestas de staff, ago–nov 2026): https://forum.cursor.com/t/grokbot-and-github/170137
10. Tesla North, 2026-10-01 (secundaria): https://teslanorth.com/2026/10/01/grok-bot-coding-tools-cursor/
11. T3 Code, `docs/user/outside-agents.md`: https://github.com/pingdotgg/t3code/blob/main/docs/user/outside-agents.md
12. T3 Code, `docs/user/remote-access.md`: https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md
13. T3 Code, `docs/user/providers-muse.md`: https://github.com/pingdotgg/t3code/blob/main/docs/user/providers-muse.md
14. Meta, Muse Code overview: https://dev.meta.ai/docs/muse-code
15. Meta, Muse Code: extending and automating: https://dev.meta.ai/docs/muse-code/extending
16. Meta, Muse Code: permissions and safety: https://dev.meta.ai/docs/muse-code/permissions
17. Meta, Muse Code: subscriptions: https://dev.meta.ai/docs/muse-code/subscriptions
18. Meta, Muse (solo el título fue legible): https://ai.meta.com/muse/
19. Meta Help Center, "How Muse works with Connectors" (contenido vía extracto de buscador): https://www.meta.com/help/superintelligence/1687253048996149/
20. Meta Help Center, "How to manage reminders and scheduled tasks with Muse" (ídem): https://www.meta.com/help/artificial-intelligence/1484325780075655/
21. Meta Help Center, "How Muse works with your guidance and approval" (ídem): https://www.meta.com/help/artificial-intelligence/1385290430137537/
22. Built with Muse, "How to Use the GitHub Connector in Muse", 2026-10-25 (secundaria, sitio comunitario no afiliado a Meta): https://builtwithmuse.com/blog/muse-github-connector
23. `kagura-ai/memory-cloud#2410`, "accept Meta Muse's DCR callback", 2026-10-27 (secundaria): https://github.com/kagura-ai/memory-cloud/issues/2410
24. `t3-tots`, `README.md`: https://github.com/CarlosCaravanTsz/t3-tots/blob/main/README.md
25. `t3-tots`, `AGENTS.md` y `SECURITY.md`: https://github.com/CarlosCaravanTsz/t3-tots/blob/main/AGENTS.md
26. `t3-tots`, `skills/t3-tots-rules/SKILL.md` (secciones Writes, Grok Bot only, t3ctl, Token, Secrets): https://github.com/CarlosCaravanTsz/t3-tots/blob/main/skills/t3-tots-rules/SKILL.md
27. `t3-tots`, `skills/t3-getting-started/SKILL.md` (secciones 1 y 6): https://github.com/CarlosCaravanTsz/t3-tots/blob/main/skills/t3-getting-started/SKILL.md
28. `t3-tots`, `skills/t3-phone-answers/SKILL.md`: https://github.com/CarlosCaravanTsz/t3-tots/blob/main/skills/t3-phone-answers/SKILL.md
29. `t3-tots`, `tools/t3ctl` (líneas 23–28, 56–60): https://github.com/CarlosCaravanTsz/t3-tots/blob/main/tools/t3ctl
30. `t3-done-notify`, `README.md`: https://github.com/CarlosCaravanTsz/t3-done-notify/blob/main/README.md
31. `t3-done-notify`, `SECURITY.md`, `env.example`, `t3-done-notify.service`: https://github.com/CarlosCaravanTsz/t3-done-notify
32. `t3-done-notify`, `t3ctl` (líneas 32 y 74–103): https://github.com/CarlosCaravanTsz/t3-done-notify/blob/main/t3ctl
33. GitHub API, `repos/CarlosCaravanTsz/{t3-tots,t3-done-notify}` (`fork`, `parent`, `private`) y `compare` contra upstream, consultado el 2026-11-16.
34. Observación local de solo lectura en el host `jarvis`, 2026-11-16: `t3 status --json` (solo los flags `connect.enabled` y `lan.enabled`), `systemctl --user list-units`, `which t3 muse gh` y `ls` de las rutas de instalación. No se abrió ningún archivo de token ni de configuración.
