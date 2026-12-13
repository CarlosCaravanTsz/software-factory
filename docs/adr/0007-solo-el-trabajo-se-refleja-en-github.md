# Solo el trabajo se refleja en GitHub; las conversaciones de un Project se quedan en ESF

Los Threads de trabajo de un Work Item o de una Task se reflejan íntegros en sus issues de GitHub: cada Message, Resultado de etapa y decisión es un comentario, y los comentarios hechos en GitHub vuelven como Messages. Los Threads de conversación de un Project nunca se reflejan. Solo llega a GitHub lo que una persona publica expresamente con «Publicar en GitHub» o «Publicar resumen», que crea un Message congelado en el Thread de trabajo vinculado. Los Channels de la Organization se reflejan aparte, como Discussions del Repositorio de la Organization, y su contenido solo entra en un Project como resumen publicado por alguien con acceso a él. Se eligió así porque lo publicado en GitHub no se puede retirar del todo: queda en el historial de ediciones, en notificaciones y, si el repositorio es o se vuelve público, a la vista de cualquiera. Además, quien tenga acceso al repositorio lo lee sin pasar por los permisos de ESF. El issue debe contener lo que la siguiente etapa necesita, no cada conversación.

## Considered Options

- **Reflejar también los Threads de conversación,** como sugiere ESF.pdf («el thread escribe en la card y en el issue»). Una conversación sin vincular no tiene issue de destino, y una nota confidencial quedaría expuesta a cualquiera con acceso al repositorio.
- **Reflejar los Threads de conversación como GitHub Discussions del repositorio del Project.** Daba un destino a la conversación sin vincular, pero mantenía la exposición, y un agente con acceso solo al repositorio de su Task no la leería si estaba alojada en otro repositorio.

## Consequences

- Una decisión tomada conversando no llega al agente ni a GitHub hasta que alguien la publica en el Thread de trabajo; vincular la conversación no publica nada.
- Una decisión que afecta a varias Tasks se publica íntegra en el issue de cada una, porque el agente de cada Task solo puede leer su propio repositorio.
- El Repositorio de la Organization es hoy este repositorio, que es público: los Channels de la Organization son públicos mientras lo sea. Las referencias a un Project se publican como enlaces opacos, sin título.
