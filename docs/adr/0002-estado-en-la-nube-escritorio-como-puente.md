# El estado de ESF vive en la nube y la instalación de escritorio hace de puente hacia los Entornos de ejecución

El estado de la fábrica (Work Items, Tasks, Runs, Agent Board, configuración y registro de Entornos de ejecución) está centralizado en la nube, de modo que cualquier equipo o dispositivo con sesión ve el mismo estado de sus Projects, aunque el escritorio esté cerrado o apagado. Los Runs transcurren en Entornos de ejecución que la nube no alcanza directamente: la instalación de escritorio de un equipo hace de puente y se comunica por MCP con los Entornos que alcanza, por `localhost` o por la red Tailscale, sin exponer ninguno a Internet. Se eligió así porque el MVP incluye web y móvil y porque una persona puede trabajar desde varias máquinas, como ya ocurre con T3 Code.

## Considered Options

- **Estado local en la instalación de escritorio.** Era más sencillo para el piloto, pero impedía consultar el trabajo desde otro dispositivo y perdía el estado al perder el equipo.
- **Conectar la nube directamente a cada Entorno.** Obligaba a exponer el servidor de T3 Code a Internet.

## Consequences

- Un Entorno local es inaccesible cuando su instalación de escritorio está cerrada o el equipo está suspendido. Sus operaciones quedan en espera, a la vista, y nunca se aplican en silencio.
- T3 Code exige HTTPS fuera de `localhost`, así que un Entorno alcanzado por Tailscale necesita un certificado de esa red.
- Una instalación de escritorio guarda solo su sesión, sus credenciales hacia los Entornos, sus preferencias y su caché. Perderla no pierde trabajo.
