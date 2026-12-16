# Enterprise Software Factory

La Enterprise Software Factory (ESF) es la plataforma común desde la que una organización coordina el trabajo de ingeniería de personas y agentes en varios proyectos.

## Organización y trabajo

**Organization**

Conjunto de personas, equipos, agentes, proyectos y recursos que comparten el gobierno de la fábrica. Toda entidad de la fábrica pertenece a una sola Organization.

**Member**

Persona o agente con identidad en una Organization. Ser Member no concede acceso a ningún Project.

**Team**

Grupo de Members de una Organization que puede recibir un Project Access que heredan sus miembros.

**Project Access**

Concesión explícita a un Member o a un Team para actuar en un Project con un Project Role.
_Evitar_ «permiso de organización» para referirse al acceso a un proyecto.

**Project Role**

Conjunto de permisos que un Project Access concede en un Project: Gestor, que decide sobre el trabajo y el acceso; Colaborador, que propone y puede ser Executor; o Lector, que solo consulta.
_Evitar_ «rol» para referirse a Orchestrator, Executor o una Especialidad.

**Superadmin**

Persona Member con autoridad sobre toda la Organization: administra sus Organization Resources y accede a todos sus Projects sin necesitar Project Access.
_Evitar_ «administrador» o «Gestor» para referirse a esta autoridad, que no es un Project Role.

**Bot Persona**

Identidad de un Member agente, con nombre, instrucciones, Especialidades que puede asumir y un modelo por defecto. Sus acciones se le atribuyen siempre a ella.
_Evitar_ «bot» o «modelo» para referirse a la identidad de un agente.

**Responsable de una Bot Persona**

Persona que supervisa a una Bot Persona en un Project y recibe los avisos que requieren su atención. Una misma Bot Persona puede tener distintos responsables en cada Project.

**Cliente**

Organización externa para la que la Organization trabaja en uno o varios Projects.
_Evitar_ «cliente» para referirse a la aplicación de escritorio, web o móvil de ESF.

**Project**

Ámbito de trabajo de un producto que reúne su contexto, su trabajo y su evidencia, y se vincula a uno o varios repositorios. Lo que produce un Project no se comparte implícitamente con otro.

**Repository**

Repositorio de código registrado una vez en la Organization y vinculado a uno o varios Projects.

**Repositorio principal**

Repository de un Project en el que se crean los issues padre de sus Work Items con Spec. Cada Project tiene uno.

**Solicitud**

Necesidad o reporte recibido para su evaluación, con una conversación propia en la cola de triage si requiere aclaraciones. Termina descartada, agrupada en un Work Item existente o convertida en uno nuevo. Ninguno de estos desenlaces autoriza la ejecución.

**Vía de entrada**

Medio por el que llegan Solicitudes, como la creación manual, la API, el MCP o el resumen de una reunión.
_Evitar_ «Input Channel» y «canal de entrada».

**Fuente**

Instancia registrada de una Vía de entrada, con su propia credencial, como un número de mensajería, una integración de API o un servicio de reuniones. Pertenece a un Project o a la Organization y declara los Projects a los que puede entregar Solicitudes.
_Evitar_ «canal», «integración» como sinónimo.

**Remitente**

Persona que reporta una Solicitud: un Member o una persona externa identificada por la Fuente. Solo un Remitente autorizado del Project hace que la Solicitud pase al triage sin revisión previa.
_Evitar_ «solicitante» y «usuario».

**Reunión**

Encuentro de la Organization con un organizador, vinculado a uno o varios Projects, cuya transcripción da lugar a Solicitudes. Cada Project vinculado solo recibe los pasajes que el organizador le asigna.
_Evitar_ «meeting», «sesión», que se confunde con la de un Motor de ejecución.

**Pasaje**

Fragmento literal de la transcripción de una Reunión, con su intervalo de tiempo, que constituye el original de una Solicitud nacida de ella.

**Work Item**

Unidad de trabajo gestionada por la fábrica, compuesta por una o varias Tasks. La tarjeta del tablero y el hilo de conversación son vistas del mismo trabajo.
_Evitar_ «Working Item», «Story».

