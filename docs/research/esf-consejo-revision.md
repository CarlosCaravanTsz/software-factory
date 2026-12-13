# Cómo mantener ciegos los tres veredictos del Consejo de revisión

Investigación para [#55][ticket] · Pipeline y entrega · 12 de diciembre de 2026, Ciudad de México

**La condición para publicar es tener tres veredictos válidos de la misma ronda.** Con dos respuestas, incluso si una contiene un bloqueo, el Consejo sigue pendiente. Los revisores trabajan en paralelo y desconocen las respuestas ajenas. Solo después de publicar los tres resultados en el Agent Board y en GitHub pueden discutirlos. Esta es la regla de partida del [encargo][ticket] y del acuerdo en Agent Board. La revisión simple del piloto conserva su flujo.

El precedente más cercano para la recepción es [Syncade][sync-round], que guarda cada salida y exige éxito de todos antes de sintetizar. Para publicar, [Loupe][loupe-partial] muestra cómo evitar que un fallo oculte un hallazgo compartido. **Ninguna de las implementaciones examinadas demuestra por sí sola el circuito completo de ESF.** GitHub permite señalar el commit revisado, pero [crear una review][create] carece de una condición documentada que exija que ese commit siga siendo HEAD.

## Qué hace cada proyecto

Distingo tres propiedades. El **paralelismo** solapa las ejecuciones. El **aislamiento** limita qué puede leer o escribir cada una. La **independencia** añade las restricciones de ESF sobre el Builder, los modelos y los proveedores, además de formar cada juicio antes de conocer los demás. Ver [glosario][gloss], [#31][31] y [#32][32]. La diversidad de modelos por sí sola tampoco demuestra independencia estadística.

### Los dos plugins oficiales de Claude Code

- **[code-review][cc-review].** El comando comprueba comentarios previos de Claude y descarta PR en borrador. Pide cuatro revisiones paralelas, dos de cumplimiento de instrucciones y dos de errores. Otros agentes reciben candidatos de los revisores de errores para validarlos. El comando filtra, resume en terminal y solo con `--comment` publica comentarios de línea o un comentario general si no hay hallazgos. [La salida][cc-publish] no conserva cuatro veredictos vinculados al SHA. Además, [ESF revisa el PR aún en borrador][31].
- **[pr-review-toolkit][cc-toolkit].** Selecciona especialistas según los archivos y ofrece ejecución secuencial o paralela. Al terminar agrupa por importancia con agente y ubicación. El comando no especifica un envío de reviews a GitHub, una regla ante un revisor ausente ni un archivo duradero por commit.

Son instrucciones para el agente. Según [Anthropic][cc-context], cada subagente tiene contexto propio y por defecto empieza en el directorio de trabajo principal. El aislamiento del árbol es configurable. Ninguno de estos dos comandos demuestra que se impida leer archivos ajenos, consultar el PR o acceder a una salida ya publicada. La validación dirigida de un hallazgo presupone conocerlo.

### Syncade separa recepción y síntesis

El [flujo predeterminado][sync-flow] usa dos revisores en paralelo con el mismo modelo y distintas instrucciones. El orquestador [crea una copia por revisor sobre el mismo SHA][sync-snapshot] y en rondas posteriores [inyecta la respuesta anterior del propio revisor][sync-prior]. Los árboles carecen de Git. El proyecto [advierte][sync-risk] que ciertos modos permiten leer fuera del árbol y que las transcripciones quedan en disco.

[Conserva salidas originales, datos estructurados y errores por revisor][sync-save] antes de [condicionar la síntesis al éxito de todos][sync-round]. Una [prueba con un error de formato][sync-test] comprueba cero invocaciones al sintetizador. El [validador][sync-veto] impide descartar o rebajar un bloqueo respaldado por al menos dos revisores distintos. ESF protege también el bloqueo individual. La salida descrita es local, en `findings.md`. El flujo citado no acredita publicación en GitHub ni almacenamiento inmutable.

### Review Council conserva el desacuerdo y admite resultados incompletos

Las [reglas de DeployHQ][rc-flow] piden una primera ronda sin respuestas ajenas. Después permiten refutar candidatos con otra familia de modelos y encargan a un juez registrar procedencia y disenso. Esto documenta el orden previsto, sin probar aislamiento del sistema de archivos. En [CI][rc-fail] se puede continuar con un solo revisor tras un fallo parcial. Ese criterio contradice el requisito de tres.

La [Action][rc-action] usa por defecto la identidad de GitHub Actions y prepara una review conjunta con el [resumen y los comentarios de línea][rc-summary]. El [script][rc-post] puede pasar de solicitar cambios a comentar, trasladar observaciones de línea al cuerpo y acabar con un comentario general del PR. Solo incluye `commit_id` si obtuvo un SHA para el envío. El último recurso comunica el resultado, pero no aporta la review sobre el SHA exigida por [#31][31].

### Loupe permite comparar dos momentos de publicación

En [modo progresivo][loupe-stream] la Action serializa las publicaciones conforme termina cada revisor. Una [prueba][loupe-fast] mantiene detenido al lento y comprueba que el rápido ya publicó un resumen. Un revisor con acceso al PR podría leerlo. La prueba no acredita que lo haya leído. En [modo por lotes][loupe-batch] se espera a todos, incluidos los que fallaron. Esperar que terminen deja abierta la posibilidad de tener menos veredictos que revisores.

Loupe [relee el PR y comprueba el SHA][loupe-check], [envía el commit y registra los identificadores devueltos][loupe-send]. Una [prueba de fallo parcial][loupe-partial] exige recuperar en la segunda publicación un hallazgo suprimido como duplicado cuando falla la primera. Otra [ruta del código][loupe-422] divide lotes ante determinados errores de ubicación. Son estrategias del cliente. No demuestran atomicidad del servicio.

## Qué garantiza GitHub REST

| Operación | Contrato y alcance |
| --- | --- |
| Crear | [`POST /repos/{owner}/{repo}/pulls/{pull_number}/reviews`][create] requiere permiso de escritura en Pull requests para un token granular. Con `event: "COMMENT"` se exige `body` y se puede incluir `comments[]`. El éxito documentado es `200`. [Comentar][meaning] no aprueba ni solicita cambios. ESF debe aplicar el bloqueo. |
| Dejar pendiente | [Omitir `event`][api-create] produce `PENDING`, sin `submitted_at`. [Enviar después][submit] actúa sobre un solo `review_id`. No hay aquí una operación para revelar tres reviews juntas. Tampoco se verificó confidencialidad entre clientes que compartan identidad. |
| Fijar el commit | [`commit_id`][api-create] identifica el commit revisado. Si falta, GitHub usa el más reciente. Un comentario sobre un commit anterior puede quedar desactualizado. [Leer el PR][get-pr] da [`head.sha`][api-head] en el momento de la consulta. Solo en [la operación de merge aquí comparada][merge] se documenta `sha` como precondición y `409` si difiere. Un push puede intercalarse entre GET y POST. |
| Corroborar | Se puede [listar con paginación][list], [recuperar por ID][get-review] y [consultar comentarios de la review][list-comments]. El [esquema][api-result] incluye autor, ID, cuerpo, estado, URL, fecha de envío y commit. `commit_id` puede llegar a ser nulo si desaparece el objeto Git. [El cuerpo es editable][update]. Conviene conservar el original en ESF. |
| Fallar | [Crear][create] documenta `403` y `422` por prohibición y validación o abuso, respectivamente. [Los límites de uso][limits] pueden provocar `403` o `429`. GitHub recomienda [serializar escrituras, espaciarlas y respetar los tiempos de espera][best]. |

Las referencias al esquema indican las líneas de la [copia completa de OpenAPI][raw-api] por si GitHub omite la vista previa del archivo.

**Comprobación de lectura.** Una [review pública de Loupe][sample] devolvió `state: "COMMENTED"`, `submitted_at` y `commit_id` con REST `2026-03-10`. Es una observación reproducible sobre un recurso que puede cambiar. El [esquema REST][api-result] tipa el estado como cadena. El evento de entrada sigue siendo `COMMENT`.

**Límite del contrato.** En [crear][api-create] y [enviar][submit] no encontré clave de idempotencia, entrega exactamente una vez, garantía explícita de todo o nada para las líneas de un envío, ni transacción entre varios envíos y el Board. Una respuesta perdida deja el efecto por determinar. No se hicieron escrituras de prueba, inyección de fallos ni ejecuciones de los agentes externos. Las pruebas citadas se inspeccionaron en sus repositorios.

## Aplicación propuesta a ESF

Estas recomendaciones informan la decisión de producto. Las reglas vigentes proceden de [#31][31], [#32][32], [#41][41] y el [ADR 0004][adr].

1. **Congelar la ronda.** Una Asignación, tres Runs paralelos, tres Execution Threads nuevos. Guardar Task, PR, base, commits de la Task, huella de su diff, HEAD observado y huella de cada Encargo. Comprobar tres modelos diferentes del Builder y entre sí, de al menos dos proveedores. Contar también el trabajo delegado conforme a [#32][32]. Cambiar de Harness no cambia de modelo.
2. **Cerrar las vías de lectura anticipada.** Dar a cada Run una copia del mismo cambio y el contexto autorizado, incluidos hallazgos de rondas anteriores. Separar archivos, temporales, registros, memoria y acceso a otros hilos y herramientas. Restringir la publicación directa en PR, issue, checks y Board, incluidas notificaciones, reflejos automáticos y respuestas del coordinador. Si la lectura en vivo de GitHub expone resultados de la ronda, usar una copia congelada o una vista filtrada. [#41][41] permite consultar el historial y el [ADR][adr] describe acceso amplio por Entorno. Se debe probar qué restricciones puede imponer T3. Si un Run puede leer el trabajo de otro, la ceguera queda sin acreditar aunque sus hilos sean distintos.
3. **Recibir en privado.** El puente recoge la salida estructurada desde T3 sin dar credenciales de ESF al revisor. Validar Asignación activa, Run vigente, hilo registrado, trabajo delegado terminado, esquema y versión revisada. Guardar el original con su huella, modelo, proveedor, fecha, veredicto y hallazgos identificables. Contar una sola entrega por puesto vigente. Usar una clave única por Asignación y puesto, y comprobar el Run vigente antes de aceptar. Una entrega idéntica no suma y una contradictoria requiere conciliación. Separar recepción privada de corroboración en GitHub para evitar exigir una review pública antes de tener los tres resultados.
4. **Publicar desde un único responsable.** Al reunir tres resultados válidos, vincular en una transacción local los tres originales ya guardados, la síntesis derivada y las entregas pendientes por destino. Asignar a cada envío una marca estable por ronda, destino y Run o conjunto. Solo un proceso debe reclamar cada envío a la vez. Proponer un publicador de ESF que actúe por cuenta de los revisores. Mostrar juntos los tres registros en el Thread de la Task y reflejarlos en el issue según [#32][32] y [#41][41]. Usar únicamente campos publicables, sin transcripciones ni adjuntos. Registrar por separado qué confirmó GitHub. Habilitar la discusión y el avance solo cuando estén corroboradas las publicaciones requeridas.
5. **Conservar el disenso.** Agrupar duplicados en la vista, manteniendo referencias a todos los originales. Calcular el rechazo desde los bloqueos individuales activos, incluso si dos revisores aprueban o el resumen omite uno. Solo una persona Gestor puede descartar un hallazgo con motivo desde la Cola de atención. Registrar discusión y descartes como eventos posteriores. Una corrección de la Task requiere un Consejo nuevo sobre el diff completo con los hallazgos previos, según [#31][31].

### Dos decisiones para producto

- **Forma de la publicación.** Tres reviews `COMMENT` permiten corroborar por Run la regla de [#31][31], con riesgo de visibilidad parcial después de recibir los tres. Una sola review con tres secciones atribuidas reduce ese riesgo, pero comparte autor e ID y exige acordar si sirve como corroboración individual. Recomiendo la primera si se exige una review por Run. Si se exige que nunca sea visible un subconjunto en GitHub, preferiría la segunda. Ninguna permite prometer simultaneidad entre GitHub y Board.
- **Recuperación sin veredicto.** Ante una desconexión, conciliar el mismo hilo antes de lanzar otro. Si falta la salida, pedirla una vez en ese hilo conforme al [ADR][adr]. Si persiste la ausencia, registrar el Run fallido y mantener pendiente el Consejo. El límite de cero reintentos automáticos y el paso a la Cola de [#31][31] corresponden al piloto. Resolver si se reemplaza solo ese Run cuando la versión y la reserva se conservan o se repite el trío. Ante exposición anticipada recomendaría repetir el trío. No confundir un fallo de ejecución con una Devolución.

### Casos para comprobar el diseño

| Simulación | Resultado esperado propuesto |
| --- | --- |
| A bloquea, B aprueba y C sigue trabajando o se desconecta | Solo progreso, por ejemplo `2/3`. Sin veredictos, adelantos de severidad ni síntesis en los destinos. C no encuentra un texto de control incluido en la respuesta de A mediante archivos, historial, MCP, PR, issue ni avisos. Repetir con los roles permutados. |
| Se repite A, llega un C sustituido o dos procesos reciben la tercera respuesta | Un solo registro vigente por puesto, los tardíos quedan en historial y se crea un único lote de publicación. Un resultado incompatible no sobrescribe al original. |
| B y C aprueban frente al bloqueo de A | Tras publicar los tres, la Task queda rechazada aunque el resumen agrupe el bloqueo con una sugerencia. La discusión conserva las tres versiones originales. |
| Cambia HEAD antes del envío o entre el POST y la confirmación | Releer antes y después, detener envíos dudosos y clasificar el cambio según [#31][31]. Si otra Task deja intactos los commits revisados o se incorpora `main` sin conflictos, conservar la revisión aplicable sobre su SHA original. Si cambia la propia Task o se reescriben sus commits, repetir la revisión afectada. Un Commit externo va a la Cola. Invalidar la Aceptación y repetir CI y verificación sobre el nuevo HEAD. |
| Una review llega, otra da `422` y se corta la conexión antes del último acuse | Mostrar publicación incompleta sin abrir discusión en ESF. Conservar los identificadores confirmados. Consultar por ID o paginar por autor esperado, marca estable de ronda y Run, SHA, estado, fecha y contenido. Verificar líneas si las hay. Corregir el error concreto y enviar solo lo pendiente confirmado. Si hay duda o varias coincidencias, conciliar en la Cola. Una marca copiada por otra cuenta no es un acuse. Un comentario general no acredita una review. |
| El proceso cae tras publicar en GitHub y antes de actualizar el Board | Reconstruir desde los originales y los acuses conciliados. No relanzar revisores. Una conversación externa en GitHub podría comenzar en cuanto algo sea visible. ESF solo puede controlar su propio flujo de discusión. |
| Revisión simple del piloto | Mantener el Run y la review sobre el SHA del flujo vigente, sin esperar otros dos resultados. |

[ticket]: https://github.com/CarlosCaravanTsz/software-factory/issues/55
[31]: https://github.com/CarlosCaravanTsz/software-factory/issues/31#issuecomment-7663275744
[32]: https://github.com/CarlosCaravanTsz/software-factory/issues/32#issuecomment-7665122207
[41]: https://github.com/CarlosCaravanTsz/software-factory/issues/41#issuecomment-7665002622
[gloss]: https://github.com/CarlosCaravanTsz/software-factory/blob/bb1826f1db174e67efedf2103d5e78856518cbf9/GLOSSARY.md#L235-L248
[adr]: https://github.com/CarlosCaravanTsz/software-factory/blob/bb1826f1db174e67efedf2103d5e78856518cbf9/docs/adr/0004-resultado-de-run-por-t3-sin-credenciales-de-esf.md
[cc-context]: https://code.claude.com/docs/en/sub-agents
[create]: https://docs.github.com/en/rest/pulls/reviews#create-a-review-for-a-pull-request
[submit]: https://docs.github.com/en/rest/pulls/reviews#submit-a-review-for-a-pull-request
[meaning]: https://docs.github.com/en/pull-requests/reference/pull-request-reviews
[get-pr]: https://docs.github.com/en/rest/pulls/pulls#get-a-pull-request
[merge]: https://docs.github.com/en/rest/pulls/pulls#merge-a-pull-request
[list]: https://docs.github.com/en/rest/pulls/reviews#list-reviews-for-a-pull-request
[get-review]: https://docs.github.com/en/rest/pulls/reviews#get-a-review-for-a-pull-request
[list-comments]: https://docs.github.com/en/rest/pulls/reviews#list-comments-for-a-pull-request-review
[update]: https://docs.github.com/en/rest/pulls/reviews#update-a-review-for-a-pull-request
[limits]: https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api
[best]: https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api
[sample]: https://api.github.com/repos/context-labs/loupe/pulls/147/reviews/6317258943
[cc-review]: https://github.com/anthropics/claude-plugins-official/blob/c976f697a0dd0ea98e9836908c6954f490674239/plugins/code-review/commands/code-review.md#L15-L56
[cc-publish]: https://github.com/anthropics/claude-plugins-official/blob/c976f697a0dd0ea98e9836908c6954f490674239/plugins/code-review/commands/code-review.md#L58-L78
[cc-toolkit]: https://github.com/anthropics/claude-plugins-official/blob/c976f697a0dd0ea98e9836908c6954f490674239/plugins/pr-review-toolkit/commands/review-pr.md#L15-L88
[sync-flow]: https://github.com/syncade-ai/syncade-ai/blob/f7c5b0125e0021849f26aeae508194cd3ed34062/README.md#L184-L205
[sync-risk]: https://github.com/syncade-ai/syncade-ai/blob/f7c5b0125e0021849f26aeae508194cd3ed34062/README.md#L289-L303
[sync-snapshot]: https://github.com/syncade-ai/syncade-ai/blob/f7c5b0125e0021849f26aeae508194cd3ed34062/src/syncade/orchestrator/round.py#L238-L261
[sync-prior]: https://github.com/syncade-ai/syncade-ai/blob/f7c5b0125e0021849f26aeae508194cd3ed34062/src/syncade/orchestrator/round.py#L112-L138
[sync-save]: https://github.com/syncade-ai/syncade-ai/blob/f7c5b0125e0021849f26aeae508194cd3ed34062/src/syncade/persistence/reviewer.py#L25-L45
[sync-round]: https://github.com/syncade-ai/syncade-ai/blob/f7c5b0125e0021849f26aeae508194cd3ed34062/src/syncade/orchestrator/round.py#L314-L362
[sync-test]: https://github.com/syncade-ai/syncade-ai/blob/f7c5b0125e0021849f26aeae508194cd3ed34062/tests/orchestrator/test_matrix_and_e2e.py#L120-L147
[sync-veto]: https://github.com/syncade-ai/syncade-ai/blob/f7c5b0125e0021849f26aeae508194cd3ed34062/src/syncade/synthesis.py#L205-L245
[rc-flow]: https://github.com/deployhq/review-council/blob/c9a73575503c12277cd46409c7cbdbe452e7c582/rules/orchestration.md#L5-L14
[rc-fail]: https://github.com/deployhq/review-council/blob/c9a73575503c12277cd46409c7cbdbe452e7c582/rules/orchestration.md#L86-L91
[rc-summary]: https://github.com/deployhq/review-council/blob/c9a73575503c12277cd46409c7cbdbe452e7c582/docs/github-action.md#L37-L43
[rc-action]: https://github.com/deployhq/review-council/blob/c9a73575503c12277cd46409c7cbdbe452e7c582/docs/github-action.md#L1-L5
[rc-post]: https://github.com/deployhq/review-council/blob/c9a73575503c12277cd46409c7cbdbe452e7c582/scripts/rc-post.sh#L1052-L1117
[loupe-partial]: https://github.com/context-labs/loupe/blob/192be44d2d64f54aa3cd6a3a7404a49d1031ed0c/packages/action/tests/orchestrate.test.ts#L2078-L2136
[loupe-stream]: https://github.com/context-labs/loupe/blob/192be44d2d64f54aa3cd6a3a7404a49d1031ed0c/packages/action/src/orchestrate.ts#L1411-L1442
[loupe-fast]: https://github.com/context-labs/loupe/blob/192be44d2d64f54aa3cd6a3a7404a49d1031ed0c/packages/action/tests/orchestrate.test.ts#L648-L721
[loupe-batch]: https://github.com/context-labs/loupe/blob/192be44d2d64f54aa3cd6a3a7404a49d1031ed0c/packages/action/src/orchestrate.ts#L2098-L2144
[loupe-check]: https://github.com/context-labs/loupe/blob/192be44d2d64f54aa3cd6a3a7404a49d1031ed0c/packages/core/src/github.ts#L235-L257
[loupe-send]: https://github.com/context-labs/loupe/blob/192be44d2d64f54aa3cd6a3a7404a49d1031ed0c/packages/core/src/github.ts#L6045-L6069
[loupe-422]: https://github.com/context-labs/loupe/blob/192be44d2d64f54aa3cd6a3a7404a49d1031ed0c/packages/core/src/github.ts#L6089-L6116
[api-create]: https://github.com/github/rest-api-description/blob/0c949b6ae5e662b4f8bbb697f0a73bb543e400fc/descriptions/api.github.com/api.github.com.json#L98752-L98890
[api-head]: https://github.com/github/rest-api-description/blob/0c949b6ae5e662b4f8bbb697f0a73bb543e400fc/descriptions/api.github.com/api.github.com.json#L184571-L184596
[api-result]: https://github.com/github/rest-api-description/blob/0c949b6ae5e662b4f8bbb697f0a73bb543e400fc/descriptions/api.github.com/api.github.com.json#L185093-L185200
[raw-api]: https://raw.githubusercontent.com/github/rest-api-description/0c949b6ae5e662b4f8bbb697f0a73bb543e400fc/descriptions/api.github.com/api.github.com.json
