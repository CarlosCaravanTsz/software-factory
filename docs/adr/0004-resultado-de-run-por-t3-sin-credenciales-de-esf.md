# El agente devuelve su resultado a través de T3 Code y nunca recibe credenciales de ESF

Al terminar, el agente de un Run entrega su resultado estructurado, con un resumen y los campos de su Especialidad, como salida del propio Execution Thread en T3 Code. La instalación de escritorio que hace de puente lo recoge por el MCP de T3 con su propia conexión OAuth al Entorno de ejecución y lo envía a ESF, que lo registra en la Task y lo refleja en el issue de GitHub. Ningún agente que trabaja dentro del Motor de ejecución recibe una credencial de ESF ni escribe en su estado. ESF solo acepta un resultado que procede del Execution Thread registrado para el Run vigente de una Asignación activa, y lo corrobora en GitHub con los *trailers* `ESF-Task` y `ESF-Run` y con la *review* sobre el SHA. Se eligió así porque la configuración de MCP de T3 Code es por Entorno, no por Run, y una credencial de ESF dentro del Motor la compartirían todos los Runs de ese Entorno, que trabajan con acceso total.

## Considered Options

- **Herramienta MCP de ESF dentro de T3 (`entregar_resultado`).** El agente empujaría su resultado directamente. Exigía instalar una credencial de ESF en cada Entorno; cualquier Run, o un contenido malicioso leído por él, podría entregar un resultado en nombre de otro Run o de otro Project.
- **Credencial de ESF por Run incluida en el Encargo.** Limitaba el alcance, pero dejaba un secreto en la transcripción y en el issue, que refleja el Encargo.

## Consequences

- Si el puente de escritorio está cerrado o el Entorno es inaccesible, el resultado espera en T3 y el Run sigue sin confirmar; nunca se da por recibido.
- Si falta la salida estructurada, ESF la pide una vez en otro turno del mismo Execution Thread; si sigue faltando, el Run es fallido.
- El resultado de un Run que ya no es el vigente se guarda en el historial sin hacer avanzar la Task, y un commit con su `ESF-Run` se trata como Commit externo.
- Grok Bot, que no es Motor de ejecución sino Motor de coordinación, sí habla con ESF por MCP, pero con la credencial de su Cuenta de coordinación y una referencia de Activación de un solo Project.