**Tipo de Work Item**

Clasificación de un Work Item como Feature, Bug, Change o Incident. No altera su ciclo de vida.
_Evitar_ «Task» como tipo de Work Item.

**Urgencia**

Nivel L0–L4 de un Work Item, de crítico a no urgente, que heredan sus Tasks y que solo determina su orden en la cola.
_Evitar_ «criticidad», y «prioridad» para el nivel; la prioridad es el orden resultante.

**Alcance**

Clasificación de un Work Item como Focused, Local, Medium, Broad, Global o Specialized/deep, según la extensión o especialización del cambio. Determina la Ruta, el rol y el modelo, no la Urgencia.
_Evitar_ «blast radius» en textos para personas.

**Ruta**

Camino que sigue un Work Item tras el triage: directa, definición de producto o exploración técnica.

**Refinamiento**

Etapa de un Work Item, abierta por un Gestor, en la que una Mesa de expertos recorre las Preguntas de refinamiento de su mapa hasta que el Ponente redacta la Spec y propone sus Tasks. Sigue la Ruta de definición de producto o la de exploración técnica, y toda decisión la toma una persona.
_Evitar_ «grilling», «wayfinder» o «brainstorming» como nombres de la etapa.

**Pregunta de refinamiento**

Decisión o hecho que el Refinamiento de un Work Item debe resolver, con su Modo de la Mesa, sus dependencias y su estado. Una pregunta de decisión la resuelve un Gestor; una de hecho queda resuelta con la investigación que la responde.
_Evitar_ «ticket», que nombra el issue de una Task.

**Mesa de expertos**

Conjunto fijo de agentes, tres como máximo por defecto, que discuten las Preguntas de refinamiento de un Work Item en una misma conversación moderada por el Orchestrator. Cada miembro participa con un solo Run durante toda la sesión, y las personas con acceso intervienen cuando quieren.
_Evitar_ «council», que se confunde con el Consejo de revisión, y «panel».

**Ponente**

Miembro de la Mesa de expertos que conduce el Refinamiento y redacta la Spec: el Product Owner en la Ruta de definición de producto y el Architect en la de exploración técnica.

**Modo de la Mesa**

Manera en que el Orchestrator modera una Pregunta de refinamiento: Entrevista, Lluvia de ideas, Debate, Arena (propuestas en paralelo y a ciegas, cuyos autores se revelan al decidir), Investigación o Prototipo. Puede cambiar durante la pregunta si una persona acepta la propuesta del Orchestrator.
_Evitar_ «técnica», y llamar «Arena» o «Debate» a un grupo de agentes.

**Petición de palabra**

Solicitud de un miembro de la Mesa de expertos para intervenir, con un motivo breve, que el Orchestrator concede o deniega. Las personas no la necesitan.

**Síntesis**

Message con el que el Orchestrator cierra la discusión de una Pregunta de refinamiento: acuerdos, desacuerdos y recomendación. Aunque recoja un consenso de la Mesa, no decide nada.

**Premisa invalidada**

Señal de que una decisión en la que se basa una Spec aprobada ha dejado de ser válida. Pausa solo las Tasks que dependen de esa decisión hasta que un Gestor reabre el Refinamiento o la descarta con motivo.
_Evitar_ «Devolución», que juzga un cambio frente a la Spec, no la Spec misma.

**Planificación**

Etapa de un Work Item que deja cada Task lista para autorizar, con sus Criterios de aceptación, dependencias, Especialidad y modelo. Sigue al triage en la Ruta directa y al Refinamiento en las demás.

**Periodo**

Intervalo de fechas en el que un Project compromete Tasks: un sprint de duración fija o un mes natural, según su configuración. Cada Task pertenece a un Periodo o al backlog, y sus Runs y su costo cuentan en el Periodo en que empezaron.
_Evitar_ confundir asignar una Task a un Periodo con la Planificación, que la deja lista para autorizar.

**Fecha objetivo**

Fecha en la que debe estar terminado un Work Item. Un Work Item no pertenece a ningún Periodo; su Fecha objetivo sirve para calcular su salud y aparece como hito en el Gantt.
_Evitar_ «deadline» y dar fechas de inicio y fin a mano a cada Task.

