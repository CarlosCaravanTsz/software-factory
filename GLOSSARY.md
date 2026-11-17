# Software Factory

La fábrica de software de Carlos: el sistema de agentes que convierte tickets, PRs y relojes en código mergeado para sus proyectos (POS, LOS, ERP, CRM y software a medida). Los términos de la fábrica vienen de la skill `software-factory`; aquí se fijan y se agregan los propios.

## Fábrica

**Task**:
Un tipo de trabajo que la fábrica ejecuta, definido una vez y corrido muchas veces: explore, implement, review, ratchet.
_Avoid_: job, workflow, action

**Trigger**:
El evento que inicia un run: un cambio en el ticket tracker o el git host, un reloj del orchestrator, otro run, o un humano que lo pide en un thread.
_Avoid_: hook, disparador genérico

**Run**:
Una ejecución de una task en un runner, de su trigger a su fin. Un run nunca espera a un humano: termina, y el cambio posterior del humano dispara otro run.
_Avoid_: session, loop

**Runner**:
La máquina desechable donde corre un run; nada en ella sobrevive al run.
_Avoid_: server, box, sandbox, host

**Ticket tracker**:
Donde viven los tickets y la interfaz humana de la fábrica.
_Avoid_: issue tracker, board

**Ticket source**:
Lo que está fuera de la fábrica y crea tickets: un bot, un monitor, un formulario.
_Avoid_: intake, data source

**Git host**:
Donde viven branches, PRs y reviews.
_Avoid_: forge, code host

**Orchestrator**:
El componente que recibe triggers, arranca runs en runners y registra cuáles están en cola, en curso o terminados.
_Avoid_: dispatcher, scheduler, control plane

**Observability platform**:
Donde los runners mandan logs, trazas y estado para que un humano vea qué pasó en cada run.
_Avoid_: monitoring, dashboard

## Agentes y máquinas

**Provider**:
La empresa y la suscripción que sirven un modelo: Claude, Codex, OpenCode, Cursor, Muse.
_Avoid_: model, vendor

**Harness**:
El programa que lanza un modelo de un provider y le da herramientas: Claude Code, Codex CLI, Cursor, OpenCode, Muse Code.
_Avoid_: agent, CLI

**Operator bot**:
Un agente fuera de la fábrica que actúa a nombre de Carlos (Grok Bot, Muse). Puede ser ticket source (pone el label) o trigger directo (abre el thread en T3), nunca runner.
_Avoid_: bot, asistente, canal C

**Host**:
Una de las cuatro máquinas de Carlos (tres locales y un VPS). Un host puede alojar runners, pero no es un runner.
_Avoid_: runner, server, node

## Riesgo y merge

**Door**:
Qué tan reversible es un cambio: **two-way door** si se deshace barato, **one-way door** si no (migraciones de datos, contratos públicos, borrado).
_Avoid_: reversibility, risk

**Blast radius**:
Qué tan grave es si el cambio falla en producción: a cuántos usuarios, datos o dinero alcanza.
_Avoid_: impact, scope

**Merge danger**:
La clasificación de un PR en door × blast radius, que decide cuánta review humana merece.
_Avoid_: risk level, severity

**Auto-merge**:
Un merge que hace la fábrica sin review humana, solo tras pasar checks y review automatizada.
_Avoid_: full send (es el nombre de una skill, no del concepto)

## Repos

**Pilot repo**:
El repo real contra el que se valida cada decisión de la fábrica antes de distribuirla con Fleet: `sorora-los`.
_Avoid_: test repo, sandbox repo

**Check contract**:
Los comandos que todo repo de la fábrica expone, sin importar su stack, para que los agentes verifiquen su trabajo.
_Avoid_: CI config, pipeline
