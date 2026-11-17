# pstack vs tstack vs skills de Matt, por task

Investigación del ticket [#6](https://github.com/CarlosCaravanTsz/software-factory/issues/6) del mapa [#1](https://github.com/CarlosCaravanTsz/software-factory/issues/1). Fecha: 2026-11-16. Términos según [GLOSSARY.md](../../GLOSSARY.md) y la skill `software-factory`.

**Pregunta.** ¿Qué trae **pstack** (`cursor/plugins/pstack`), cómo se cruza con **tstack** (`t3dotgg/tstack`) y con las skills de Matt Pocock instaladas vía Fleet? Por cada task de la fábrica: qué skill la cubre en cada stack, qué harness o herramienta asume y dónde se pisan o contradicen.

## Respuesta corta

- **Ningún stack es una fábrica.** Los tres son skills que un humano invoca dentro de un harness. Ninguno define un orchestrator ni un trigger de GitHub (label, PR abierto, reloj). La única excepción es el pack dormido **benny** de pstack, que usa Cursor Automations disparadas por Slack.
- **Se reparten el ciclo casi sin solaparse.** Matt cubre el **antes** del PR: triage, spec, tickets, implement, TDD, code-review, retro. tstack cubre **desde el PR**: file PR, review multi-modelo, babysit, merge. pstack cubre todo el ciclo dentro de un solo router (`/poteto-mode` con 22 playbooks), pero está atado a Cursor.
- **Se contradicen en cinco puntos**, y cada uno pide una decisión de la fábrica:
  1. el formato del cuerpo del PR;
  2. draft o ready al abrir;
  3. si el babysit puede hacer rebase;
  4. quién decide el merge;
  5. el formato de atribución en comentarios.
- **Ratchet no lo cubre ninguno.** Lo más cercano es `correct` de pstack, que dice "fail only when a change adds more", y la categoría *Automated checks* de `retro` de Matt.
- **Fleet ya tiene los tres stacks en `fleet-assets`**, pero el repo solo instaló los de Matt. Instalar pstack y Matt juntos hoy choca en dos nombres (`tdd`, `teach`). Además, el catálogo no trae los subagentes ni las automations de pstack.

## Fuentes y versiones

| Stack | Versión leída (upstream) | Versión fijada en `fleet-assets` | Instalada en este repo |
| --- | --- | --- | --- |
| pstack | `0.15.43`, commit [`2f87c85`](https://github.com/cursor/plugins/tree/2f87c854fe3e2fcda44ca86b46ede35aad3c46b7/pstack) | `0.15.36`, commit `c742dd6` ([profiles/pstack.json](https://github.com/CarlosCaravanTsz/fleet-assets/blob/main/profiles/pstack.json)) | no |
| tstack | commit [`11e37a7`](https://github.com/t3dotgg/tstack/tree/11e37a74d0a6868c121cd0910ab2b3bd9873b92a) (2026-11-11) | `0.0.0-20261027.1085050`, commit `1085050` ([profiles/tstack.json](https://github.com/CarlosCaravanTsz/fleet-assets/blob/main/profiles/tstack.json)) | no |
| Matt Pocock | [`v1.3.2`](https://github.com/mattpocock/skills/tree/v1.3.2) | `1.3.2` ([profiles/mattpocock-skills.json](https://github.com/CarlosCaravanTsz/fleet-assets/blob/main/profiles/mattpocock-skills.json)) | sí: 22 skills de Matt + `software-factory` ([fleet.lock.json](../../fleet.lock.json), `.claude/skills/`) |

Deriva entre el pin y upstream:

- **tstack.** Solo cambió `council`: ahora revisa cada resultado en cuanto llega (`gh api repos/t3dotgg/tstack/compare/1085050...11e37a7`).
- **pstack.** Dos commits de pstack (`bf0c7cd`, `2f87c85`). Upstream borró `playbooks/orchestrate.md` y `scripts/check-plan.mjs`, agregó `worker.md` y acortó los playbooks. Las reglas de `babysit.md` y `opening-a-pr.md` son las mismas, en menos texto. Comparé el pin con `fleet-assets/skills/engineering/cursor/poteto-mode/0.15.36/playbooks/` y con upstream.

Abreviaturas de rutas usadas abajo:

- `PS/` = `https://github.com/cursor/plugins/blob/2f87c854fe3e2fcda44ca86b46ede35aad3c46b7/pstack/`
- `TS/` = `https://github.com/t3dotgg/tstack/blob/11e37a74d0a6868c121cd0910ab2b3bd9873b92a/skills/`
- `MP/` = `.claude/skills/` en este repo, idéntico a `https://github.com/mattpocock/skills/tree/v1.3.2/skills/` (digests en `fleet.lock.json`)

## Qué trae cada stack

### pstack (Lauren Tan / poteto, Cursor)

[README](https://github.com/cursor/plugins/blob/2f87c854fe3e2fcda44ca86b46ede35aad3c46b7/pstack/README.md) y [plugin.json](https://github.com/cursor/plugins/blob/2f87c854fe3e2fcda44ca86b46ede35aad3c46b7/pstack/plugin.json) (`"skills": "./skills/"`, `"agents": "./agents/"`).

- **Router.** `/poteto-mode` elige uno de 22 playbooks, entre ellos `investigation`, `bug-fix`, `feature`, `refactoring`, `babysit`, `shipping`, `autopilot-full`, `autopilot-stack`, `opening-a-pr`, `session-pickup` y `pause-safely`. Fuente: `PS/README.md`, sección *the twenty-two playbooks*.
- **34 skills de uso directo**, entre ellas `interrogate`, `arena`, `swarm`, `architect`, `blast-radius`, `how`, `why`, `tdd`, `reflect`, `correct`, `no-comments`, `unslop`, `technical-writing`, `create-verification-skill`, `setup-pstack` y `automate-me`. Además trae **24 skills `principle-*`**.
- **Dos subagentes.**
  - `poteto-agent`: el delegate que lee `poteto-mode` completo antes de trabajar. Fuente: `PS/agents/poteto-agent.md`.
  - `comment-sicko`: revisa comentarios. Fuente: `PS/agents/comment-sicko.md`.
- **Automations.** El pack dormido **benny** en `PS/automations/benny/`.
- **No incluye** `/deslop`, `control-cli` ni `control-ui`, que viven en `cursor-team-kit`. Tampoco incluye `/autopilot`, que es un built-in de Cursor que vigila PRs. Tampoco trae skills de planeación: "i don't believe in planning. the best spec is code". Fuente: `PS/README.md`, secciones *not shipped here* y *why are there no planning skills?*.

### tstack (Theo, T3)

[README](https://github.com/t3dotgg/tstack/blob/11e37a74d0a6868c121cd0910ab2b3bd9873b92a/README.md): nueve skills: `full-send`, `full-stop`, `council`, `sol-loop`, `file-pr`, `takeover`, `babysit-pr`, `modernize` y `leaving-pr-comments`.

- **Harness.** "work in Claude Code and Codex". Algunas usan funciones de T3 Code cuando existen y si no recurren a herramientas nativas.
- **Requisitos.** `gh` autenticado, `python3` para `pr-wait`, y subagentes de otros providers para `council` y `sol-loop`. Fuente: `TS/../README.md`, sección *Requirements*.
- **Disparo.** Todas se disparan con una frase del humano ("full send", "council", "sol loop").

### Matt Pocock (instaladas)

- **Antes del PR:** `triage`, `to-spec`, `to-tickets`, `implement`, `implement-spec`, `tdd`, `code-review`, `pr` (solo el cuerpo del PR), `retro`, `improve-codebase-architecture`, `diagnosing-bugs` y `wayfinder`.
- **De apoyo:** `grilling`, `domain-modeling`, `codebase-design`, `prototype`, `research`, `wizard` y `writing-for-agents`.
- **Disparo.** Casi todas las de flujo tienen `disable-model-invocation: true`, así que solo corren cuando el humano las invoca. Ejemplos: `MP/implement/SKILL.md` y `MP/triage/SKILL.md`.
- **Cobertura.** Ninguna abre el PR, hace babysit ni hace merge.

## Tabla por task

El harness o la herramienta que asume cada skill va entre corchetes. "—" significa que el stack no la cubre.

| Task | Matt (instalado) | tstack | pstack | Solape o contradicción |
| --- | --- | --- | --- | --- |
| **Explore / triage** | `triage`: máquina de estados con labels `needs-triage`, `ready-for-agent`, etc., reproduce el bug y escribe un agent brief [gh vía `setup-matt-pocock-skills`; humano en el loop: "Wait for direction"] (`MP/triage/SKILL.md`) | — | playbook `investigation`, skills `how` y `why` [cualquier harness]. Automation **benny `triage-issue-reports`**: Slack → tracker con dedupe [Cursor Automations] (`PS/automations/benny/skills/triage-issue-reports/SKILL.md`) | La `triage` de Matt **espera al humano** a mitad del run (paso 2, "Wait for direction"), y el glosario dice que un run nunca espera a un humano. Benny sí cierra solo, pero su fuente es Slack y no GitHub. |
| **Decompose (spec → tickets)** | `to-spec`, `to-tickets` (grafo de tickets con edges de bloqueo) [gh] | — | playbook `multi-phase-plan`. El README dice que no le cree a la planeación. | Solo Matt la cubre con salida al ticket tracker. |
| **Implement** | `implement` (TDD en seams, typecheck, y al final llama `code-review` y commitea; no abre PR). `implement-spec` (integration branch, subagentes implementadores en worktrees, draft PR) [Claude Code: Agent/Skill] | `full-send` paso 1, "smallest change that works" (`TS/full-send/SKILL.md`) | playbooks `feature`, `bug-fix`, `refactoring`, `perf`, con delegates `poteto-agent` [Cursor; adaptador para Claude Code en `PS/docs/harness/claude-code.md`] | Hay dos `tdd`, uno de Matt y uno de pstack, con filosofías distintas. Matt hace TDD en cada seam acordado. El de pstack se usa "only when … obvious cheap local test target" (`PS/skills/tdd/SKILL.md`). |
| **Self-review / prueba** | `implement` → `code-review` (dos ejes, Standards y Spec, en subagentes paralelos con un baseline de smells de Fowler) (`MP/code-review/SKILL.md`) | `full-send` *Proof*: evidencia observada en la sesión, como repro antes y después, checks del CI o un screenshot (`TS/full-send/SKILL.md`) | principio `prove-it-works`, skill `blast-radius` (demuestra con código que corre el hecho que hace seguro el cambio), `no-comments`, `/deslop` (`PS/README.md`) | Coinciden en "verificar sobre el artefacto real". Matt revisa estándares y spec, no corre la app. |
| **File PR** | `pr`: Summary, Evidence y Merge Danger (Door + Blast Radius) (`MP/pr/SKILL.md`). `implement-spec` abre un **draft** | `file-pr`: título en prosa que explica por qué importa, cuerpo que abre con el **problema**, cierra con `Created with <model> in <harness>`, y PR **real, no draft**, para que corran los bots (`TS/file-pr/SKILL.md`) | playbook `opening-a-pr`: título Conventional Commits, cuerpo de menos de 40 líneas con `## Why / What changed / Scope / Tradeoffs / Blast Radius / Verification`, PR **ready, no draft** (`PS/skills/poteto-mode/playbooks/opening-a-pr.md`) | **Contradicción directa**: hay tres plantillas de cuerpo distintas. Además, *draft o ready*: `EXAMPLE-TASKS.md` de `software-factory` y `implement-spec` dicen draft, mientras que tstack y pstack dicen ready. |
| **Review automatizada** | `code-review`, los mismos dos ejes, mono-provider | `sol-loop`: un solo revisor GPT Sol, 3 rondas (5 en security, auth o datos), con un ledger de findings `blocker/should/nit` (`TS/sol-loop/SKILL.md`). `council`: tres providers, puntaje sobre 10 y loop hasta que coincidan, con la tabla `## Council review` en el cuerpo del PR (`TS/council/SKILL.md`) [T3 Code: `orchestrator_capabilities` + `delegate_task`; si no, subagentes nativos de otros providers] | `interrogate`: adversarios multi-modelo; solo sobrevive el finding que **demuestra una corrida**, y excluye "style, naming, structure" (`PS/skills/interrogate/SKILL.md`). `shipping` y `autopilot-full`: un verificador independiente por PR que publica `PASS`, `PASS+NOTES` o `FAIL`. "Green CI and an approving bot review are not verdicts" (`PS/skills/poteto-mode/playbooks/shipping.md`) [Cursor cloud agents] | **Contradicción de filosofía.** Matt pide revisar estándares y smells como juicio. pstack descarta estilo y nombres salvo que una corrida pruebe el fallo. tstack trata estilo como nit y pelea el scope creep. Los tres limitan el scope de forma distinta. |
| **Rework** | `implement-spec` paso 7: arregla todo lo que reporte `code-review` en un subagente | `sol-loop` §3 y `babysit-pr`: arreglo mínimo, declinar los nits con una razón escrita | `babysit` y `bugbot-triage.md`: rúbrica `fix`, `dismiss` o `ask` | Matt dice "Fix all issues". tstack y pstack dicen que hay que declinar el ruido con una razón. |
| **Babysit** | — | `babysit-pr`: en T3 usa `watch_pull_request` y cierra el turno, en otro harness usa `pr-wait` (Python, con el Monitor de Claude Code). "Never write your own watcher". **Hace rebase** cuando main avanza (`TS/babysit-pr/SKILL.md`) | playbook `babysit`: modos `drive`, `threads-only` o `check`, watcher `scripts/watch-pr/watch-pr` (TypeScript). **"Never rebase, retarget, or force-push"**, reporta el conflicto y para (`PS/skills/poteto-mode/playbooks/babysit.md`) | **Contradicción sobre el rebase.** Hay dos watchers distintos y los dos consumen el mismo rate limit GraphQL de la cuenta de GitHub. |
| **Merge** | — | `full-send`: hace merge cuando pasa el *merge gate* (prueba total, checks verdes, bots terminados, sin cambios pedidos, rama al día). Puede **ignorar** "needs human review" de un bot si confía. `full-stop`: igual pero nunca hace merge (`TS/full-send/SKILL.md`, `TS/full-stop/SKILL.md`) | `shipping`: aterriza de abajo hacia arriba solo la cadena verificada. `autopilot-full`: un dueño por PR hace merge con el veredicto del swarm. `babysit`: "never authorizes merging" | El merge de tstack no mira door × blast radius, y el glosario sí lo exige (Merge danger y Auto-merge). Ningún stack calcula Merge danger como gate. |
| **Retro** | `retro`: propone cambios al entorno del agente (navegación, checks, estándares, AGENTS.md) (`MP/retro/SKILL.md`) | — | `reflect`: mina el transcript y propone edits a skills, sin push ni PR (`PS/skills/reflect/SKILL.md`). `correct`: clases de errores repetidos → arquitectura > tipos > lint > test > docs (`PS/skills/correct/SKILL.md`) | Se solapan en intención. `retro` de Matt apunta al repo, `reflect` a las skills y `correct` cambia el repo. Ninguno se dispara por merge como pide la Retro task de `EXAMPLE-TASKS.md`. |
| **Ratchet** | — (solo la categoría *Automated checks* de `retro`) | — | `correct`: "If the pattern is already common, fail only when a change adds more". Principio `encode-lessons-in-structure`. Playbook `hillclimb` para una métrica | **Nadie** implementa la Ratchet task: un reloj diario que saca un archivo de la lista de excepciones y abre un PR. Hay que construirla. |
| **Architecture** | `improve-codebase-architecture` (reporte HTML + grilling) y `codebase-design` | — | `architect` y el playbook `refactoring` | Vocabulario distinto: "deep modules" en Matt, principios `minimize-reader-load` y `boundary-discipline` en pstack. No se contradicen. |
| **Takeover / retomar trabajo** | `handoff` (en el catálogo, **no instalada**) | `takeover`, `modernize` (rebase y decidir si el PR sigue teniendo sentido) | playbooks `session-pickup` y `pause-safely` | Solape sin conflicto. |
| **Comentarios en PR o issue** | `triage`: cada comentario empieza con `> *This was generated by AI during triage.*` | `leaving-pr-comments`: callout `> [!NOTE]` con `🤖 **<model> responding on behalf of <user>**` (`TS/leaving-pr-comments/SKILL.md`) | `babysit`: responde con `gh api … --input payload.json`, sin formato de atribución | **Contradicción**: dos formatos de atribución distintos. |
| **Bugs desde usuarios (ticket source)** | `diagnosing-bugs` (manual) | — | benny `reproduce-and-fix-issues`: reproduce 2 veces por la UI real y abre un **draft** PR solo con prueba antes y después. Nunca hace merge (`PS/automations/benny/skills/reproduce-and-fix-issues/SKILL.md`) | Solo pstack lo automatiza, y solo en Cursor. |

## Qué harness asume cada stack

| Stack | Harness nativo | Dependencias que no son portables | Fallback documentado |
| --- | --- | --- | --- |
| Matt | Claude Code (`Agent`, `Skill`; ver `MP/research/SKILL.md` e `implement-spec`) | Tracker configurado por `setup-matt-pocock-skills` (GitHub, GitLab o local) | Portable. Fleet también instala `agents/openai.yaml` (Codex) en `.agents/skills/` |
| tstack | Claude Code y Codex, mejor dentro de **T3 Code** | `delegate_task`, `orchestrator_capabilities`, `watch_pull_request` y `unwatch_pull_request` de T3. `AskUserQuestion` o `request_user_input` para preguntar | Sin T3: `pr-wait` + Monitor y subagentes nativos. Si no hay ruta a Sol o a tres providers, **reporta el bloqueo y no sustituye el modelo** (`TS/sol-loop/SKILL.md` §2, `TS/council/SKILL.md`) |
| pstack | **Cursor**: custom modes, `/loop`, cloud agents, Bugbot, Automations, PR tool built-in, modelos por rol en `pstack-models.mdc` | `cursor-team-kit` (`deslop`, `control-ui`, `control-cli`). Subagente `poteto-agent` | Adaptador para Claude Code (`PS/docs/harness/claude-code.md`): cloud agent → worktree; Automations, Bugbot y cloud agents → "Skipped in Claude Code: <step>". Modelos no Claude (Gemini) → modelo de la sesión |

Esta sesión de Claude Code corre dentro de T3 Code y expone `mcp__t3-code__delegate_task`, `watch_pull_request` y `orchestrator_capabilities`. Las rutas T3 de tstack funcionan aquí sin adaptación.

## Triggers

| Stack | Trigger | Detalle |
| --- | --- | --- |
| pstack, **benny** | **Cursor Automation: nuevo mensaje de nivel superior en un canal de Slack configurado.** Son dos automations sobre el mismo evento. La de *repro* espera en el hilo el marcador de la de *triage* (`[benny:bug]` o `[benny:performance]`, desde la identidad configurada) | Se crean con `/automate` de Cursor después de copiar el pack a `.cursor/automations/benny/` y activar pstack en `.cursor/settings.json`. Presupuestos en `configuration.example.yaml`: `poll_seconds: 45`, `verdict_wait_minutes: 45`, `repro_minutes: 60` y `fix_minutes: 90`. Fallan cerradas si falta config. Solo draft PR, "do not merge or deploy". Ningún sub-agente escribe en Slack. Cursor-only (`PS/automations/benny/README.md`, `FOR_AGENTS.md`, `templates/*.md`) |
| pstack, loops | `/loop` de Cursor (heartbeat o eventos). `autopilot-full` arma `/loop 1h` para auditar a los dueños. `shipping` corre `watch-pr --queued-stack` bajo `/loop` | `PS/docs/guide/07-overnight.md` ("`/loop` is Cursor's built-in wake mechanism, not a pstack skill"), `autopilot-full.md` paso 6 |
| tstack | Frase del humano en un thread ("full send", "full stop", "council", "sol loop", "babysit"). Después, `watch_pull_request` de T3 despierta el thread con eventos del PR (check falla, checks requeridos verdes, comentario o review, conflicto) | `TS/babysit-pr/SKILL.md`, *In T3 Code* |
| Matt | Solo el humano (`disable-model-invocation: true` en las skills de flujo) | `MP/*/SKILL.md` |

Ningún stack trae un trigger de GitHub (label `ready-for-agent`, PR abierto, reloj del orchestrator) ni workflows de GitHub Actions. El trigger **B** del mapa #1 hay que construirlo aparte. El trigger **A** del mapa #1 (humano en un thread de T3) es exactamente el modelo de tstack.

## Contradicciones que la fábrica tiene que resolver

1. **Cuerpo del PR.** Hay tres plantillas:
   - Matt `pr`: Summary, Evidence, Merge Danger.
   - tstack `file-pr`: problema primero, solución breve y la línea `Created with <model> in <harness>`. `sol-loop` y `council` le agregan una línea o una tabla.
   - pstack `opening-a-pr`: Why, What changed, Scope, Tradeoffs, Blast Radius, Verification.

   La de Matt es la única que nombra **Door** y usa el término del glosario *Merge danger*. Las de tstack y pstack sirven de complemento: la atribución de modelo y harness, y la tabla de review.
2. **Draft o ready.** `software-factory/EXAMPLE-TASKS.md` (Implementer task: "opens a draft PR") e `implement-spec` abren draft. tstack (`file-pr`: "Open a real PR rather than a draft so review bots run") y pstack (`opening-a-pr`: "Open PRs ready") abren ready. Si la review automatizada se dispara con "PR abierto", draft la retrasa.
3. **Rebase en el babysit.** tstack `babysit-pr` hace rebase cuando main avanza. pstack `babysit` lo prohíbe y reporta. En `autopilot-full`, el dueño del PR sí hace rebase con `--force-with-lease`.
4. **Quién decide el merge.**
   - tstack `full-send` hace merge con su propio gate y "can ignore automated reviews that request 'needs human review'".
   - pstack exige un veredicto de un agente que **no escribió** el código y no acepta CI verde ni un bot como veredicto.
   - Matt no hace merge.

   El mapa #1 ya decidió: review humana si el PR es one-way door o tiene blast radius grande. Ninguna skill lee la clasificación Merge danger antes de hacer merge, así que `full-send` necesita esa regla encima.
5. **Atribución en comentarios.** Matt usa un blockquote en itálica. tstack usa un callout `[!NOTE]` con el modelo y el usuario.
6. **Qué se revisa.** Matt `code-review` aplica estándares y smells como juicio. pstack `interrogate` solo reporta lo que demuestra una corrida. `retro` de Matt dice que los estándares los impone el **reviewer agent**. `correct` de pstack dice que las reglas de juicio van al final, y que primero van arquitectura, tipos y lint.
7. **Un run que espera al humano.** La `triage` de Matt espera al humano a mitad del run. `full-send` usa el question tool y se queda esperando. Las dos chocan con la definición de Run. `principle-never-block-on-the-human` de pstack coincide con el glosario.

## Estado en Fleet

- **El catálogo `fleet-assets` tiene los tres stacks:**
  - `skills/engineering/cursor/*/0.15.36`: 34 skills de pstack más 24 principles, con `poteto-mode/scripts/watch-pr/`.
  - `skills/engineering/t3dotgg/*/0.0.0-20261027.1085050`: las 9 de tstack.
  - `skills/engineering/mattpocock/*/1.3.2`: 27 skills, entre ellas `ask-matt`, `handoff`, `teach`, `to-questionnaire` y `wait-what`, que no están instaladas aquí.
  - `humanlayer/show-me`, que es el origen del `pr` de Matt.
- **Lo que no tiene.** El catálogo **no** trae los subagentes de pstack (`agents/` solo tiene README), y `poteto-mode` advierte que sin `poteto-agent` el delegate "drifts". Tampoco trae el pack `automations/benny/`.
- **Choques de nombre si se instalan juntos.** Fleet inyecta cada skill en `.claude/skills/<nombre>` ([README de fleet-assets](https://github.com/CarlosCaravanTsz/fleet-assets/blob/main/README.md)). Con eso chocan **`tdd`** (`cursor/tdd` y `mattpocock/tdd`) y **`teach`** (`cursor/teach` y `mattpocock/teach`). tstack no choca con ninguno.
- **Lo instalado en este repo** son 22 skills de Matt más `software-factory` ([fleet.lock.json](../../fleet.lock.json)). No hay nada de tstack ni de pstack.

## Implicaciones para el diseño (propuesta, no decisión)

- **Usar los stacks por fase.** Matt para triage, decompose e implement. tstack para file PR, review, babysit y merge, porque la fábrica ya corre en T3 Code y el trigger A del mapa es literalmente `full-send`/`full-stop`. pstack como fuente de **ideas** más que de skills instaladas: el verificador independiente, la rúbrica de Bugbot, `correct` como base de la ratchet y benny como modelo de ticket source. Instalarlo entero arrastra dependencias de Cursor y choques de nombre.
- **Escribir una skill o un `AGENTS.md` de la fábrica que fije los cinco puntos en conflicto.** Por ejemplo: plantilla `pr` de Matt más la línea de atribución de tstack; ready, no draft; el babysit hace rebase solo en la rama propia con `--force-with-lease`; `full-send` solo si Merge danger es two-way y de radio chico, y si no `full-stop`; un solo formato de atribución.
- **Construir aparte la Ratchet task y los triggers B.** Ningún stack los trae.

## Preguntas abiertas

- ¿El cuerpo del PR de la fábrica usa la plantilla de Matt (Merge danger) como base obligatoria, para que el gate de auto-merge lea Door y Blast radius del PR?
- ¿`full-send` y `full-stop` se eligen por Merge danger de forma automática? ¿Quién clasifica: el implementer o la review automatizada?
- ¿La review automatizada usa `sol-loop` (un revisor de otro provider), `council` (tres) o `code-review` de Matt? Esto depende de la pregunta de roles de provider que el mapa #1 dejó sin especificar.
- ¿Se instala pstack parcialmente (por ejemplo `interrogate`, `blast-radius`, `correct`, `why`) resolviendo los choques `tdd` y `teach`? ¿O se queda solo como referencia?
- ¿La Triage task de la fábrica adapta la `triage` de Matt para que no espere al humano, como hace benny, que deja el veredicto y termina?
- ¿Qué watcher usa un run sin T3: `pr-wait` de tstack o `watch-pr` de pstack? Los dos consumen el mismo rate limit GraphQL de la cuenta.
