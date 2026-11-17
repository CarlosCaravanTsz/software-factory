# Capacidades de Cursor Cloud Agents y Bugbot

Ticket: #3 (parte del mapa #1). Investigado el 2026-11-16 contra la documentación oficial de Cursor (`cursor.com/docs`, `cursor.com/help`, `cursor.com/pricing`, `cursor.com/changelog`, blog de Cursor). Cada afirmación lleva su fuente. Lo que las fuentes no confirman está marcado **no verificado**.

Vocabulario según `GLOSSARY.md`: **task**, **trigger**, **run**, **runner**, **orchestrator**, **provider**, **harness**.

## Resumen

- Cursor ya es un **orchestrator** completo para su propio **harness**: recibe **triggers** (comentario `@cursor`, Slack, Linear, API, Automations con cron, webhooks y eventos de GitHub), arranca cada **run** en un **runner** desechable (una microVM Firecracker por agente) y registra su estado.
- **Sí se puede disparar desde un label de GitHub sin GitHub Actions**: las Automations tienen el trigger nativo **Issue label changed** (y **Pull request label changed**).
- Los PRs los abre Cursor en una rama `cursor/...`, con commits de `Cursor Agent <cursoragent@cursor.com>`. Los agentes que Cursor creó intentan arreglar solos los fallos de CI (solo GitHub Actions, en Teams y Enterprise).
- Bugbot hace review automatizada en cada push, se configura con `.cursor/BUGBOT.md` y `.cursor/config/bugbot.yaml`, tiene Autofix (lanza un Cloud Agent) y desde mayo de 2026 se cobra por uso (~$1.00–1.50 por review en promedio).
- Requiere plan **Premium ($30/mes) o superior**. Free y Plus no incluyen Cloud Agents, Automations ni Bugbot.

## 1. Cómo se dispara un run (triggers)

### Disparo manual o conversacional

