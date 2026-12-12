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

Concesión explícita a un Member o a un Team para actuar en un Project con un rol determinado.
_Evitar_ «permiso de organización» para referirse al acceso a un proyecto.

**Project**

Ámbito de trabajo de un producto que reúne su contexto, su trabajo y su evidencia, y se vincula a uno o varios repositorios. Lo que produce un Project no se comparte implícitamente con otro.

**Repository**

Repositorio de código registrado una vez en la Organization y vinculado a uno o varios Projects.

**Organization Resource**

Recurso versionado y reutilizable que publica la Organization, como un Workflow o una skill. Cada Project adopta una versión concreta.

**Solicitud**

Necesidad o reporte recibido para su evaluación. Termina descartada, agrupada en un Work Item existente o convertida en uno nuevo; nada de ello autoriza su ejecución.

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

Etapa de un Work Item, abierta por una persona, en la que la definición de producto o la exploración técnica producen su Spec y sus Tasks.

**Spec**

Documento que resulta del refinamiento de un Work Item y describe lo que debe construirse.

**Task**

Unidad mínima de trabajo delegable e implementable. Pertenece a un solo Work Item, como obligatoria u opcional. Puede tener varios intentos de ejecución y como máximo una asignación activa. Nace en la fábrica y se refleja en un solo issue de GitHub; mientras ese issue no exista, no puede autorizarse, asignarse ni ejecutarse.
_Evitar_ «ticket» (nombre de su issue en GitHub), «subtarea».

**Run**

Intento concreto de ejecutar una tarea. Un reintento es otro Run de la misma Task.

**Autorización**

Decisión registrada que permite iniciar Runs de una Task tal como estaba al autorizarla. Recibir, clasificar, priorizar o asignar no la implican. Deja de valer si se revoca o si cambia lo autorizado.

## Coordinación

**Workflow**

Proceso versionado que define las etapas de un trabajo, sus transiciones válidas y las condiciones para avanzar.

**Orchestrator**

Rol responsable de coordinar el trabajo, elegir el procedimiento aplicable y delegar las intervenciones de cada etapa.

**Executor**

Rol que asume un agente para realizar una intervención delegada, como construir, revisar o verificar un cambio.

**Vista global**

Vista que agrega el trabajo de los Projects a los que quien mira tiene Project Access, sin mostrar su contenido.

**Cola de atención**

Conjunto de asuntos que esperan una decisión o intervención humana, incluso cuando provienen de proyectos distintos.

## Verificación

**Evidencia**

Resultado verificable, como una comprobación de CI o una revisión, vinculado a un commit concreto. Deja de valer cuando cambia el commit actual del PR, pero se conserva en el historial.
_Evitar_ «prueba», que se confunde con *test*.

**Aceptación**

Decisión humana de que el resultado de una Task es válido. No implica merge ni despliegue.
