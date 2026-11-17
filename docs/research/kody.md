# Kody: qué es y cómo revisaría PRs

Ticket: #4 (parte del mapa #1). Investigado el 2026-11-16 contra fuentes primarias: sitio oficial, docs, repo de GitHub, archivos de licencia y página de precios. Lo que no se pudo confirmar en una fuente primaria está marcado **no verificado**.

## Resumen

- **kody.codes no es un revisor de código.** Es "Kody", una nube compartida para los agentes de un equipo (memoria, credenciales, paquetes, automatizaciones vía MCP), hecha por Kent C. Dodds. No revisa PRs. [1][2][3]
- El revisor de PRs que se llama "Kody" es el agente de **Kodus** (kodus.io, `kodustech/kodus-ai`). No tiene relación con kody.codes: son otra empresa, otro repo y otra licencia. [6][7]
- Si la pregunta del ticket es "Kody como review automatizada", el producto que la responde es **Kody de Kodus**. Este documento describe los dos: §1 para kody.codes (lo que se pidió verificar) y §2 para Kodus (lo que sirve para la task review).

---

## 1. kody.codes: "the cloud for your team's agents"

### Producto y empresa

- El sitio lo define como "One place for the credentials, tools, and workflows for every agent your team members use" y aclara: "Kody does not reason, chat, or decide. Your agent does the thinking." [1]
- Tiene cinco primitivas: Memory, Packages, Triggers (webhooks, cron, email), Credentials y Apps. Se conecta a cualquier harness que hable MCP (Claude Code, Cursor, ChatGPT, Codex, Gemini). [1]
- El repo es `kody-hq/kody`: organización "Kody" en EE. UU., creado el 2026-03-18, unas 970 estrellas. Corre sobre Cloudflare Workers + MCP. [2][3]
- Empresa o persona detrás: el `LICENSE` dice "Copyright 2026 Kent C. Dodds" y `kentcdodds` es el principal contribuidor. El sitio no nombra una empresa. [4][2]
- Intención del proyecto: "an experiment in building Your agents' cloud for individuals and teams", "not a general-purpose agent harness". [5]

### Las preguntas del ticket aplicadas a kody.codes

| Pregunta | Respuesta | Fuente |
|---|---|---|
| ¿Revisa PRs? | No. La home, el FAQ y `docs/use/` no mencionan revisión de código ni comentarios en PRs. GitHub aparece solo como fuente de webhooks entrantes (`push`, `pull_request`) que disparan un paquete propio. | [1][8][9] |
| ¿Open source o self-hostable? | Es *source-available*, no open source. Usa la licencia "Kody License" (`LicenseRef-Kody-FSL-1.1-ALv2-Personal`), un FSL 1.1 modificado. Solo permite gratis el uso personal, familiar, sin fines de lucro y en el aula, incluido el self-hosting. Cualquier otro uso requiere escribir a support@kody.codes. Cada versión pasa a Apache 2.0 a los dos años. | [3][4][8] |
| Modelos / BYOK | No corre modelo propio: "Kody does not run its own chat-model agent loop and does not bill for chat tokens". Solo usa embeddings de Cloudflare Workers AI para búsqueda. BYOK no aplica. | [8][10] |
| Precio | Free $0 (5 jobs, intervalo mínimo de 15 min, 1 workflow concurrente). Pro $12/mes o $120/año. Teams y Enterprise por email. | [11] |
| Privacidad | No entrena modelos con tus datos. Los secretos nunca llegan al modelo (no existe `secret_get`). Retención fija para registros operativos: 90 días para runs de workflow terminados, 180 días para auditoría, etc. | [9][10] |
| Auto-merge | No aplica: no publica reviews ni checks. | — |

**Uso comercial:** la fábrica de Carlos hace software para clientes (POS, LOS, ERP, CRM), así que no cabe en "personal use", que la licencia define como "not on behalf of an organization and not for commercial advantage". Self-hostear kody.codes para la fábrica requeriría licencia. El plan hosted Pro no tiene esa restricción de licencia. [4][11]

**Relación con la fábrica:** kody.codes no ocupa el slot de review. Por sus primitivas (triggers por webhook o cron, bóveda de credenciales, memoria compartida entre harnesses) se parece más a una pieza de orchestrator o de manejo de secretos. Evaluarlo para eso queda fuera de este ticket.

---

## 2. Kody de Kodus (kodus.io): el revisor de PRs

### Producto y empresa

