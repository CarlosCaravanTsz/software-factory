# Cada Channel tiene un solo dueño y las vistas transversales no guardan mensajes

Cada Message pertenece a un solo Channel y cada Channel pertenece a un solo dueño: un Project, que tiene exactamente uno, o la Organization. Lo que en la referencia visual aparece como canales de la fábrica con contenido de proyectos, como `#human-approvals` o `#incidents`, no son Channels sino vistas: agregan Asuntos de atención y alertas que pertenecen a cada Project y los filtran según el Project Access de quien mira, sin guardar mensajes propios. Se eligió así porque el acceso se concede proyecto por proyecto y la vista global no puede mostrar contenido de un Project ajeno; un canal transversal con mensajes propios dejaría publicar ese contenido fuera de su Project, y ya no habría forma de retirarlo a quien no tiene acceso.

## Considered Options

- **Canales transversales con mensajes propios, como en Slack.** Reproducía la referencia visual, pero cualquier publicación sobre un proyecto quedaba a la vista de todos los participantes del canal, también de quien no tiene acceso a ese proyecto.
- **Canales transversales con permisos por mensaje.** Exigía decidir la visibilidad de cada mensaje y dejaba hilos con huecos distintos para cada lector.

## Consequences

- La conversación sobre un Asunto de atención o una alerta ocurre en el Thread de trabajo de su Project; la vista solo lleva hasta él.
- Los Channels de la Organization (`#architecture`, `#factory-improvements`) solo admiten conversación sin contenido de un Project; una referencia a un elemento de un Project muestra su título solo a quien tiene acceso.
- No hay mensajes directos ni Channels creados a mano en el MVP, porque crearían conversaciones sin un Project dueño.
- Un Repository compartido entre Projects sigue exponiendo en GitHub los comentarios sincronizados a quien tenga acceso a él; ESF no puede impedirlo y lo avisa al vincular el repositorio.
