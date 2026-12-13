# El Refinamiento se hace en una Mesa de expertos fija moderada por el Orchestrator

El Refinamiento de un Work Item se discute en una sola conversación entre hasta tres agentes expertos, con uno de ellos como Ponente, el Orchestrator como moderador y las personas con acceso interviniendo cuando quieren. Se presenta como un chat de grupo en el que todos leen todo y se mencionan con @, salvo que los agentes piden la palabra y no escriben a voluntad. La Mesa es la misma para todas las Preguntas de refinamiento; lo que cambia de una a otra es el Modo con que el Orchestrator la modera. Se eligió así para que el refinamiento funcione como una discusión entre expertos que comparten contexto y se replican, y no como una serie de encargos aislados cuyas salidas solo se juntan en una síntesis.

## Considered Options

- **Agentes distintos para cada técnica.** Un equipo para la lluvia de ideas, otro para el debate, otro para la arena. Se pierde el contexto compartido entre preguntas, y la persona habla con interlocutores que cambian.
- **Todos responden en paralelo y el Orchestrator sintetiza.** Es rápido, pero no hay conversación: nadie replica a nadie.
- **Todos responden en secuencia viendo lo anterior.** Hay conversación, pero hablan todos siempre, incluso sin nada que aportar, y el coste crece con cada pregunta.

Se eligió la palabra moderada: el Orchestrator da la palabra al experto más pertinente y los demás la piden con un motivo. Las primeras posiciones de un Debate y las propuestas de una Arena se dan en paralelo y a ciegas, para evitar el anclaje.

## Consequences

- Cada miembro de la Mesa tiene un solo Run para toda la sesión, a diferencia de los Runs de una Task, que son un intento por etapa. En cada Turno, ESF le entrega lo dicho desde su intervención anterior. Si se pierde ese Run, el nuevo recibe un Encargo armado desde el mapa y un resumen de la discusión, nunca la transcripción.
- Las decisiones del Refinamiento son siempre de un Gestor. Ni una Síntesis de consenso ni la Autoridad delegada permiten al Orchestrator resolverlas.
- La Arena enfrenta a los miembros de la Mesa, que usan modelos distintos, en lugar de a una sola Bot Persona con tres modelos.
- Aprobar la Spec, autorizar las Tasks y revisar el código son tres actos distintos. Una revisión que discrepa del diseño no es una Devolución: marca una Premisa invalidada.
