# ESF guarda el original del trabajo y GitHub es su reflejo sincronizado

La fábrica guarda el original de cada Work Item y de cada Task: su definición, su estructura, su estado, su asignación y su Aceptación. Los issues de GitHub son un reflejo sincronizado en ambos sentidos. Los cambios que llegan desde GitHub se reconcilian: el texto se importa como una versión nueva y todo lo demás pasa por la Cola de atención. Por eso se retira la skill `triage`, cuyo nombre choca con el triage de Solicitudes, y `to-spec`, `to-tickets` e `implement-spec` se adaptan para escribir en la fábrica en lugar de hacerlo directamente en GitHub. Se eligió así porque el refinamiento con varios agentes y la edición desde el Agent Board ocurren en la fábrica, y un único camino de escritura evita que dos sistemas se disputen la misma definición.

## Considered Options

- **GitHub primero.** Las skills de AI Hero se dejan sin cambios y la fábrica adopta los issues que ellas crean. Habría salido más barato, pero la definición viviría fuera de la fábrica y el Board tendría que editar en GitHub.

## Consequences

- Una Task puede existir sin issue durante un tiempo («pendiente de vincular»). Mientras tanto no se puede autorizar, asignar ni ejecutar.
- El PR de un Work Item no usa palabras de cierre. La fábrica cierra los issues cuando detecta el merge.
- Hay que mantener versiones propias de tres skills de AI Hero.
