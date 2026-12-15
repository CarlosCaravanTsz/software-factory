# ¿Qué proveedor de modelo sostiene el servicio del Motor de conocimiento?

Investigación del 15 de diciembre de 2026 para [Motor de conocimiento · ¿Qué proveedor de modelo sostiene el servicio de la Wiki?](https://github.com/CarlosCaravanTsz/software-factory/issues/66). Se basa en [ADR 0011](../adr/0011-conocimiento-en-cuatro-ambitos-y-wiki-global-solo-por-promocion.md) y en el glosario. El Motor de conocimiento es el servicio de ESF que compila las Wikis y responde a las Consultas de conocimiento por API, sin Motor de ejecución. Se revisó documentación oficial, páginas de precios y límites, y condiciones de uso. No se abrió ninguna cuenta ni se hizo ninguna llamada.

Estados usados:

- **Documentado**: lo dice una fuente primaria enlazada.
- **No documentado**: ninguna fuente primaria lo dice. No se deduce ni a favor ni en contra.
- **A verificar**: hace falta confirmarlo con el proveedor (contrato o equipo de cuenta) o con una prueba en cuenta real.

Las fechas de cada página se anotan cuando la página la muestra. Casi todas las páginas de documentación de API no tienen fecha. Se leyeron el 15 de diciembre de 2026.

## Respuesta corta

**La Claude API de Anthropic, llamada directamente, con una Organization de Console propia de ESF, separada de la Cuenta del Harness y con un workspace por Project.** De las cuatro opciones, es la única que documenta todo esto a la vez:

1. **Aislamiento de caché por workspace**, no solo por organización. Los Files, los Batches y los Skills también quedan acotados al workspace. Con un workspace por Project, B no comparte caché ni recursos con A.
2. **Retención mínima en la Messages API**, que no guarda estado. Hay ZDR por organización (bajo contrato) y una tabla que dice qué funciones lo admiten. Las citas (`citations`, bloques `search_result`) y la caché de prompts lo admiten. Los Files, el Batch, los hilos de mensajes, el conector MCP y la ejecución de código no.
3. **Citas nativas** sobre documentos y resultados de búsqueda que pasa el propio cliente, sin guardar nada en el proveedor. Encaja con «toda afirmación cita página, Fuentes, fecha y Vigencia»: ESF guarda las Fuentes y las Wikis en Postgres y se las pasa al modelo en cada llamada.
4. **Condiciones claras sobre la suscripción**: un servicio propio de ESF no puede usar el login OAuth de Claude Pro/Max/Ultra. Tiene que usar una clave de API bajo las Commercial Terms.

**Las demás:**

- **OpenAI API**: es viable si se configura ZDR o MAM por proyecto. Pero solo documenta que la caché de prompts no se comparte entre **organizaciones**. Entre proyectos de una misma organización no lo dice. Además, su búsqueda en archivos con citas (`file_search`) exige vector stores, que no admiten ZDR.
- **Gemini**: solo los servicios de pago (la Developer API con facturación, o Vertex AI) excluyen el entrenamiento. El nivel gratuito usa los datos para mejorar productos. La caché está aislada por proyecto de Google Cloud, lo que obligaría a tener un proyecto de Google Cloud por cada Project de ESF. Las citas nativas sobre documentos propios pasan por File Search stores, que guardan los datos hasta que se borran.
- **xAI**: tiene ZDR por team, pero no documenta cómo aísla la caché. Sus citas sobre colecciones son solo por archivo, y las colecciones no admiten ZDR.

Bedrock y Vertex, como vía para Claude, **no mejoran el aislamiento**: Anthropic documenta que en esas plataformas la caché solo se aísla por organización.

## Tabla comparativa

| Criterio | Anthropic Claude API (1P) | OpenAI API | Gemini (Developer API de pago / Vertex AI) | xAI API |
| --- | --- | --- | --- | --- |
| Entrenamiento con datos de API | No, por contrato ([Commercial Terms §B](https://www.anthropic.com/legal/commercial-terms)) | No por defecto, salvo que se acepte ([Your data](https://developers.openai.com/api/docs/guides/your-data)) | De pago: no. **Gratuito: sí**, con revisión humana ([Terms](https://aistudio.google.com/docs/terms)). Vertex: no sin permiso ([ZDR Vertex](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/vertex-ai-zero-data-retention)) | No sin permiso explícito ([Security FAQ](https://docs.grok.com/developers/faq/security.md)) |
| Retención por defecto | Contradictoria: la documentación dice que no se conserva salvo en Covered Models, y el centro de privacidad dice que se borra en 30 días (ver §1). Lo marcado por seguridad: hasta 2 años | 30 días de registros de abuso. Responses guarda 30 días con `store` | Developer API: 55 días para vigilar abusos ([Usage policies](https://aistudio.google.com/docs/usage-policies.md.txt)). Vertex: registro de prompts para abusos, sin plazo publicado | 30 días, cifrado ([Security FAQ](https://docs.grok.com/developers/faq/security.md)) |
| ZDR | Por organización, bajo contrato con ventas. Lo admiten la Messages API, las citas, `search_result` y la caché | Por organización o **por proyecto**, previa aprobación. ZDR y MAM | Developer API: no hay ZDR garantizado, remite a Vertex. Vertex: se alcanza desactivando funciones | Self-serve, **por team entero** |
| Aislamiento de caché | **Por organización y por workspace** (Claude API, Claude Platform on AWS, Foundry). En Bedrock y en Vertex gestionado por Google: solo por organización | Solo «no se comparte entre organizaciones». Por proyecto o por clave: **no documentado** | **Por proyecto** de Google Cloud («never served to another project») | **No documentado** |
| Estado del lado del servidor | Files, Batches y Skills por workspace. La Messages API no guarda estado | Files, Vector Stores, Assistants y Threads por proyecto, y no admiten ZDR. Responses con `store=true` 30 días | Files 48 h, File Search stores hasta borrarlos, Interactions `store` por defecto activo | Files, Collections y Responses con estado. Bajo ZDR quedan bloqueados |
| Citas nativas | `citations` sobre `document` (texto, PDF, contenido propio) y `search_result_location` | `file_search` con anotaciones `file_citation` (exige vector store) | File Search con anotaciones `file_citation` (exige store). Grounding con Google Search | `collections_search` con citas `collections://…/files/…` (por archivo). Web y X con URL |
| Ventana de contexto | 1M (Opus 5.5, Sonnet 5.5, Haiku 5.5). Salida hasta 128k | 1,05M (familia GPT-6). Salida 128k | 1M (Gemini 4 Neon, Hydrogen) | 500k (grok-4.7), 1M (grok-4.3) |
| Precio de referencia por MTok (entrada / caché / salida) | Sonnet 5.5: 2 / 0,10 / 10. Opus 5.5: 4 / 0,20 / 20. Batch −50 % | gpt-6.2-sol: 2 / 0,10 / 10. gpt-6.3-astra: 8 / 0,40 / 40. Batch −50 % | Gemini 4 Neon: 3 / 0,15 / 15. Carbon: 4 / 0,20 / 20. Batch −50 % | grok-4.7: 2 / 0,50 / 6 (se duplica desde 200k). Batch −20 % |
| Límites | Por organización (Start, Build, Scale), con límites por workspace. Las lecturas de caché no cuentan para ITPM | Por organización **y por proyecto**. Tiers Free, Build, Launch, Grow | Por proyecto, no por clave. Tiers 1 a 3 según gasto | Por team y modelo. Tiers 0 a 4. La caché sí cuenta para TPM |
| ¿Puede usar la suscripción del Harness? | **No.** El OAuth es para uso ordinario de Claude Code y apps propias de Anthropic. Los créditos de API de Max, Ultra y Team sí sirven en una organización de Console vinculada | **No** como servicio propio. Las condiciones de ChatGPT prohíben la extracción programática. Codex recomienda claves de API para automatizar. SIWC es solo para socios seleccionados y para el plan de cada usuario | No aplica (el Harness no usa Gemini) | No aplica. La cuenta de Grok Bot es otro producto |

## 1. Anthropic Claude API

### Retención y uso de los datos

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| «Anthropic may not train models on Customer Content from Services.» Vigente desde el 17 de junio de 2025. | Documentado | [Commercial Terms](https://www.anthropic.com/legal/commercial-terms) |
| «Retained data is never used for model training without your express permission.» | Documentado | [API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) |
| «Conversation content (your prompts and Claude’s outputs) is not retained by default; the exception is Covered Models, which require 30-day retention.» | Documentado | [API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) |
| La política comercial dice que las entradas y salidas de la API se borran «within 30 days of receipt or generation». Lo marcado por infringir la política de uso se conserva hasta 2 años, y las puntuaciones de clasificación hasta 7. Actualizada el 1 de julio de 2026. | Documentado, **contradice la fila anterior** | [How long do you store my organization's data](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) |
| Con o sin ZDR, si algo se marca, Anthropic puede conservar las entradas y salidas hasta 2 años. | Documentado | [API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention#retention-regardless-of-arrangement) |
| Legacy ZDR: no se guardan prompts ni respuestas en reposo una vez devuelta la respuesta. Se pide a ventas y se activa **por organización**. Cada organización nueva necesita su propia activación. | Documentado | [API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) |
| Con ZDR, la API rechaza las llamadas CORS desde el navegador. Hay que llamar desde un back end. | Documentado | ídem |
| Admiten ZDR: la Messages API, Citations, Search results, Prompt caching (la caché KV y los hashes viven en memoria durante el TTL), 1M de contexto y Token counting. Structured outputs lo admite con salvedades (el esquema se guarda hasta 24 h). | Documentado | [Feature eligibility](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention#feature-eligibility) |
| **No** admiten ZDR: Files API (se guarda hasta borrarlo), Batch (29 días), Message threads (hasta 1 h en memoria), conector MCP, ejecución de código (30 días), Agent Skills, Managed Agents y la Console. | Documentado | ídem |
| «Covered Models» (Fable 5.x, Mythos 5.x) exigen 30 días de retención y no admiten Legacy ZDR. Se puede activar retención de 30 días en un solo workspace, sin cambiar el resto. | Documentado | [Model-specific requirements](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention#model-specific-data-retention-requirements) |
| Hay un tercer arreglo, Enterprise Frontier Safeguards (EFS ZDR), en beta. | Documentado | ídem |

### Aislamiento entre Projects

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| «Different organizations never share caches, even if they use identical prompts.» | Documentado | [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching#cache-storage-and-sharing) |
| «On the Claude API, Claude Platform on AWS, and Microsoft Foundry, caches are also isolated between workspaces… On Claude Models on Google Cloud (Google managed) and Amazon Bedrock, caches are isolated by organization only.» | Documentado | ídem |
| Cada petición corre en un solo workspace y solo accede a sus recursos: Files, Message Batches y Skills. La caché también se aísla por workspace. | Documentado | [Workspaces · API keys and resource scoping](https://platform.claude.com/docs/en/manage-claude/workspaces) |
| Las claves de API se acotan a un workspace o a la organización. Una clave de workspace solo accede a ese workspace. Hay hasta 1.000 workspaces por organización por defecto, y se crean con la Admin API. | Documentado | ídem |
| Aislamiento entre claves de API de un mismo workspace. | No documentado (la frontera documentada es el workspace) | — |
| TTL de la caché: 5 min por defecto, o 1 h. Escribir cuesta ×1,25 o ×2 la entrada. Leer cuesta ×0,1, o ×0,05 en Opus 5.5 y Sonnet 5.5. | Documentado | [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), [Pricing](https://platform.claude.com/docs/en/about-claude/pricing#prompt-caching) |

### Contexto, citas, costo y límites

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Opus 5.5, Sonnet 5.5 y Haiku 5.5 tienen 1M de contexto por defecto. Salida hasta 128k. | Documentado | [Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) |
| Citations funciona sobre documentos de texto plano, PDF o contenido propio, con ubicaciones `char_location`, `page_location` y `content_block_location`. `cited_text` no cuenta como salida. Es compatible con caché y batch, e **incompatible con structured outputs**. | Documentado | [Citations](https://platform.claude.com/docs/en/build-with-claude/citations) |
| Los bloques `search_result` (con `source`, `title` y `content`) permiten citar contenido propio en RAG, desde un resultado de herramienta o directamente en el mensaje. | Documentado | [Search results](https://platform.claude.com/docs/en/build-with-claude/search-results) |
| Precios por MTok (entrada / escritura de caché 5 min / lectura de caché / salida): Opus 5.5 4 / 5 / 0,20 / 20. Sonnet 5.5 2 / 2,50 / 0,10 / 10. Haiku 5.5 0,10 / 0,125 / 0,01 / 0,50 hasta 100k de prompt, y 0,50 / … / 2,50 por encima. Batch: −50 %. Inferencia solo en EE. UU.: ×1,1. | Documentado | [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Los límites se aplican por organización, con límites inferiores opcionales por workspace. Start: 4.000 RPM, 2M ITPM y 400k OTPM en Sonnet y Opus 5.5. Scale: 13.000 RPM, 10M ITPM y 2M OTPM. | Documentado | [Rate limits](https://platform.claude.com/docs/en/api/rate-limits) |
| Tope de gasto mensual por tier: Start 500 USD, Build 1.000 USD, Scale 200.000 USD. Al llegar al tope, la API devuelve 429 hasta el mes siguiente. | Documentado | ídem |
| Las lecturas de caché **no cuentan** para ITPM. | Documentado | ídem |
| Bedrock: prompts y respuestas no llegan a Anthropic. El modo de retención `none` se configura por cuenta o **por proyecto** de Bedrock. | Documentado | [Bedrock data protection](https://docs.aws.amazon.com/bedrock/latest/userguide/data-protection.html), [Bedrock data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html) |
| Bedrock no documenta en sus páginas el aislamiento de la caché entre cuentas o proyectos. Anthropic dice que ahí la caché solo se aísla «by organization». | Documentado (Anthropic) / No documentado (AWS) | [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching#cache-storage-and-sharing), [Bedrock prompt caching](https://docs.aws.amazon.com/bedrock/latest/userguide/prompt-caching.html) |

**Conclusión.** Con un workspace por Project y llamadas sin estado a la Messages API, B no comparte con A ni la caché ni ningún recurso del proveedor. Para que valga el ZDR, ESF debe evitar Files, Batch, hilos, el conector MCP y la ejecución de código. Bedrock y Vertex dan control de retención, pero su caché solo se aísla por organización. Para aislar Projects ahí haría falta una cuenta de AWS o una organización por Project.

## 2. OpenAI API (y Azure)

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Lo que se envía a la API no se usa para entrenar, salvo que se acepte expresamente. | Documentado | [Your data](https://developers.openai.com/api/docs/guides/your-data) |
| Los registros de abuso se guardan hasta 30 días. ZDR y Modified Abuse Monitoring requieren aprobación de OpenAI. ZDR además fuerza `store=false` en Responses y Chat Completions. | Documentado | ídem |
| Una vez aprobado, ZDR o MAM se configura **por organización o por proyecto** en Settings → Data Retention. | Documentado | ídem |
| No admiten ZDR: `/v1/conversations`, `/v1/files`, `/v1/vector_stores`, `/v1/assistants`, `/v1/threads`, `/v1/batches`, entre otros. Responses guarda 30 días si `store=true`. | Documentado | ídem |
| «Caches are not shared across organizations.» El enrutamiento ocurre «within an organization and processing region». Todas las funciones de caché admiten ZDR. Con ZDR, la caché por defecto queda solo en memoria. La retención extendida guarda tensores KV hasta 24 h. | Documentado | [Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching), [Your data](https://developers.openai.com/api/docs/guides/your-data) |
| Que la caché no se comparta **entre proyectos** de una misma organización. | **No documentado** | — |
| Files, assistants, almacenamiento y threads se acotan a su proyecto. Cada proyecto tiene sus claves, cuentas de servicio, límites por modelo y gasto mensual. Hay hasta 2.000 proyectos por organización. Página actualizada «hace 3 días». | Documentado | [Managing projects](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform) |
| Los límites se definen «at the organization level and at the project level». Tiers Build, Launch y Grow, según compras acumuladas. En Build, 1M TPM para Astra, Sol y Terra. | Documentado | [Rate limits](https://developers.openai.com/api/docs/guides/rate-limits) |
| Si los tokens cacheados cuentan para TPM. | No documentado | ídem |
| `file_search` usa `vector_store_ids` y devuelve anotaciones `file_citation` con `file_id`, `filename` e `index`. Cuesta 2,50 USD por 1k llamadas, más 0,10 USD/GB/día de almacenamiento. | Documentado | [File search](https://developers.openai.com/api/docs/guides/tools-file-search), [Pricing](https://developers.openai.com/api/docs/pricing) |
| Citas nativas sobre texto que pasa el propio cliente, sin vector store. | No documentado | — |
| gpt-6.3-astra, gpt-6.2-sol, gpt-6.1-terra y gpt-6-luna: 1,05M de contexto y 128k de salida. | Documentado | [Models](https://developers.openai.com/api/docs/models) |
| Precios por MTok (entrada / caché / salida): gpt-6.2-sol 2 / 0,10 / 10. gpt-6.3-astra 8 / 0,40 / 40. Batch −50 %. Por encima de 272k de entrada sube el precio. | Documentado | [Pricing](https://developers.openai.com/api/docs/pricing) |
| Azure (Foundry): los prompts no están disponibles para OpenAI ni sirven para entrenar. La caché en memoria «doesn't share prompt caches between Azure subscriptions». El MAM no estará disponible para GPT-6.2 y modelos posteriores desde el 15 de enero de 2027. Páginas actualizadas el 15 de diciembre y el 6 de noviembre de 2026. | Documentado | [Data privacy](https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/openai/data-privacy), [Prompt caching](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/prompt-caching), [Abuse monitoring](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/abuse-monitoring) |

**Conclusión.** El control de retención por proyecto es lo mejor de OpenAI. Pero la frontera documentada de la caché es la organización (en Azure, la suscripción). Aislar por Project con garantía documentada exigiría una organización o una suscripción por Project, o una confirmación escrita de OpenAI. Las citas nativas pasan por vector stores, que no admiten ZDR.

## 3. Google Gemini (Developer API y Vertex AI)

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| Servicios gratuitos: Google usa el contenido «to provide, improve, and develop» sus productos, y puede haber revisión humana. Servicios de pago: no lo usa para mejorar productos. La Gemini API solo es de pago si se accede a través de un Cloud Project con facturación. Vigentes desde el 23 de marzo de 2026. | Documentado | [Gemini API Terms](https://aistudio.google.com/docs/terms) |
| La Developer API guarda prompts, contexto y salidas 55 días para vigilar abusos. El contenido marcado puede revisarlo personal de Google. | Documentado | [Usage policies](https://aistudio.google.com/docs/usage-policies.md.txt) |
| La Developer API no garantiza ZDR. Para eso remite a Vertex AI (ahora «Gemini Enterprise Agent Platform»). | Documentado | [ZDR](https://aistudio.google.com/docs/zdr.md.txt) |
| La caché implícita está activa por defecto, aislada «to your project (never served to another project)». Vive hasta 24 h en RAM. En Gemini 4 puede pasar hasta 12 h a SSD, salvo en proyectos con excepción ZDR. Desde el 12 de enero de 2027, escribir en caché en Gemini 4 costará ×1,25. | Documentado | [Caching](https://aistudio.google.com/docs/caching) |
| Vertex: «Google Cloud uses your project number to isolate cached data, and cached content is never shared across projects.» La caché se puede desactivar por proyecto. | Documentado | [Vertex context cache](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/context-cache/context-cache-overview), [Vertex ZDR](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/vertex-ai-zero-data-retention) |
| Vertex: para ZDR hay que desactivar la caché (o al menos la duradera), usar `store=false` en Interactions y no usar Grounding con Google Search (registros de 3 días). Google registra prompts para detectar abusos, sin plazo publicado para sus modelos. | Documentado | [Vertex ZDR](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/vertex-ai-zero-data-retention) |
| File Search: RAG gestionado con anotaciones `file_citation` (archivo, página, metadatos). Los stores guardan los embeddings hasta que se borran. Almacenamiento gratis y pago por indexar. | Documentado | [File Search](https://aistudio.google.com/docs/file-search) |
| Citas nativas sobre texto que pasa el propio cliente, sin store. | No documentado | — |
| Los límites se aplican «per project, not per API key». Tiers 1 a 3 según gasto. | Documentado | [Rate limits](https://aistudio.google.com/docs/rate-limits) |
| Gemini 4 Neon: 3 / 0,15 / 15 USD por MTok. Carbon: 4 / 0,20 / 20. Hydrogen: 1,5 / 0,075 / 7,5. Batch −50 %. Neon y Hydrogen tienen 1M de contexto. | Documentado | [Pricing](https://aistudio.google.com/docs/pricing) |

**Conclusión.** El aislamiento por proyecto está bien documentado. Pero obliga a crear un proyecto de Google Cloud por cada Project de ESF, con su facturación y sus cuotas. Hay que evitar a toda costa el nivel gratuito, que usa los datos para mejorar productos. Para ZDR hace falta Vertex y desactivar funciones. Las citas nativas exigen guardar las Fuentes en Google.

## 4. xAI API

Las páginas de docs.grok.com nombran a la empresa «SpaceXSI».

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| No entrena con las entradas ni las salidas de la API sin permiso explícito. Por defecto guarda peticiones y respuestas 30 días, cifradas, para auditar abusos. | Documentado | [Security FAQ](https://docs.grok.com/developers/faq/security.md) |
| ZDR es self-serve para administradores y vale para **todo el team**: «There is no ability to enable ZDR for specific API keys.» Bajo ZDR se bloquean los Files, las Collections, el Batch y el estado de Responses. | Documentado | ídem |
| Los teams son la unidad de facturación y uso. Una cuenta puede tener varios teams. | Documentado | [Team management](https://docs.grok.com/developers/faq/team-management.md) |
| Aislamiento de la caché entre teams, claves o usuarios. TTL de la caché. | **No documentado** | [Prompt caching · how it works](https://docs.grok.com/developers/advanced-api-usage/prompt-caching/how-it-works.md), [Best practices](https://docs.grok.com/developers/advanced-api-usage/prompt-caching/best-practices.md) |
| `collections_search` (alias `file_search`) cita `collections://collection_id/files/file_id`, solo por archivo. Cuesta 2,50 USD por 1k llamadas. | Documentado | [Collections search](https://docs.grok.com/developers/tools/collections-search.md), [Pricing](https://docs.grok.com/developers/pricing.md) |
| grok-4.7: 500k de contexto, 2 / 0,50 / 6 USD por MTok. Desde 200k de prompt se duplica el precio. Batch −20 %. | Documentado | [Pricing](https://docs.grok.com/developers/pricing.md) |
| Los límites se aplican por team y modelo. Tiers 0 a 4 según gasto acumulado. Los tokens cacheados **sí cuentan** para TPM. | Documentado | [Rate limits](https://docs.grok.com/developers/rate-limits.md) |

**Conclusión.** Usar el mismo proveedor que Grok Bot no aporta nada demostrable: la cuenta de Grok Bot es otro producto, y no consta que comparta nada con un team de la API. Además falta lo esencial, el aislamiento de la caché. Las citas sobre documentos propios son solo por archivo y exigen colecciones, que no admiten ZDR.

## Cuenta del Harness: ¿compartir o separar?

### ¿Puede el servicio usar la suscripción de Claude Code o de Codex?

| Afirmación | Estado | Fuente |
| --- | --- | --- |
| El OAuth de Free, Pro, Max, Ultra, Team y Enterprise «is designed to support ordinary use of Claude Code and other native Anthropic applications». | Documentado | [Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance) |
| «Developers building products or services that interact with Claude's capabilities, including those using the Agent SDK, should use API key authentication.» Anthropic no permite «route requests through Free, Pro, Max, or Ultra plan credentials». | Documentado | ídem |
| «Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK.» | Documentado | [Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview) |
| Las Consumer Terms (vigentes desde el 8 de octubre de 2025) prohíben el acceso automatizado «except when you are accessing our Services via an Anthropic API Key». También prohíben compartir credenciales. | Documentado | [Consumer Terms](https://www.anthropic.com/legal/consumer-terms) |
| Max (100 USD/mes), Ultra (200 USD) y Team (hasta 500 USD) incluyen créditos de API que van a **una** organización de Console vinculada. Cubren la Claude API y el Agent SDK, no Claude Code. No suben de tier ni cambian los límites. | Documentado | [API credits for subscribers](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers) |
| Codex: «Use API key authentication for programmatic Codex CLI workflows.» «For general OpenAI API calls, continue to use Platform API keys.» | Documentado | [Codex · Authentication](https://learn.chatgpt.com/docs/auth) |
| Las condiciones de ChatGPT (vigentes desde el 1 de enero de 2026) prohíben «Automatically or programmatically extract data or Output» y compartir credenciales. La API se rige por los términos de empresa. | Documentado | [Terms of Use](https://openai.com/policies/row-terms-of-use/) |
| «Sign in with ChatGPT» deja que **cada usuario** use su propio plan dentro de una app de terceros. Hoy solo se ofrece «to a select group of commercial partners». | Documentado | [SIWC](https://developers.openai.com/siwc), [Request a client ID](https://developers.openai.com/siwc/request-client-id) |
| Si OpenAI permite que un back end de empresa use un plan de ChatGPT para su propio trabajo automatizado. | No documentado, pero choca con las condiciones de ChatGPT | — |

**Conclusión: el servicio necesita una clave de API propia bajo las condiciones comerciales.** No puede usar el OAuth de una suscripción de Claude Code ni de Codex. La única forma legítima de aprovechar una suscripción de Anthropic son los créditos mensuales de API de Max, Ultra o Team. Esos créditos se vinculan a una organización de Console, que es justamente la del Motor de conocimiento.

### Si el Harness también usa claves de API: ¿misma organización o aparte?

| Factor | Misma organización (otro workspace) | Organización propia |
| --- | --- | --- |
| Límites y tope de gasto | Los de la organización son comunes a todos. Se pueden poner límites por workspace, y Claude Code tiene su propio workspace con límites aparte ([Workspaces](https://platform.claude.com/docs/en/manage-claude/workspaces), [Rate limits](https://platform.claude.com/docs/en/api/rate-limits)). Si se llega al tope de gasto, se paran los Runs **y** las Consultas | Independientes. Si se agota la Cuenta del Harness, las Consultas siguen. |
| ZDR | Se activa por organización y también cubre a Claude Code con claves de API ([API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)) | Se pide por separado para cada organización |
| Aislamiento | Por workspace, igual en los dos casos | ídem |
| Administración | Una sola factura y un solo tier | Dos tiers. El nuevo empieza en Start o en Evaluation |

**Recomendación: una organización propia del Motor de conocimiento.** La Cuenta del Harness es compartida por todos los Projects de un Entorno, y cuando se agota los Runs esperan. Si se compartiera la organización, una ráfaga de Runs podría dejar sin servicio las Consultas en línea, de las que dependen esos mismos Runs. Además, ZDR y HIPAA se aplican a toda la organización. Si se decide compartir, como mínimo hay que dar al Motor un workspace por Project con límites propios.

## Implicaciones para ESF

1. **Proveedor:** la Claude API de Anthropic, llamada directamente (`api.anthropic.com`), bajo las Commercial Terms. No usar Bedrock ni Vertex gestionado por Google como vía principal: ahí la caché solo se aísla por organización.
2. **Cuenta:** una organización de Console propia del Motor de conocimiento, separada de la Cuenta del Harness. Si alguien tiene Max, Ultra o Team, puede vincular sus créditos de API a esa organización.
3. **Retención:** pedir Legacy ZDR para la organización. Antes, confirmar por escrito cuál es la retención por defecto, porque la documentación y el centro de privacidad se contradicen. No usar Covered Models (Fable 5.x, Mythos 5.x), que exigen 30 días. Usar Opus 5.5 para compilar y Sonnet 5.5 o Haiku 5.5 para las Consultas.
4. **Aislamiento:** un workspace por Project, con su clave acotada a él, que guarda ESF. Además, uno para la Organization, donde se compila su Wiki y se redactan las Promociones. Si el Contexto del Cliente se compila, otro por Cliente. Una Consulta desde A se hace con la clave de A. Solo puede llevar contenido de A, de su Cliente y de la Organization, que es justo lo que A puede ver. Así, en la caché de A nunca hay nada de B. Los workspaces se crean con la Admin API al dar de alta un Project. Hay hasta 1.000 por defecto.
5. **Nada de estado en el proveedor:** solo la Messages API sin estado. Las Fuentes y las páginas de la Wiki viven en Postgres. Se envían en cada llamada como bloques `document` o `search_result` con `citations` activado. La caché de prompts (5 min o 1 h) se permite, porque admite ZDR y se aísla por workspace. No usar Files API, Message Batches, `thread`, el conector MCP del proveedor, ejecución de código, Skills ni Managed Agents. El Batch abarata la compilación un 50 %, pero sale del ZDR (29 días). Solo debería usarse si se acepta esa retención por escrito.
6. **Citas:** citas nativas por Fuente (`search_result` con `source` = identificador y versión de la Fuente). ESF traduce cada cita a página, Fuente, fecha y Vigencia, y marca «sin fuentes» la respuesta sin citas. Las citas no se pueden combinar con structured outputs. La respuesta de la Consulta debe ser texto con citas, no JSON estricto.
7. **Límites y costo:** con tier Start, el tope de gasto es de 500 USD al mes. Hay que pedir pronto el paso a Build o Scale. Las lecturas de caché no cuentan para ITPM. Cálculo propio de ejemplo: una Consulta sobre 100k tokens ya cacheados, con 2k de salida en Sonnet 5.5, cuesta unos 0,01 USD de lectura de caché más 0,02 USD de salida. Escribir esos 100k en la caché cuesta unos 0,25 USD.
8. **Alternativa si Anthropic no da ZDR:** la OpenAI API con un proyecto por Project y ZDR por proyecto. Pero solo si OpenAI confirma por escrito que la caché no se comparte entre proyectos. Si no, haría falta una organización por Project.

## No documentado / a verificar

- **Retención por defecto de la Claude API.** La documentación dice que no se conserva salvo en Covered Models. El centro de privacidad (1 de julio de 2026) dice que se borra en 30 días. A verificar con Anthropic y en el contrato.
- **Plazos y condiciones para conceder ZDR** a una organización nueva y pequeña. Solo se sabe que se pide a ventas. A verificar.
- **Aislamiento de la caché entre claves de un mismo workspace** (Anthropic). No documentado. La frontera es el workspace, que es lo que se propone.
- **Aislamiento de la caché entre proyectos de una organización de OpenAI.** No documentado.
- **Aislamiento de la caché de xAI** entre teams o claves, y su TTL. No documentado.
- **Bedrock:** sus páginas no documentan el aislamiento de la caché entre cuentas o proyectos. Solo lo dice Anthropic («by organization only»).
- **Vertex para Claude gestionado por Google:** qué equivale a «organization» para la caché. No documentado.
- **Plazo de los registros de abuso de Vertex** para modelos de Google. No publicado.
- **Si los tokens cacheados cuentan para TPM en OpenAI.** No documentado.
- **Citas nativas sobre texto en línea** en OpenAI, Gemini y xAI, sin un store del proveedor. No documentado.
- **Si un back end de empresa puede usar un plan de ChatGPT** con SIWC o con Codex app-server. No documentado. Las condiciones de ChatGPT lo desaconsejan.
- **Prueba mínima en cuenta real:** crear dos workspaces y enviar el mismo prefijo de más de 1.024 tokens con la clave de cada uno. La segunda llamada debe devolver `cache_read_input_tokens = 0`. Comprobar también la cabecera `anthropic-workspace-id`.