**Arrastre**

Paso de una Task no verificada al cierre de un Periodo al siguiente, decidido por un Gestor desde la Cola de atención. En las estadísticas del Periodo original la Task cuenta como arrastrada; solo se completa en el nuevo.
_Evitar_ «carry-over», y pensar que el Arrastre ocurre de forma automática.

**Criterio de aceptación**

Condición comprobable que debe cumplir el resultado de una Task. Sin ellos no puede autorizarse; en un Bug, el primero es una prueba que reproduce el fallo.

**Spec**

Documento versionado que resulta del Refinamiento de un Work Item, describe lo que debe construirse y enumera las decisiones en que se basa. Aprobarla crea sus Tasks, pero no autoriza ninguna.

**Task**

Unidad mínima de trabajo delegable e implementable. Pertenece a un solo Work Item, como obligatoria u opcional. Puede tener varios Runs y como máximo una Asignación activa. Nace en la fábrica y se refleja en un solo issue de GitHub; mientras ese issue no exista, no puede autorizarse, asignarse ni ejecutarse.
_Evitar_ «ticket» (nombre de su issue en GitHub), «subtarea».

**Asignación**

Reserva de una Task para una etapa, que crea los Runs de esa etapa con su Execution Thread cada uno. Una Task tiene como máximo una activa; solo la de un Consejo de revisión agrupa varios Runs a la vez.

**Run**

Intento concreto de ejecutar una etapa de una Task dentro de su Asignación, o participación de un miembro de una Mesa de expertos en el Refinamiento de un Work Item. Un reintento o una corrección son otro Run, sin la transcripción del anterior. Registra quién lo ejecuta, con qué Especialidad, en qué Motor de ejecución y Harness, con qué modelo y con qué esfuerzo.

**Execution Thread**

Hilo de un único Run en el Motor de ejecución. Puede abarcar varios turnos y se conserva al recuperar la sesión del mismo intento.
_Evitar_ «Thread de la Task» para referirse al hilo del motor.

**Encargo**

Contexto congelado con el que empieza el Execution Thread de un Run: la Task con sus Criterios de aceptación, la Spec, los resultados de etapas anteriores, las versiones del contexto y del conocimiento que recibe, y lo que debe devolver. Coincide con lo que refleja el issue y con lo autorizado. En el Refinamiento reúne el destino, las decisiones vigentes, la pregunta en curso y lo que la persona ya respondió.

**Motor de ejecución**

Sistema externo donde transcurren los Execution Threads de los Runs; en el MVP, solo T3 Code.
_Evitar_ «harness» para referirse al Motor.

**Harness**

Agente de programación que el Motor de ejecución pone en marcha para un Execution Thread, como Claude, Codex, Grok Build, OpenCode o Antigravity. Un mismo modelo puede estar disponible en varios Harness.

**Cuenta del Harness**

Credencial o suscripción con la que un Harness trabaja en un Entorno de ejecución, compartida por todos los Projects que lanzan Runs allí. Su uso es limitado y, al agotarse, los Runs que dependen de ella quedan en espera.
_Evitar_ «créditos» o «cuota» para referirse a la cuenta.

**Motor de coordinación**

Sistema externo que mantiene siempre activa una Bot Persona del plano de control, como Grok Bot. La fábrica la pone en marcha en Activaciones y la Bot Persona actúa sobre ella por MCP; nunca aloja Runs.
_Evitar_ «Motor de ejecución» para Grok Bot.

**Cuenta de coordinación**

Cuenta de un Motor de coordinación que aloja la Bot Persona Orchestrator y delimita lo que puede recordar. Pertenece a un solo Cliente, o a la Organization para sus Projects internos, y la administra el Superadmin.
_Evitar_ «bot» para referirse a la frontera de memoria: los bots de una misma cuenta lo comparten todo.

**Activación**

Puesta en marcha de una Bot Persona en un Motor de coordinación por un evento de un solo Project, desde que la fábrica la envía hasta que se cierra o caduca.
_Evitar_ «turno», que es lo que el Orchestrator pide a los participantes de un Thread, y «ejecución», que se confunde con un Run.