- Kodus se presenta como "The open source alternative to CodeRabbit". Kody es su agente que revisa PRs. [6]
- La empresa es **Kodus LLC** (titular de la licencia Enterprise). [12] El repo es `kodustech/kodus-ai`: creado el 2025-03-28, unas 1 600 estrellas, con actividad diaria. [7]
- Git hosts soportados: GitHub, GitLab, Bitbucket, Azure DevOps y Forgejo/Gitea. GitHub Enterprise Server está en beta. [6]

### Open source y self-hosting

- Usa licencia dual. El código es **AGPL-3.0**, salvo los archivos `.ee.` o bajo `ee/`, que tienen la "Kodus Enterprise Code License". [13]
- La licencia EE permite a los usuarios Community self-hosted correr el código EE sin modificar "solely as needed to run Kodus Community features, including code review and bring-your-own-key (BYOK) model providers... including production use, within the Community limits". [12]
- Revisar código hecho para un cliente cuenta como uso interno: "Reviewing code that you or your organization develops or maintains, including code developed for a client, counts as internal use." Lo que no se permite es ofrecer Kodus como servicio a terceros. [12] Esto encaja con la fábrica.
- Se despliega con Docker Compose o Helm. [6] Una instancia self-hosted manda un heartbeat anónimo diario a `telemetry.kodus.io`, que se apaga con `KODUS_TELEMETRY_DISABLED=true`. [14]

### Integración con GitHub

- **Comentarios:** comenta en línea sobre el diff y publica un resumen del PR (`generatePRSummary`). También deja comentarios de inicio y fin de review en cada push, configurables o desactivables. [15][16]
- **Trigger de la review:** se dispara al abrir el PR o con el comando `@kody start-review`. Para pushes posteriores hay tres cadencias: `automatic`, `auto_pause` (pausa tras 3 pushes en 15 min) o `manual`. Por defecto también revisa PRs en draft (`runOnDraft: true`). [16]
- **Check run:** publica un check llamado **`Kody Code Review`** en el commit HEAD del PR. [17] Su conclusión refleja si la *ejecución* de la review terminó, no si encontró problemas:
  - `SUCCESS`: "Review finished successfully. Suggestions (if any) were posted as PR/file comments."
  - `FAILURE`: la review falló por error.
  - `NEUTRAL`: la review terminó parcial.
  - `SKIPPED`: la review se saltó. [17][18]
  - Conclusión: hacer requerido este check no bloquea PRs con hallazgos críticos.
- **Requisito de GitHub App:** el check solo existe si Kodus se conecta como GitHub App. Con un PAT no hay Checks API: "False under PAT auth, which has no Checks API." [19]
- **Merge queue:** si el repo usa merge queue de GitHub, Kody copia el resultado de su check al commit de la cola sin volver a revisar. Si no hay resultado que copiar, marca failure para que la cola saque el PR. [20]
- **Request changes:** es opcional (`isRequestChangesActive`, apagado por defecto). Si se activa, Kody pone la review en "Request Changes" cuando encuentra problemas críticos. [16]
- **Auto-approve:** es opcional (`pullRequestApprovalActive`, apagado por defecto). Kody aprueba un PR tras una review limpia, o cuando se resuelven todos sus comentarios, y solo si se cumple una *approval policy* con nombre. "It never merges." [16][21]
- **Autofix:** existen las *committable suggestions*, sugerencias que se aplican como commit desde la UI de GitHub. Están en Alpha y solo funcionan en GitHub. [16] **No verificado:** que Kody empuje fixes por su cuenta a la rama del PR. No lo encontré en las docs revisadas.

### Reglas propias. ¿Lee `CODING_STANDARDS.md`?

Hay dos mecanismos distintos:

1. **Kody Rules desde el repo (se aplican como reglas de review):** Kodus importa y sincroniza los archivos markdown con frontmatter que siguen su plantilla (`title`, `scope`, `path`, `severity_min`...). Los busca en estas rutas:
   - `.kody/rules/**/*.md`
   - `rules/**/*.md`
   - `.rules/**`
   - `docs/coding-standards/**`

   Cada archivo produce una regla y se importa literal, sin conversión por LLM. Un archivo que no sigue la plantilla se ignora. La sincronización ocurre cuando un PR se mergea a la rama default. [22] En Community el límite es **10 Kody Rules**. [23]
