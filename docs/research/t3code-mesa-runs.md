# Puede T3 Code sostener un Run por experto durante toda la sesión de Refinamiento

Investigación para [#61][ticket] · Mesa de expertos · 13 de diciembre de 2026

**Pregunta.** Cada miembro de una Mesa de expertos tiene un solo Run durante todo el Refinamiento ([#45][45], [ADR 0009][adr9]). En cada Turno, ESF le entrega lo dicho desde su intervención anterior y espera su respuesta. ¿Lo permite T3 Code, con qué latencia y consumo, cómo se garantiza la ronda a ciegas y cuándo se recupera el mismo hilo?

**Versiones consultadas.**

- T3 Code estable [v0.1.16][t3-rel] sobre el commit [`64fe9a63`][t3-tree], el mismo de [#28][prev-t3] y [#57][prev-aisl]. Contrasté los archivos citados con `main` en `6cb4a1f5` (13 de diciembre): ninguna constante ni regla citada aquí cambia.
- Documentación vigente hoy de Claude Code ([prompt caching][cc-cache], [settings][cc-cleanup], [mensajes entre sesiones][cc-xsession], [permisos][cc-perm-mcp], [bypassPermissions en el SDK][cc-sdk-bypass], [límites de uso][cc-limits], [tareas en segundo plano][cc-bg], [ScheduleWakeup][cc-wakeup]), de la API de Claude ([prompt caching][api-cache]), de Codex ([config][codex-config]) y de la API de OpenAI ([prompt caching][oai-cache]).

**Marcas.**

| Marca | Significado |
| --- | --- |
| **[D]** | **Documentado** por el dueño de la fuente |
| **[O]** | **Observado** al leer el código en el commit fijado, sin ejecutarlo |
| **[V]** | **Visto en vivo** con una llamada de solo lectura desde este hilo, que corre dentro de T3 |
| **[I]** | **Inferencia** mía a partir de lo anterior; no está escrita en ninguna fuente |
| **[P]** | **Pendiente** de comprobar con una prueba |

**Correspondencia de términos.** Un Run de un miembro de la Mesa es un hilo de T3. Cada Turno es un *run* de T3, porque cada `t3_thread_send` crea uno con su `runId` ([O][c-send-result]). Debajo de ambos está la sesión del Harness, es decir, la conversación nativa de Claude Code o Codex. Para evitar confusiones, aquí digo «Turno» y nunca «run de T3».

## Conclusión

**Sí, con condiciones.** T3 sostiene un hilo durante días y recibe Turnos por MCP. El hilo no caduca, pero el proceso del Harness se cierra a los 2 minutos de inactividad y se reanuda en cada Turno. La sesión del Harness dura mientras exista su transcripción: 30 días por defecto en Claude. Si T3 no puede reanudarla, continúa en el mismo hilo con una sesión nueva y le pasa un extracto del historial. Esto choca con la regla del ADR 0009, que da al Run nuevo un resumen y nunca la transcripción.

**T3 no impide que un miembro actúe fuera de su Turno.** Hay cinco vías:

- sus propias tareas en segundo plano y despertadores;
- los mensajes entre sesiones de Claude Code;
- `t3_thread_send` desde otro hilo del Entorno;
- la continuación tras un reinicio;
- una persona escribiendo en T3.

ESF puede reducirlas con la configuración del Harness y detectarlas leyendo el hilo, pero no anularlas.

**La ronda a ciegas no se garantiza dentro de un mismo Entorno.** Entregar las propuestas solo por ESF evita la exposición accidental si además se desactivan la memoria del Harness y los mensajes entre sesiones de Claude y se bloquean las herramientas de lectura de T3 en Claude. La lectura deliberada sigue abierta por la CLI `t3` y la base de datos. Por tanto, la elección es de ESF: una ceguera de mejor esfuerzo, detectable a posteriori, o un Entorno por miembro como en el Consejo.

## 1. Turnos sobre un Execution Thread vivo

### Lo que sí ofrece T3

| Operación | Cómo | Marca |
| --- | --- | --- |
| Enviar un Turno a un hilo existente | `t3_thread_send` con `threadId`. `mode:'auto'` arranca un hilo inactivo, dirige el turno en curso o encola. `queue` fuerza un turno nuevo y `steer` inyecta entre llamadas a herramientas | [D][c-send-tool] |
| Idempotencia del envío | `clientRequestId` deriva `messageId` y `commandId` estables | [O][c-send-svc] |
| Respuesta estructurada | `outputSchema` en el envío; `untilOutput` en `t3_thread_wait` devuelve `output` | [D][c-send-input] |
| Esperar el Turno | `t3_thread_wait` con `runId`, 30 s por defecto y 45 s como máximo; ante `timedOut`, se vuelve a llamar | [D][c-wait-input] |
| Leer lo dicho | `t3_thread_read` en vista `messages` o `activity`, con cursor | [D][c-read-tool] |
| Interrumpir | `t3_thread_interrupt`, o `stop: true` para parar el hilo, vaciar su cola y detener sus delegaciones | [D][c-interrupt] |
| Contexto nuevo en el mismo hilo | `freshContext: true` abre una sesión del Harness sin el contexto anterior, como `/clear` | [D][c-send-input] |

**Recomendaciones para ESF [I]:**

- Enviar cada Turno con `mode: 'queue'`, nunca `auto`. Si el miembro está trabajando por su cuenta, `auto` mezclaría el Turno con lo que esté haciendo.
- Pedir la intervención con `outputSchema`, por ejemplo `{texto, peticionDePalabra?, motivo?}`, y leerla con `untilOutput`.

### Lo que T3 no impide: escribir fuera del Turno

En T3, un agente solo produce texto dentro de un turno, pero hay turnos que ESF no inicia.

| Origen | Qué ocurre | Marca | ¿Se puede cerrar? |
| --- | --- | --- | --- |
| Tareas en segundo plano de Claude | Un Bash en segundo plano, un temporizador `sleep` o un subagente en segundo plano despiertan al agente con un turno nuevo cuando terminan | [O][c-claude-wake] [O][c-claude-sleep] | `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` desactiva las tareas en segundo plano ([D][cc-bg]). **[P]** Comprobar si también desactiva `ScheduleWakeup` |
| `ScheduleWakeup` de Claude | Programa un despertador de 60 a 3600 s con un prompt | [D][cc-wakeup] [O][c-claude-schedwake] | Regla de denegación `ScheduleWakeup` en los ajustes de Claude **[P]** |
| Mensajes entre sesiones de Claude Code | Una sesión puede listar y escribir a otras sesiones del mismo usuario y la misma máquina. Si la receptora está inactiva, el mensaje inicia un turno. Por defecto se entrega sin aprobación cuando emisor y receptor están en `bypassPermissions`, que es lo que T3 usa en Full access | [D][cc-xsession] [O][prev-claude-perm] | Denegar `SendMessage` y `ListAgents` y fijar `crossSessionInbound: "refuse"` ([D][cc-xsession]). T3 no lo fija ([O]: no aparece en el código del adaptador) |
| Otro hilo del Entorno | `t3_thread_send` acepta cualquier hilo cuyo modo no supere el del llamante. Entre hilos en Full access no hay barrera, y el mensaje queda con `senderThreadId` | [O][c-writes-threads] [O][c-target-limits] [O][c-send-svc] | No se puede quitar de T3 ([#57][prev-aisl]). En Claude, una regla de denegación `mcp__t3-code__t3_thread_send` **[P]** |
| `delegate_task`, `watch_pull_request`, `schedule_task` con `bindToCurrentThread` | Despiertan al hilo cuando termina el hijo, hay un evento del PR o vence el horario | [D][prev-orch] | Que el Encargo no los pida; ESF los detecta (ver más abajo) |
| Reinicio de T3 | Continúa el turno que quedó a medias y despierta a los hilos con trabajo en segundo plano para avisarles de que se detuvo | [D][t3-restart] | Se desactiva en **Settings → Maintenance**, para todo el Entorno |
| Compactación por inactividad «Before the cache expires (beta)» | Envía `/compact` antes de que caduque la caché | [D][t3-idlecompact] | El valor por defecto, «When you return», no envía nada |
| Una persona en T3 | Escribe en el hilo | — | Fuera del alcance de ESF |

**Cómo lo detecta ESF.** Cada mensaje lleva `createdBy`, `creationSource` y, si viene de otro hilo, `senderThreadId`; cada Turno tiene su `runId` ([O][c-actor] [O][c-timeline]). ESF conoce los `runId` de los Turnos que inició, así que cualquier otro es un turno no solicitado. Las llamadas a herramientas quedan como elementos `dynamic_tool` o `command_execution` en la vista `activity` ([O][c-items]). `pendingBackgroundTasks` en el detalle del hilo indica si queda trabajo que pueda despertarlo ([O][c-detail]).

### ¿Cuánto dura un hilo inactivo esperando a una persona?

| Capa | Qué caduca y cuándo | Marca |
| --- | --- | --- |
| Hilo de T3 | No encontré caducidad. A los 7 días sin actividad se asienta («settle») automáticamente, pero «any new message reactivates it». Se puede fijar **Never** por hilo. Archivarlo sí rechaza mensajes nuevos | [D][t3-settle] [O]: sin caducidad en el código |
| Proceso del Harness | T3 lo cierra a los **2 minutos** de inactividad si el Harness sabe reanudar la sesión (Claude y Codex sí), y a los 30 minutos si no. Lo mantiene abierto mientras haya trabajo en segundo plano, con un tope de 4 horas | [O][c-idle-const] [O][c-idle-for] [O][c-resume-claude] [O][c-resume-codex] |
| Sesión nativa de Claude | Se reanuda desde la transcripción `~/.claude/projects/<proyecto>/<sesión>.jsonl`. Claude Code borra las transcripciones a los **30 días** sin uso (`cleanupPeriodDays`, configurable) | [O][c-transcript] [D][cc-cleanup] [D][t3-usage-retention] |
| Sesión nativa de Codex | Se reanuda con `thread/resume` del app-server | [O][c-codex-resume]. **[P]** La retención de las sesiones de Codex no está documentada en la referencia de configuración |
| Caché de prompts de Claude | **1 hora** en suscripción dentro del uso del plan; **5 minutos** con API key o con créditos de uso. Cada lectura la renueva. Un hilo de T3 es una sesión del SDK con el TTL de la conversación principal | [D][cc-cache-ttl] [O][c-claude-ttl] [D][t3-claude-cache] |
| Caché de prompts de OpenAI | En memoria, entre 5 y 10 minutos y hasta 1 hora; con retención extendida, hasta 24 horas en los modelos que la admiten | [D][oai-cache]. **[P]** Cuál usa Codex con una cuenta de ChatGPT |
| Acceso OAuth de ESF a T3 | 30 días, revocable | [D][t3-outside-auth] |

**Conclusión práctica [I].** Una espera de horas o de días no pierde el hilo ni la sesión nativa mientras la transcripción exista. Lo que sí se pierde es la caché: tras más de 1 hora con suscripción de Claude, el primer Turno vuelve a procesar el contexto completo sin caché. Si el contexto pasa de unos 200 000 tokens, T3 puede proponer compactarlo ([D][t3-idlecompact]). Para un Refinamiento de más de 30 días hay que subir `cleanupPeriodDays` en el Entorno.

## 2. Tres hilos a la vez

### Límites de concurrencia

| Dónde | Límite | Marca |
| --- | --- | --- |
| T3, hilos por Entorno | No encontré un tope de hilos o turnos simultáneos | [O]: búsqueda en el servidor |
| T3, trabajador interno | 4 ranuras para despachar efectos, como el inicio de un turno. Una ranura que espera más de 30 s pasa a otro trabajo, así que un turno largo no bloquea a los demás | [O][c-worker] |
| T3, lecturas de historial | `t3_thread_read` y `t3_thread_list` se limitan a **2 a la vez** en todo el Entorno, porque cada una ocupa un lector de SQLite durante segundos en bases grandes | [O][c-history-sem] |
| Claude, suscripción | Los límites de sesión y semanales se comparten entre todos los modelos y sesiones de la cuenta. Una ráfaga puede agotar el límite semanal antes de que se restablezca el de sesión | [D][cc-limits] |
| Claude, API | Límites de tokens y peticiones por minuto a nivel de organización | [D][cc-costs] |
| Codex | `agents.max_concurrent_threads_per_session` limita solo los subagentes de una sesión, no los hilos de T3 | [D][codex-config] |
| Codex, suscripción | Límites de 5 horas y semanales | [D][t3-codex-limits]. **[P]** Fuente primaria de OpenAI |

**Consecuencia [I].** Tres hilos no chocan con ningún límite de T3. El cuello de botella es la Cuenta del Harness, que ya está resuelto como espera de cuota en [#34][34]. Si los miembros o ESF hacen muchas lecturas de historial, las de ESF esperan turno junto con las de la interfaz: conviene que ESF lea con cursor desde `nextPosition` y use las respuestas estructuradas de `t3_thread_wait` antes que releer el hilo.

### Latencia de un Turno [I]

Nadie publica cifras. Los componentes que añaden tiempo al Turno de un miembro inactivo más de 2 minutos son:

1. **Arrancar el proceso del Harness**, porque T3 lo cerró ([O][c-idle-const]).
2. **Reanudar la sesión.** En Claude, la reanudación espera a que conecten sus servidores MCP antes de la primera petición; el máximo por servidor es de 30 s ([O][c-claude-ttl] [D][cc-mcp-timeout]).
3. **Volver a procesar el contexto** si la caché caducó.
4. **Generar la respuesta.**
5. **Consultar a T3**: `t3_thread_wait` responde en cuanto termina el Turno, dentro de cada intervalo de 45 s, o ESF se suscribe a MCP Events ([D][t3-outside-auth]).

**[P]** Medir el tiempo de un Turno con el proceso abierto (menos de 2 minutos), cerrado pero con caché (menos de 1 hora) y cerrado sin caché, para Claude y Codex.

### Consumo de la Cuenta del Harness

- **Cada Turno vuelve a enviar todo el contexto** del miembro; con la caché caliente se factura como lectura ([D][cc-cache]).
- **Precios de la API de Claude.** Escritura de caché de 5 minutos: 1,25 veces la entrada base. Escritura de 1 hora: 2 veces. Lectura: 0,1 veces, o 0,05 en Opus 5.5 y Sonnet 5.5 ([D][api-cache]). OpenAI: lecturas a 0,1 veces o menos ([D][oai-cache]).
- **Lo que esto implica [I].** Un Turno corto tras una pausa breve cuesta poco más que el mensaje nuevo y la respuesta. Un Turno tras una espera larga cuesta reescribir todo el contexto, a 2 veces la entrada base con TTL de 1 hora. En suscripción, ese coste se descuenta de los límites de uso con una equivalencia que Anthropic no publica.
- **Los tres miembros no comparten caché entre sí.** Claude Code solo comparte prefijo entre sesiones del mismo directorio con el mismo prompt de sistema e historial inicial ([D][cc-cache-scope]), y las conversaciones de los miembros divergen desde el primer mensaje.
- **Coste oculto de la Petición de palabra [I].** Un agente solo puede pedir la palabra dentro de un Turno. Si cada Message de la Mesa se entrega a los miembros que no tienen la palabra para que decidan si la piden, cada Message cuesta hasta tres Turnos, con su relectura de contexto. Es una decisión de ESF (ver preguntas).
- **Datos de consumo.** T3 guarda tokens y aciertos de caché por hilo, pero no los expone por MCP ([#34][34]). Solo `promptCacheExpiresAt` de Claude alimenta la compactación por inactividad ([O][c-idlecompact-code]).

## 3. A ciegas

[#57][prev-aisl] ya estableció que dentro de un Entorno no hay frontera: cualquier hilo en Full access puede listar, buscar y leer cualquier otro, el servidor `t3-code` no se puede quitar, y la memoria de Claude es común a todos los worktrees de un repositorio. Esta nota añade lo que cambia para la Mesa.

### Qué es distinto en la Mesa

- **GitHub queda fuera hasta aprobar la Spec.** Durante el Refinamiento, el mapa y la discusión viven solo en ESF ([ADR 0007][adr7], [#45][45]), y desaparece el canal que más pesaba en el Consejo. La excepción son las ramas `prototype/…`: si un miembro sube un prototipo durante una Arena, los demás pueden verlo con `git fetch` **[I]**.
- **La ventana es corta.** La ceguera solo se exige en la Arena y en la primera ronda de un Debate. Después todos leen todo.
- **Un canal nuevo: los mensajes entre sesiones de Claude Code.** Durante una Arena en paralelo, los procesos de los tres miembros están vivos a la vez. Un miembro puede listar a los demás con `ListAgents` y escribirles con `SendMessage`. En `bypassPermissions` hacia `bypassPermissions`, el mensaje se entrega por defecto ([D][cc-xsession]). Así, uno puede pedir a otro su propuesta y además iniciarle un turno.
  - **[V]** Desde este subagente, `ListAgents` respondió con el nombre de la sesión principal de este hilo de T3 («Wayfinder Map 61»), así que las sesiones que lanza T3 tienen buzón. No listó ninguna otra sesión local; lo atribuyo **[I]** a que T3 cierra los procesos inactivos a los 2 minutos.
- **Escribir en el hilo de otro.** Además de leer, un miembro puede enviar a otro un mensaje con `t3_thread_send`, interrumpirlo o archivar su hilo, porque todas estas herramientas solo comparan modos ([O][c-writes-threads] [O][c-organize]).

### Lectura accidental frente a deliberada

| Canal | Accidental: el agente se topa con ello sin buscarlo | Deliberada: el agente lo busca | Control posible en un mismo Entorno |
| --- | --- | --- | --- |
| Memoria automática de Claude | **Sí.** Se carga en el contexto al iniciar la sesión ([D][cc-cache]) | Sí, leyendo los archivos | `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` por instancia ([#57][prev-aisl]); queda la lectura deliberada de lo ya escrito |
| Archivos en el checkout común | **Sí**, por ejemplo con `git status` o un `ls` | Sí | Un worktree por miembro, o que la Mesa no escriba en el árbol hasta el Prototipo |
| Mensaje de otro miembro (`SendMessage`, `t3_thread_send`) | **Sí**, el receptor no lo pide | — | Claude: denegar `SendMessage` y `ListAgents` y fijar `crossSessionInbound: "refuse"` ([D][cc-xsession]). `t3_thread_send` en Claude: denegar `mcp__t3-code__t3_thread_send` **[P]**. En Codex no hay control: T3 sobrescribe la configuración del servidor `t3-code` ([O][c-codex-mcp]) |
| `t3_thread_list`, `t3_thread_search`, `t3_thread_read` | Poco probable, salvo que el agente explore hilos | Sí | Claude: reglas de denegación `mcp__t3-code__t3_thread_read`, `…_search` y `…_list`. T3 carga los ajustes de usuario, proyecto y local ([O][c-settingsources]), y las denegaciones se aplican también en `bypassPermissions` ([D][cc-sdk-bypass] [D][cc-perm-mcp]). **[P]** Comprobar que bloquean las herramientas que inyecta T3. Codex: sin control ([O][c-codex-mcp]) |
| CLI `t3 thread show` y `statev2.sqlite` | No | Sí, con Bash en Full access ([#57][prev-aisl]) | Ninguno dentro del Entorno |
| Transcripciones de Claude y sesiones de Codex | No | Sí | Ninguno dentro del Entorno |
| Ramas `prototype/…` | Posible con `git fetch` | Sí | Que ESF publique los prototipos después de la ronda |

Las reglas de denegación reducen el riesgo accidental, pero el propio agente puede editar `.claude/settings.local.json` en Full access. Por eso deben ir en los ajustes de usuario de la instancia o como `--settings` en sus argumentos de arranque, nunca en el repositorio **[I]**.

### ¿Basta con entregar las propuestas solo por ESF?

- **Contra la exposición accidental, sí**, si se suman cuatro controles en el Entorno de la Mesa:
  1. memoria del Harness desactivada;
  2. mensajes entre sesiones de Claude cerrados;
  3. herramientas de lectura y envío de T3 denegadas en Claude;
  4. un worktree por miembro, o ninguna escritura en el árbol durante la ronda.

  Codex no admite el tercer control, así que un miembro en Codex queda menos cerrado **[I]**.
- **Contra la lectura deliberada, no.** Con Bash en Full access, la CLI `t3` y la base de datos siguen abiertas. Solo un Entorno por miembro lo acredita, como en el Consejo ([#57][prev-aisl]).
- **Lo que sí puede ESF siempre: detectarla.** Antes de revelar la Arena, ESF puede recorrer la vista `activity` de los tres hilos y buscar llamadas a `t3_thread_*`, `SendMessage`, `ListAgents` o comandos `t3`/`sqlite3`. También puede comprobar que no hay turnos que no inició. **[I]** La detección cubre lo que el Harness registra como herramienta; un comando de Bash ofuscado exige revisar `command_execution` con más cuidado.
- **[I]** La diferencia de fondo con el Consejo es la gravedad. En el Consejo, un veredicto contaminado invalida una puerta de calidad. En la Mesa, el anclaje degrada una propuesta que de todos modos decide una persona. Esa diferencia puede justificar una ceguera de mejor esfuerzo con auditoría, pero la decisión es de ESF.

## 4. Recuperación

| Situación | ¿Se recupera el mismo hilo? | Qué hace ESF | Marca |
| --- | --- | --- | --- |
| Se cae el Puente o la red entre ESF y T3 | **Sí.** El hilo sigue en el servidor y el Turno en curso termina | Releer con el cursor guardado y repetir `t3_thread_wait` con el `runId`. Si se perdió la respuesta de un envío, repetirlo con el mismo `clientRequestId` dentro de la misma sesión OAuth | [D][prev-t3] |
| Se perdieron eventos de MCP | Sí | El búfer es de 1000 hitos en memoria y las suscripciones duran hasta 1 hora: releer el hilo | [D][t3-outside-auth] |
| ESF tuvo que volver a autorizarse | Sí, si guardó el `threadId` | La clave de idempotencia cambia de espacio; localizar el hilo antes de reenviar ([#28][prev-t3]) | [D][prev-t3] |
| Reinicio del servidor T3, de la app o del equipo, con el miembro inactivo | **Sí.** Nada que continuar; el siguiente Turno reanuda la sesión nativa | Enviar el Turno normalmente | [O][c-resume-claude] [O][c-resume-codex] |
| Reinicio con un Turno a medias | **Sí, por defecto.** T3 continúa el turno inconcluso. Tras 3 recuperaciones seguidas espera un mensaje. No continúa si el hilo espera una respuesta, una aprobación o un secreto, ni si está archivado, aplazado o asentado | Tratar la continuación como parte del mismo Turno, porque es el mismo encargo, y verificar el resultado | [D][t3-restart] [O][c-restart-chain] |
| El proceso del Harness cae a mitad del Turno, sin reiniciar T3 | **[P]** Probablemente falla el Turno y el hilo sigue utilizable | Reintentar el Turno con `queue` | — |
| La sesión nativa no se puede reanudar: transcripción borrada a los 30 días, otro `CLAUDE_CONFIG_DIR`, historial rechazado o entrega incierta | **El hilo sí, la sesión no.** T3 abre una sesión nativa nueva en el mismo hilo y le entrega un «Recovered context»: el historial del hilo recortado, por defecto, a **16 000 tokens** (`T3CODE_CONTEXT_HANDOFF_TOKEN_CAP`, entre 1024 y 64 000) | Detectarlo por el elemento `handoff` con título «Recovered context» en la vista `activity`. Decidir si cuenta como el mismo Run (ver preguntas) | [O][c-fallback] [O][c-recovery-item] [O][c-handoff-cap] [O][c-claude-notfound] |
| Otro cliente escribe en la misma sesión nativa, o la reanudación no responde | Ni sí ni no: T3 no abre una sesión nueva para no partir la conversación, y el Turno falla | Reintentar más tarde; si persiste, Asunto de atención | [O][c-inuse] |
| Hilo archivado, por una persona o por otro agente | **No acepta mensajes** hasta desarchivarlo | Desarchivar con `t3_thread_organize` o dar el Run por perdido | [D][t3-settle] [O][c-organize] |
| Hilo asentado a los 7 días | Sí; un mensaje lo reactiva. Al asentarse se cierran sus terminales inactivos | Fijar **Never** en los hilos de la Mesa o aceptar el reactivado | [D][t3-settle] |
| Entorno inaccesible (equipo apagado o dormido) | Sí, cuando vuelva; mientras tanto los agentes se pausan | Esperar a la vista, según [#33][33] | [D][t3-awake] |

**Cuándo dar el Run por perdido [I].** Cuando ocurra cualquiera de estas cosas:

- el hilo se borró;
- el Entorno no vuelve;
- el hilo se archivó y nadie lo restaura;
- el Turno falla tras los reintentos;
- T3 cayó en el «Recovered context» y ESF decide no aceptarlo como el mismo Run.

**No usar `freshContext` para crear un Run nuevo en el mismo hilo [I].** El agente seguiría pudiendo leer la transcripción anterior de su propio hilo con `t3_thread_read`, lo que incumple la regla «nunca la transcripción». Un Run nuevo necesita un hilo nuevo.

## Preguntas que ESF tiene que decidir

1. **Petición de palabra.** Un agente solo produce texto dentro de un Turno. ¿Se entrega cada Message a todos los miembros para que decidan si piden la palabra, con hasta tres Turnos y tres relecturas de contexto por Message? ¿O el Orchestrator decide sin consultarles y solo pregunta en momentos concretos, como al cerrar una ronda?
2. **Turnos no solicitados.** Si un miembro produce un turno que ESF no inició, ¿qué hace ESF? Puede descartarlo sin mostrarlo, retenerlo como Petición de palabra o mostrarlo marcado. ¿Interrumpe el hilo con `stop: true`?
3. **«Recovered context».** Cuando T3 reanuda en una sesión nueva con un extracto de hasta 16 000 tokens del historial del hilo, ¿sigue siendo el mismo Run? ¿O ESF lo trata como Run perdido y abre uno nuevo con Encargo y resumen, según el ADR 0009?
4. **Nivel de ceguera.** ¿Basta en la Arena y la primera ronda de un Debate con una ceguera de mejor esfuerzo en un Entorno compartido, con los controles del apartado 3 y una auditoría antes de revelar? ¿O se exige un Entorno por miembro, como en el Consejo?
5. **Miembros en Codex.** Si la ceguera es de mejor esfuerzo, ¿se admite un miembro en Codex, en el que no se pueden denegar las herramientas de T3?
6. **Configuración del Entorno de la Mesa.** ¿Quién fija y verifica en ese Entorno estos ajustes?
   - `cleanupPeriodDays` por encima de la duración máxima de un Refinamiento;
   - la memoria del Harness desactivada;
   - `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS`;
   - los mensajes entre sesiones cerrados;
   - **Auto-settle: Never** en los hilos de la Mesa;
   - la compactación por inactividad en «When you return».
7. **Pausas largas.** Tras más de 1 hora sin Turno en suscripción de Claude, el siguiente Turno reescribe todo el contexto. ¿Hay un tope de inactividad o de tamaño de contexto a partir del cual ESF compacta o sustituye el Run?

## Comprobaciones pendientes

- [ ] Medir la latencia de un Turno con el proceso abierto, cerrado con caché caliente y cerrado sin caché, en Claude y Codex, en Windows y macOS.
- [ ] Comprobar que las reglas de denegación `mcp__t3-code__t3_thread_read`, `…_search`, `…_list` y `…_send`, puestas en los ajustes de usuario o en `--settings` de la instancia de Claude, bloquean las herramientas que inyecta T3 en `bypassPermissions`.
- [ ] Comprobar si `CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1` desactiva también `ScheduleWakeup`, o si hace falta denegarlo aparte.
- [ ] Ver si los procesos de tres hilos de T3 que trabajan a la vez se listan entre sí con `ListAgents` y si un `SendMessage` entre ellos inicia un turno.
- [ ] Ver qué hace T3 cuando el proceso de Claude o de Codex cae a mitad de un Turno sin que se reinicie el servidor.
- [ ] Confirmar la retención de las sesiones de Codex y la retención de caché que usa Codex con una cuenta de ChatGPT.
- [ ] Provocar un «Recovered context» (borrando la transcripción en un entorno de prueba) y comprobar que ESF lo detecta en la vista `activity`.
- [ ] Repetir la lectura del código con cada versión estable de T3. Un cambio en `ProviderSessionManager.ts`, `ProviderTurnStartService.ts`, `McpToolAccess.ts` o `handoffBudget.ts` puede alterar estas conclusiones.

**Alcance.** Leí documentación y código en los commits fijados e hice una llamada de solo lectura (`ListAgents`) desde este hilo. No lancé hilos, no envié Turnos ni leí hilos ajenos.

[ticket]: https://github.com/CarlosCaravanTsz/software-factory/issues/61
[45]: https://github.com/CarlosCaravanTsz/software-factory/issues/45#issuecomment-7669627713
[34]: https://github.com/CarlosCaravanTsz/software-factory/issues/34
[33]: https://github.com/CarlosCaravanTsz/software-factory/issues/33
[adr7]: https://github.com/CarlosCaravanTsz/software-factory/blob/992ac3f/docs/adr/0007-solo-el-trabajo-se-refleja-en-github.md
[adr9]: https://github.com/CarlosCaravanTsz/software-factory/blob/992ac3f/docs/adr/0009-refinamiento-en-una-mesa-de-expertos-moderada.md
[prev-t3]: https://github.com/CarlosCaravanTsz/software-factory/blob/research/esf-t3code/docs/research/esf-t3code.md
[prev-aisl]: https://github.com/CarlosCaravanTsz/software-factory/blob/research/t3code-aislamiento-revisores/docs/research/t3code-aislamiento-revisores.md
[prev-orch]: https://github.com/CarlosCaravanTsz/software-factory/blob/research/t3code-orchestrator/docs/research/t3code-orchestrator.md
[prev-claude-perm]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L4180-L4227
[t3-rel]: https://github.com/pingdotgg/t3code/releases/tag/v0.1.16
[t3-tree]: https://github.com/pingdotgg/t3code/tree/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff
[c-send-result]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/contracts/src/orchestratorMcp.ts#L637-L648
[c-send-input]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/contracts/src/orchestratorMcp.ts#L616-L635
[c-wait-input]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/contracts/src/orchestratorMcp.ts#L650-L683
[c-interrupt]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/contracts/src/orchestratorMcp.ts#L685-L709
[c-detail]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/contracts/src/orchestratorMcp.ts#L540-L566
[c-timeline]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/contracts/src/orchestratorMcp.ts#L582-L600
[c-send-tool]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/mcp/toolkits/orchestrator/tools.ts#L292-L303
[c-read-tool]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/mcp/toolkits/orchestrator/tools.ts#L260-L273
[c-writes-threads]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/mcp/toolkits/orchestrator/handlers.ts#L211-L228
[c-target-limits]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/mcp/threadAccess.ts#L219-L236
[c-send-svc]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/mcp/OrchestratorMcpService.ts#L4092-L4127
[c-history-sem]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/mcp/McpToolAccess.ts#L158-L164
[c-organize]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/mcp/toolkits/thread/tools.ts#L36-L69
[c-actor]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/contracts/src/orchestrationV2.ts#L102-L120
[c-items]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/contracts/src/orchestrationV2.ts#L2352-L2361
[c-idle-const]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/ProviderSessionManager.ts#L98-L101
[c-idle-for]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/ProviderSessionManager.ts#L1882-L1988
[c-worker]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/EffectWorker.ts#L1094-L1131
[c-resume-claude]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L815
[c-resume-codex]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L396
[c-transcript]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L16658-L16680
[c-claude-notfound]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L17156-L17193
[c-codex-resume]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L9580-L9630
[c-codex-mcp]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/CodexAdapterV2.ts#L1902-L1923
[c-claude-ttl]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L2667-L2690
[c-claude-sleep]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L2733-L2741
[c-claude-schedwake]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L4788-L4797
[c-claude-wake]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L7167-L7194
[c-settingsources]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/Adapters/ClaudeAdapterV2.ts#L4455
[c-fallback]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/ProviderTurnStartService.ts#L2523-L2675
[c-inuse]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/ProviderTurnStartService.ts#L2606-L2614
[c-recovery-item]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/ProviderTurnStartService.ts#L2033-L2150
[c-handoff-cap]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/packages/provider-core/src/server/handoffBudget.ts#L15-L20
[c-restart-chain]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/RestartContinuation.ts#L42-L43
[c-idlecompact-code]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/apps/server/src/orchestration-v2/IdleCompaction.ts#L26-L31
[t3-restart]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/docs/user/updating.md#L20-L25
[t3-settle]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/docs/user/thread-sidebar.md#L71-L84
[t3-idlecompact]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/docs/user/providers-claude.md#L29-L37
[t3-claude-cache]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/docs/user/providers-claude.md#L34
[t3-usage-retention]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/docs/user/usage.md#L13
[t3-codex-limits]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/docs/user/providers-codex.md#L42
[t3-outside-auth]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/docs/user/outside-agents.md#L27-L41
[t3-awake]: https://github.com/pingdotgg/t3code/blob/64fe9a63cd58b36bf61ef950796c1a2f7fcfcbff/docs/user/README.md#L28
[cc-cache]: https://code.claude.com/docs/en/prompt-caching
[cc-cache-ttl]: https://code.claude.com/docs/en/prompt-caching#which-ttl-each-request-gets
[cc-cache-scope]: https://code.claude.com/docs/en/prompt-caching#cache-scope
[cc-cleanup]: https://code.claude.com/docs/en/settings-reference#cleanupperioddays
[cc-xsession]: https://code.claude.com/docs/en/cross-session-messaging
[cc-perm-mcp]: https://code.claude.com/docs/en/permissions#mcp
[cc-sdk-bypass]: https://code.claude.com/docs/en/agent-sdk/permissions#bypass-permissions-mode-bypasspermissions
[cc-limits]: https://code.claude.com/docs/en/errors#youve-hit-your-session-limit
[cc-costs]: https://code.claude.com/docs/en/costs#rate-limit-recommendations
[cc-bg]: https://code.claude.com/docs/en/mcp#automatic-backgrounding-of-long-tool-calls
[cc-wakeup]: https://code.claude.com/docs/en/agent-sdk/typescript#schedulewakeup
[cc-mcp-timeout]: https://code.claude.com/docs/en/errors#mcp-permission-prompt-tool-not-found
[api-cache]: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
[oai-cache]: https://developers.openai.com/api/docs/guides/prompt-caching
[codex-config]: https://learn.chatgpt.com/docs/config-file/config-reference