**Proveedor del modelo**

Empresa que publica un modelo, como Anthropic, OpenAI, xAI o Google, sea cual sea el Harness que lo ejecuta.
_Evitar_ «proveedor» a secas para un Harness.

**Entorno de ejecución**

Instalación concreta de un Motor de ejecución en un equipo, con sus copias de los repositorios, registrada en la Organization. Cada Run transcurre en un solo Entorno de ejecución.
_Evitar_ «máquina», «host», «equipo de ejecución».

**Responsable de un Entorno de ejecución**

Persona que registra un Entorno de ejecución, recibe los avisos sobre él y sus Cuentas del Harness y puede pausarlos.

**Instalación**

ESF abierto en un equipo o en un navegador con una sesión propia de un Member. Se revoca por separado y no guarda trabajo propio, así que perderla no pierde nada.
_Evitar_ «dispositivo» o «sesión» para referirse a ella.

**Puente**

Instalación designada para comunicarse con un Entorno de ejecución. Cada Entorno tiene como mucho uno, y cambiarlo es un acto de su Responsable.

**Autorización**

Decisión registrada que permite iniciar Runs de una Task tal como estaba al autorizarla. Recibir, clasificar, priorizar o asignar no la implican. Deja de valer si se revoca o si cambia lo autorizado.

## Recursos

**Repositorio de la Organization**

Repository que designa el Superadmin para reflejar los Channels de la Organization. No pertenece a ningún Project.

**Organization Resource**

Recurso versionado y reutilizable que publica la Organization, como un Workflow, una skill o una configuración MCP. Cada Project adopta una versión concreta.

**Catálogo**

Conjunto de versiones de los Organization Resources que publica el Superadmin. Cada versión es inmutable y conserva su procedencia.

**Adopción**

Decisión registrada de un Project de usar una versión concreta de un Organization Resource. No cambia ningún Repository hasta que se integra su Distribución.

**Distribución**

Operación que lleva la versión adoptada a la rama main de un Repository del Project mediante un PR. Hay una por Repository y no es un Work Item.
_Evitar_ «instalación» y «sincronización» para referirse a ella.

**Versión instalada**

Versión de un Organization Resource que la fábrica observa en la rama main de un Repository, contrastada con su digest. Puede diferir de la adoptada.

**Perfil**

Organization Resource que agrupa versiones fijadas de otros recursos para adoptarlas de una vez.

**Personalización**

Diferencia entre un archivo distribuido en la rama main de un Repository y la versión instalada. La fábrica nunca la sobrescribe sin una decisión registrada.
_Evitar_ «drift» en textos para personas.

**Workflow de Actions**

Archivo de GitHub Actions que se distribuye a los repositorios como Organization Resource. No es un Workflow de la fábrica.
_Evitar_ «Workflow» a secas para referirse a él.

## Conocimiento

**Contexto del Repository**

Documentos de contexto que viven en un Repository, como AGENTS.md, DESIGN.md, los ADRs y el glosario. Su original es la rama main: lo que se edita en la fábrica es un borrador que solo llega a main mediante un PR.

**Contexto del Cliente**

Documento único y versionado que describe el negocio, los usuarios y las restricciones de un Cliente. Vive en la fábrica, no en los repositorios, y lo leen quienes tienen acceso a algún Project de ese Cliente.

**Conocimiento del Project**

Notas, Pasajes, decisiones y Wiki de un Project. Solo lo ven y lo usan quienes tienen acceso a ese Project.

**Conocimiento de la Organization**

Reglas globales y lecciones reutilizables, con su Wiki, que pueden consultar todos los Members. Solo crece por Promoción.

**Fuente de conocimiento**

Material inmutable y fechado del que se deriva una Wiki, como una Nota publicada, un Pasaje, una decisión o un documento de contexto en un commit concreto. Una versión nueva sustituye a la anterior, que se conserva.
_Evitar_ «Fuente» a secas, que es la instancia de una Vía de entrada.

**Wiki**