Fuentes: [Cloud Agents](https://cursor.com/docs/cloud-agent.md) y [Help: Cloud Agents](https://cursor.com/help/ai-features/cloud-agents.md).

| Origen | Mecanismo |
| :-- | :-- |
| Cursor Desktop | Elegir **Cloud** en el selector bajo el input del agente |
| Web / PWA / iOS | `cursor.com/agents` y la app de iOS |
| GitHub | Comentar `@cursor` en un PR o un issue |
| Bitbucket Cloud | Comentar `@cursor` en un PR |
| Slack | `@Cursor [prompt]`, con opciones `repo=`, `branch=`, `model=`, `autopr=false`, `env=`, `pool=`, `channel=` ([Slack](https://cursor.com/docs/integrations/slack.md)) |
| Linear | Asignar el issue a "Cursor" o mencionar `@Cursor` en un comentario; acepta `[repo=...]`, `[model=...]`, `[branch=...]` ([Linear](https://cursor.com/docs/integrations/linear.md)) |
| API | `POST /v1/agents` ([Cloud Agents API](https://cursor.com/docs/cloud-agent/api/endpoints.md)) |

En los docs de Self-Hosted, el handle de GitHub aparece como `@cursoragent` (`@cursoragent pool=<name> ...`) ([Team Pools](https://cursor.com/docs/cloud-agent/self-hosted/pool.md)), mientras que el resto de la documentación usa `@cursor`. **No verificado** si los dos funcionan.

En Slack y Linear, mencionar `@Cursor` en un hilo que ya tiene un agente le manda un follow-up a ese agente ([Slack](https://cursor.com/docs/integrations/slack.md), [Linear](https://cursor.com/docs/integrations/linear.md)).

### Automations: triggers por evento y por reloj

Fuente: [Automations](https://cursor.com/docs/cloud-agent/automations.md). Una automation es una **task** definida una vez (prompt + trigger + herramientas + repo + modelo). Cada disparo crea un Cloud Agent, o sea un **run**. Una automation puede tener varios triggers y corre cuando dispara cualquiera.

- **Scheduled**: presets o expresión cron. Puede correr con retraso, pero nunca antes de la hora indicada.
- **Source control (core, en GitHub, GitLab y Bitbucket Cloud)**: Draft opened, Pull request opened, Pull request pushed, Pull request merged, Push to branch, Comment added (comentario top-level en un PR).
- **Exclusivos de GitHub**: **Pull request label changed**, **Issue label changed** (label agregado o quitado de un issue que no es PR; "a specific label, or any label"), CI completed, Issue comment, PR review comment, PR review submitted, Review thread updated, Workflow run completed (solo runs de Actions disparados por `push`).
- **Slack**: New message in channel, Emoji reaction, Channel created. Solo ven canales públicos.
- **Webhook**: endpoint HTTP privado con API key. Hay que guardar la automation antes de obtener la URL.
- **Linear**: Issue created, Status changed (con filtro de estado destino), End of cycle.
- **Sentry** y **PagerDuty**: eventos de issue o incidente.
- Los triggers de PR **no corren sobre PRs abiertos desde forks**, salvo *Pull request merged*.
- Herramientas disponibles: abrir PR (activa por defecto), comentar en un PR (con aprobación opcional), pedir reviewers, Send to Slack, leer Slack, MCP, Memories (persistentes entre runs, `MEMORIES.md`) y computer use.
- Además de las automations propias hay tres que gestiona Cursor: Bugbot, Security Review / Vulnerability Remediation y PR Routing & Approval ([Approval agents](https://cursor.com/docs/approval-agents.md)).
- Se pueden crear desde la UI, con la skill `/automate`, con plantillas del Marketplace o con el proveedor de Terraform (`cursor_platform_workflow`). La API v1 solo lista y lee automations y cambia su modelo; **no verificado** que pueda crearlas ([API: Automations](https://cursor.com/docs/cloud-agent/api/endpoints.md)).

### ¿Se puede disparar desde un label de GitHub sin GitHub Actions?

**Sí.** El trigger **Issue label changed** es nativo de las Automations y llega por la GitHub App de Cursor, sin workflow de Actions ([Automations › GitHub triggers](https://cursor.com/docs/cloud-agent/automations.md)). Condiciones:

- Para triggers de source control hay que especificar el repo ([Automations › Triggers](https://cursor.com/docs/cloud-agent/automations.md)).
- La GitHub App de Cursor tiene que estar instalada en la org/repo y tiene permiso de Issues ([GitHub](https://cursor.com/docs/integrations/github.md)).
- La alternativa con Actions también existe: instalar el Cursor CLI en un job y correr `agent -p "..."` con `CURSOR_API_KEY` ([GitHub Actions](https://cursor.com/docs/cli/github-actions.md)). Ahí el runner es el de GitHub Actions, no una VM de Cursor.

**No verificado**: qué contexto exacto del issue (título, cuerpo, comentarios) recibe el prompt de la automation cuando dispara el label, y si se puede filtrar por más de un label en un mismo trigger.

### Subscriptions: el agente se despierta con eventos

Un agente puede suscribirse a eventos de GitHub (actividad de un PR, resultado de CI de una rama), Slack, Linear o timers. Termina su turno y despierta cuando llega el evento, en la misma conversación. Una suscripción dura máximo 180 días. **No disponible** para agentes de service account, lo que incluye las automations con *Run as: Service account* ([Capabilities › Subscriptions](https://cursor.com/docs/cloud-agent/capabilities.md)).

Esto choca con la regla del glosario de que "un run nunca espera a un humano". En Cursor, el agente es durable y cada evento crea un run nuevo sobre la misma conversación ([API: Send a follow-up](https://cursor.com/docs/cloud-agent/api/endpoints.md)).

## 2. Runner: dónde corre y cómo se configura

### Runner gestionado por Cursor

- Cada agente corre en **su propia VM**, sobre microVMs **Firecracker**, en una cuenta de AWS separada del resto de Cursor ([Security overview](https://cursor.com/docs/cloud-agent/security.md)).
- Máquinas **Ubuntu** x86_64/amd64. Para arm64 hay que usar self-hosted ([Setup](https://cursor.com/docs/cloud-agent/setup.md), [Choose runtime](https://cursor.com/docs/cloud-agent/self-hosted/choose-runtime.md)).
- Ciclo de vida: Start → Provision (VM + clone) → Run → Persist → Hand off (push + PR) → Recycle. La VM hiberna y luego se borra por timers cuando el run queda inactivo ([Security overview](https://cursor.com/docs/cloud-agent/security.md)). Es un **runner** desechable en el sentido del glosario.
- Recursos: "a default VM profile with limited memory and CPU". En Enterprise se pueden subir pidiéndolo a soporte ([Setup › Resource limits](https://cursor.com/docs/cloud-agent/setup.md)). **No verificado**: CPU, RAM y disco concretos, y el tiempo máximo de un run.

### Entorno

Fuentes: [Setup](https://cursor.com/docs/cloud-agent/setup.md) y [Builds](https://cursor.com/docs/cloud-agent/builds.md).

- Tres formas de definirlo: setup guiado por un agente (recomendado), un **snapshot** guardado, o un **Dockerfile** referenciado desde `.cursor/environment.json` (`build.dockerfile`, `build.context`, `install`; [schema](https://www.cursor.com/schemas/environment.schema.json)).
- `install` corre en segundo plano al crear un **Build** (timeout por defecto de 90 min, configurable de 5 a 300). Tiene que ser idempotente. Un Build exitoso guarda el estado del disco y los agentes nuevos arrancan de él.
- `start` y `terminals` (en tmux) levantan procesos al arrancar: Docker, bases de datos, dev servers.
- Hay entornos multi-repo; el changelog del 16 de octubre de 2026 habla de hasta 300 repos ([Changelog](https://cursor.com/changelog)). También existe `repositoryDependencies` para dar acceso git a repos extra.
- Corren los hooks de `.cursor/hooks.json`, las skills del repo, los plugins del marketplace del team y servidores MCP (HTTP y stdio, con OAuth) ([Cloud Agents](https://cursor.com/docs/cloud-agent.md), [Help](https://cursor.com/help/ai-features/cloud-agents.md)).

### Secrets

Fuentes: [Secrets & Network](https://cursor.com/docs/cloud-agent/security-network.md) y [Setup](https://cursor.com/docs/cloud-agent/setup.md).

- Se cargan en la pestaña **Secrets** del dashboard de Cloud Agents. Se cifran con KMS en reposo y en tránsito, y se inyectan como variables de entorno al arrancar. Los agentes que ya están corriendo no ven secrets nuevos.
- Hay tres tipos: **Environment Variable** (el agente la ve), **Runtime Secret** (se redacta como `[REDACTED]` en tool output, transcript y commits) y **Build Secret** (solo para el `docker build`, vía `--mount=type=secret`).
- Alcance: team/usuario o **por entorno**. Los secrets por entorno nunca llegan a máquinas self-hosted.
- Por API se pueden pasar `envVars` por sesión (máximo 50, en beta; si no está habilitado se ignora sin error) ([API](https://cursor.com/docs/cloud-agent/api/endpoints.md)). También existen endpoints para gestionar secrets de team, de entorno y personales.
- Hay **tokens OIDC** de corta vida desde un socket local de la VM, para asumir roles en la nube sin llaves de larga duración ([Capabilities](https://cursor.com/docs/cloud-agent/capabilities.md)).
- Red: Allow all / Default + allowlist / Allowlist only, por usuario, team o entorno. Tailscale y Cloudflare Tunnel funcionan dentro del entorno ([Settings](https://cursor.com/docs/cloud-agent/settings.md)).

### Runners propios (Self-Hosted Machines)

Fuentes: [Self-Hosted](https://cursor.com/docs/cloud-agent/self-hosted.md) y [Choose runtime](https://cursor.com/docs/cloud-agent/self-hosted/choose-runtime.md).

- Cursor sigue ejecutando el loop del agente, la inferencia y la planeación. El worker propio ejecuta edits, terminal, computer use y MCP locales. Solo necesita HTTPS saliente, sin puertos de entrada.
- **My Machines**: worker personal (`agent worker`), atado a un usuario y a un repo. En un team requiere que un admin active **Allow Personal Machines** o **Allow Self-Hosted Machines**. **No verificado** si está disponible en planes individuales Premium.
- **Team Pools**: flota con service account, labels, autoscaling y Kubernetes. Requiere **Enterprise**.
- Costo: el modelo se paga igual. Con self-hosted, además, la máquina corre por tu cuenta ([Self-Hosted › Cost](https://cursor.com/docs/cloud-agent/self-hosted.md)).

## 3. Modelos (provider)

- Los Cloud Agents usan "a curated selection of models", con tamaño de contexto seleccionable ([Cloud Agents › Models](https://cursor.com/docs/cloud-agent.md)). La lista vigente se obtiene con `GET /v1/models`. Si no se especifica, se usa el default del usuario, luego el del team y luego el del sistema ([API › List Models](https://cursor.com/docs/cloud-agent/api/endpoints.md)).
- Hoy Cursor se vende dentro de **The X Subscription** (Grok + Cursor + X). El pool semanal incluido cubre los modelos propios: **Grok 4.7, 4.6, 4.5 y Composer 2.5**. Los modelos de terceros (Claude, GPT, Gemini, GLM, Kimi, DeepSeek, Muse) **no están incluidos**: se pagan a precio de lista de la API desde crédito prepagado, y solo en Premium o superior ([Models & Pricing](https://cursor.com/docs/models-and-pricing.md)).
- En Teams y Enterprise se suma el **Cursor Token Rate** de $0.25/M tokens a los modelos de terceros elegibles ([Models & Pricing › Cursor Token Rate](https://cursor.com/docs/models-and-pricing.md)).
- Las Automations siempre corren en Max Mode con la ventana de contexto máxima ([Automations › Billing](https://cursor.com/docs/cloud-agent/automations.md), [API › Change an automation's model](https://cursor.com/docs/cloud-agent/api/endpoints.md)).
- Bugbot Autofix usa el *Default agent model* del usuario, o si no el del team, o si no el del sistema ([Bugbot › Autofix](https://cursor.com/docs/bugbot.md)). **No verificado**: qué modelo usa Bugbot para la review.

## 4. Cómo abre y actualiza PRs

- Por defecto empuja a una rama nueva `cursor/...` creada desde `startingRef`. Con `workOnCurrentBranch: true` empuja directo a la rama dada, o a la rama head si se pasó `prUrl`. `autoCreatePR` controla si abre el PR al terminar y `skipReviewerRequest` evita pedir review a quien lo lanzó ([API › Create An Agent](https://cursor.com/docs/cloud-agent/api/endpoints.md)).
- Los PRs se abren **ready for review**, salvo que se pida draft ([Security overview](https://cursor.com/docs/cloud-agent/security.md)).
- Autor de commits en GitHub: `Cursor Agent <cursoragent@cursor.com>`, con `Co-authored-by` de quien lo lanzó cuando se conoce. Los agentes de service account no llevan ese trailer. Los commits van firmados y cumplen la protección de ramas que exige firmas ([Secrets & Network › Commit author](https://cursor.com/docs/cloud-agent/security-network.md)).
- Identidad del PR en Automations: con *Run as: Me* el PR sale como tu cuenta de GitHub. Con *Run as: Service account* sale como `cursor`. Los comentarios y aprobaciones siempre salen como `cursor` ([Automations › Identity](https://cursor.com/docs/cloud-agent/automations.md)).
- Actualización: un follow-up (API `POST /v1/agents/{id}/runs`, `@Cursor` en un hilo de Slack o Linear, o un comentario en GitHub) crea un run nuevo sobre el mismo agente y la misma rama. Solo puede haber **un run activo por agente** (`409 agent_busy`), pero existe `delivery: "steer"` para inyectar instrucciones al run en curso ([API](https://cursor.com/docs/cloud-agent/api/endpoints.md)).
- Arreglo automático de CI: los agentes intentan arreglar fallos de **GitHub Actions** en los PRs que ellos crearon, hasta 10 follow-ups por PR. No lo hacen sobre commits humanos ni sobre checks que también fallan en la base. Solo en **Teams y Enterprise**. Se apaga con `@cursor autofix off` ([Capabilities › Fixing CI Failures](https://cursor.com/docs/cloud-agent/capabilities.md)).
- Adjuntan artifacts (screenshots, videos, logs) al PR ([Capabilities](https://cursor.com/docs/cloud-agent/capabilities.md)).

## 5. Concurrencia y límites

- "You can run as many agents as you want in parallel" ([Cloud Agents](https://cursor.com/docs/cloud-agent.md)). **No verificado**: si existe un tope duro de agentes concurrentes por usuario o team. No hay cifra publicada.
- Un run activo por agente ([API](https://cursor.com/docs/cloud-agent/api/endpoints.md)).
- API: 20 req/min por defecto ("Standard rate limiting" para la Cloud Agents API) ([API overview › Rate Limits](https://cursor.com/docs/api.md)). Streams: 50 abiertos a la vez por caller ([API](https://cursor.com/docs/cloud-agent/api/endpoints.md)). Builds: 429 si hay demasiados en curso para un entorno.
- La API v1 está en **beta pública**. Los webhooks de salida "coming soon" en v1; la API v0 legacy sí los soporta ([API](https://cursor.com/docs/cloud-agent/api/endpoints.md)).
- Bugbot: `POST /bugbot/review` a 30 req/min por team. Existe un tope de reviews sobre PRs de autores bot, por team, con cifra no publicada ([Bugbot › Limits](https://cursor.com/docs/bugbot.md)). Esto es relevante si los PRs los abren agentes desde una cuenta bot.

## 6. Precio

- **Planes** ([Models & Pricing](https://cursor.com/docs/models-and-pricing.md), [Pricing](https://cursor.com/pricing)):

  | Plan | Precio | Cloud Agents, Automations y Bugbot |
  | :-- | :-- | :-- |
  | Free | $0 | No |
  | Plus | $8/mes | No |
  | Premium | $30/mes | Sí |
  | Super | $100/mes | Sí |
  | Ultra | $200/mes | Sí |
  | Teams | $30, $100 o $200 por asiento/mes | Sí |
  | Enterprise | A medida | Sí |

  Los planes legacy (Pro, Pro+, Ultra y Teams Standard) también incluyen Cloud Agents.
- **No hay precio por run**. Los Cloud Agents consumen el mismo uso del plan, a la tarifa del modelo elegido. Los modelos de Cursor salen del pool semanal (después, por ejemplo, Grok 4.7 cuesta $2/$6 por M tokens de entrada/salida y Composer 2.5 cuesta $0.5/$2.5). Los modelos de terceros salen de crédito prepagado a precio de API. Al empezar a usarlos se pide fijar un spend limit ([Cloud Agents › Billing](https://cursor.com/docs/cloud-agent.md), [Models & Pricing](https://cursor.com/docs/models-and-pricing.md)).
- **Automations**: se cobran como Cloud Agents. Con *Run as: Me* se cargan al usuario; con *Service account* (solo en teams) se cargan al pool del team ([Automations › Billing](https://cursor.com/docs/cloud-agent/automations.md)).
- **Self-hosted**: mismo costo de modelo, más tu propia infraestructura.

## 7. Bugbot como review automatizada

Fuente principal: [Bugbot](https://cursor.com/docs/bugbot.md).

- **Qué hace**: analiza el diff del PR y deja comentarios inline con explicación y sugerencia de fix. Además escribe un resumen del PR, en la descripción o como comentario, con risk score opcional. Usa como contexto los comentarios existentes del PR. Por defecto es **incremental**: revisa solo lo nuevo desde la review anterior.
- **Cuándo corre**: en cada actualización del PR, o a mano comentando `cursor review` o `bugbot run`. Ignora esos comandos si los publica un bot o una GitHub App, lo que importa si la fábrica quiere invocarlo desde un agente. Otras opciones: "only once per PR", "only when mentioned" y drafts sí/no. Hay una API Enterprise `POST /bugbot/review` con `dryRun`.
- **Check en GitHub**: `Cursor Bugbot`, con conclusión `success`, `neutral` (por defecto cuando hay hallazgos) o `failure` (solo si está activo fail-on-unresolved). Exigirlo en branch protection **no bloquea** el merge por hallazgos, salvo que se active ese modo.
- **Reglas**: Team Rules (dashboard) → `.cursor/BUGBOT.md` (el de la raíz siempre, más los anidados al subir desde los archivos cambiados) → reglas aprendidas → reglas manuales. Las `.cursor/rules/*.mdc` **no** aplican. Límites: 30k caracteres por regla y 100k combinados. `@cursor remember [fact]` agrega una regla aprendida, y `bugbot run verbose=true` muestra qué reglas se usaron.
- **Config en el repo**: `.cursor/config/bugbot.yaml` (`triggers.frequency`, `review.effort: low|default|high|smart`, `prSummary`, `autofix.mode`). Se lee de la **rama base**, así que un PR no puede cambiar cómo se revisa a sí mismo. Puede bajar el modo de autofix, pero no subirlo.
- **Autofix**: lanza un **Cloud Agent** que arregla los hallazgos. Lo empuja a una rama nueva (recomendado) o a la rama del PR (máximo 3 intentos por PR) y comenta el resultado. Requiere crédito adicional disponible y se cobra como Cloud Agent.
- **Costo**: desde la actualización de mayo de 2026 es **por uso**: se eliminó el asiento de $40/usuario/mes. Primero consume el uso incluido y luego crédito prepagado. Promedio de **$1.00–$1.50 por run** según tamaño y complejidad. El esfuerzo High encuentra ~35% más bugs ([Bugbot › Pricing](https://cursor.com/docs/bugbot.md), [blog: May 2026 Bugbot changes](https://cursor.com/blog/may-2026-bugbot-changes), [Legacy Bugbot pricing](https://cursor.com/docs/bugbot/legacy-pricing.md)). El costo real por review aparece en `cost_cents` del endpoint `GET /analytics/team/bugbot-reviews`. **No verificado**: la tarifa exacta por review en `cursor.com/pricing#bugbot`, que no aparece en el HTML estático de la página.
- No lee archivos con pinta de credenciales (`.env`, `*.pem`, `*.tfvars`…).

## 8. Implicaciones para la fábrica

- Cursor cumple a la vez el papel de **orchestrator** y de **runner**. Si la fábrica lo usa como **provider/harness**, el trigger por label se resuelve sin Actions, pero la cola, el estado y los logs de cada run viven en el dashboard de Cursor y no en el orchestrator propio.
- Para un orchestrator propio, la vía limpia es la **Cloud Agents API v1** (crear agente, follow-ups, streams y artifacts), aunque está en beta y todavía no tiene webhooks de salida en v1.
- Los hosts de Carlos podrían alojar runners de Cursor vía **My Machines**. Los Team Pools exigen Enterprise.
- Bugbot puede ser la "review automatizada" previa al **auto-merge**, pero su check queda `neutral` con hallazgos, así que no bloquea merges sin el modo fail-on-unresolved. Además tiene un tope de reviews sobre PRs abiertos por bots.

## Fuentes

- https://cursor.com/docs/cloud-agent.md
- https://cursor.com/docs/cloud-agent/setup.md
- https://cursor.com/docs/cloud-agent/builds.md
- https://cursor.com/docs/cloud-agent/capabilities.md
- https://cursor.com/docs/cloud-agent/settings.md
- https://cursor.com/docs/cloud-agent/security.md
- https://cursor.com/docs/cloud-agent/security-network.md
- https://cursor.com/docs/cloud-agent/automations.md
- https://cursor.com/docs/cloud-agent/api/endpoints.md
- https://cursor.com/docs/api.md
- https://cursor.com/docs/cloud-agent/self-hosted.md
- https://cursor.com/docs/cloud-agent/self-hosted/choose-runtime.md
- https://cursor.com/docs/cloud-agent/self-hosted/pool.md
- https://cursor.com/docs/integrations/github.md
- https://cursor.com/docs/integrations/slack.md
- https://cursor.com/docs/integrations/linear.md
- https://cursor.com/docs/cli/github-actions.md
- https://cursor.com/docs/bugbot.md
- https://cursor.com/docs/bugbot/legacy-pricing.md
- https://cursor.com/docs/approval-agents.md
- https://cursor.com/docs/models-and-pricing.md
- https://cursor.com/help/ai-features/cloud-agents.md
- https://cursor.com/help/ai-features/bugbot.md
- https://cursor.com/pricing
- https://cursor.com/changelog
- https://cursor.com/blog/may-2026-bugbot-changes
