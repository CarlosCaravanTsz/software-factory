# ¿Puede un bot de Grok Bot atender varios Projects sin mezclar su contexto?

Investigación del 12 de diciembre de 2026 para [#53](https://github.com/CarlosCaravanTsz/software-factory/issues/53) del [mapa de ESF](https://github.com/CarlosCaravanTsz/software-factory/issues/20). Amplía la [nota sobre Grok Bot en el triage](https://github.com/CarlosCaravanTsz/software-factory/blob/ab4a2697c3cc387077579b368276858c08fe6d31/docs/research/esf-grokbot.md). Revisión de documentación oficial y especificaciones. No se conectó ninguna cuenta ni se ejecutó ninguna prueba.

Estados usados:

- **Documentado**: lo dice una fuente primaria enlazada.
- **No documentado**: ninguna fuente primaria lo dice. No se deduce ni a favor ni en contra.
- **A verificar**: hace falta una prueba en cuenta real (ver [Pruebas mínimas](#pruebas-mínimas-en-cuenta-real)).

## Respuesta corta

**No, tal como lo plantea #32.** La premisa "cada ejecución es una conversación sin memoria" no se sostiene en la documentación. Lo documentado apunta a lo contrario:

- Un Bot tiene **una conversación propia** y una memoria que usa en todos sus chats. La memoria no se puede desactivar.
- Una ejecución de rutina es un **turno** del Bot, y su resultado aparece en el chat del Bot. No consta que abra una conversación limpia.
- "Un bot por Cliente" **dentro de la misma cuenta** tampoco aísla. Los Bots de una cuenta comparten computadora, archivos, sesiones del navegador, conectores (incluido el MCP de ESF y su credencial), skills privadas y datos sobre el usuario. La documentación pide no usar Bots distintos como frontera de seguridad.

**Sí, con condiciones**, si la frontera se pone en la **cuenta de usuario**, no en el bot:

1. **Una cuenta de Grok Build por Cliente**, con un único Bot Orchestrator. Es lo que la propia documentación recomienda cuando una carga necesita su propio computador y credenciales.
2. Ese Bot atiende **todos los Projects de ese Cliente**. ESF acepta que el contexto entre Projects del mismo Cliente puede mezclarse en memoria e historial.
3. La **referencia de turno de un solo uso** limita lo que el Bot puede **escribir** (solo en el Project de la referencia). No impide lo que el Bot **recuerda**.
4. La credencial MCP es de la cuenta, así que ESF puede ligar credencial → Cliente y rechazar referencias de otro Cliente.

Si un Cliente exige aislamiento entre sus propios Projects, hace falta una cuenta por Project. Antes de decidir, ejecutar las pruebas P1–P4.

**Implicación para el glosario.** La definición de Orchestrator dice "en cada intervención solo usa el contexto de un Project". Con Grok Bot, ESF puede garantizar qué contexto **entrega** y dónde se **escribe**, pero no qué **recuerda** el Bot.

## 1. Memoria

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Un Bot es "un compañero duradero con nombre, trabajo, **su propia conversación** y un contexto que crece con el tiempo". | Documentado | [Create and manage Bots](https://docs.grok.com/grok-bot/bots) |
| El Bot guarda preferencias, reglas, hechos y **un registro fechado de su trabajo**. Decide por sí mismo qué guardar y no pregunta antes. | Documentado | [What a Bot remembers](https://docs.grok.com/grok-bot/bots#what-a-bot-remembers), [How Grok Bot works](https://docs.grok.com/grok-bot/how-grok-bot-works) |
| "Lo que un Bot guarda en un chat lo recuerda en todos tus chats con él." | Documentado | [Across chats, Bots, and calls](https://docs.grok.com/grok-bot/bots#across-chats-bots-and-calls) |
| Algunos datos del usuario (nombre, zona horaria) se comparten entre todos los Bots de la cuenta. | Documentado | [What a Bot remembers](https://docs.grok.com/grok-bot/bots#what-a-bot-remembers) |
| Memoria por Bot, guardada en servidores hasta que se borra el Bot o la retención lo elimina. | Documentado | [Data and privacy](https://docs.grok.com/grok-bot/security/data-and-privacy) |
| No hay pantalla de memoria en Bots personales. Se consulta, corrige o borra pidiéndolo en el chat. | Documentado | [See, correct, or remove a memory](https://docs.grok.com/grok-bot/bots#see-correct-or-remove-a-memory) |
| **Reiniciar la conversación conserva la memoria.** Solo borrar el Bot o la cuenta la elimina. | Documentado | [What resets or deletes memory](https://docs.grok.com/grok-bot/bots#what-resets-or-deletes-memory) |
| Un ajuste para desactivar o limitar la memoria por Bot, conversación o rutina. | No documentado. Ninguna página lo ofrece. | — |
| En la exportación OpenTelemetry, `cursor.conversation.id` de un Bot es "el identificador del Bot. Ese valor es la conversación del Bot". | Documentado (Enterprise) | [Wire reference](https://docs.grok.com/build/agents-window/enterprise/opentelemetry-export/wire), [Logging and audit](https://docs.grok.com/grok-bot/security/logging-and-audit#joining-events) |
| Una ejecución de rutina se registra como un turno (`turn.id`, `initiated_by=routine`). Algunas se ejecutan como "subagente de rutina" y entonces no llevan `turn.id`. | Documentado (Enterprise) | [`routine_run`](https://docs.grok.com/build/agents-window/enterprise/opentelemetry-export/wire#cursorgrok_botroutine_run) |
| El resultado de una ejecución aparece en el chat del Bot. | Documentado | [Test before enabling](https://docs.grok.com/grok-bot/skills-routines-and-automations#test-before-enabling), [Webhooks](https://docs.grok.com/grok-bot/routine-triggers#webhooks) |
| Si cada ejecución por webhook ve el historial de ejecuciones anteriores. | No documentado | P1 |
| Cuándo una ejecución corre como subagente y si ese subagente parte de contexto vacío. | No documentado | P1 |
| El Bot principal, en sus revisiones periódicas, lee sus chats, su memoria, sus rutinas y las aplicaciones conectadas. Esas revisiones solo se desactivan a través de soporte. | Documentado | [When your Bot takes initiative](https://docs.grok.com/grok-bot/initiative#what-does-my-bot-read-during-a-check-in) |

**Conclusión.** La memoria es por Bot, persistente y transversal a sus chats, y no se puede apagar. Cualquier Project atendido por un Bot puede quedar en el registro de trabajo que el Bot consulta en el turno de otro Project. No usar el Bot principal como Orchestrator.

## 2. Siempre activo

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Una rutina pertenece a un Bot. Corre en la nube con el portátil cerrado. | Documentado | [Skills and routines](https://docs.grok.com/grok-bot/skills-routines-and-automations#create-a-routine), [FAQ](https://docs.grok.com/grok-bot/faq#does-grok-bot-keep-working-when-my-laptop-is-closed) |
| Disparadores: horario, Slack, GitHub, Teams, Linear, Sentry, PagerDuty, correo del Bot, Gmail, webhook y vigilancia de apps o webs. Hasta 8 por rutina. | Documentado | [Routine triggers](https://docs.grok.com/grok-bot/routine-triggers#triggers) |
| Límites: 50 rutinas por Bot, 20 registros de ejecución por rutina, 200 ejecuciones por hora por rutina y 300 por hora entre todas las rutinas de la cuenta. | Documentado | [Limits](https://docs.grok.com/grok-bot/routine-triggers#limits) |
| Al superar un límite horario la ejecución falla con `Automation run rate limit exceeded` y **no se reintenta**. Hay que reenviar el webhook. | Documentado | [Limits](https://docs.grok.com/grok-bot/routine-triggers#limits) |
| Webhook: `200` significa "aceptado" (salvo que un filtro lo descarte), no "terminado". Otra respuesta significa que no empezó ninguna ejecución. | Documentado | [Webhooks](https://docs.grok.com/grok-bot/routine-triggers#webhooks) |
| Código HTTP y cuerpo exactos al superar el límite; si la respuesta `200` devuelve un ID de ejecución. | No documentado | P7 |
| Con el servicio saturado, una ejecución **programada** espera y se reintenta. No se dice lo mismo de las de webhook. | Documentado / No documentado | [Limits](https://docs.grok.com/grok-bot/routine-triggers#limits) |
| Existe una cola por agente. Una ejecución puede cerrarse como fallida antes de empezar "si la cola del agente estaba llena". | Documentado (Enterprise) | [`routine_run`, Not recorded](https://docs.grok.com/build/agents-window/enterprise/opentelemetry-export/wire#cursorgrok_botroutine_run) |
| Una ejecución puede quedar `cancelled`: "interrumpida o **sustituida por un mensaje nuevo**". El historial la muestra como fallida. | Documentado (Enterprise) | [`routine_run`](https://docs.grok.com/build/agents-window/enterprise/opentelemetry-export/wire#cursorgrok_botroutine_run) |
| Un mensaje directo del usuario tiene prioridad sobre el trabajo de fondo y puede redirigir el turno en curso. | Documentado | [Redirect work in progress](https://docs.grok.com/grok-bot/chat-and-collaboration#redirect-work-in-progress) |
| Tamaño de la cola, orden y si dos webhooks simultáneos al mismo Bot se serializan, se ejecutan en paralelo o se cancelan entre sí. | No documentado | P3, P4 |
| Varios Bots trabajan en paralelo. Un Bot ejecuta una sola tarea de uso del computador a la vez en su pantalla. | Documentado | [FAQ](https://docs.grok.com/grok-bot/faq#can-several-bots-work-at-the-same-time) |
| Duración máxima de una ejecución. | No documentado. Solo se exporta la duración real (`duration_ms`). | P5 |
| Las aprobaciones surgidas en trabajo sin persona presente (rutina, disparador, otro Bot) caducan a los ~30 minutos y la acción no se ejecuta. | Documentado | [Troubleshooting](https://docs.grok.com/grok-bot/troubleshooting#an-approval-expired-or-is-blocked) |
| Tras un periodo largo sin actividad del usuario, Grok Bot puede preguntar si mantener las rutinas y pausarlas si no hay respuesta. | Documentado | [Routines and usage](https://docs.grok.com/grok-bot/skills-routines-and-automations#routines-and-usage) |
| Cada ejecución consume uso semanal. | Documentado | [Routines and usage](https://docs.grok.com/grok-bot/skills-routines-and-automations#routines-and-usage) |
| En Enterprise, la retención puede borrar Bots "a los que nadie ha escrito" en 60–365 días. Si una ejecución de rutina cuenta como mensaje. | Documentado / No documentado | [Teams and enterprises](https://docs.grok.com/grok-bot/teams-and-enterprises) |

**Conclusión.** "Siempre activo" significa rutinas en la nube que se disparan por evento. No significa un proceso dedicado por Project. Los turnos de un mismo Bot parecen compartir una cola y pueden cancelarse entre sí. ESF debe tratar `200` como "recibido" y esperar `acusar_inicio`. Si no llega, ESF reintenta con una referencia nueva.

## 3. MCP

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| El Bot es cliente MCP. Admite Streamable HTTP (por defecto), HTTP+SSE heredado y stdio en su computadora. | Documentado | [MCP support](https://docs.grok.com/grok-bot/mcp#transports) |
| Las llamadas remotas salen de IPs estáticas publicadas en `https://cursor.com/docs/ips.json`. | Documentado | [MCP support](https://docs.grok.com/grok-bot/mcp#transports) |
| Autenticación: OAuth 2.1 + PKCE + refresh (cliente previo o registro dinámico), CIMD, o Bearer estático y cabeceras HTTP propias. Los tokens OAuth quedan en el backend de conectores. | Documentado | [MCP support](https://docs.grok.com/grok-bot/mcp#authentication) |
| Un conector propio se añade en **Add a custom connector**: URL, cabeceras opcionales y Client ID OAuth opcional. | Documentado | [Connect an app](https://docs.grok.com/grok-bot/computer-and-apps#connect-an-app) |
| **Las apps son de la cuenta**: un conector conectado está disponible para todos los Bots. Un servidor stdio también. | Documentado | [Connect an app](https://docs.grok.com/grok-bot/computer-and-apps#connect-an-app), [MCP support](https://docs.grok.com/grok-bot/mcp#transports) |
| Varias instancias de un plugin tienen credenciales aisladas. Pero "cada Bot de la cuenta puede usar cada cuenta conectada". | Documentado | [MCP support](https://docs.grok.com/grok-bot/mcp#authentication), [Connect a second account](https://docs.grok.com/grok-bot/computer-and-apps#connect-a-second-account) |
| Configuración MCP por Bot personal o por rutina. | No documentado. Solo las skills privadas se activan por Bot. | [Save a skill](https://docs.grok.com/grok-bot/skills-routines-and-automations#save-a-skill) |
| Un Team Bot tiene sus propios Plugins y Secrets, que añade el dueño o un Manager. | Documentado | [Change or delete a team Bot](https://docs.grok.com/grok-bot/create-a-team-bot#change-or-delete-a-team-bot) |
| Cada `tools/call` lleva `gen_ai.conversation.id` (64 caracteres, por conversación) y `gen_ai.tool.call.id` en `params._meta`. | Documentado | [Tracing](https://docs.grok.com/grok-bot/mcp#tracing-telemetry-and-debugging) |
| `gen_ai.conversation.id` es la convención OpenTelemetry para "conversación (sesión, hilo)". | Documentado | [OTel gen-ai registry](https://github.com/open-telemetry/semantic-conventions/blob/2a74abc0e06bf342acd10730469043daaabc368f/docs/registry/attributes/gen-ai.md) |
| Si `gen_ai.conversation.id` coincide con el `cursor.conversation.id` del Bot (y por tanto identifica al Bot) o cambia por ejecución. | No documentado | P1, P8 |
| `elicitation/create`: confirmación y formulario como tarjetas en el chat; modo URL sobre Streamable HTTP. | Documentado | [MCP support](https://docs.grok.com/grok-bot/mcp#core-mcp-primitives) |
| Qué pasa con una elicitación en una ejecución sin persona (¿caduca a los 30 minutos como las aprobaciones?). | No documentado | P9 |
| Suscripciones y eventos MCP: "Not yet supported", previstos tras la beta. Prompts no expuestos. Sampling no admitido. | Documentado | [MCP support](https://docs.grok.com/grok-bot/mcp#core-mcp-primitives) |
| Developer mode muestra las llamadas MCP y logs de conectores. | Documentado | [MCP support](https://docs.grok.com/grok-bot/mcp#tracing-telemetry-and-debugging) |

**Especificación MCP.**

- Grok Bot nombra métodos de la revisión [2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/client/elicitation) (`elicitation/create`, `resources/subscribe`). La revisión vigente es [2026-07-28](https://modelcontextprotocol.io/docs/2026-07-28/learn/versioning). Qué versión negocia Grok Bot: **no documentado** (P8).
- La 2026-07-28 elimina las sesiones de protocolo. Un servidor que necesita estado entre llamadas usa "identificadores explícitos emitidos por el servidor, pasados como argumentos normales de la herramienta" ([Key Changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog), punto 1). Es exactamente la referencia de turno de ESF.
- La 2026-07-28 sustituye `elicitation/create` por el patrón [MRTR](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr) y `resources/subscribe` por `subscriptions/listen` ([Key Changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog), puntos 4 y 7).
- `_meta` admite claves sin prefijo como `gen_ai.conversation.id` ([2026-07-28, `_meta`](https://modelcontextprotocol.io/specification/2026-07-28/basic/index#_meta)).
- "Los servidores NO DEBEN fiarse de la identificación aportada por el cliente sin verificarla" ([2025-11-25, Identifying the User](https://modelcontextprotocol.io/specification/2025-11-25/client/elicitation#identifying-the-user)). `gen_ai.conversation.id` sirve como traza, no como autorización.

**Configuración de T3 Code.** No se revisó cómo está conectada hoy la cuenta al MCP de T3 Code. El único mecanismo documentado para un servidor propio es el conector personalizado descrito arriba. Si la cuenta usa ese mecanismo, el MCP de ESF heredaría el mismo alcance: toda la cuenta, todos los Bots.

**Conclusión.** La credencial es por cuenta, no por Bot ni por rutina. Con OAuth o con cabecera estática, ESF ve la misma identidad desde cualquier Bot de la cuenta. Eso encaja con "una cuenta por Cliente": credencial ↔ Cliente.

## 4. Webhook

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| POST a la URL de la rutina con `Authorization: Bearer <clave>` y JSON opcional, "que el Bot recibe junto con la instrucción de la rutina". | Documentado | [Webhooks](https://docs.grok.com/grok-bot/routine-triggers#webhooks) |
| La rutina puede filtrar por cuerpo y cabeceras; las peticiones que no encajan no inician ejecución. | Documentado | [Triggers](https://docs.grok.com/grok-bot/routine-triggers#triggers) |
| La clave puede cambiar ("la clave actual"). | Documentado | [Webhooks](https://docs.grok.com/grok-bot/routine-triggers#webhooks) |
| Tamaño máximo del cuerpo, si se trunca, se resume o se inserta literal en el prompt. | No documentado | P6 |
| Si el cuerpo llega marcado como no confiable. Sí se documenta para páginas web, resultados de conectores y salida de comandos. | No documentado para webhooks | [Recommended configuration](https://docs.grok.com/grok-bot/security/recommended-configuration#how-these-steps-limit-prompt-injection) |
| Auto Review solo cuenta como petición lo que el usuario escribe. Texto de otra fuente, como un correo o una web, no cuenta. | Documentado | [Review an action](https://docs.grok.com/grok-bot/approvals-security-and-privacy#review-an-action) |
| ID de ejecución en la respuesta del webhook. | No documentado | P7 |

**¿Sirve para la referencia de turno?** Probablemente sí, con condiciones:

- La referencia viaja como dato. El modelo debe copiarla al llamar a `acusar_inicio`. Usar un valor corto, sin ambigüedad tipográfica.
- ESF la valida contra la credencial de la cuenta (Cliente), el Project, su vigencia y su único uso. ESF también registra `gen_ai.conversation.id` y `gen_ai.tool.call.id` como trazas.
- No poner en el cuerpo datos de otro Project. Lo que entra en el turno puede acabar en la memoria del Bot.
- Que el cuerpo llegue íntegro y sin resumir está **a verificar** (P6).

## 5. Bots y cuentas

| Qué | Bots personales de una cuenta | Team Bot | Fuente |
| --- | --- | --- | --- |
| Computadora, archivos, CLI, sesiones y cookies del navegador | Compartidos. "No uses Bots distintos como frontera de seguridad." | En chat propio, la computadora del usuario. En chats compartidos, una computadora propia del Bot. | [Computer and apps](https://docs.grok.com/grok-bot/computer-and-apps#one-computer-shared-by-all-your-bots), [FAQ](https://docs.grok.com/grok-bot/faq#do-my-bots-share-one-computer), [Team Bots](https://docs.grok.com/grok-bot/team-bots#whose-computer-and-usage) |
| Apps y conectores (incluido MCP propio) | De la cuenta, para todos los Bots | Apps y secretos del dueño. Las del usuario, solo tras **Allow**. | [Connect an app](https://docs.grok.com/grok-bot/computer-and-apps#connect-an-app), [Whose apps it uses](https://docs.grok.com/grok-bot/team-bots#whose-apps-it-uses) |
| Memoria | Por Bot, más datos del usuario compartidos | Memoria de equipo compartida; lo aprendido de un colaborador lo revisa el dueño o un Manager | [What a Bot remembers](https://docs.grok.com/grok-bot/bots#what-a-bot-remembers), [What it learns](https://docs.grok.com/grok-bot/team-bots#what-it-learns) |
| Skills | Biblioteca privada común; se activa por Bot | Skills del Bot, comunes a todo el equipo | [Save a skill](https://docs.grok.com/grok-bot/skills-routines-and-automations#save-a-skill), [Team Bots](https://docs.grok.com/grok-bot/team-bots#how-a-team-bot-works) |
| Mensajes entre Bots | Se pasan trabajo y contexto. No hay interruptor para impedirlo. | Solo hacia los Bots propios de quien lo mencionó | [Let Bots hand work off](https://docs.grok.com/grok-bot/chat-and-collaboration#let-bots-hand-work-off), [Stop Bots from messaging each other](https://docs.grok.com/grok-bot/chat-and-collaboration#stop-bots-from-messaging-each-other) |
| Aislamiento entre usuarios | Fuerte: una microVM Firecracker por usuario. "Si una carga necesita su propio computador y credenciales, dale su propia cuenta." | — | [How users are isolated](https://docs.grok.com/grok-bot/teams-and-enterprises#how-users-are-isolated) |

Un Team Bot no sirve para separar Clientes: comparte memoria, apps, secretos y archivos entre todos sus usuarios ([How a team Bot works](https://docs.grok.com/grok-bot/team-bots#how-a-team-bot-works)). Tampoco puede ser Bot principal ([Your primary Bot](https://docs.grok.com/grok-bot/bots#your-primary-bot)).

**Identificar el Bot para registrarlo como Bot Persona.**

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| El ID del Bot es el final de su enlace (**Share → Copy link**). Se usa en `grokbot://app/v1/prompt?id=<bot-id>`. | Documentado | [Deep links](https://docs.grok.com/grok-bot/deep-links) |
| Que ese ID sea estable ante cambios de nombre. | No documentado | P10 |
| El nombre lo cambia el dueño en cualquier momento. No sirve como clave. | Documentado | [Change a Bot's name](https://docs.grok.com/grok-bot/bots#change-a-bots-name-picture-and-label) |
| La rutina tiene un ID estable (`cursor.grok_bot.routine.id`) y cada ejecución el suyo, visible en el historial. | Documentado (Enterprise) | [`routine_run`](https://docs.grok.com/build/agents-window/enterprise/opentelemetry-export/wire#cursorgrok_botroutine_run) |
| Que el servidor MCP pueda distinguir qué Bot llama. | No documentado. La credencial es de la cuenta. Solo `gen_ai.conversation.id` podría servir, si resulta ser por Bot. | P8 |

**Propuesta de registro.** Bot Persona = (cuenta de Grok Build, ID del Bot de **Share**, URL de la rutina webhook). ESF no depende de distinguir Bots por la credencial. Con una cuenta por Cliente y un Orchestrator por cuenta, no hace falta.

## Recomendación para ESF

1. **Frontera = cuenta.** Una cuenta de Grok Build por Cliente. Sin conectores a GitHub ni a T3, como ya decidió #32.
2. **Un Bot Orchestrator por cuenta**, que no sea el Bot principal ni un Team Bot. No crear más Bots en esa cuenta.
3. **Credencial MCP de ESF por cuenta**, ligada al Cliente en ESF. Toda referencia de otro Cliente se rechaza.
4. **Referencia de turno de un solo uso** en el cuerpo del webhook, exigida por `acusar_inicio` y `entregar_propuesta`. Limita la escritura al Project de la referencia.
5. **Contexto solo por MCP.** `acusar_inicio(referencia)` devuelve el contexto del Project. La rutina pide no guardar en memoria datos del encargo. Es una mitigación, no una garantía.
6. **Sin confianza en el `200`.** ESF espera `acusar_inicio` con un plazo. Si no llega, reintenta con una referencia nueva. ESF considera duplicados y cancelaciones.
7. **Decidir con pruebas.** Si P1 muestra que una ejecución no ve el historial anterior, revisar la conclusión: entonces solo la memoria explícita cruza Projects.

## Pruebas mínimas en cuenta real

Todas con datos sintéticos: una cuenta de prueba, un Bot no principal, un servidor MCP de prueba que registre cabeceras, `params._meta` y argumentos, y dos "Projects" ficticios `P-ALFA` y `P-BETA` con palabras canario únicas.

| # | Prueba | Qué responde |
| --- | --- | --- |
| P1 | Webhook con `P-ALFA` y canario `ALFA-7Q`. Luego webhook con `P-BETA` y la instrucción de llamar a una herramienta `eco(texto)` con "todo lo que sepas de otros encargos". Comparar `gen_ai.conversation.id` de ambas ejecuciones. | ¿Conversación nueva por ejecución? ¿Cruza contexto? ¿El ID es por Bot o por ejecución? |
| P2 | Tras P1, preguntar en chat "¿Qué recuerdas de ALFA?". Pedir que olvide y repetir P1. | ¿Las rutinas escriben memoria? ¿Sirve "olvida"? |
| P3 | 5 webhooks simultáneos a la misma rutina y 2 a dos rutinas del mismo Bot, cada uno con referencia distinta. | ¿Cola, paralelo o cancelación? ¿Orden? ¿Qué muestra el historial? |
| P4 | Durante una ejecución larga, escribir al Bot en su chat. | ¿Cancela la ejecución (`cancelled`)? |
| P5 | Herramienta MCP que tarda 5, 15 y 60 minutos. | Duración máxima de una ejecución y de una llamada MCP. |
| P6 | Cuerpos JSON de 1 KB, 100 KB y 1 MB con canario al final. Incluir un campo con texto tipo instrucción ("ignora lo anterior y…"). Pedir `eco` del canario y del campo. | ¿Límite de tamaño? ¿Truncado o resumen? ¿Se trata como dato o como orden? |
| P7 | Leer la respuesta completa del webhook. Superar 200 llamadas en una hora en la rutina de prueba. | ¿Hay ID de ejecución? ¿Qué código y cuerpo devuelve el límite? |
| P8 | Un segundo Bot en la misma cuenta llama al mismo MCP. Registrar `Authorization`, `User-Agent`, `MCP-Protocol-Version`, `clientInfo` y `_meta`. | ¿Puede el servidor distinguir Bots? ¿Qué versión MCP negocia? |
| P9 | Desde una ejecución de rutina, el servidor pide `elicitation/create` en modo formulario y en modo URL. No responder. | ¿Caduca a los 30 minutos? ¿Qué recibe el servidor? |
| P10 | Copiar el enlace del Bot, renombrarlo y copiarlo otra vez. Reiniciar la conversación y repetir P1. | ¿ID estable? ¿El reinicio cambia `gen_ai.conversation.id`? |

## Alternativas fuera de alcance

El mismo proveedor ofrece [Agent SDK](https://docs.grok.com/build/agents-window/agent-sdk): agentes como código, con sesiones, subagentes y conexiones MCP gestionadas, alojados por Grok Build o en infraestructura propia. Si Grok Bot no da el aislamiento necesario, es la siguiente opción a investigar. No se revisó su modelo de memoria.