Conjunto de páginas que un agente compila a partir de las Fuentes de conocimiento de un ámbito y que citan cada afirmación. La verdad está en las Fuentes: una página sin Fuentes vigentes se retira.
_Evitar_ «base de conocimiento» como sinónimo.

**Vigencia**

Estado de una Fuente de conocimiento o de una página: Vigente, Sustituida o Retirada.

**Promoción**

Paso de una lección de un Project al Conocimiento de la Organization. La decide el Superadmin y crea una Fuente nueva, redactada sin contenido del Project. Su procedencia solo la ven quienes tienen acceso al Project de origen.

**Excepción de contexto**

Regla de un ámbito más específico que contradice otra de uno más general, cita la regla que sustituye y da su motivo. Sin esa cita, la contradicción es un conflicto, no una excepción. Ninguna invariante de la fábrica la admite.

**Nota**

Texto que escribe un Member, por ejemplo durante una Reunión. Una Nota privada solo la ve su autor y nunca llega a un agente. Al publicarla en el Project se convierte en una Fuente de conocimiento.

**Consulta de conocimiento**

Pregunta a la Wiki que se responde con citas, limitada al Project desde el que se hace, a su Cliente y a la Organization. Las que hace un Run quedan registradas en él con las versiones devueltas.

**Motor de conocimiento**

Medio que compila las Wikis y responde a las Consultas de conocimiento sin modificar ningún Repository: un servicio de la fábrica o T3 Code en un Entorno de ejecución dedicado a un solo Project. Compilar no es un Work Item ni un Run.

## Coordinación

**Workflow**

Organization Resource que define las etapas de un trabajo, sus transiciones válidas, las condiciones para avanzar y las Capas de verificación que exige. Cada Work Item queda fijado a una versión al salir del triage, y sus Tasks la heredan.

**Ajustes del Project**

Valores versionados que un Project fija dentro de los límites que declara su Workflow, como Comprobaciones optativas, modelos o tiempos. Se fijan en cada Work Item junto con la versión del Workflow.
_Evitar_ «Workflow del Project» o «copia del Workflow».

**Configuración de Run**

Harness, modelo y esfuerzo que el Workflow asigna a una Especialidad para un Alcance.
_Evitar_ «perfil de ejecución», porque Perfil es otro concepto.

**Orchestrator**

Función que asume un Member agente en un Project para coordinar su trabajo, elegir el procedimiento aplicable y delegar las intervenciones de cada etapa. Hay uno por Project, aunque una misma Bot Persona puede serlo de varios Projects de un mismo Cliente. En cada Activación, la fábrica solo le entrega el contexto de un Project y solo le deja actuar sobre él; lo que recuerde puede proceder de otros Projects de su Cuenta de coordinación.
_Evitar_ «rol de orquestador».

**Executor**

Función de quien realiza una intervención delegada con una Especialidad. Puede ser una persona o un agente.
_Evitar_ «subagente» como sinónimo.

**Autoridad delegada**

Facultad de decidir que una persona concede al Orchestrator, por instrucción expresa en un caso o mediante la Política de delegación del Project. Toda decisión registra de quién procede su autoridad.
_Evitar_ «autonomía» para referirse a una decisión concreta.

**Política de delegación**

Reglas versionadas de un Project que indican qué decisiones puede tomar el Orchestrator sin instrucción expresa. Solo cubren el merge o un Despliegue cuando los nombran para una clase de cambios declarada.

**Especialidad**

Tipo de intervención que se delega: Explorer, Architect, Product Owner, Builder, Reviewer o Verifier. Determina las capacidades mínimas de quien la realiza.
_Evitar_ «rol» como sinónimo.

**Vista global**

Vista que agrega el trabajo de los Projects a los que quien mira tiene Project Access, sin mostrar su contenido.

**Cola de atención**

Conjunto de Asuntos de atención que esperan una decisión o intervención humana, incluso cuando provienen de proyectos distintos.

**Asunto de atención**

Elemento de la Cola de atención que pertenece a un Project y se muestra a quienes pueden decidirlo. Solo lo retira su resolución, una decisión registrada o, en una Intervención externa, el resultado observado; leerlo no lo retira y nunca se reabre.
_Evitar_ «aprobación» para cualquier asunto: no todos piden aprobar algo.

