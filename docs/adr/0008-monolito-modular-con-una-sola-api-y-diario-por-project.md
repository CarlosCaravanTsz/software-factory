# ESF es un monolito modular con una sola API y un Diario por Project en Postgres

ESF se construye como un monolito modular en TypeScript con Effect. Hay un solo código y un solo despliegue, con los roles `api` y `worker`. Postgres es la única fuente de verdad. Escritorio (Electron), web, móvil (PWA), el MCP de ESF y los webhooks entran por la misma API de comandos y consultas. Ningún cliente toca la base de datos, y la autorización por Project se comprueba en un único módulo del servidor. El estado actual vive en tablas. Cada cambio escribe, en la misma transacción, una entrada en el Diario de su Project, que solo admite añadir. El Diario es a la vez el registro de auditoría inmutable, el canal en vivo de los clientes (cada uno retoma desde su última posición por Project) y la cola de envíos a GitHub, T3 Code y Grok Bot. Se eligió así porque el aislamiento entre Projects, la idempotencia y la regla de que vale la primera decisión válida tienen que cumplirse en un solo sitio. Solo así se pueden añadir web, móvil u otro Motor sin duplicar la autorización.

## Considered Options

- **BaaS tipo Supabase**, con clientes contra Postgres, políticas RLS y Realtime. Arrancaba más barato y es la base de otros proyectos de la Organization. Pero la autorización quedaba partida entre políticas SQL y funciones en TypeScript, y Realtime no garantiza la entrega ni el orden al reconectar.
- **Motor de sincronización local-first como base** (Zero, Electric, PowerSync). Resolvía la reanudación y la navegación instantánea, pero añadía un servicio y un proveedor al camino crítico. Además, su ventaja principal, escribir sin conexión, está prohibida porque no hay decisiones sin conexión. Queda abierto solo para las lecturas, detrás de una interfaz del cliente. Zero lo comprueba un prototipo antes del incremento 2.
- **Reconstruir todo el estado a partir de eventos (*event sourcing* completo).** Daba la misma auditoría con mucha más complejidad.

## Consequences

- El Puente no tiene lógica de dominio: ejecuta por MCP las operaciones que la nube encola para su Entorno y devuelve lo observado. La máquina de estados y la coordinación mecánica del Orchestrator corren solo en la nube.
- Las invariantes y el ciclo de vida de Task, Asignación y Run son código. El Workflow son datos versionados que no pueden saltárselas.
- Hay un solo entorno, el de producción, en el que también viven los Projects de prueba. Por eso cada despliegue debe poder revertirse a la imagen anterior: las migraciones solo añaden en un despliegue y retiran en otro posterior, y se hace una copia de seguridad antes de migrar.
- Tras restaurar una copia de seguridad, ESF no lanza ni publica nada hasta conciliar con GitHub y T3 lo ocurrido después del punto restaurado.