2. **Instrucciones para coding agents (se usan como contexto para comparar el diff):** con `repoInstructionsEnabled: true` (apagado por defecto), Kody lee los archivos de instrucciones que cubren los archivos cambiados:
   - `CLAUDE.md`
   - `AGENTS.md`, `.agents/rules/**`
   - `.cursorrules`, `.cursor/rules/**/*.mdc`
   - `.github/copilot-instructions.md`
   - `.windsurfrules`

   Los lee de la rama destino, con un tope de 8 archivos y 64 KB, y reporta como hallazgo "Repo Instruction" cada violación en líneas añadidas por el PR. **Sigue punteros:** una línea que solo contiene una ruta, o un import de Claude Code (`@docs/guide.md`), hace que lea el archivo apuntado. [24]

Respuesta directa: Kody **no lee `CODING_STANDARDS.md` por nombre**. Hay tres formas de que lo use:

- **(a)** Que `AGENTS.md` o `CLAUDE.md` lo apunte con una línea `@CODING_STANDARDS.md` y se active `repoInstructionsEnabled`. [24]
- **(b)** Partirlo en archivos con la plantilla de Kody Rules bajo `.kody/rules/` o `docs/coding-standards/`. [22]
- **(c)** Mencionarlo en el PR con `@file:CODING_STANDARDS.md`. El mensaje por defecto de Kody sugiere `@file:DOD.md` / `@file:CONTRIBUTING.md` para "Definition of Done / Standards". [15]

La opción (a) encaja con el plan de distribuir `AGENTS.md` y `CODING_STANDARDS.md` con Fleet. **No verificado:** si el puntero también funciona cuando `AGENTS.md` lo menciona dentro de una línea con más texto. La doc solo describe "a line with only a path".

### Modelos y BYOK

- BYOK es el modo por defecto en todos los planes. [14] Providers soportados:
  - Con key directa: OpenAI, Anthropic, Google, OpenRouter, Novita, Moonshot, Z.ai.
  - Custom: endpoints OpenAI-compatible y Anthropic-compatible, Vertex AI, Bedrock y Azure OpenAI. [25]
- Se puede fijar un modelo por defecto, un fallback y overrides por agente, por repositorio o por directorio (`byokModel`). [25][16]
- "A BYOK review never silently falls back to a Kodus-managed model": si el modelo falla y no hay fallback configurado, la review falla. [14]
- Los modelos recomendados por Kodus son Claude Sonnet/Opus, GPT o planes de suscripción plana (Kimi Code, GLM Coding Plan). [25] **No verificado:** que se pueda usar una *suscripción* de Claude o de ChatGPT, en vez de una API key, como backend. La doc solo habla de API keys y endpoints. Esto importa por la restricción de que la suscripción de Claude solo funciona dentro de Claude Code (ver "Roles de provider" en el mapa).

### Precio

| Plan | Precio | Despliegue | Notas |
|---|---|---|---|
| Community | Gratis | Self-hosted o cloud | BYOK, PRs ilimitados, hasta 10 Kody Rules y 3 plugins/MCPs |
| Teams | $10/dev/mes ($8 anual) + tokens | Solo cloud | Kody Rules ilimitadas, Custom Agents, Cockpit |
| Enterprise | A medida | Self-hosted o cloud | SSO, RBAC, audit logs, SOC 2 |

Fuentes: [23][26]. Solo cuentan como asiento los devs que abren PRs. [23]

Hay una discrepancia sobre el trial de Teams: la página de precios dice "up to 35 PR reviews" [26] y la doc de precios dice "Your first 5 PR reviews on us". [23] No importa si se usa BYOK desde el inicio.

### Privacidad del código

- El código se manda al provider del modelo solo para hacer la review, y solo lo necesario (diff más contexto). Kodus no retiene nada para entrenar. [14]
- Kodus **sí guarda los resultados** (sugerencias y metadata) para mostrar historial y métricas. [14] **No verificado:** el periodo de retención de esos resultados en la versión cloud.
- Con BYOK, la retención del lado del modelo la fija el contrato con el provider, no Kodus. [14] La web afirma: "Your source code is never stored and never used to train models". [6]
- En self-hosted, el código no sale de la red salvo hacia el provider del modelo elegido. [14]

### Cómo convive con auto-merge (GitHub)

GitHub hace el auto-merge de un PR "after all required reviews and status checks pass". [27] Kody nunca mergea. [21] Por eso el auto-merge lo hace GitHub, y Kody solo puede influir con una aprobación o con un "Request Changes".

Patrón propuesto para el pilot repo:

1. Branch protection o ruleset en la rama default que exija:
   - los checks del check contract;
   - el check `Kody Code Review`, para asegurar que la review *corrió*;
   - **1 aprobación**.
