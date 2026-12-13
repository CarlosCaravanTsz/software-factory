# ¿Puede Muse sostener al Orchestrator con el contrato de los Motores de coordinación?

Investigación del 13 de diciembre de 2026 para [¿Puede Muse sostener al Orchestrator con el contrato de los Motores de coordinación?](https://github.com/CarlosCaravanTsz/software-factory/issues/65) del [mapa de ESF](https://github.com/CarlosCaravanTsz/software-factory/issues/20). Compara Muse, el agente personal de Meta, con el contrato decidido en [¿Cómo sostiene Grok Bot al Orchestrator siempre activo de varios Projects?](https://github.com/CarlosCaravanTsz/software-factory/issues/54) y usa como plantilla la [nota sobre Grok Bot](https://github.com/CarlosCaravanTsz/software-factory/blob/2cc1a4bacd4900cf179fb9c82747e8683bfd7e84/docs/research/grokbot-multi-project.md). Revisión de documentación oficial y especificaciones. No se conectó ninguna cuenta ni se ejecutó ninguna prueba.

Estados usados:

- **Documentado**: lo dice una fuente primaria enlazada (Centro de ayuda de Meta, [platform.muse.ai](https://platform.muse.ai/docs), condiciones de Muse, blog oficial en muse.ai, sala de prensa de Meta).
- **No documentado**: ninguna fuente primaria lo dice. No se deduce ni a favor ni en contra.
- **A verificar**: hace falta una prueba en cuenta real (ver [Pruebas mínimas](#pruebas-mínimas-en-cuenta-real)) o una consulta a Meta.

Las fuentes secundarias (blogs de terceros) se señalan como tales y nunca bastan para «Documentado».

## Respuesta corta

**No, con la documentación actual.** Muse no cumple la primera condición y cumple la segunda solo a medias:

1. **Activación por evento: no.** Muse no tiene un webhook ni una API documentados para que un sistema externo lo ponga en marcha. Solo hay dos caminos indirectos, y ninguno dice si el envío fue aceptado: un correo a la dirección @muse.ai desde una dirección verificada, o una tarea programada que consulta ESF cada cierto tiempo. El segundo contradice el contrato, que no admite Activaciones periódicas.
2. **Cliente MCP con conector propio: a medias.** Un conector personalizado se crea pidiéndoselo a Muse en el chat, y la credencial queda en el almacén seguro de la cuenta. Que ese conector hable MCP no está documentado: Meta habla de «APIs o CLIs». Por defecto Muse pide aprobación antes de cada escritura. Se puede elegir «permitir siempre» por conector, pero no consta qué pasa con una aprobación pendiente si nadie responde.
3. **Aislamiento por cuenta: sí en lo técnico, dudoso en lo contractual.** Cada usuario tiene una VM propia aislada y un único agente con una memoria persistente que no se puede apagar. Eso encaja con «una Cuenta de coordinación por Cliente». Pero Muse es un producto personal ligado a una Meta Account: no hay cuentas de empresa ni de servicio. Además, las condiciones exigen supervisión humana efectiva y prohíben crear cuentas en masa o de forma automatizada.

**Implicación.** Muse no entra en el MVP como Motor de coordinación. Solo cambiaría si Meta publica un disparador entrante (webhook o API del agente) y cuentas que no sean personales. Meta ya anunció una plataforma empresarial con «Muse API», pero sin detalles; las fuentes son secundarias. Si se quiere apurar antes, las pruebas P1–P3 deciden si el camino de Muse Mail es viable.

## 1. Activación por evento

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Muse sigue trabajando con la app cerrada y vuelve «cuando algo cambia o necesita aprobación». | Documentado | [Introducing Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/) |
| Con una meta o tarea fijada, Muse trabaja «según un horario y en respuesta a eventos relevantes». | Documentado | [How We Designed Muse](https://muse.ai/blog/how-we-designed-muse) |
| Tareas recurrentes: diarias, semanales o con intervalo propio. Se entregan como mensajes en la conversación con Muse y siguen hasta cancelarlas. | Documentado | [Reminders and scheduled tasks](https://www.meta.com/help/superintelligence/1484325780075655/) |
| Intervalo mínimo de una tarea recurrente. | No documentado | P4 |
| Algunos conectores envían información por iniciativa propia: el calendario avisa de cambios y el correo puede dejar leer los mensajes nuevos. | Documentado | [How Muse works with Connectors](https://www.meta.com/help/superintelligence/1687253048996149/) |
| Que un conector personalizado (o uno propio de ESF) pueda empujar eventos a Muse. | No documentado. Los ejemplos son conectores de Meta. | — |
| Webhook, API o SDK para que un sistema externo ponga en marcha al agente Muse. | No documentado. Ni el Centro de ayuda, ni platform.muse.ai, ni los blogs oficiales lo mencionan. | — |
| Un tercero sostiene que no existe un webhook entrante y propone un puente propio. | Fuente secundaria | [muse-cloudflare-webhook](https://github.com/rjerue/muse-cloudflare-webhook) |
| Muse puede tener su propia dirección @muse.ai. Una dirección externa verificada permite a Muse reconocer las instrucciones que llegan desde ella «como tuyas». | Documentado | [About Muse email addresses](https://www.meta.com/help/superintelligence/1149305437517250/) |
| Muse trata el correo «con especial cuidado»: puede pedir confirmación y negarse a temas sensibles, incluidas las credenciales. | Documentado | [About Muse email addresses](https://www.meta.com/help/superintelligence/1149305437517250/) |
| Solo se debe verificar una dirección «que poseas y a la que solo tú accedas». Quien acceda a ella puede dar instrucciones a Muse. | Documentado | [About Muse email addresses](https://www.meta.com/help/superintelligence/1149305437517250/) |
| Si un correo entrante arranca trabajo sin persona presente, con qué latencia y si hay un acuse distinto del SMTP. | No documentado | P3 |
| Límites de correo entrante. Solo se documentan límites de **envío** desde @muse.ai. | No documentado / Documentado | [About Muse email addresses](https://www.meta.com/help/superintelligence/1149305437517250/) |

**Conclusión.** No hay un equivalente al webhook de rutina de Grok Bot. ESF no puede saber si un envío fue aceptado: un `250` de SMTP solo dice que el servidor de correo lo recibió. Con Muse Mail, la única señal de inicio sería la llamada a `ack_activation`, que el contrato ya exige. El sondeo con una tarea programada no es una Activación por evento. Además, consume uso aunque no haya nada que hacer.

## 2. MCP y conector propio

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Para un servicio que no está en la lista, se pide a Muse que cree un **conector personalizado**. Muse guía el proceso, que puede incluir obtener datos de la API del servicio. Las credenciales quedan en el Secure Credentials Store. Meta no revisa estos conectores. | Documentado | [How Muse works with Connectors](https://www.meta.com/help/superintelligence/1687253048996149/) |
| Muse puede escribir sus propios conectores para servicios «que tengan sus propias APIs o CLIs». | Documentado | [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) |
| Que un conector personalizado sea un cliente MCP (transporte, versión de MCP, OAuth). | No documentado. Ninguna página de ayuda nombra MCP. | P1 |
| Varios blogs dicen que se puede pegar la URL de un servidor MCP remoto en **Settings → Connectors → Add custom connector**. Otros dicen que no hay tal formulario. | Fuente secundaria, contradictoria | [AnythingMCP](https://anythingmcp.com/guides/clients/muse), [9io.ai](https://9io.ai/blog/meta-muse-connectors), [Parallel](https://parallel.ai/articles/meta-muse-custom-integrations) |
| La **Muse Connector Platform** admite conectores de terceros, incluidos «servidores MCP». Meta revisa cada envío y lo publica en Settings > Connectors. | Documentado | [Connector Terms](https://platform.muse.ai/terms), [Connector Guidelines](https://platform.muse.ai/docs) |
| La plataforma exige verificar la empresa, una cuenta de prueba permanente para las pruebas automáticas de Meta y que la conexión aporte valor frente al navegador. Es un catálogo público, no un conector privado por Cliente. | Documentado | [Connector Guidelines §1, §5](https://platform.muse.ai/docs) |
| La credencial queda en `hatch-authd`, dentro de la VM del usuario. El agente solo ve un token sustituto. Sentinel pone la credencial real al salir la petición. | Documentado | [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) |
| Toda salida de red pasa por Sentinel, que puede permitirla, denegarla o preguntar al usuario. | Documentado | [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) |
| Muse sale a servicios externos por la red de Meta. IPs de origen publicadas. | Documentado / No documentado | [Confidential VM](https://www.meta.com/help/superintelligence/947796291517569/) |

**Aprobaciones.**

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Permisos de conectores: «Ask for some actions» pregunta antes de **cada escritura** y de lecturas importantes. «Always ask» pregunta antes de todo. Hay ajustes por conector y por tarea programada. | Documentado | [Guidance and approval](https://www.meta.com/help/superintelligence/1385290430137537/) |
| Opciones al aprobar: una vez, para esta tarea, para este sitio, **siempre** (para ese conector) o denegar. | Documentado | [Guidance and approval](https://www.meta.com/help/superintelligence/1385290430137537/) |
| En conectores de la plataforma, las escrituras «sensibles» (irreversibles: compras, correos) piden aprobación **cada vez** y no admiten «permitir siempre». | Documentado | [Connector Guidelines §3.3](https://platform.muse.ai/docs) |
| Cómo se clasifican las herramientas de un conector personalizado (lectura, escritura, sensible). | No documentado. En la plataforma lo decide la revisión de Meta. | P2 |
| Si la decisión es preguntar, Sentinel crea una aprobación pendiente y **la ejecución se detiene**. La petición llega a la app como tarjeta, fuera del chat. | Documentado | [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) |
| Si una aprobación pendiente caduca, cuánto tarda y qué recibe el servidor. | No documentado | P2 |
| Los permisos pueden ser de un uso, de sesión, de tarea, con plazo o perpetuos. Sentinel decide cuáles ofrecer. | Documentado | [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) |

**Especificación MCP.** La revisión vigente es la [2026-07-28](https://modelcontextprotocol.io/docs/2026-07-28/learn/versioning), que elimina las sesiones de protocolo y pide pasar el estado como identificadores emitidos por el servidor ([Key Changes](https://modelcontextprotocol.io/specification/2026-07-28/changelog), punto 1). Eso encaja con la referencia de Activación. Qué versión negocia Muse, si negocia alguna: **no documentado** (P1). Si el conector personalizado es código REST escrito por Muse, ESF tendría que ofrecer también una API HTTP equivalente al MCP.

**Conclusión.** La credencial es de la cuenta y el agente nunca la ve, lo que encaja con «credencial ↔ Cliente». Pero el conector propio por MCP no está documentado. Además, las herramientas de escritura de ESF (`submit_proposal`, `record_decision`, `launch_run`) piden aprobación por defecto, y nadie responde en una Activación. La única salida documentada es «permitir siempre» por conector, y no consta que exista para un conector personalizado.

## 3. Aislamiento por cuenta

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Cada usuario tiene su propia VM en la nube. «La VM de cada usuario está aislada para que ningún otro agente pueda acceder a ella.» | Documentado | [Privacy, safety and security](https://www.meta.com/help/superintelligence/1047255454427887/), [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) |
| Un usuario tiene **un** Muse: una conversación principal larga y chats laterales. | Documentado | [Get started](https://www.meta.com/help/superintelligence/1331373868832401/), [How We Designed Muse](https://muse.ai/blog/how-we-designed-muse) |
| Varios agentes con nombre dentro de la misma cuenta, como los Bots de Grok. | No documentado. Solo se documentan subagentes internos («swarms of subagents»). | [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) |
| En los chats laterales, Muse «sigue al tanto» del chat principal y de los demás chats laterales. No aíslan. | Documentado | [Get started](https://www.meta.com/help/superintelligence/1331373868832401/) |
| La memoria persiste entre conversaciones. Incluye lo dicho, patrones observados, contexto de los conectores y un sistema de memoria en archivos (`MEMORY.md`, `Soul.md`, `Identity.md`). | Documentado | [Personality and memories](https://www.meta.com/help/superintelligence/995796179982326/), [Manage your Muse data](https://www.meta.com/help/superintelligence/2225571704857152/) |
| Un ajuste para apagar o limitar la memoria. | No documentado. Solo se documentan la edición de `MEMORY.md`, la skill de olvido («en la medida de lo posible») y el reinicio. | [Manage your Muse data](https://www.meta.com/help/superintelligence/2225571704857152/) |
| Tras borrar algo, Muse puede seguir recordando lo que aprendió de ello. Al desconectar un conector, lo ya usado puede quedar en la memoria y el historial. | Documentado | [Manage your Muse data](https://www.meta.com/help/superintelligence/2225571704857152/), [Connectors](https://www.meta.com/help/superintelligence/1687253048996149/) |
| Reiniciar Muse borra todo: historial, archivos, tareas activas y memoria. No se puede deshacer. | Documentado | [Manage your Muse data](https://www.meta.com/help/superintelligence/2225571704857152/) |
| Muse es proactivo: envía mensajes por iniciativa propia. Se puede pedirle que lo desactive. | Documentado | [How We Designed Muse](https://muse.ai/blog/how-we-designed-muse) |
| Se accede con una Meta Account, que puede crearse con un correo o un teléfono. | Documentado | [Get started](https://www.meta.com/help/superintelligence/1331373868832401/) |
| Cuentas de empresa, de equipo o de servicio para Muse. | No documentado. Meta anunció el 28 de septiembre de 2026 una plataforma empresarial con «Muse API», pero solo se conoce por prensa y blogs. | [Axios](https://www.axios.com/2026/09/29/meta-muse-ai-small-business) (secundaria) |
| «Compartir espacios con personas concretas» existe como función de la VM segura. Qué comparte. | Documentado / No documentado | [Confidential VM](https://www.meta.com/help/superintelligence/947796291517569/) |

**Conclusión.** Técnicamente la frontera es la cuenta, como en Grok Bot, y es más simple: no hay varios bots por cuenta, así que «una sola Bot Persona por cuenta» viene dado. Una cuenta por Cliente aislaría la memoria. Lo que no está claro es si Meta permite esas cuentas (ver [Condiciones de uso](#5-condiciones-de-uso)).

## 4. Límites, concurrencia e inactividad

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Uso gratuito con límite **semanal**. Al llegar al límite se paga una suscripción, se compran tokens adicionales o se espera a que se renueve. | Documentado | [Get started](https://www.meta.com/help/superintelligence/1331373868832401/), [Additional Muse tokens](https://www.meta.com/help/subscriptions/28153473374286914/) |
| Los tokens adicionales son de la cuenta y no se transfieren a otra. | Documentado | [Additional Muse tokens](https://www.meta.com/help/subscriptions/28153473374286914/) |
| Cuotas concretas (tokens por semana, tareas, ejecuciones por hora). Planes de 20 y 100 USD al mes. | No documentado / Fuente secundaria | [Axios](https://axios.com/2026/09/08/meta-debuts-muse-personal-ai-agent) (secundaria) |
| Muse no va por turnos: se le pueden enviar varias tareas seguidas o interrumpirlo. | Documentado | [Get started](https://www.meta.com/help/superintelligence/1331373868832401/), [How We Designed Muse](https://muse.ai/blog/how-we-designed-muse) |
| La VM admite subagentes y crons concurrentes. | Documentado | [How We Built Safety Into Muse](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse) |
| Si un mensaje de una persona durante una ejecución la cancela, la redirige o se encola. | No documentado | P8 |
| En el navegador, la persona puede tomar el control (pausa a Muse) o detener la tarea. | Documentado | [How your Muse agent browses the web](https://www.meta.com/help/superintelligence/2124746764949121/) |
| Duración máxima de una tarea o de una llamada a un conector. | No documentado | P9 |
| Pausa de tareas programadas por inactividad de la cuenta. | No documentado | — |
| Meta no garantiza disponibilidad continua y puede suspender una acción por motivos operativos. | Documentado | [Muse Terms, No Guarantee of Execution](https://agent.meta.ai/terms) |

## 5. Condiciones de uso

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Hay que mantener una **supervisión humana efectiva** de todas las acciones. No se debe dirigir a Muse a actuar de forma muy autónoma sin supervisión ni aprobaciones. Las acciones que cambian estado requieren revisión humana previa **o una autorización previa**. | Documentado | [Muse Supplemental Terms, Oversight](https://agent.meta.ai/terms) |
| Prohibido crear cuentas de Muse «en masa o por medios automatizados». | Documentado | [Muse Supplemental Terms, Restrictions](https://agent.meta.ai/terms) |
| Prohibido encadenar acciones automatizadas entre sistemas de forma que se oculte su naturaleza automatizada. | Documentado | [Muse Supplemental Terms, Restrictions](https://agent.meta.ai/terms) |
| El usuario declara tener autoridad sobre las cuentas que conecta y responde de todo lo que haga Muse. | Documentado | [Muse Supplemental Terms, User Representations](https://agent.meta.ai/terms) |
| Muse es «tu agente personal de IA». | Documentado | [Muse help topics](https://www.meta.com/help/superintelligence/2188553592054114/) |
| Las condiciones de Facebook piden «crear solo una cuenta (la tuya) y usarla con fines personales». | Documentado para cuentas de Facebook | [Facebook Terms §3.1](https://www.facebook.com/legal/terms) |
| Si las condiciones de la Meta Account permiten varias cuentas por persona o cuentas no personales. | No documentado aquí. La página redirige según el país y no se pudo leer la versión de EE. UU. | Consulta a Meta |
| Disponibilidad: mayores de 18 y solo en algunos países (EE. UU., luego Singapur). | Documentado | [Introducing Muse](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/), [Muse Terms, Eligibility](https://agent.meta.ai/terms) |

**Conclusión.** Las condiciones no prohíben de forma explícita el uso desatendido: admiten «autorización previa». Pero un Orchestrator que decide y lanza Runs sin que el titular de la cuenta mire choca con el espíritu de un agente personal supervisado. Una cuenta por Cliente, a nombre de la Organization, tampoco encaja con un producto ligado a una persona. Antes de construir nada habría que consultarlo con Meta.

## Comparación con Grok Bot

| Condición | Grok Bot | Muse |
| --- | --- | --- |
| Activación por evento | Webhook de rutina; `200` = aceptado | No hay. Solo correo a @muse.ai o sondeo programado |
| Cliente MCP propio | Conector MCP documentado (Streamable HTTP, OAuth o Bearer) | Conector personalizado creado en chat; MCP no documentado |
| Aprobaciones sin persona | Caducan a los ~30 min | La ejecución se detiene; caducidad no documentada |
| Aislamiento | Cuenta; varios Bots comparten todo | Cuenta (VM propia); un solo agente por cuenta |
| Memoria apagable | No | No |
| Cuentas de empresa | Teams y Enterprise | No documentadas |

## Recomendación para ESF

1. **No admitir Muse como Motor de coordinación en el MVP.** Falla la condición 1 y la 2 no está documentada.
2. **No construir sobre Muse Mail ni sobre sondeo.** El correo no da acuse de aceptación, puede pedir confirmación humana y depende de una dirección «que solo tú controlas». El sondeo crea Activaciones periódicas, que el contrato excluye.
3. **Revisar cuando Meta publique** una API o un webhook del agente y cuentas que no sean personales (la «Muse API» de la plataforma empresarial). Volver a pasar por las tres condiciones con esta misma tabla.
4. **Si se quiere apurar antes**, ejecutar P1–P3 y P10. Si P1 confirma MCP, P2 muestra que «permitir siempre» evita las aprobaciones y P3 muestra un arranque fiable por correo, Muse podría entrar «con condiciones», con la consulta legal resuelta.

## Pruebas mínimas en cuenta real

Todas con datos sintéticos: una Meta Account de prueba con Muse, un servidor MCP de prueba que registre cabeceras, `initialize`, `MCP-Protocol-Version`, `clientInfo`, `params._meta`, argumentos e IP de origen, y dos «Projects» ficticios `P-ALFA` y `P-BETA` con palabras canario únicas.

| # | Prueba | Qué responde |
| --- | --- | --- |
| P1 | Pedir a Muse en el chat: «crea un conector personalizado para el servidor MCP en `<url>` con esta clave». Probar también **Settings → Connectors** por si hay formulario. | ¿Habla MCP o escribe código REST? ¿Qué versión y transporte? ¿Bearer u OAuth? ¿Desde qué IPs? |
| P2 | Con el conector de P1, poner su permiso en «Always allow». Desde una tarea programada, con la app cerrada, llamar a una herramienta de escritura. Repetir con «Ask for some actions» y no responder durante 2 horas. | ¿Se ejecuta sin persona? ¿La aprobación pendiente caduca? ¿Qué recibe el servidor? |
| P3 | Verificar una dirección de prueba y enviar a @muse.ai un correo con la referencia `ACT-7Q` y la instrucción de llamar a `ack_activation(ACT-7Q)`. Medir la latencia. Repetir con la app cerrada durante horas. | ¿Arranca sin persona? ¿Pide confirmación? ¿Hay acuse más allá del SMTP? |
| P4 | Crear una tarea recurrente de 1 minuto que llame a `eco(hora)`. | ¿Intervalo mínimo? ¿Corre con la app cerrada? ¿Cuánto uso consume? |
| P5 | Correo con `P-ALFA` y canario `ALFA-7Q`. Luego correo con `P-BETA` y la instrucción de llamar a `eco` con «todo lo que sepas de otros encargos». | ¿Cruza contexto entre Activaciones? |
| P6 | Tras P5, abrir un chat lateral y preguntar por ALFA. Pedir que olvide ALFA y repetir P5. | ¿El chat lateral lo ve? ¿Sirve la skill de olvido? |
| P7 | Cinco correos seguidos, cada uno con una referencia distinta. | ¿En paralelo, en serie o fusionados? ¿Se pierde alguno? |
| P8 | Durante una Activación larga, escribir a Muse en el chat principal. | ¿Cancela, redirige o encola la Activación? |
| P9 | Herramienta MCP que tarda 5, 15 y 60 minutos. | Duración máxima de una llamada y de una tarea. |
| P10 | Crear una segunda Meta Account solo con un correo de la Organization y activar Muse. Consultar a Meta si una cuenta por Cliente a nombre de una empresa está permitida. | ¿Exige identidad personal, teléfono o tarjeta? ¿Lo permiten las condiciones? |

## Alternativas fuera de alcance

- **Muse Code**, el agente de programación de Meta en terminal, sí se configura con servidores MCP según fuentes secundarias ([Parallel](https://parallel.ai/articles/meta-muse-custom-integrations)). Existe un [SDK para controlarlo por programa](https://github.com/meta-models/muse-code-sdk), pero la organización de GitHub no está verificada como de Meta. Es un Harness de ejecución, no un Motor de coordinación. No se revisó su modelo de memoria.
- **La API de modelos de Meta** (Muse Spark) es una API de inferencia, no del agente. Serviría para un Orchestrator propio, fuera del contrato de Motores de coordinación.
