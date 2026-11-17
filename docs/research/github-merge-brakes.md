# Frenos nativos de GitHub para la política de merge

> Ticket: [#5](https://github.com/CarlosCaravanTsz/software-factory/issues/5) · Mapa: [#1](https://github.com/CarlosCaravanTsz/software-factory/issues/1) · Fecha: 2026-11-16
> Fuentes: solo primarias (docs.github.com, el código fuente de esas docs en `github/docs`, github.com/pricing, el changelog de GitHub y la API de GitHub consultada con `gh` contra la cuenta real). Lo que no se pudo confirmar en una fuente primaria está marcado **no verificado**.

## Pregunta

¿Qué frenos nativos de GitHub sirven para la política de merge de la fábrica ("review humana solo si el PR es **one-way door** o tiene **blast radius** grande; si no, **auto-merge** tras checks + review automatizada"), y cuánto cuestan en repos privados con el plan actual de la cuenta?

## Respuesta corta

1. **Con el plan actual (GitHub Free personal), el pilot repo privado no tiene ningún freno del lado del servidor.** Rulesets, branch protection, auto-merge y CODEOWNERS están limitados a repos públicos en Free. Se comprobó contra la API: `sorora-los` responde `403 "Upgrade to GitHub Pro or make this repository public to enable this feature."` tanto a rulesets como a branch protection (ver [Estado verificado](#estado-verificado-de-la-cuenta)).
2. **GitHub Pro desbloquea lo esencial** para un repo personal privado: rulesets/branch protection, required status checks, required reviews, CODEOWNERS y auto-merge. **No desbloquea**: merge queue (solo orgs, y en privados solo Enterprise Cloud), push rulesets (Team), "required reviewers" por patrón de ruta (no disponible en repos de usuario), ni las bypass lists de branch protection (solo repos de organización).
3. **GitHub no tiene una "required review condicional" por label o por clasificación.** La condición hay que expresarla como un **required status check** (un "gate" de merge danger que la fábrica publica) o como **CODEOWNERS por ruta** con `require_code_owner_review` y 0 aprobaciones generales.
4. **El autor de un PR no puede aprobar su propio PR** ([docs](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)). Si los PRs de la fábrica salen con la identidad de Carlos, Carlos nunca puede dar la aprobación que los desbloquee. Conclusión de diseño: **los PRs de la fábrica deben abrirse con una identidad propia (una GitHub App)**, para que Carlos quede como revisor humano.
5. **Encadenar workflows exige token de GitHub App (o PAT), no `GITHUB_TOKEN`**: los eventos generados con `GITHUB_TOKEN` no disparan nuevos runs (salvo `workflow_dispatch`/`repository_dispatch`, y los PRs abiertos así quedan esperando aprobación).
6. **Costo de Actions:** Free incluye USD 12/mes de cómputo en privados (≈2,000 min Linux 2-core a USD 0.006/min); los runners self-hosted no consumen esa cuota. El uso histórico de la cuenta está muy por debajo (máx. 263 min Linux en un mes de 2026).
7. **Runners self-hosted en los hosts propios**: viables y gratis, pero solo en modo efímero/JIT y nunca para repos públicos; un runner comprometido expone secretos y el `GITHUB_TOKEN`.

## Estado verificado de la cuenta

Consultado con `gh` el 2026-11-16:

| Dato | Resultado |
|---|---|
| `gh api user --jq .plan` | `{"name":"free","private_repos":10000,...}` → **GitHub Free personal** |
| Orgs donde Carlos es admin | `caravantesai`, `pluginsecure` (ambas plan `free`, 0 repos privados) |
| `sorora-los` | privado, rama por defecto `master`, `allow_auto_merge: false` |
| `GET /repos/.../sorora-los/rulesets` | **403** "Upgrade to GitHub Pro or make this repository public to enable this feature." |
| `GET /repos/.../sorora-los/branches/master/protection` | **403** mismo mensaje |
| Actions en `sorora-los` | habilitado, `allowed_actions: all`, 0 runners self-hosted |
| Uso de Actions (billing usage API) | entre 3 y 263 min Linux/mes en 2026, `netAmount: 0` en todos los meses; precio unitario Linux USD 0.006/min |

## Disponibilidad por plan (repos privados)

Fuente: los textos de disponibilidad ("gated features") del código de las docs, [`github/docs/data/reusables/gated-features`](https://github.com/github/docs/tree/main/data/reusables/gated-features), más [github.com/pricing](https://github.com/pricing).

| Freno | Free personal (actual) | Pro (personal) | Team (org) | Fuente |
|---|---|---|---|---|
| Branch protection | Solo públicos | Sí | Sí | [protected-branches.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/protected-branches.md) |
| Rulesets (rama/tag) | Solo públicos | Sí | Sí | [repo-rules.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/repo-rules.md) |
| Push rulesets (restringir rutas/extensiones/tamaño) | No | **No** | Sí (privados/internos) | [repo-rules.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/repo-rules.md) |
| Auto-merge | Solo públicos | Sí | Sí | [auto-merge.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/auto-merge.md) |
| CODEOWNERS | Solo públicos | Sí | Sí | [code-owners.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/code-owners.md) |
| Merge queue | No | **No** | **No** (privados: solo Enterprise Cloud; públicos: cualquier org) | [merge-queue.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/merge-queue.md) |
| "Required reviewers" por patrón de ruta (rulesets) | — | **No** (no disponible en repos de usuario) | Sí, por equipos | [available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) |
| Bypass list en branch protection | No | **No** (solo repos de org) | Sí | [about protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) |
| Environments en privados | No | Sí (secretos, deployment branches) | Sí | [environments.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/environments.md) |
| Required reviewers / wait timer en environments | No | **No** (solo públicos en Free/Pro/Team) | **No** | [environments.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/environments.md) |
| Cómputo de Actions incluido | USD 12/mes | USD 18/mes | USD 18/mes | [billing Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |
| Precio | USD 0 | USD 4/mes (**no verificado**: no aparece en github.com/pricing ni en docs actuales; el último dato oficial es un FAQ de 2020) | USD 4/usuario/mes | [pricing](https://github.com/pricing) |

Nota: github.com/pricing todavía habla de "2,000 minutes/month" para Free y "3,000" para Team, mientras que la página de billing de docs expresa la cuota como dinero (USD 12 / USD 18). Los dos cálculos coinciden para Linux 2-core a USD 0.006/min (12 / 0.006 = 2,000; 18 / 0.006 = 3,000).

## Frenos uno por uno

### Rulesets y branch protection

- Las dos cosas conviven; se aplican todas las reglas y, si chocan, gana la versión más restrictiva ([about rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)). Para la fábrica conviene usar **solo rulesets** (son lo que ofrece la API moderna y se pueden versionar como JSON para distribuirlos con Fleet).
- Reglas útiles para la política de merge: "Require a pull request before merging", "Require status checks to pass", "Block force pushes", "Require linear history", "Require deployments to succeed" ([available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)).
- Parámetros de la regla `pull_request` en la API ([REST rules](https://docs.github.com/en/rest/repos/rules)): `required_approving_review_count` (0–10), `require_code_owner_review`, `require_last_push_approval`, `dismiss_stale_reviews_on_push`, `required_review_thread_resolution`, `allowed_merge_methods`, `required_reviewers`. **Se puede exigir PR con 0 aprobaciones** (también en branch protection desde 2021: [changelog](https://github.blog/changelog/2021-11-10-require-pull-requests-without-requiring-reviews/)).
- Bypass: la API acepta `actor_type` `Integration`, `OrganizationAdmin`, `RepositoryRole`, `Team`, `DeployKey`, `User` y `bypass_mode` `always`/`pull_request`/`exempt` ([REST rules](https://docs.github.com/en/rest/repos/rules)). Qué tipos de bypass acepta un ruleset en un **repo personal** con Pro: **no verificado** (la doc de branch protection dice que las bypass lists solo existen en repos de organización).
- Por defecto los admins pueden saltarse branch protection; hay que activar "Do not allow bypassing the above settings" para que aplique también a ellos ([about protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)). Carlos es admin de todos sus repos, así que sin esa casilla sus credenciales (y cualquier agente que las use) pueden mergear sin pasar el freno.

### Required status checks

- Un check requerido debe estar en `successful`, `skipped` o `neutral` para mergear ([about protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)). Ojo: un job **skipped** cuenta como verde, así que el gate no debe "saltarse" por condiciones `if:`.
- Modo estricto ("Require branches to be up to date") vs. suelto: en suelto pueden aparecer fallos después del merge si hay cambios incompatibles en la base (misma fuente).
- **Se puede fijar la app de origen** de cada check (`integration_id`), de modo que solo esa app puede satisfacerlo ([available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets), [REST rules](https://docs.github.com/en/rest/repos/rules)). Esto es la pieza clave para un gate de **merge danger** que el agente implementador no pueda falsificar.
- Aquí entra el **check contract**: cada comando del contrato (lint, test, build…) se publica como un check requerido con nombre fijo, igual en todos los repos.

### Auto-merge

- Hay que habilitarlo por repo (`allow_auto_merge`, hoy `false` en `sorora-los`). Lo activa cualquiera con permiso de escritura, y solo aparece en PRs que no se pueden mergear de inmediato porque falta una review o un check ([auto-merge](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/automatically-merging-a-pull-request)). O sea: **auto-merge de GitHub solo tiene sentido si hay rulesets**; en Free privado no existe y el orchestrator tendría que mergear él mismo.
- Se desactiva si alguien sin permiso de escritura empuja a la rama o si cambia la base (misma fuente).
- Mapeo a la fábrica: el orchestrator activa `gh pr merge --auto` en **todos** los PRs; los frenos (checks, gate, reviews) deciden si llega a mergear. Así el término **auto-merge** del glosario ("merge sin review humana tras checks y review automatizada") es el resultado de que el gate quede verde sin humano.

### Merge queue

- Disponible en repos públicos de organizaciones, o en privados de organizaciones con **Enterprise Cloud** ([merge-queue.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/merge-queue.md)). **No aplica** a `sorora-los` ni con Pro ni con Team.
- Si algún día se usa: los workflows de checks deben escuchar `merge_group` además de `pull_request` ([managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue)).
- Sustituto en Pro: "Require branches to be up to date" (checks estrictos) + auto-merge serializa merges a costa de re-correr checks.

### CODEOWNERS por ruta (rutas one-way door)

- Archivo `CODEOWNERS` en `.github/`, raíz o `docs/`; patrones estilo gitignore sin `!` ni `[ ]`; sensibles a mayúsculas. Los owners necesitan permiso de escritura; pueden ser equipos ([about code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)).
- Solo obliga a algo si la regla activa "Require review from Code Owners" (misma fuente). Con `required_approving_review_count: 0` + `require_code_owner_review: true`, **solo los PRs que tocan rutas con owner** necesitan aprobación ([REST rules](https://docs.github.com/en/rest/repos/rules): "Require an approving review in pull requests that modify files that have a designated code owner"). Que esa combinación (0 aprobaciones + code owner review) se comporte así en la práctica: **no verificado**; probarlo en el pilot repo.
- Ejemplo para la fábrica: `/db/migrations/ @CarlosCaravanTsz`, `/openapi/ @CarlosCaravanTsz`, `/.github/ @CarlosCaravanTsz`, `CODEOWNERS @CarlosCaravanTsz`. Proteger `/.github/` y el propio `CODEOWNERS` evita que un agente se quite el freno.
- Límite: CODEOWNERS solo ve **rutas**, no **blast radius**. Un cambio de 3 líneas en el cálculo de interés de un LOS tiene blast radius grande sin tocar ninguna ruta "peligrosa".

### Required reviews condicionadas

- GitHub **no permite** condicionar las required reviews a un label, al tamaño del diff o a una clasificación. Las palancas condicionales que existen son: (a) CODEOWNERS por ruta, (b) "required reviewers" por patrón de ruta en rulesets, que **no está disponible en repos de usuario** ([available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)), y (c) un **required status check** que la fábrica controla (ver el diseño abajo).
- "Require approval of the most recent reviewable push": la última push debe aprobarla alguien distinto de quien la hizo ([about protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)). Si Carlos empuja un arreglo al PR de la fábrica, nadie más puede aprobar. **Dejarla apagada.**
- "Dismiss stale approvals": si el agente empuja después de que Carlos aprobó, la aprobación se cae. **Encenderla** para que el agente no cuele cambios tras la aprobación.

### Push rulesets (restricción de rutas)

- Bloquean pushes que toquen rutas, extensiones o tamaños concretos en repos privados/internos ([available rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)). Solo en **Team** (o Enterprise Cloud) ([repo-rules.md](https://github.com/github/docs/blob/main/data/reusables/gated-features/repo-rules.md)).
- Servirían para que la identidad de la fábrica ni siquiera pueda empujar a `/.github/workflows/`, pero exigen mover los repos a una org con Team.

### Labels como trigger de Actions

- `issues` acepta `labeled`/`unlabeled`, y `pull_request` también acepta `labeled` ([events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows)). Así se implementa el trigger **B** (`ready-for-agent`).
- `issues` **solo dispara si el workflow existe en la rama por defecto** (misma fuente). Fleet debe instalar el workflow en `master`/`main`.
- `pull_request_review` (`submitted`/`edited`/`dismissed`) sirve para re-evaluar el gate cuando Carlos aprueba (misma fuente).
- Un label puesto con `GITHUB_TOKEN` **no dispara** otro workflow (siguiente sección). Los operator bots tienen que poner el label con su propio token (App o PAT).

### `GITHUB_TOKEN` vs. GitHub App para encadenar workflows

- "events triggered by the `GITHUB_TOKEN` will not create a new workflow run", salvo `workflow_dispatch` y `repository_dispatch`. Los PRs que crea o actualiza `GITHUB_TOKEN` disparan `pull_request` pero quedan **esperando aprobación** de alguien con escritura. Para eso, la doc recomienda un token de instalación de GitHub App o un PAT ([GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)).
- Consecuencia: si el agente implementador empuja o abre PRs con `GITHUB_TOKEN`, los checks del check contract no corren o quedan en espera, y el PR nunca se pone verde. **El runner debe empujar con un token de la App de la fábrica.**
- El token se genera con `actions/create-github-app-token` ([app en workflow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/making-authenticated-api-requests-with-a-github-app-in-a-github-actions-workflow)), expira en 1 hora y lo que hace se atribuye a la App ([installation token](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation)). Eso da la identidad separada que resuelve la auto-aprobación.
- En repos personales, por defecto `GITHUB_TOKEN` solo tiene lectura en `contents` y `packages`, y los workflows **no** pueden crear ni aprobar PRs ("Allow GitHub Actions to create and approve pull requests" apagado) ([Actions settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository)).
- Si se enciende ese permiso, una review de Actions **cuenta para las aprobaciones requeridas**. Por eso GitHub creó el permiso: para evitar que alguien use Actions para cumplir "Required approvals" y mergear código sin revisar ([changelog 2022-01](https://github.blog/changelog/2022-01-14-github-actions-prevent-github-actions-from-approving-pull-requests/)). Si la review aprobatoria de una GitHub App (no `github-actions`) cuenta igual para las aprobaciones requeridas: **no verificado**.

### Minutos de Actions en el plan actual

- Free: USD 12/mes de cómputo incluido en privados. Linux 2-core cuesta USD 0.006/min (≈2,000 min), Linux 1-core USD 0.002, Windows USD 0.010 y macOS USD 0.062. Los repos públicos y los runners self-hosted no consumen la cuota. Sin método de pago, el uso se bloquea al agotar la cuota ([billing Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).
- Los runners self-hosted "are free to use with GitHub Actions"; el costo es la máquina ([self-hosted runners](https://docs.github.com/en/actions/concepts/runners/self-hosted-runners)). Si hay un cargo de plataforma por minuto self-hosted anunciado para 2026: **no verificado** (la página de billing vigente no lo menciona).
- Uso real de la cuenta en 2026: máximo 263 min Linux en un mes, siempre a costo neto 0 (billing usage API). Los checks del check contract en GitHub-hosted caben de sobra mientras la fábrica tenga poco volumen; los runs de agentes (implement/review) no deben correr en GitHub-hosted, porque duran mucho más.

### Runners self-hosted efímeros en hosts propios

- Se pueden registrar en repos personales; registrarlos requiere ser dueño del repo ([add runners](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners)).
- Riesgos que señala la doc ([secure use](https://docs.github.com/en/actions/reference/security/secure-use)):
  - Casi nunca usarlos en repos públicos.
  - Código no confiable de un workflow puede comprometerlos **de forma persistente**.
  - En privados, quien puede forkear y abrir PRs puede llegar a los **secretos y al `GITHUB_TOKEN`**.
  - Cualquiera que pueda invocar workflows accede a ese entorno.
  - Mitigaciones: runner groups, y runners **JIT**, que "perform at most one job before being automatically removed", con la advertencia de que reutilizar el hardware puede filtrar información entre jobs.
- JIT: `POST /repos/{owner}/{repo}/actions/runners/generate-jitconfig` genera la configuración de arranque; requiere acceso admin al repo ([REST runners](https://docs.github.com/en/rest/actions/self-hosted-runners)). La credencial que la pide equivale a admin, así que **no debe vivir en el runner**: la usa el orchestrator en el host.
- ARC (Actions Runner Controller) es un operador de Kubernetes que escala runners self-hosted. Los registra a nivel repo, org o enterprise, y los runners pueden ser efímeros y en contenedores ([ARC](https://docs.github.com/en/actions/concepts/runners/actions-runner-controller)). Exige un clúster de Kubernetes, demasiado para 4 hosts de un solo desarrollador si un script JIT + contenedor desechable basta (juicio propio, no de la fuente).
- Encaja con el término **runner** del glosario ("nada sobrevive al run") solo si es JIT/efímero **y** el contenedor o VM se destruye. Un runner JIT sobre el sistema de archivos del host no cumple la definición.

## El caso del desarrollador solo: "el autor no puede aprobarse"

**Hecho:** "Pull request authors cannot approve their own pull requests" ([docs](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)). Las aprobaciones que cuentan son de personas con escritura o code owners ([about protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)).

**Implicaciones:**

- Si los agentes abren PRs con las credenciales de Carlos (su `gh auth`, su PAT), cualquier regla que exija aprobación (required approvals ≥ 1, o code owner review con Carlos como owner) **bloquea para siempre** esos PRs. La única salida sería que el admin se salte el freno, y eso vacía el freno de sentido.
- Si se activa "Require approval of the most recent reviewable push" y Carlos empuja un arreglo, tampoco puede aprobar.
- Con un solo humano, "review humana" en GitHub solo se puede expresar como "Carlos aprueba un PR de **otra identidad**".

**Opciones:**

| # | Opción | Qué da | Costo / riesgo |
|---|---|---|---|
| A | **GitHub App de la fábrica como autor** de branches y PRs (token de instalación en el runner). Carlos es el revisor humano. | Carlos puede aprobar; los pushes de la App disparan los checks; la App puede fijarse como origen del gate. | Hay que crear y custodiar la App (clave privada). Recomendada. |
| B | **Machine user** (segunda cuenta GitHub) con PAT como autor. | Igual que A para la aprobación. | Otra cuenta que mantener; PAT de larga vida. Peor que A. |
| C | **Gate de merge danger como required status check** (origen fijado a la App). Publica `success` si el PR es two-way y de radio chico, y `failure`/`pending` si es one-way o de radio grande, hasta que haya una aprobación de Carlos (re-evaluado con `pull_request_review`). Aprobaciones requeridas = 0. | Hace **condicional** la review humana, que GitHub no ofrece de forma nativa. Cubre el blast radius, no solo las rutas. | La clasificación vive en código de la fábrica. El agente implementador no debe tener acceso a la credencial que firma el gate. |
| D | **CODEOWNERS** en rutas one-way door + `require_code_owner_review` con 0 aprobaciones. | Freno nativo y declarativo para migraciones, contratos y `.github/`. | Solo ve rutas. Requiere A o B (Carlos no puede ser autor). |
| E | Encender "Allow GitHub Actions to create and approve pull requests" y que la review automatizada **apruebe** con `GITHUB_TOKEN`. | La review automatizada cuenta como aprobación. | Es justo el agujero que GitHub cerró por defecto ([changelog](https://github.blog/changelog/2022-01-14-github-actions-prevent-github-actions-from-approving-pull-requests/)). Cualquier workflow (y cualquier agente que edite workflows) podría auto-aprobar. No recomendada. |
| F | Quedarse en Free y que el orchestrator mergee solo si su propio gate pasa. | USD 0. | Sin enforcement del servidor: Carlos o cualquier token con escritura puede mergear lo que sea. Es una convención, no un freno. |

**Composición recomendada (Pro, repo personal):** A + C + D. Concretamente:

- Un ruleset sobre la rama por defecto con:
  - PR obligatorio con 0 aprobaciones, `require_code_owner_review: true` y `dismiss_stale_reviews_on_push: true`;
  - checks requeridos: los del check contract + `merge-danger` con `integration_id` de la App;
  - bloqueo de force push;
  - sin bypass para admins si el plan lo permite (**no verificado** en repo personal).
- `allow_auto_merge: true`, y el orchestrator activa auto-merge en todos los PRs de la App.

Resultado:

- **Two-way y radio chico:** checks verdes + gate verde → GitHub mergea solo.
- **One-way o radio grande:** el gate queda rojo hasta que Carlos aprueba → el gate se re-evalúa → mergea.
- **Rutas one-way** (`db/migrations/`, contratos, `.github/`): además exigen la aprobación de Carlos como code owner, aunque el clasificador se equivoque.

**Si se crea una org con Team (`caravantesai`, donde Carlos ya es admin):** se suman push rulesets (impedir que la App toque `.github/workflows/`), required reviewers por patrón de ruta y bypass lists reales. Cuesta USD 4/usuario/mes y obliga a transferir los repos. Merge queue sigue sin estar disponible en privados (requiere Enterprise Cloud).

## No verificado

- Precio actual de GitHub Pro (USD 4/mes según FAQ de 2020; no aparece en las páginas vigentes consultadas).
- Qué tipos de bypass actor acepta un ruleset en un repo personal con Pro, y si el owner puede quedar sin bypass.
- Si `required_approving_review_count: 0` + `require_code_owner_review: true` exige aprobación solo en PRs que tocan rutas con owner (lo sugiere la descripción del parámetro; falta probarlo).
- Si la review `APPROVE` de una GitHub App cuenta para las aprobaciones requeridas o para code owner review.
- Si existe un cargo de plataforma por minuto de runner self-hosted en 2026 (la página de billing vigente dice que es gratis).
- Si ARC registra scale sets en repos personales (la doc dice "repository, organization, or enterprise" sin distinguir el dueño).

## Fuentes

- Estado de la cuenta: `gh api user`, `gh api user/orgs`, `gh api orgs/{org}`, `gh api repos/CarlosCaravanTsz/sorora-los{,/rulesets,/branches/master/protection,/actions/permissions,/actions/runners}`, `gh api users/CarlosCaravanTsz/settings/billing/usage` (2026-11-16).
- Disponibilidad por plan: [github/docs gated-features](https://github.com/github/docs/tree/main/data/reusables/gated-features) (`protected-branches`, `repo-rules`, `auto-merge`, `code-owners`, `merge-queue`, `environments`); [GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans); [github.com/pricing](https://github.com/pricing).
- [About rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) · [Available rules for rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets) · [REST: repository rules](https://docs.github.com/en/rest/repos/rules)
- [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) · [Changelog: PR sin reviews requeridas](https://github.blog/changelog/2021-11-10-require-pull-requests-without-requiring-reviews/)
- [Automatically merging a pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/automatically-merging-a-pull-request) · [Managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue)
- [About code owners](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) · [Approving a PR with required reviews](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/approving-a-pull-request-with-required-reviews)
- [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) · [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token) · [Actions settings del repo](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository) · [Changelog 2022-01: Actions aprobando PRs](https://github.blog/changelog/2022-01-14-github-actions-prevent-github-actions-from-approving-pull-requests/) · [Changelog 2022-05](https://github.blog/changelog/2022-05-03-github-actions-prevent-github-actions-from-creating-and-approving-pull-requests/)
- [GitHub App en un workflow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/making-authenticated-api-requests-with-a-github-app-in-a-github-actions-workflow) · [Autenticar como instalación](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation)
- [Billing de Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) · [Self-hosted runners](https://docs.github.com/en/actions/concepts/runners/self-hosted-runners) · [Add runners](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners) · [Secure use](https://docs.github.com/en/actions/reference/security/secure-use) · [REST: self-hosted runners](https://docs.github.com/en/rest/actions/self-hosted-runners) · [ARC](https://docs.github.com/en/actions/concepts/runners/actions-runner-controller)