2. Activar el auto-approve de Kody con una approval policy por merge danger. Por ejemplo:
   - `excludedFiles` para migraciones y otras rutas *one-way door*;
   - `maxChangedLines` para limitar el blast radius;
   - **Files requiring human approval** para rutas sensibles;
   - risk assessment encendido, que bloquea todas las policies si detecta riesgo. [21]
3. Activar `isRequestChangesActive` para que un hallazgo crítico deje la review en "Request Changes". [16]
4. El agente que implementa, o el orchestrator, activa auto-merge en el PR (`gh pr merge --auto`). GitHub mergea cuando llega la aprobación de Kody y pasan los checks. Si Kody no aprueba, el PR espera review humana.

Puntos de cuidado:

- **No verificado:** si la aprobación de la GitHub App de Kodus cuenta para "required approving reviews" en branch protection y rulesets. No lo confirmé en una fuente primaria de GitHub. Hay que probarlo en el pilot repo antes de diseñar en torno a esto.
- Cambiar o desactivar una policy no retira una aprobación ya dada. [21] Si llegan commits nuevos, la aprobación anterior solo deja de valer si branch protection tiene "Dismiss stale approvals". Kody exige que la aprobación corresponda al snapshot revisado ("The PR head and base must still match the reviewed snapshot"). [21]
- El check `Kody Code Review` da `SUCCESS` aunque haya hallazgos. [18] Por eso no sirve solo como gate: el gate real es la aprobación.

---

## Fuentes

1. kody.codes, página principal: https://kody.codes
2. Metadata del repo y de la org `kody-hq` (GitHub API): https://github.com/kody-hq/kody
3. README de kody: https://github.com/kody-hq/kody/blob/main/README.md
4. LICENSE de kody: https://github.com/kody-hq/kody/blob/main/LICENSE
5. Project intent: https://github.com/kody-hq/kody/blob/main/docs/contributing/project-intent.md
6. kodus.io, página principal: https://kodus.io
7. Metadata del repo y de la org `kodustech` (GitHub API): https://github.com/kodustech/kodus-ai
8. FAQ de kody.codes: https://kody.codes/faq
9. Webhooks entrantes de kody: https://github.com/kody-hq/kody/blob/main/docs/use/webhooks.md
10. Privacidad de kody: https://github.com/kody-hq/kody/blob/main/docs/use/privacy.md
11. Precios de kody.codes: https://kody.codes/pricing
12. Kodus Enterprise Code License: https://github.com/kodustech/kodus-ai/blob/main/license_ee.md
13. License de Kodus (dual): https://github.com/kodustech/kodus-ai/blob/main/license.md
14. AI Model Security (Kodus): https://github.com/kodustech/kodus-ai/blob/main/docs/en/how_to_use/security/data_usage.mdx
15. Configuración por defecto de Kodus: https://github.com/kodustech/kodus-ai/blob/main/default-kodus-config.yml
16. Code review, General (Kodus): https://github.com/kodustech/kodus-ai/blob/main/docs/en/how_to_use/code_review/configs/general.mdx
17. Servicio del check run: https://github.com/kodustech/kodus-ai/blob/main/libs/core/infrastructure/pipeline/services/pipeline-checks.service.ts
18. Observer que fija la conclusión del check: https://github.com/kodustech/kodus-ai/blob/main/libs/code-review/infrastructure/observers/code-review-pipeline.observer.ts
19. GitHub Checks adapter: https://github.com/kodustech/kodus-ai/blob/main/libs/platform/infrastructure/adapters/services/github/github-checks.service.ts
20. Check en merge queue: https://github.com/kodustech/kodus-ai/blob/main/libs/platform/application/use-cases/codeManagement/carry-review-check-to-merge-queue.use-case.ts
21. Auto-approve (Kodus): https://github.com/kodustech/kodus-ai/blob/main/docs/en/how_to_use/code_review/configs/auto_approve.mdx
22. Repository Rules (Kodus): https://github.com/kodustech/kodus-ai/blob/main/docs/en/how_to_use/code_review/configs/repository_rules.mdx
23. Pricing Deep Dive (Kodus): https://github.com/kodustech/kodus-ai/blob/main/docs/en/how_to_use/pricing.mdx
24. Coding-Agent Instructions (Kodus): https://github.com/kodustech/kodus-ai/blob/main/docs/en/how_to_use/code_review/configs/rules_file_detection.mdx
25. BYOK (Kodus): https://github.com/kodustech/kodus-ai/blob/main/docs/en/how_to_use/byok.mdx
26. Precios de kodus.io: https://kodus.io/pricing/
27. GitHub Docs, Automatically merging a pull request: https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/automatically-merging-a-pull-request
