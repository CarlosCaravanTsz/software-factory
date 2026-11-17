# Encaje de kody.codes en la fábrica

Ticket: [#19](https://github.com/CarlosCaravanTsz/software-factory/issues/19) (parte del mapa #1). Investigado el 2026-11-17.

**Pregunta:** ¿qué slot o slots de la fábrica puede llenar kody.codes? En concreto: (1) orchestrator, (2) bóveda de credenciales para los runs, (3) memoria compartida entre harnesses y operator bots, y (4) límites del plan Pro, retención y licencia para proyectos de clientes.

Los términos en negrita siguen [GLOSSARY.md](../../GLOSSARY.md). Este documento parte de lo que ya estableció [Qué es Kody](https://github.com/CarlosCaravanTsz/software-factory/blob/research/kody/docs/research/kody.md) §1 (#4): qué es, sus cinco primitivas, la licencia FSL modificada y el precio base. Para los destinos de integración usa [T3 Code como orchestrator](https://github.com/CarlosCaravanTsz/software-factory/blob/research/t3code-orchestrator/docs/research/t3code-orchestrator.md) (#2) y [Cursor Cloud Agents](https://github.com/CarlosCaravanTsz/software-factory/blob/research/cursor-cloud-agents/docs/research/cursor-cloud-agents.md) (#3).

## Fuentes

Todas son primarias:

- Repo [`kody-hq/kody`](https://github.com/kody-hq/kody), leído en el commit `a993ec60` de `main` (2026-11-17). Se cita como **[K:ruta]**. Base de URLs: `https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/<ruta>`.
- Sitio hosted, leído el 2026-11-17. Se cita como **[W:ruta]** sobre `https://kody.codes`: `/pricing`, `/faq`, `/terms` (actualizados el 2026-09-07), `/privacy` (actualizada el 2026-10-09) y `/for/business`.
- Los datos de T3 Code y Cursor vienen de #2 y #3. Se citan como **[#2]** y **[#3]**.

No se creó cuenta en Kody ni se ejecutó nada contra el servicio. Todo lo que sigue sale de documentación y ADRs del repo. **No verificado** marca lo que esas fuentes no confirman.

## Resumen

| Slot | Veredicto | Por qué |
|---|---|---|
| **Orchestrator** | **No. Sirve como router de triggers.** | Un webhook de GitHub, un cron o un correo pueden correr un package que hace POST al webhook de `schedule_task` de T3 Code o a la API de Cursor. Kody da dedupe por delivery id, cola durable y un tope de 4 deliveries concurrentes por cuenta. Pero solo registra *su propia* invocación: no sabe si el run en T3 o en Cursor está en cola, en curso o terminado. Además, si el export falla, Kody no lo reintenta. T3 y Cursor ya reciben el trigger de GitHub directo, con filtros y dedupe propios [#2][#3]. |
| **Bóveda de credenciales** | **Sí, para llamadas que pasan por Kody. No para los runners.** | El valor nunca entra al código ni al modelo: Kody lo inyecta en el request saliente, solo hacia hosts aprobados y por HTTPS. Las claves privadas firman JWT dentro de Kody. Pero un runner de T3 o de Cursor que necesita un token en su entorno (por ejemplo, para `git push`) solo lo obtiene con `kody run` / `kody secret get`, y eso entrega el valor en claro al proceso. |
| **Memoria compartida** | **Sí, pero solo personal.** | La memoria es de la persona, no de una org (ADR 0072). Todos los harnesses y operator bots conectados *como Carlos* comparten el mismo pool. Cada cliente MCP recibe **acceso total** a la cuenta; no hay scopes OAuth por capability. |
| **Plan Pro / licencia** | **El hosted sirve para trabajo de clientes. El self-host requiere licencia.** | El plan Pro cuesta $12/mes y tiene límites amplios, pero el cron tiene un mínimo de 15 minutos en todos los planes. Ni los términos ni la política de privacidad prohíben el uso comercial, y `/for/business` vende "una org por cliente". La licencia FSL modificada solo permite self-host personal, sin fines de lucro, gratuito o de evaluación (30 días, sin datos reales). |

**Conclusión de encaje:** Kody no llena el slot de orchestrator. Su valor para la fábrica está en tres piezas:

- **Bóveda + gateway** para las llamadas de API que hacen los agentes (ellos ven el nombre del secreto, nunca el valor).
- **Memoria personal portátil** entre Claude Code, Codex, Cursor, OpenCode, Grok Bot y Muse.
- **Pegamento de triggers** para lo que T3 y Cursor no reciben solos: correo entrante, eventos internos de Kody y fan-out entre los dos destinos.

---

## 1. Kody como orchestrator

### 1.1 ¿Puede un trigger de Kody arrancar un run en T3 Code o en Cursor?

**Sí, como "package que hace un POST".** Los cuatro triggers de Kody (job por cron, workflow, webhook entrante y subscription a eventos internos) corren un package propio, "no model in the loop, no tokens spent" [K:docs/guides/triggers.md]. El correo entrante también cuenta como trigger: cada cuenta tiene una dirección de correo, y cada mensaje que llega emite `email.message.received` [K:docs/guides/triggers.md]. Kody documenta exactamente este patrón con el nombre "POST to the webhook": un package recibe el evento y hace POST a la wake URL de un agente, guardada como credencial `url` [K:docs/guides/wake-your-agent.md].

Tres caminos concretos:

| Destino | Cómo lo llama el package | Credencial en Kody |
|---|---|---|
| **T3 Code, webhook de `schedule_task`** | `credential('t3-hook').fetch('', { method: 'POST', body })` contra la URL pública de T3 Connect, que lleva el token en el path [#2]. Si el task de T3 exige HMAC, el package lo calcula con `credential(key).sign({ type: 'hmac', algorithm: 'hmac-sha256', encoding: 'hex', prefix: 'sha256=' })` sin ver el secreto [K:docs/guides/credentials.md]. | `url` para la URL; `secret` (Key) para el secreto HMAC |
| **T3 Code, MCP remoto** | Kody también es **cliente MCP**: con `mcpServerAdd` y OAuth (Client ID Metadata Document, registro dinámico o cliente pre-registrado), las tools quedan como `kody.mcp["t3"].t3_thread_launch(...)` [K:docs/use/mcp-client-servers.md]. T3 acepta OAuth con PKCE de client público y un sign-in de 30 días [#2]. **No verificado:** que el OAuth de T3 complete con la identificación de cliente de Kody, y si T3 entrega refresh token (sin él, la conexión se cae cada 30 días). | conexión `mcp` |
| **Cursor Cloud Agents API** | `credential('cursor').fetch('https://api.cursor.com/v1/agents', { method: 'POST', ... })`. La credencial inyecta el header por defecto (`Authorization: Bearer {value}`), o Basic auth / query si se configura [K:docs/guides/credentials.md]. **No verificado:** el esquema de auth exacto de la API v1 de Cursor; #3 no lo registra y la doc de Cursor no respondió. | `secret` (Key) con host `api.cursor.com` |

Hay un cuarto camino, experimental: un **execution context** en un host de Carlos (`kody connect`). Ahí un package puede ejecutar comandos de shell con `kody.command.run` / `kody.command.start`, por ejemplo para lanzar un harness por CLI. Esos runs tienen un tope de 15 minutos [K:docs/guides/execution-contexts.md]. Está detrás de un flag de experimentos y convierte al host en algo parecido a un runner no desechable. No se evaluó más.

Para `issues.labeled`, el webhook de Kody **no tiene filtros declarativos**. El campo `when` solo sirve para responder challenges de propiedad de URL [K:docs/use/webhooks.md]. El package recibe `{ webhook, request }` y filtra en código por `x-github-event` y `body.label.name`. En T3 los filtros son declarativos (hasta 16) [#2], y en Cursor el trigger "Issue label changed" es nativo [#3].

### 1.2 Garantías: dedupe, cola, concurrencia y reintentos

Todo lo que sigue aplica a webhooks en modo `ack`, el default [K:docs/use/webhooks.md], salvo donde se indica otra cosa.

| Garantía | Qué da Kody | Fuente |
|---|---|---|
| **Autenticación de entrada** | HMAC `sha256`/`sha1` (preset de GitHub: `x-hub-signature-256`, hex, `sha256=`) o `url-secret`. Un webhook que declara HMAC nunca acepta solo el URL secret. Kody genera el secreto HMAC para hooks estilo GitHub y lo registra con `webhookUrlApply`, sin mostrarlo. | [K:docs/use/webhooks.md] |
| **Habilitación** | Publicar no enciende nada. Hasta que una persona aprueba, las deliveries responden `409 enablement_not_on`. El webhook corre *como quien lo aprobó*. | [K:docs/guides/triggers.md] |
| **Dedupe** | Con `replay.deliveryIdHeader: "X-GitHub-Delivery"`, el export corre **a lo más una vez por delivery id**. El "Redeliver" de GitHub queda deduplicado. Sin ese header, cada POST corre. El ledger de idempotencia guarda resultados 90 días. | [K:docs/use/webhooks.md], [K:docs/contributing/architecture/run-records.md] |
| **Cola** | La respuesta `202` llega después de registrar la delivery y encolarla de forma durable. Si la cola falla, Kody responde `503` para que GitHub reintente. Es **at-least-once y eventual**: bajo carga, el estado `accepted` puede durar varios minutos. | [K:docs/use/webhooks.md] |
| **Concurrencia** | Máximo **4 deliveries `ack` simultáneas por cuenta**; el resto espera en `queued`. Hay rate limit por webhook: 60/min por defecto, 600 como máximo. Los workflows concurrentes son 1 en Free y 200 en Pro. | [K:docs/use/webhooks.md], [W:/pricing] |
| **Reintentos** | Solo para fallos **antes** del export (carga del package, crash o kill por memoria/tiempo): cada ~30 s, hasta 10 veces. **Si el export mismo falla, no se reintenta.** Por ejemplo, si T3 está offline y el POST falla, la delivery queda `failed`. | [K:docs/use/webhooks.md] |
| **Presupuesto** | El export en modo `ack` tiene 5 minutos. En `sync` tiene ~90 s y la respuesta HTTP deja de esperar a los 30 s. Cada `fetch` saliente tiene un deadline de 5 minutos. | [K:docs/use/execute.md] |
| **Reintento propio** | Para reintentar el POST a T3 o a Cursor, el export puede delegar en `workflows.create` con `idempotencyKey` igual al delivery id. Los steps reintentan fallos transitorios "up to the engine limit" (cifra **no verificada**). | [K:docs/use/workflows.md] |
| **Cron** | El intervalo mínimo es de **15 minutos en todos los planes**. Hay 5 jobs en Free y 5 000 en Pro. **No verificado:** reintento de un job fallido y qué pasa si dos ticks se solapan. | [W:/pricing], [K:docs/guides/triggers.md] |
| **Eventos internos** | Las subscriptions se entregan por cola con DLQ y 3 intentos ante fallos de infraestructura. Los fallos del handler no se reintentan. También hay un tope de 4 por cuenta. | [K:docs/guides/package-subscriptions.md] |
| **Pausas** | Si quien habilitó el trigger pierde acceso a una credencial o al package, la habilitación se pausa y **los eventos se descartan** hasta que vuelva el acceso. | [K:docs/guides/triggers.md] |

### 1.3 Por qué no es el orchestrator

El glosario pide que el orchestrator "registra cuáles [runs] están en cola, en curso o terminados". Kody registra la *delivery* y la *invocación del package* (Activity, `webhookDeliveryList`; los run records duran unos 30 días o hasta 2 000 por usuario) [K:docs/use/webhooks.md], [K:docs/contributing/architecture/run-records.md]. El run real vive en T3 Code o en Cursor:

- T3 tiene cola en servidor y estados working/waiting/failed/settled [#2].
- La API v1 de Cursor no tiene webhooks de salida [#3].

Para que Kody "sepa" que un run terminó, un workflow tendría que hacer polling del destino y guardar el estado en `packageStorage()`. Eso es construir el orchestrator a mano encima de Kody.

Además, el salto por Kody **no agrega garantías** frente a mandar el webhook de GitHub directo a T3 Code, que ya tiene HMAC, filtros, dedupe de 7 días, coalesce y "Hold webhooks while offline" de 24 h [#2]. Al contrario, agrega un punto de falla sin reintento del export.

Kody sí aporta lo que T3 y Cursor no hacen solos:

- **Correo como trigger:** un operator bot o un cliente reenvía un correo y eso dispara el run.
- **Ruteo en código:** elegir T3 o Cursor según el label o el repo, o hacer fan-out a los dos.
- **Firmar o autenticar** la llamada saliente sin que el emisor tenga el secreto.

## 2. Kody como bóveda de credenciales

### 2.1 Cómo usa una credencial un agente o un package

- **Regla central:** "a credential's value never enters package code or your code." El código nombra la credencial y Kody pone el valor en el request saliente, en la frontera de red, "only for the hosts that credential allows, and only over HTTPS. Agents, packages, logs, and tool output never see it." [K:docs/guides/credentials.md]
- **No existe `secret_get`.** Ninguna capability devuelve un valor; `packageSecrets.get` devuelve solo un placeholder opaco [K:docs/guides/secrets.md].
- **Tipos:**
  - `secret` (Key): placeholder `{{secret:name}}` o `credential(key).fetch`.
  - `oauth`.
  - `mcp`: `callTool`.
  - `url`: la URL completa es el secreto.
  - `login`: Kody intercambia usuario y contraseña por un token de sesión y lo refresca.
  - `signing`: `sign()` devuelve la firma, nunca la clave.

  [K:docs/guides/credentials.md]
- **Dos aprobaciones humanas.** La primera aprueba hosts: un secreto sin hosts aprobados no se envía a ningún lado. La segunda aprueba packages: qué packages pueden usar el secreto (`allowed_packages`). Las dos son web-only: "Agents cannot edit hosts" [K:docs/guides/secrets.md], [K:docs/guides/credentials.md].
- **Placement.** Cada credencial fija en qué parte del request se puede inyectar (headers por defecto; también query, path o body). El gateway rechaza cualquier otra parte con `credential_placement_refused` [K:docs/guides/credentials.md], [K:docs/use/webhooks.md].
- **Locks.** `resourceLock` encierra un secreto o un MCP server en un package. Después de eso, `execute` ad hoc no lo puede tomar prestado [K:docs/guides/secrets.md], [K:docs/contributing/decisions/0080-one-resource-lock-capability.md].
- **Auditoría.** Cada `credential.resolve` se registra. Los eventos de auditoría duran 180 días [K:docs/contributing/decisions/0099-rsa-request-signing.md], [W:/privacy].
- **Execution contexts.** Las llamadas con credenciales salen desde la nube de Kody, nunca desde la máquina [K:docs/contributing/decisions/0083-context-runs-never-see-credential-values.md].

### 2.2 Clave privada de GitHub App

Kody **no tiene un flujo nativo de GitHub App con installation tokens**. Su integración con GitHub es OAuth App, PAT clásico o fine-grained; la búsqueda de código no encontró un intercambio `access_tokens` [K:docs/guides/providers/github.md].

Lo que sí se puede hacer:

1. Guardar el `.pem` como credencial `signing` con host `api.github.com`.
2. Que el package firme el JWT de la App con `sign({ type: 'jwt', algorithm: 'RS256', ... })`. Se admiten `RS*`, `PS*`, `ES*` y `EdDSA` con PEM PKCS#8 [K:docs/guides/credentials.md].
3. Pedir el installation token a `POST /app/installations/{id}/access_tokens`.

La clave nunca sale de Kody. Pero **el installation token (1 h) vuelve en el body de la respuesta y queda en claro en el código del package**. Kody lo advierte: la firma derivada hay que tratarla "like any other bearer token" [K:docs/guides/credentials.md].

**No verificado:**

- Si el JWT queda en claro: la conversión de PKCS#1 (formato en que GitHub entrega el `.pem`) a PKCS#8.
- Si el tipo `login` podría hacer este intercambio sin exponer el token. Su `login_exchange` usa una plantilla de body, no un JWT firmado.

### 2.3 ¿Sirve para los runners?

**Solo si la llamada pasa por Kody.**

- **Agente que llama una API vía Kody.** Un agente en un runner de T3 o de Cursor conectado a Kody puede usar el token de GitHub o de un provider dentro de `execute`, sin ver el valor. Así la fábrica tiene "secretos que el modelo no ve" para las llamadas de API [K:docs/guides/secrets.md].
- **Herramienta del runner que necesita el valor en su entorno.** Es el caso de `git push` a GitHub, `gh`, o la API key de un provider para el harness. Kody solo lo entrega con **local reads**: `kody secret get` / `kody run`, un switch por secreto, apagado por defecto, que solo se enciende desde la web. Funciona solo con un token `kody_at_` por HTTP, nunca por MCP ni desde un execution context. Cada lectura se registra 90 días [K:docs/contributing/decisions/0097-local-secret-reads.md]. En ese momento el valor queda en el proceso y, en la práctica, al alcance del modelo que corre ahí.
- **Runners de Cursor.** Tienen su propia bóveda (Runtime Secrets redactados, OIDC) [#3]. Kody no inyecta nada en la VM de Cursor.
- **`kody auth setup-git`.** Configura credenciales de git solo para los repos de Kody (`https://kody.codes/@owner/name.git`), no para GitHub [K:docs/guides/auth-setup-git.md].

## 3. Kody como memoria compartida

- **Personal, no de equipo.** "Memory is personal-only. One writable pool per person: their personal org." No hay memoria de org ni de equipo, y los agentes no eligen scope al escribir. El conocimiento compartido de una org va en "documented packages and org instructions" [K:docs/contributing/decisions/0072-memory-is-personal-only.md].
- **Entre harnesses sí funciona.** "Say it once in one agent and every other agent connected as you can use it, including when that connection is bound to a team org." `search` agrega solas una o dos memorias relevantes; `execute` lo hace si recibe `memoryContext`. Las escrituras pasan por `metaMemoryVerify` y luego `metaMemoryUpsert` [K:docs/guides/memory.md].
- **Clientes documentados:**

  | Cliente | Cómo se conecta | Fuente |
  |---|---|---|
  | Claude Code | `claude mcp add --transport http -s user kody https://kody.codes/mcp`, luego `/mcp` → Authenticate | [K:docs/use/connect-your-agent.md] |
  | Codex | `codex mcp add kody --url ...` | [K:docs/use/connect-your-agent.md] |
  | Cursor | Plugin oficial | [K:docs/use/connect-your-agent.md] |
  | OpenCode | `opencode mcp add` | [K:docs/use/connect-your-agent.md] |
  | Muse Code | `~/.config/muse/settings.json` y `muse mcp login kody` | [K:docs/use/connect-your-agent.md] |
  | Grok Bot | Plantilla "Kody Bot" o plugin. "Mints its own long-lived Kody CLI credential", instala el CLI y corre `kody auth setup-git`. La doc de Kody lo describe como "Cursor's desktop assistant". | [K:docs/use/connect-your-agent.md] |
  | Muse chat (muse.ai) | No tiene pantalla de MCP. Hay que pre-registrar un **cliente OAuth confidencial** en Kody y pegar Client ID y Secret en el almacén seguro de Muse. La guía recomienda empezar solo con `search` y activar `execute` como opt-in. | [K:docs/guides/muse-chat.md] |

- **Modelo de auth de los clientes MCP:**
  - **OAuth en `/mcp`, con acceso total.** "Approving gives that agent full access to this Kody account — not a limited permission set." [K:docs/use/connect-your-agent.md] Es una decisión de diseño: "Do not add capability-level MCP OAuth scopes" [K:docs/contributing/decisions/0049-no-mcp-capability-oauth-scopes.md]. Cada agente aparece en `/@<slug>/-/agents` y se puede revocar ahí.
  - **Tokens `kody_at_` con scopes**, para la Open API y el CLI. "Kody API tokens do not work on `/mcp`" [K:docs/use/connect-your-agent.md], [K:docs/guides/api-tokens.md].
  - **Profiles (experimento):** identidades acotadas con grants por recurso, expiración y sub-profiles hasta 5 niveles. Un profile no ve memoria "unless a grant includes it". **Los tokens de profile no sirven en `/mcp`**, solo en la Open API o el CLI [K:docs/use/profiles.md].
  - **Runners headless.** El OAuth de MCP termina en un callback a loopback; Codex y OpenCode no tienen device-code para MCP. Para máquinas remotas, la doc remite a `kody login --device` y al CLI [K:docs/use/connect-your-agent.md].
- **Implicación para la fábrica.** Si todos los runners y bots se conectan como Carlos, todos comparten memoria, y cada uno tiene acceso total a la bóveda (sujeto a los locks y aprobaciones de §2). Para un runner con menos privilegio, la herramienta es un profile con token, que pierde MCP y por lo tanto el auto-surface de memoria. **No verificado:** si `execute --local` con token de profile hace auto-surface de memoria.

## 4. Plan Pro, retención y licencia

### 4.1 Límites (página de precios, 2026-11-17)

| Recurso | Free | Pro ($12/mes o $120/año) | Pro + créditos (máx.) |
|---|---|---|---|
| Scheduled jobs | 5 | 5 000 | 5 000 |
| Intervalo mínimo de un job | 15 min | 15 min | 15 min |
| Workflows concurrentes | 1 | 200 | 200 |
| Invocaciones de automatización por día | 1 000 | 10 000 | 200 000 |
| Job runs por día | 500 | 1 500 | 40 000 |
| Fetches salientes por día / semana | 1 000 / 2 500 | 15 000 / 40 000 | 750 000 / 2 000 000 |
| Execute workers únicos por día | 150 | 500 | 25 000 |
| Secretos guardados | 25 | 10 000 | 10 000 |
| Storage durable | 16 MiB | 100 GiB | 100 GiB |
| Correos recibidos por día | 10 | 1 000 | 1 000 |

Fuente: [W:/pricing].

- **Más allá del include:** se cobra de créditos prepagados y, sin créditos, el uso se detiene. "No overage invoices." [W:/pricing], [K:docs/contributing/decisions/0065-org-seats-and-prepaid-credits.md]
- **Orgs:** cada asiento pagado cuesta $12/mes o $120/año y suma el include Pro a un pool compartido de la org. Cada usuario puede tener hasta dos orgs gratis [K:docs/guides/organizations.md], [K:docs/contributing/decisions/0065-org-seats-and-prepaid-credits.md].
- **Sin cifra publicada:** la página no lista límites de webhooks, memoria, credenciales ni conexiones MCP. Los topes de webhook vienen de la doc: 60–600/min por webhook y 4 concurrentes por cuenta [K:docs/use/webhooks.md].

**Contradicción a vigilar:** el FAQ dice "Can my team share one Kody account? No… there is no shared-team workspace" y pide escribir a soporte [W:/faq]. Los docs del repo y `/for/business` describen team orgs con roles, asientos y wallet [K:docs/guides/organizations.md], [W:/for/business]. Lo más probable es que el FAQ esté desactualizado (**no verificado**).

### 4.2 Retención de datos

- **Contenido de la cuenta** (packages, secretos, memorias, jobs, storage): se guarda mientras exista la cuenta [W:/privacy].
- **Registros operativos con plazo fijo:**
  - Workflow runs completados: 90 días.
  - Eventos de auditoría: 180 días.
  - Correos: 365 días.
  - Rollups de uso: 24 meses.

  [W:/privacy]
- **Run records:** unos 30 días o 2 000 por usuario, con un máximo de 200 líneas de log por run [K:docs/contributing/architecture/run-records.md].
- **Ledger de idempotencia:** 90 días [K:docs/contributing/architecture/run-records.md].
- **Webhooks:** los bodies **nunca se guardan**; `webhookDeliveryList` solo guarda metadata [K:docs/use/webhooks.md].
- **Borrado y export:** desde Account settings. Los backups de los subprocesadores siguen sus propios ciclos [W:/privacy].
- **Procesamiento:**
  - Datos procesados en EE. UU., sobre Cloudflare.
  - Subprocesadores: Cloudflare, Stripe, Kit, Sentry y Fathom.
  - Los únicos modelos son los embeddings de Workers AI. Ningún secreto ni token OAuth se manda a esos modelos.
  - No se entrena con los datos.

  [W:/privacy], [K:docs/use/privacy.md]
- **Responsable:** "Kent C. Dodds… is the data controller". No hay DPA publicado ni SLA ("as is", "as available"). La responsabilidad se limita a lo pagado en los últimos 12 meses y la ley aplicable es la de Utah [W:/terms].

### 4.3 ¿La licencia cubre proyectos de clientes?

- **Hosted (kody.codes): sí, con matices.**
  - Los términos solo prohíben spam, ataques o scraping sin permiso, y evadir límites. No restringen el uso comercial [W:/terms].
  - `/for/business` vende el caso de agencia: "Each client gets its own organization… Your agency runs it. Your client owns it." [W:/for/business]
  - Restricción relevante: "Accounts are for individual use; sharing a login is not supported" [W:/terms]. Cada humano o bot de la fábrica que actúe como Carlos usa la cuenta de Carlos. **No verificado:** si conectar varios agentes propios a una sola cuenta cuenta como "compartir login". La doc de producto lo trata como el caso normal [K:docs/guides/memory.md].
- **Self-host: no, sin licencia.**
  - Los usos permitidos son personal, familiar, sin fines de lucro, en el aula, aplicación gratuita y **evaluación interna de hasta 30 días "without using it to process real data or serve real users"**.
  - "Any other use on behalf of an organization, or any commercial use, requires a license" (support@kody.codes) [K:LICENSE].

---

## Encaje propuesto

| Pieza de la fábrica | ¿Kody? | Nota |
|---|---|---|
| Orchestrator | No | Mejor T3 Code o Cursor directo [#2][#3]. |
| Trigger de correo u operator bot sin API | Sí | `email.message.received` → package → POST a T3. |
| Ruteo o fan-out T3 ↔ Cursor | Opcional | Un package con dedupe por `X-GitHub-Delivery`, más un workflow para reintentar. |
| Secretos para llamadas de API de los agentes | Sí | Placeholders, `credential()` y firma JWT. |
| Secretos en el entorno del runner (git push, keys de harness) | Débil | Solo con `kody run`, que entrega el valor en claro. |
| Clave de GitHub App | Parcial | La clave se queda en Kody, pero el installation token queda en claro en el package. |
| Memoria entre harnesses y bots | Sí, personal | Todos conectados como Carlos, cada uno con acceso total. |
| Conocimiento compartido por repo o cliente | No | Kody lo manda a packages e instrucciones de org, no a memoria. |

## No verificado

- El esquema de auth de la API v1 de Cursor y si acepta una idempotency key en `POST /v1/agents`.
- Que el OAuth de MCP de T3 Code acepte a Kody como cliente y si entrega refresh token.
- El tope de reintentos de los steps de workflow ("engine limit"), y el comportamiento de un job cron fallido o solapado.
- Si `login_exchange` puede hacer el intercambio JWT → installation token de una GitHub App sin exponer el token.
- La vigencia del FAQ ("no shared-team workspace") frente a las team orgs.
- Si "accounts are for individual use" choca con conectar muchos agentes o bots a la misma cuenta.
- El auto-surface de memoria por Open API o CLI con token de profile.

## Fuentes

**Repo `kody-hq/kody` @ `a993ec60`:**

- [K:docs/guides/triggers.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/triggers.md)
- [K:docs/use/webhooks.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/use/webhooks.md)
- [K:docs/use/workflows.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/use/workflows.md)
- [K:docs/use/execute.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/use/execute.md)
- [K:docs/guides/package-subscriptions.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/package-subscriptions.md)
- [K:docs/guides/wake-your-agent.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/wake-your-agent.md)
- [K:docs/use/mcp-client-servers.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/use/mcp-client-servers.md)
- [K:docs/guides/execution-contexts.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/execution-contexts.md)
- [K:docs/guides/credentials.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/credentials.md)
- [K:docs/guides/secrets.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/secrets.md)
- [K:docs/guides/providers/github.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/providers/github.md)
- [K:docs/guides/auth-setup-git.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/auth-setup-git.md)
- [K:docs/contributing/decisions/0080-one-resource-lock-capability.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/contributing/decisions/0080-one-resource-lock-capability.md)
- [K:docs/contributing/decisions/0083-context-runs-never-see-credential-values.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/contributing/decisions/0083-context-runs-never-see-credential-values.md)
- [K:docs/contributing/decisions/0097-local-secret-reads.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/contributing/decisions/0097-local-secret-reads.md)
- [K:docs/contributing/decisions/0099-rsa-request-signing.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/contributing/decisions/0099-rsa-request-signing.md)
- [K:docs/guides/memory.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/memory.md)
- [K:docs/contributing/decisions/0072-memory-is-personal-only.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/contributing/decisions/0072-memory-is-personal-only.md)
- [K:docs/use/connect-your-agent.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/use/connect-your-agent.md)
- [K:docs/guides/muse-chat.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/muse-chat.md)
- [K:docs/contributing/decisions/0049-no-mcp-capability-oauth-scopes.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/contributing/decisions/0049-no-mcp-capability-oauth-scopes.md)
- [K:docs/guides/api-tokens.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/api-tokens.md)
- [K:docs/use/profiles.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/use/profiles.md)
- [K:docs/guides/organizations.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/guides/organizations.md)
- [K:docs/contributing/decisions/0065-org-seats-and-prepaid-credits.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/contributing/decisions/0065-org-seats-and-prepaid-credits.md)
- [K:docs/contributing/architecture/run-records.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/contributing/architecture/run-records.md)
- [K:docs/use/privacy.md](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/docs/use/privacy.md)
- [K:LICENSE](https://github.com/kody-hq/kody/blob/a993ec60c026c2eb6e877120bdec4496b7981d88/LICENSE)

**Sitio hosted:**

- [W:/pricing](https://kody.codes/pricing)
- [W:/faq](https://kody.codes/faq)
- [W:/terms](https://kody.codes/terms)
- [W:/privacy](https://kody.codes/privacy)
- [W:/for/business](https://kody.codes/for/business)

**Research previa de la fábrica:**

- [#2] [T3 Code como orchestrator y runner](https://github.com/CarlosCaravanTsz/software-factory/blob/research/t3code-orchestrator/docs/research/t3code-orchestrator.md)
- [#3] [Capacidades de Cursor Cloud Agents y Bugbot](https://github.com/CarlosCaravanTsz/software-factory/blob/research/cursor-cloud-agents/docs/research/cursor-cloud-agents.md)
- [#4] [Qué es Kody y cómo revisaría PRs](https://github.com/CarlosCaravanTsz/software-factory/blob/research/kody/docs/research/kody.md)
