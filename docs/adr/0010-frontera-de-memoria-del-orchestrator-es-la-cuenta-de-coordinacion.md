# La frontera de memoria del Orchestrator es la Cuenta de coordinación, no el bot

Un bot de Grok Bot tiene una memoria persistente que usa en todos sus chats y que no se puede apagar, y los bots de una misma cuenta comparten conectores, credencial MCP, archivos y navegador. Por eso ESF no puede garantizar que el Orchestrator solo *recuerde* el contexto de un Project: garantiza qué contexto le *entrega* en cada Activación y dónde le deja *escribir*. La frontera de lo que puede recordar es la Cuenta de coordinación. Cada cuenta pertenece a un solo Cliente, o a la Organization para sus Projects internos, y aloja una sola Bot Persona Orchestrator. Un Project solo comparte cuenta con Projects de su mismo Cliente, y el Superadmin le da una cuenta propia cuando su Project Access difiere del de los demás. Se eligió así porque una cuenta por Project protegía más, pero multiplicaba cuentas y suscripciones, y porque separar Clientes con bots distintos dentro de una misma cuenta no aísla nada.

## Considered Options

- **Un bot por Cliente dentro de una misma cuenta.** Era lo previsto, pero la documentación de Grok Bot pide expresamente no usar bots distintos como frontera de seguridad.
- **Una cuenta por Project siempre.** Era el aislamiento más estricto, pero costaba una cuenta por Project también cuando todos los Projects del Cliente tienen las mismas personas.

## Consequences

- Una persona con acceso a un solo Project de un Cliente puede leer, a través del Orchestrator, algo que este recuerde de otro Project de la misma cuenta. ESF lo avisa al vincular el Project, y la prohibición de usar el contexto de otro Project queda como instrucción a la Bot Persona, no como garantía.
- La credencial MCP de ESF es por cuenta: una referencia de Activación de otra cuenta se rechaza y se avisa al Superadmin.
- Mover un Project a otra cuenta no borra lo que recuerda la anterior: solo lo elimina borrar ese bot.
- Cualquier otro Motor de coordinación, como Muse, solo se admite si permite aislar por cuenta.
