# Enterprise Software Factory

La Enterprise Software Factory (ESF) es la plataforma común desde la que una organización coordina el trabajo de ingeniería de personas y agentes en varios proyectos.

## Organización y trabajo

**Organization**

Conjunto de personas, equipos, agentes, proyectos y recursos que comparten el gobierno de la fábrica.

**Project**

Ámbito de trabajo de un producto que reúne su contexto y uno o varios repositorios.

**Solicitud**

Necesidad o reporte recibido para su evaluación. Su recepción por sí sola no concede autorización para ejecutarlo.

**Work Item**

Unidad de trabajo gestionada por la fábrica. La tarjeta del tablero y el hilo de conversación son vistas del mismo trabajo.
_Evitar_ «Working Item».

**Task**

Unidad mínima de trabajo delegable e implementable. Puede tener varios intentos de ejecución y como máximo una asignación activa.

**Run**

Intento concreto de ejecutar una tarea. Un reintento es otro Run de la misma Task.

## Coordinación

**Workflow**

Proceso versionado que define las etapas de un trabajo, sus transiciones válidas y las condiciones para avanzar.

**Orchestrator**

Rol responsable de coordinar el trabajo, elegir el procedimiento aplicable y delegar las intervenciones de cada etapa.

**Executor**

Rol que asume un agente para realizar una intervención delegada, como construir, revisar o verificar un cambio.

**Cola de atención**

Conjunto de asuntos que esperan una decisión o intervención humana, incluso cuando provienen de proyectos distintos.

## Verificación

**Evidencia**

Resultado verificable, como una comprobación de CI o una revisión, vinculado a un commit concreto. Deja de valer cuando cambia el commit actual del PR, pero se conserva en el historial.
_Evitar_ «prueba», que se confunde con *test*.

**Aceptación**

Decisión humana de que el resultado de una Task es válido. No implica merge ni despliegue.
