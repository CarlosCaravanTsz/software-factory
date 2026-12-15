# El conocimiento se separa en cuatro ámbitos y la wiki global solo crece por Promoción

ESF separa el conocimiento en cuatro ámbitos con dueño propio: el Contexto del Repository, el Contexto del Cliente, el Conocimiento del Project y el Conocimiento de la Organization. El Contexto del Repository tiene su original en `main` y se edita desde ESF solo como borrador que llega por PR. Es una excepción deliberada a ADR 0001, igual que la Distribución, porque esos archivos ya pasan por revisión y merge humano. Los otros tres ámbitos viven en ESF. Las Wikis son páginas derivadas que citan Fuentes de conocimiento inmutables, de modo que la verdad está siempre en una Fuente fechada y versionada. La Wiki de la Organization nunca incorpora Fuentes de un Project de forma automática. Solo crece por Promoción: el Superadmin la decide, o un agente la ejecuta por instrucción suya, y se redacta de nuevo sin contenido del Project. Así se cumple que una consulta desde un Project no revele nada exclusivo de otro.

## Considered Options

- **ESF como original también del Contexto del Repository.** Obligaba a reflejar en ESF cada cambio hecho en GitHub y a resolver conflictos entre dos originales.
- **El Contexto del Cliente como BUSINESS.md en cada repositorio.** Multiplicaba los PRs por cada Repository de cada Project del Cliente y le daba la autoridad a varias copias.
- **Una Wiki global alimentada por todos los Projects.** Era más útil sin esfuerzo, pero no se puede filtrar después lo que una página ya mezcló.

## Consequences

- El Encargo fija la versión de cada ámbito, y cada Consulta de conocimiento de un Run queda registrada con sus versiones. Una fuente que cambia durante el Run no lo detiene: entra en el siguiente, salvo que invalide una Premisa.
- Una regla más específica solo gana si es una Excepción de contexto explícita. Una contradicción sin cita abre un Asunto de atención.
- Las Wikis las compila un Motor de conocimiento: un servicio de ESF por API o T3 Code en un Entorno dedicado a un solo Project, nunca uno compartido.