**Intervención externa**

Asunto de la Cola de atención que una persona resuelve en otro sistema, como un Motor de ejecución o GitHub, y que la fábrica da por resuelto al observar allí su resultado. Nunca contiene una decisión propia de la fábrica.
_Evitar_ «handoff», «salida».

## Comunicación

**Channel**

Espacio persistente de conversación que pertenece a un solo dueño: un Project, que tiene exactamente uno, o la Organization. Nunca contiene contenido de un Project ajeno a su dueño.
_Evitar_ «canal» para una Vía de entrada o para una vista que agrega asuntos de varios proyectos.

**Thread**

Conversación formada por un Message raíz de un Channel y sus respuestas, todas directamente vinculadas a la raíz.
_Evitar_ «mensaje suelto»: todo mensaje de primer nivel abre un Thread.

**Thread de trabajo**

Thread que nace con un Work Item o una Task y sigue su estado. Cada Task conserva su Thread al cambiar de Work Item.

**Resultado de etapa**

Registro de lo que produjo una etapa, quién intervino y qué artefactos y Evidencia respaldan el resultado. Cuando hay varios intentos, cada Run conserva su propio resultado en el Thread de trabajo.

**Thread de conversación**

Thread que abre un Member por iniciativa propia. Conserva su identidad y sus permisos de origen aunque se vincule a trabajo existente o dé lugar a una Solicitud.

**Message**

Aportación atribuida a un Member dentro de un Thread, como raíz o como respuesta. Conserva sus versiones; al retirarse deja constancia en lugar de desaparecer.

**Intención de un Message**

Indicación explícita de lo que se espera del destinatario. ESF puede inferirla y el autor puede corregirla.

**Mención**

Referencia a un Member para llamar su atención sobre un Message. Puede acompañar cualquier Intención y por sí sola no solicita una respuesta ni asigna trabajo.

**Consulta**

Pregunta de solo lectura que el Orchestrator coordina con un agente del Project. Puede hacerse antes de autorizar una Task y no inicia un Run de implementación.

**Delegación**

Petición de que un Executor realice una intervención. El Executor puede declinarla con motivo y solo el Orchestrator puede asignar la Task.
_Evitar_ «Asignación» para la petición y «Autoridad delegada» para el encargo de trabajo.

**Confirmación de recepción**

Message con el que el destinatario indica que recibió una petición.
_Evitar_ «confirmación» a secas cuando pueda confundirse con una decisión.

**Turno**

Intervención que el Orchestrator pide a uno o varios participantes de un Thread para responder a una pregunta o entregar un resultado. Las respuestas pueden darse en paralelo o en secuencia. En una Mesa de expertos, conceder la palabra a un miembro es darle un Turno.

**Ronda de debate**

Conjunto de Turnos que el Orchestrator coordina para contrastar propuestas antes de sintetizar acuerdos y desacuerdos. En una Mesa de expertos, cada réplica entre miembros cuenta para el límite de rondas de la pregunta.
_Evitar_ confundirla con una ronda de corrección tras una Devolución.

**Pregunta bloqueante**

Pregunta cuya respuesta necesita el Executor para continuar su intervención. Si requiere una respuesta humana, da lugar a un Asunto de atención.

**Presencia de un agente**

Estado que muestra el Agent Board sobre la disponibilidad del agente para participar en el Project. «Desconectado» indica pérdida de comunicación con el agente y «Inactivo» indica que su identidad está deshabilitada.
_Evitar_ deducir el estado de un Run a partir de la presencia del agente.

**Bandeja**

Lista personal de menciones y de respuestas en Threads a los que un Member está suscrito. Leer un elemento lo retira; los Asuntos de atención no forman parte de ella.
_Evitar_ «Inbox» y «notificaciones» como sinónimos.

**Reacción**

Señal social de un Member sobre un Message. Nunca equivale a una Autorización, una Aceptación ni otra decisión.

**Publicación en GitHub**

Message de un Thread de trabajo que lleva a GitHub, íntegro o resumido, lo que una persona selecciona de un Thread de conversación. Es el único camino por el que una conversación llega a un issue y queda congelado aunque la conversación continúe.
_Evitar_ «exportar» o «sincronizar» para este acto deliberado.

**Autor externo**

Autor de un comentario de GitHub que no está vinculado a ningún Member. Su comentario aparece en el Thread, pero no le da acceso ni entra en el Encargo.

## Verificación

**Evidencia**

Resultado verificable vinculado a un commit concreto y conservado en el historial. La CI y la verificación corresponden al commit actual del PR, mientras que la revisión de una Task sigue vigente si otra Task cambia el PR y deja intactos los commits y el cambio revisados.
_Evitar_ «prueba», que se confunde con *test*.

**Revisión independiente**

Revisión que hace un Run distinto del que produjo el cambio, en otra etapa, con contexto nuevo y otro modelo. Puede hacerla la misma Bot Persona, pero nunca la persona que implementó el cambio.
_Evitar_ «auto-revisión» para referirse a otro Run de la misma Bot Persona.

**Capa de verificación**

Control implementado como código con un formato común, como una verificación formal o reglas de dependencias, que el Workflow activa por versión y condición. Declara dónde se ejecuta: en un hook de git, dentro del Run o en la CI.

**Comprobación**

Ejecución de una Capa de verificación sobre un commit. Es obligatoria, condicional (cuando se cumple una regla declarada) u optativa (cuando la pide la Spec o una persona Gestor). Solo cuenta como Evidencia la reproducible sobre el SHA, en la CI o en el Run del Verifier.
_Evitar_ «check» en textos para personas.

**Consejo de revisión**

Tres Revisiones independientes de la misma Task con modelos distintos, en paralelo y con los veredictos reservados hasta reunir los tres. Un hallazgo bloqueante de cualquiera de ellas la rechaza.
_Evitar_ «council».

**Ronda del Consejo**

Conjunto de tres Revisiones independientes sobre la misma versión del cambio de una Task. Sustituir a un revisor fallido conserva la ronda si se mantienen el cambio, la independencia y la reserva de los veredictos.
_Evitar_ confundirla con una Ronda de debate o con una corrección tras una Devolución.

**Matriz de verificación**

Registro que deja el Verifier: cada Criterio de aceptación de una Task con su Evidencia y el commit en que se comprobó.

**Task verificada**

Task cuya Revisión independiente aprueba y cuya Matriz de verificación cubre el commit actual del PR. Un PR está verificado cuando lo están todas sus Tasks obligatorias, y un Work Item, cuando lo están todos sus PR.

**Commit externo**

Commit del PR de un Work Item que no procede de un Run de ese Work Item. Ninguna etapa avanza hasta que se adopta en una Task o se revierte.

**Devolución**

Resultado negativo de una revisión, de la CI o de la verificación, que deja la Task a la espera de cambios. No es un Run fallido.
_Evitar_ «rechazo» para el estado de la Task.

**Aceptación**

Decisión de que el resultado de una Task es válido en un commit concreto, tomada por una persona o por el Orchestrator con Autoridad delegada. Se registra para cada Task verificada al aprobar los PR de su Work Item, uno por Repository, en una sola decisión. Deja de valer si cambia el commit actual de cualquiera de esos PR antes de integrarlos todos. No implica merge ni despliegue.

## Entrega

**Merge externo**

Integración en la rama principal de un Repository que la fábrica no hizo con Autoridad registrada. Va a la Cola de atención y su commit no se despliega sin decisión.
_Evitar_ confundirlo con un Commit externo, que llega al PR antes del merge.

**Entorno de despliegue**

Destino declarado de un Repository, como staging o producción, al que se despliega un commit de su rama principal.
_Evitar_ «entorno» a secas, y confundirlo con un Entorno de ejecución.

**Despliegue**

Ejecución de un Workflow de Actions de despliegue sobre un commit de la rama principal en un Entorno de despliegue, con su comprobación posterior. Pertenece al Repository, no a una Task, y puede llevar varios Work Items.
_Evitar_ «release» y decir que un Work Item está «en producción» por estar integrado.
