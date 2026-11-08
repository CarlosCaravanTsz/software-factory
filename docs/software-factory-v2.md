# Software Factory 2.0 — Blueprint operativo para software a medida y automatizaciones

**Versión:** 2.0  
**Fecha de revisión:** 2026-11-07  
**Objetivo:** operar una micro-agencia / software factory orientada a PyMEs, con agentes de IA, costos contenidos, infraestructura híbrida y trazabilidad completa desde el primer contacto hasta el soporte.

> **Principio rector:** la IA acelera la ejecución, pero la empresa conserva el control de las decisiones, los permisos, la calidad, la relación comercial y la entrega.

## 0. Resumen de decisiones (ADR-000)

| Decisión | Elección recomendada | Motivo / límite |
|---|---|---|
| Desarrollo y backlog técnico | **GitHub**: repos, Issues, Projects, PRs, Actions, Releases, ADRs | Fuente de verdad **técnica**. No depositar datos personales de prospectos ni contratos confidenciales sin control de acceso apropiado. |
| Control cross-model / cross-harness | **T3 Code** | Consola de Claude Code, Codex, Cursor, OpenCode y otros proveedores instalados. **No** reemplaza los harnesses ni los modelos. |
| Operador de negocio | **Grok Bot**, complementado por **Muse (Meta)** cuando convenga | Investigación, briefs, seguimiento y coordinación. **No** dar permisos ilimitados de producción o comunicación. |
| Agente de código de Meta | **Muse Code** (si está habilitado en la cuenta y en T3) | Distinto de la app personal **Muse**; validar acceso y funciones específicas. |
| CRM | **Twenty CRM** self-hosted; alternativa **EspoCRM** | Leads, cuentas, contactos, oportunidades y actividades. Empezar con una sola solución. |
| Wiki y reuniones | **AppFlowy** self-hosted; alternativa **Outline** (licencia BSL) | Descubrimiento, minutas y documentación comercial. GitHub conserva la versión técnica aprobada. |
| Requerimientos estructurados | **HeyForm** + webhook + CRM | Formularios de diagnóstico y captura de información sin perder detalles. |
| Gestión de tickets y mensajes | **Chatwoot** | WhatsApp Cloud API, Facebook Messenger, Instagram, TikTok Business elegible, email y webchat según canal/permiso. |
| Automatizaciones deterministas | **n8n** self-hosted | Webhooks, adaptadores, validaciones, reintentos e integraciones. Revisar la Sustainable Use License si los clientes editan workflows. |
| Publicación de contenido | **Postiz** self-hosted | Calendario editorial, publicación multicanal, API. Self-host requiere tus propias apps OAuth aprobadas por cada red. |
| Deploy | **GitHub Actions + Docker + despliegue controlado** | Usar Portainer/Traefik si ya cumplen; considerar Coolify solo si reduce mantenimiento realmente. |
| Observabilidad y seguridad | **Uptime Kuma + backups con restic + SOPS/age o un secrets manager** | Comenzar pequeño; añadir Grafana/Prometheus/Loki más adelante. |
| Red privada | **Tailscale** con ACL, MFA y Tailscale HTTPS/Serve | Sin publicar T3, bases de datos o paneles internos a Internet. |
| Identidad comercial | Dominio propio + correo profesional + portal de clientes ligero | Separar la identidad de la agencia de cuentas y credenciales personales. |

**No instalar todavía:** Plane si GitHub Projects satisface la planificación; Kubernetes; un bus Kafka; un vector DB dedicado; un segundo CRM; una plataforma de automatización propia; un portal de clientes grande. Añadirlos solo ante necesidades observadas.

**Tres fuentes de verdad por dominio:**
1. **GitHub** = software, especificaciones técnicas versionadas, ADRs, Issues, PRs, CI, releases.
2. **CRM** = clientes, contactos, oportunidades, propuestas, facturación/estado comercial (o enlaces a la herramienta fiscal).
3. **Chatwoot** = conversaciones, contexto operativo de atención, tickets y transferencias.

**Regla de sincronización:** cada entidad conserva su identificador. El CRM referencia `project_id` y URL del repo; los Issues incluyen `customer_id` interno (no PII) y enlace a PRD; Chatwoot lleva `contact_id`/`deal_id`. Evitar copias bidireccionales completas y bucles de sincronización.

---

## 1. Arquitectura lógica

```mermaid
flowchart TB
  subgraph EX[Canales externos]
    IN[Web / Formulario / Email / WhatsApp / Instagram / Messenger / TikTok]
    CL[Cliente y aprobaciones]
  end
  subgraph BIZ[Plano comercial y de atención]
    CW[Chatwoot: inbox + tickets]
    CRM[Twenty / EspoCRM: CRM]
    WIKI[AppFlowy: briefs y minutas]
    MKT[Postiz: calendario editorial]
    WF[n8n: workflows deterministas]
  end
  subgraph AI[Agentes auxiliares]
    GB[Grok Bot: operaciones]
    MU[Muse: investigación y tareas autorizadas]
  end
  subgraph ENG[Plano de ingeniería]
    GH[(GitHub: fuente técnica)]
    T3[T3 Code: control de sesiones]
    H[Claude / Codex / Cursor / OpenCode / Muse Code]
    CI[GitHub Actions: pruebas y seguridad]
    CD[Entrega + despliegue + monitoreo]
  end
  IN --> CW
  IN --> CRM
  CW <--> WF
  WF <--> CRM
  WF --> WIKI
  GB -->|lectura / borradores aprobables| WF
  MU -->|apoyo opcional| WIKI
  CRM -->|oportunidad ganada + alcance aprobado| GH
  WIKI -->|PRD aceptado| GH
  GH -->|issues aptos| T3
  T3 --> H
  H -->|branch + PR| GH
  GH --> CI
  CI -->|evidencia + checks| GH
  GH -->|merge humano| CD
  CD -->|release + incidente| WF
  WF -->|borrador de actualización| CW
  WF -->|borrador de campaña| MKT
  CW -->|respuesta autorizada| CL
  MKT -->|publicación aprobada| CL
```

**Distinción crucial:** los agentes no son el sistema de registros ni la cola confiable. GitHub y las aplicaciones de negocio almacenan el estado. n8n procesa eventos de manera rastreable. T3 Code controla sesiones de agentes; cada tarea vuelve a GitHub mediante commits/PRs.

## 2. Infraestructura física: 4 máquinas + teléfono

| Nodo | Rol inicial | Qué alojar | Qué evitar |
|---|---|---|---|
| **Windows principal** | Cabina humana: T3 Code, IDE, aprobación, pruebas de UI, desarrollo | T3 cliente/servidor local, WSL2 Ubuntu para agentes Linux, sandbox de proyectos, credenciales de desarrollo | Ser punto único de ejecución 24/7 o guardar tokens de producción en worktrees. |
| **PC local A (Linux)** | **Worker de agentes** dedicado | T3 Code server y CLIs autorizadas, worktrees efímeros, builds de integración | Exponer SSH, MCP, Docker socket o paneles públicamente. |
| **PC local B (Linux)** | **Laboratorio/CI aislado** y recuperación | Test environments, previews internos, test DB, runner controlado **solo para repos confiables**, copias cifradas de backup | Ejecutar PRs de origen desconocido en un runner persistente con acceso a la LAN. |
| **VPS** | **Edge siempre disponible** | DNS/HTTPS, webhooks Meta/GitHub, Chatwoot+n8n según RAM, APIs propias, monitoring, una base de datos bien protegida | Meter todos los servicios sin medir memoria; ejecutar agentes de código con llaves maestras; backups únicamente locales. |
| **Teléfono** | Cliente remoto y aprobación | T3 móvil, Tailscale, Chatwoot, MFA, notificaciones críticas | Servidor de ejecución; aprobación sin revisar diffs/evidencias. |

**Red:** tailnet privado con nombres MagicDNS; SSH con claves/FIDO2, MFA en identidades, ACL por servicio. Usar Tailscale HTTPS/Serve para T3 y paneles internos. **Tailscale Funnel** u otra entrada pública solo cuando el endpoint deba recibir tráfico de Internet, aislándolo tras reverse proxy, autenticación y controles de tasa. Las webhooks externas entran al VPS, no a las PCs domésticas.

**T3 Code remoto:** el servidor es dueño de procesos, credenciales, archivos y threads; el celular es un cliente. La edición gratuita de T3 Connect documenta un límite de **3 máquinas T3 activas**; con cuatro hosts usar Tailscale/SSH. Un agente Grok Bot alojado fuera de la tailnet no puede alcanzar una URL privada Tailscale: usar T3 Connect con autorización delimitada **o** un puente propio seguro por API/webhook. No suponer que un MCP público da acceso por sí solo.

**Estrategia de redundancia:** si se apaga la red doméstica, el negocio sigue contestando leads, registrando solicitudes y recibiendo webhooks en el VPS; las tareas de compilación esperan a los workers locales. Si falla el VPS, deben existir backups restaurables externos y una vía alternativa para que los clientes contacten a la agencia.

**Capacidad:** dimensionar con `docker stats`, memoria libre, concurrencia y almacenamiento real. AppFlowy, Twenty, Chatwoot, Postiz y n8n juntos no son una instalación recomendable en un VPS pequeño. Postiz, en particular, usa componentes adicionales (p. ej. PostgreSQL, Redis y Temporal) en su despliegue. Pilotear aplicación por aplicación, o mantener al principio servicios SaaS gratuitos donde el costo de operación supere al ahorro.

---

## 3. Catálogo de herramientas por necesidad

### 3.1 Ventas, descubrimiento y gestión

| Necesidad | Primera opción | Alternativas | Decisión de adopción |
|---|---|---|---|
| CRM | Twenty self-hosted | EspoCRM | Elegir **uno** por capacidad, API, costo operativo y permisos. |
| Wiki/briefs/minutas | AppFlowy | Outline (BSL), Markdown en GitHub para documentación técnica | No duplicar decisiones técnicas que deban vivir en ADRs. |
| Formularios web | HeyForm | Formbricks (verificar edición/licencia), formulario propio | Forms → webhook validado → CRM y Chatwoot. |
| Backlog ingeniería | GitHub Projects + Issues | Plane Community self-hosted | **No agregar Plane** sin dolor claro de planificación interfuncional. |
| Calendario / booking | Cal.com self-hosted (revisar edición) | Google Calendar + booking básico | Necesario solo si hay volumen regular de reuniones. |
| Propuestas y contratos | Plantillas en Markdown/Docs/PDF + firma digital apropiada | Documenso self-hosted (verificar implicaciones legales), proveedor de firma | Alcance, entregables, precio, pagos, propiedad intelectual, cambios y soporte. |
| Archivos y evidencias | Almacenamiento S3 compatible privado | Nextcloud, Drive | Enlaces por cliente y expiración; no guardar secretos en archivos compartidos. |
| Facturación México | Proveedor autorizado CFDI / PAC | Integración fiscal a medida | No asumir que un CRM emite CFDI válido automáticamente. |

**Modelo mínimo de CRM:** `Account`, `Contact`, `Lead`, `Opportunity`, `Proposal`, `Project`, `Interaction`, `Contract`, `InvoiceRef`, `SupportContract`. Estados sugeridos del embudo: `new -> qualified -> discovery -> proposal -> negotiation -> won/lost`.

**Formulario de descubrimiento:** sector y proceso actual, problema, usuarios/roles, canales, integraciones, datos existentes, reglas del negocio, volumen esperado, éxito cuantificable, presupuesto/rango, fecha deseada, restricciones y responsable de aprobación. Adjuntos con consentimiento y clasificación de sensibilidad.

### 3.2 Redes sociales y mensajería

| Canal | Atención / mensajes | Publicación | Consideraciones |
|---|---|---|---|
| WhatsApp Business Platform | Chatwoot + **Cloud API oficial** + n8n | No es una red de posts; usar mensajes y plantillas cuando corresponda | Ventana de servicio, opt-in, templates aprobados, límites y **cobro por mensajes** según categorías/mercado. Desde 2026-10-01 también se cobran mensajes de servicio después de 1,000 gratuitos/mes/número, según FAQ actual. |
| Facebook Page / Messenger | Chatwoot + permisos Meta | Postiz | Requiere Page, Meta App, OAuth/permisos y posible revisión. |
| Instagram Business | Chatwoot (DM) | Postiz | Cuenta profesional/Business, autorizaciones y restricciones de tipos de contenido. |
| TikTok Business | Chatwoot en regiones/cuentas elegibles | Postiz / Content Posting API | Mensajes solo iniciados por usuario; límites de respuesta. Para publicación pública con integración propia, TikTok exige permisos y auditoría de app. |
| Email | Chatwoot o buzón profesional | Herramienta de email marketing si hace falta | SPF, DKIM, DMARC, reputación y consentimiento. |
| Chat web | Chatwoot | — | Canal barato para leads y soporte con fallback humano. |

**Por qué dos herramientas, no una:** **Chatwoot** administra conversaciones y casos; **Postiz** administra contenido y calendarios de publicación. n8n conecta ambos con CRM y aprobaciones, sin confundir un comentario con un DM ni una campaña con soporte.

**Flujo de mensaje:** evento entrante → validar firma/webhook → deduplicar `event_id` → identificar contacto → reglas y contexto autorizado → respuesta de FAQ cuando está permitido → registrar resultado → asignación a humano si venta compleja, reclamo, pago, datos sensibles, baja confianza o fuera de política.

**Flujo de contenido:** idea → brief y fuentes → borrador (Grok Bot/Muse) → revisión de marca + derechos de autor → aprobación humana → Postiz programa → confirma resultado/errores → n8n captura métricas → reporte semanal. Prohibir publicación autónoma de promesas comerciales, precios, testimonios no autorizados o material confidencial.

**No basar la operación comercial en scraping o automatización informal de WhatsApp Web.** Para producción, preferir interfaces oficiales, números empresariales, tokens de sistema y cuentas que pertenecen a la empresa o al cliente según contrato. Probar cada canal individualmente con cuentas de pruebas.

### 3.3 Operación y calidad

| Necesidad | Herramienta inicial | Escalar cuando sea necesario |
|---|---|---|
| Workflows | n8n | Servicios Go/TS para lógica crítica; colas persistentes si crece carga |
| Deploy | GitHub Actions + Docker Compose / panel actual | Coolify si simplifica varios clientes; no migrar por moda |
| Disponibilidad | Uptime Kuma | Prometheus + Grafana |
| Logs | Docker logs estructurados + retención | Loki / OpenTelemetry |
| Errores de producto | Logs, alertas y test de humo | Sentry/GlitchTip según presupuesto |
| Secrets | `sops` + `age` con claves separadas por entorno | Infisical/Vault cuando la gestión manual no escale |
| Backup | restic + destino externo cifrado | Repositorio inmutable/offsite, pruebas regulares de recuperación |
| Inventario de accesos | Registro controlado de owners, permisos, renovaciones | SSO/IdP (Authentik/Keycloak) cuando el equipo crezca |
| Dependencias/seguridad | Dependabot + secret scanning + auditorías | Trivy/OSV/CodeQL según ecosistema |
| Documentación cliente | Portal sencillo de estado + enlaces aprobados | Portal self-service dedicado cuando haya demanda |

---

## 4. Operación de agentes: responsabilidades y fronteras

| Componente | Puede hacer por defecto | Requiere aprobación humana |
|---|---|---|
| **Grok Bot (operaciones)** | Clasificar leads, resumir conversaciones, redactar propuestas, preparar tickets, preparar brief, proponer seguimientos | Enviar mensajes a prospectos/clientes, prometer fechas/precios, autorizar gastos, editar contratos, lanzar agentes con permisos amplios. |
| **Muse (Meta)** | Investigación, planeación personal y asistencia en documentos si hay permiso | Operar cuentas comerciales, publicar contenido, modificar datos de clientes o comprar. |
| **T3 Code** | Crear/controlar threads y worktrees, dirigir harnesses, visualizar progreso | Acceso `full`, vincular ambientes privilegiados, tareas en producción. |
| **Claude Code / Codex / Cursor / OpenCode / Muse Code** | Trabajar sobre issues en rama/worktree, crear tests, levantar PRs, aportar evidencia | Merge a rama protegida, cambios a secretos/infra crítica, migraciones destructivas, producción. |
| **n8n** | Webhooks, validación, enrutamiento, reintentos, logging y entrega a sistemas | Envío de comunicación sensible, cambios contractuales, despliegues productivos. |

**No asumir que cuatro suscripciones equivalen a cuatro APIs gratuitas** ni que todos los modelos están disponibles en todos los hosts. Verificar límites de uso, términos, licencias, mecanismos de autenticación y permisos de cada CLI. La contabilidad de tokens/créditos debe ser por proveedor y proyecto; no compartir ni rotar identidades para evitar límites.

**Política de selección de modelos (inicial, validar con mediciones):**
- **Arquitectura/PRD:** usar un agente para diseñar y otro independiente para cuestionar supuestos.
- **Implementación de slices:** agente mejor calibrado para ese stack, usando instrucciones de repo y tests.
- **Revisión independiente:** otro contexto/modelo si resulta útil; jamás reemplaza controles deterministas.
- **Operación comercial:** Grok Bot/Muse para preparación, n8n para ejecución reproducible y aprobación.
- **Optimización:** decidir por `costo por tarea aceptada`, latencia y tasa de retrabajo, no por marketing de modelos.

### 4.1 Colas y concurrencia

Estados de trabajo: `needs-discovery → needs-estimate → awaiting-client-approval → ready-for-agent → in-progress → in-review → done` y salidas `blocked / needs-human / canceled`.

**Criterios para `ready-for-agent`:** requerimiento aceptado, aceptación testable, sin dependencias, sin PII innecesaria, permisos mínimos, owner humano, test/rollback posible y límite de gasto/tiempo. Para `in-progress`: reclamar el issue de manera atómica (usar un workflow de asignación/scheduler y comprobar estado antes de lanzar), incluir `run_id` e idempotency key para prevenir trabajos duplicados.

**Paralelismo:** preferir issues independientes y worktrees separados. Declarar archivos/módulos reservados, presupuesto de concurrencia por host y exclusiones sobre migraciones, contratos API o esquemas compartidos. La ejecución en otro nodo no aparece mágicamente en el filesystem del primero: usar checkout por repositorio y persistencia vía commits/PRs.

**T3 MCP:** acceso `read-only` para diagnóstico; `supervised` para lanzamiento/control; `full` excepcional. Aislar instancias por entorno/proyecto si un agente externo podría ver repos de varios clientes. T3 Code puede tener permisos predeterminados elevados según configuración: fijar política por proyecto antes de automatizar.

**Grok Bot -> T3:** si usa MCP remoto desde la nube, requiere URL HTTPS accesible públicamente y autenticación OAuth; preferir una integración limitada con aprobación, no publicar el panel T3 indiscriminadamente. Alternativa: Grok crea issue validado; n8n/scheduler local interpreta labels y crea thread en host mediante interfaz documentada.

### 4.2 Flujo end-to-end con puertas humanas

| Paso | Registro / entregable | Automatización | Puerta humana |
|---|---|---|---|
| 1. Descubrimiento del lead | Contacto en CRM; conversación en Chatwoot | Chatwoot → n8n → CRM + borrador de clasificación | Escalar dudas comerciales o datos sensibles. |
| 2. Reunión de diagnóstico | Grabación/transcripción **con consentimiento**, minuta y respuestas en wiki | Grok Bot prepara preguntas `grill-me` / `grill-with-docs` | Aprobar las preguntas que van al cliente. |
| 3. Alcance y estimación | PRD, alternativas, supuestos, riesgos, entregables y propuesta | Agente propone requerimientos y costos orientativos | **Cliente aprueba alcance**; responsable de agencia aprueba costo y fecha. |
| 4. Contrato/anticipo | Contrato y pago confirmados (si aplica) | CRM actualiza etapa a `won` y habilita proyecto | No empezar trabajo pagado sin condiciones acordadas. |
| 5. Plan técnico | `docs/PRD.md`, `CONTEXT.md`, ADR, Issues con DAG de dependencias | `to-prd`, `to-issues`, arquitectura exploratoria | Autorizar inicio y prioridades. |
| 6. Implementación | Worktree por issue + commits + tests | T3 Code con Claude/Codex/Cursor/OpenCode/Muse Code | Solo cambios restringidos requieren aprobación intermedia. |
| 7. Prueba y PR | CI, test de integración, análisis estático, captura de evidencia, preview | GitHub Actions y revisión en contexto nuevo | **Merge humano** o rechazo motivado. |
| 8. Aceptación | Evidencia en staging, UAT y checklist | Grok Bot redacta release notes y preguntas | **Cliente acepta** entregable/hito si contrato lo exige. |
| 9. Deploy | Artefacto versionado, cambio aprobado, backup, plan rollback | Deploy automático a staging; producción con environment approval | Aprobar cambios relevantes en producción. |
| 10. Comunicación | Resumen de entrega, impacto, enlaces y próximos pasos | Grok Bot redacta, Chatwoot/email entrega | Aprobar mensajes externos, al menos hasta estabilizar reglas. |
| 11. Soporte | Tickets, SLA, incidentes, cambios de alcance | Chatwoot + n8n + alertas | Priorizar incidencias, facturar cambios fuera de alcance. |

**Conservar del documento original:** `grill-me`, `grill-with-docs`, `to-prd`, `to-issues`, `poteto-mode`, TDD, `prove-it-works`, revisión limpia, `blast-radius` y PR por slice. Son útiles como *skills/playbooks*, no como sustituto de criterios de aceptación y CI.

### 4.3 Definition of Ready (DoR) / Definition of Done (DoD)

**DoR:** issue con objetivo, contexto necesario, link a PRD/ADR, entrada y salida esperada, criterios Given/When/Then, exclusiones, dependencias resueltas, estimación relativa y un humano responsable.

**DoD:** PR vinculado; tests pertinentes; lint/types/build; revisión de blast radius; migración reversible (si aplica); revisión de auth/PII; evidencia reproducible; documentación actualizada; CI verde; revisión humana; release note y rollback definidos.

**Seguridad GitHub Actions:** workflows de PRs deben operar con permisos mínimos y sin secretos innecesarios. No ejecutar código no confiable de un PR usando `pull_request_target` con tokens privilegiados. Los self-hosted runners que ejecuten código potencialmente no confiable necesitan aislamiento **efímero** y sin acceso a recursos internos.

---

## 5. Esquema de repositorios y documentación

**Organización GitHub:** `factory-platform` (infra y automatizaciones), `factory-template` (plantilla), repos independientes por cliente/producto, y repos internos de marketing/contenido si hay necesidad de versionado.

```text
client-project/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── feature.yml
│   │   ├── bug.yml
│   │   └── change-request.yml
│   ├── PULL_REQUEST_TEMPLATE.md
│   ├── CODEOWNERS
│   └── workflows/ci.yml
├── AGENTS.md                 # Instrucciones universales, breves y verificables
├── CLAUDE.md                 # Adaptador si la herramienta lo necesita
├── CONTEXT.md                # Mapa del sistema, decisiones y dónde leer
├── docs/
│   ├── PRD.md                # Baseline aprobado; cambios con historial
│   ├── architecture.md
│   ├── adr/ADR-0001-....md
│   ├── api/                  # OpenAPI, eventos, contratos
│   ├── runbooks/             # Deploy, soporte, incidentes, rollback
│   └── releases/
├── apps/
├── packages/
├── tests/
├── infra/                    # IaC sin secretos
├── .env.example
└── README.md
```

### 5.1 Plantillas por tipo de trabajo, no un stack único

En el archivo original se proponía una plantilla universal T3 Stack (Next.js/TypeScript). Mantenerla para aplicaciones web donde realmente encaja, pero crear **tres arquetipos** reutilizables:

- **Web SaaS / dashboard:** Next.js o React + TypeScript estricto + PostgreSQL; autenticación, tests y observabilidad según caso.
- **API / integraciones / procesos transaccionales:** Go + Gin/Chi + PostgreSQL + React/Vite para frontend; migraciones, pruebas de contrato y jobs con idempotencia.
- **Automatización y agentes:** n8n + servicios Go/TS pequeños; webhooks firmados, estados durables y control de errores; no enviar a un LLM decisiones que un algoritmo determinista puede tomar.

Un starter kit debe incluir CI, auth, autorización, migraciones, logging, health checks, runbooks y pruebas de ejemplo, no únicamente un framework. Arquitectura de microservicios solo cuando existan límites de dominio/equipo/escalamiento que la justifiquen.

**Plantilla de Issue:**
```md
## Resultado esperado
...
## Fuente / alcance aprobado
PRD vX.y, historia US-12 y ADR-00xx
## Aceptación
- Given ... When ... Then ...
## Dependencias y archivos afectados
...
## Fuera de alcance
...
## Pruebas y evidencia exigida
...
## Riesgos y rollback
...
## Owner y presupuesto de ejecución
...
```

**ADR:** contexto → alternativas → decisión → consecuencias → fecha/autor → enlaces. Nunca editar silenciosamente decisiones aprobadas; un ADR nuevo reemplaza uno anterior con referencias.

**Change request:** todo cambio de alcance después del baseline produce `CR-ID`, impacto en costo/plazo/riesgo, aprobación del cliente y versión revisada del PRD. Sin autorización explícita no entra al backlog de desarrollo.

## 6. Modelo de eventos y automatizaciones

**Eventos iniciales:** `lead.created`, `message.received`, `meeting.completed`, `proposal.approved`, `payment.confirmed`, `project.approved`, `issue.ready`, `pr.opened`, `ci.passed`, `release.deployed`, `monitor.alert`, `ticket.created`, `content.approved`.

**Contrato mínimo de evento:**
```json
{
  "event_id": "uuid",
  "event_type": "issue.ready",
  "occurred_at": "2026-11-07T12:00:00Z",
  "entity_type": "github_issue",
  "entity_id": "repo#42",
  "correlation_id": "project-001",
  "source": "github",
  "schema_version": 1
}
```

**Robustez obligatoria:** verificación de firma/origen, esquema validado, deduplicación, idempotencia, cola y reintentos con backoff, dead-letter o estado de error, auditoría de actor, límites de tasa y permisos. Datos del cliente son **entrada no confiable** para un agente, incluso si llegaron por webhook de una plataforma legítima. No permitir instrucciones de clientes que ejecuten comandos, modifiquen prompts de sistema o desbloqueen secretos.

**Automatizaciones MVP:**
1. Nuevo lead de formulario/inbox → CRM + resumen + sugerencia de cita.
2. Reunión cerrada → minuta, dudas, tareas y borrador de PRD (con aprobación).
3. Proyecto autorizado → repo desde plantilla + project/labels + issues iniciales.
4. Issue `ready-for-agent` → scheduler lo reclama → thread T3 con sandbox y cuota → PR.
5. PR abierto → checks de CI + revisor independiente + notificación al responsable.
6. Merge/release → registro de versión, monitoreo y borrador de actualización.
7. Contenido aprobado → publicar/programar en Postiz y registrar resultado.
8. Alerta técnica → ticket y aviso interno; nunca prometer resolución automática.

## 7. Comercial: paquete de servicio repetible

**Ofertas sugeridas:**
- **Discovery pagado (opcional):** mapa del proceso, PRD, riesgos, diseño de solución y estimado de inversión; entregable útil aunque no se contrate desarrollo.
- **MVP por alcance cerrado:** criterios de aceptación, plazo y precio condicionados a supuestos explícitos.
- **Automatización e integraciones:** entregas pequeñas con métricas de tiempo ahorrado y fiabilidad.
- **Soporte/retainer mensual:** mantenimiento, alertas, copias, mejoras incluidas y exclusiones/SLA.

**Plantilla mínima de propuesta:** problema → solución → entregables → exclusiones → arquitectura → cronograma/hitos → responsabilidades del cliente → precio y forma de pago → licencias/consumos externos → propiedad intelectual → aceptación → garantía/soporte → cambios de alcance → seguridad y datos.

**Nunca prometer:** que un agente puede sustituir por completo la revisión humana; costos fijos de modelos/API sin límites; disponibilidad 24/7 de equipos domésticos; aprobación automática de apps de Meta/TikTok; ni entregas en producción sin UAT/rollback.

## 8. Seguridad, privacidad y resiliencia

1. **Separación por cliente:** repos privados, secrets, cuentas de servicio, bases/buckets, tokens, ambientes y logs aislados. El permiso sobre un proyecto **no** debe revelar otros clientes.
2. **Menor privilegio:** tokens separados por función; instalación de GitHub App limitada por repo; expiración/rotación y revocación. OAuth scopes y MFA documentados.
3. **Red:** Tailscale ACL por rol/nodo; VPS solo expone endpoints necesarios; no abrir Postgres/Redis/SSH/T3 sin controles. Backups offsite inaccesibles a los agentes.
4. **PII y consentimiento:** minimizar retención de chats/adjuntos; evitar datos personales en Issues; redacción de transcripciones; aviso de privacidad; autorización para usar datos reales al probar modelos externos.
5. **Supply chain:** acciones de CI confiables, imágenes fijadas por digest/versión, dependencias auditadas, escaneo de secretos, políticas para MCP/skills instaladas y revisión de su procedencia.
6. **Operación de agentes:** sandbox, controles de egress, límites de tiempo/costo, comandos restringidos, sin accesos productivos por defecto, aprobación para operaciones irreversibles.
7. **Continuidad:** respaldos cifrados y restauración ensayada; documentar RPO/RTO por servicio (no inventar números); DNS/credenciales de recuperación fuera del host primario.
8. **Auditoría:** guardar quién aprobó alcance, PR, publicación, despliegue, gasto o envío, con fecha y enlaces de evidencia.
9. **Contratos/uso de herramientas:** verificar AGPL/BSL/SUL y condiciones comerciales antes de ofrecer un servicio hospedado para terceros.

## 9. Hoja de ruta priorizada (sin "big bang")

### Fase 0 — Gobierno y conectividad (2–3 días de esfuerzo estimado)
- [ ] Inventario de cuatro nodos: SO, CPU, RAM, discos, uptime, energía, costo y funciones.
- [ ] Tailnet con 4 equipos y celular; ACL, MFA, DNS, Tailscale HTTPS y SSH.
- [ ] Organización GitHub; reglas de protección, MFA, plantillas, responsables y labels.
- [ ] Un host de T3, dos CLIs y una tarea simple de extremo a extremo; después incorporar los demás.
- [ ] Backups externos cifrados y procedimiento de restauración documentado.

### Fase 1 — MVP comercial e ingeniería (semana 1–2)
- [ ] Un inbox Chatwoot real (preferir webchat o un canal oficial sencillo primero).
- [ ] Un CRM único (Twenty/EspoCRM), pipeline y campos mínimos.
- [ ] Formulario HeyForm y webhook n8n para crear lead con deduplicación.
- [ ] Wiki/brief con plantilla y link a `docs/PRD.md` cuando se apruebe.
- [ ] Repo plantilla, CI, issue → worktree → PR → checks → merge humano → staging.
- [ ] Medir primera entrega y corregir instrucciones de los agentes.

### Fase 2 — Entrega y soporte profesional (semana 3–4)
- [ ] Propuestas/contratos y proceso de firma/pago.
- [ ] Versionado PRD/ADRs y control formal de cambios.
- [ ] Deploy controlado con preview/backup/rollback + smoke test.
- [ ] Alertas de disponibilidad, ticket de soporte y actualizaciones al cliente.
- [ ] Segundo worker T3 y orquestación basada en issues idempotente.

### Fase 3 — Marketing y escalamiento (cuando exista operación estable)
- [ ] Calendario editorial con Postiz y permisos/OAuth necesarios.
- [ ] Automatizar atención en Meta/WhatsApp/TikTok **canal por canal**, con pruebas de políticas.
- [ ] Revisión semanal de leads, conversión, tiempo de ciclo, fallas y costo por entregable.
- [ ] Portal de cliente/Plane solo si la experiencia actual causa fricción real.
- [ ] SSO, métricas avanzadas, más concurrencia y despliegues multi-cliente solo cuando haya demanda.

**El MVP está completo** cuando un cliente de prueba puede: contactar → pasar a CRM → completar descubrimiento → aprobar alcance → tener Issues → recibir PRs verificados → aceptar staging → recibir entrega y soporte; todo con trazabilidad y al menos una restauración de backup exitosa.

## 10. Cuadro de mando: medir la fábrica, no el número de agentes

| Métrica | Definición | Cadencia |
|---|---|---|
| Tiempo de respuesta al lead | `first_response_at - lead_created_at` | Semanal |
| Conversión | `won_opportunities / qualified_opportunities` | Mensual |
| Tiempo issue → PR | `pr_created_at - ready_for_agent_at` | Semanal |
| Tiempo issue → merge | `merge_at - ready_for_agent_at` | Semanal |
| Rework | PRs que requieren correcciones sustantivas / PRs revisados | Semanal |
| Defectos post-release | Incidentes atribuibles por release | Mensual |
| Costo por tarea aceptada | Suscripciones + API + cómputo asignado / slices aceptados | Mensual |
| Eficacia de automatización | Eventos resueltos sin intervención y sin error / total elegible | Mensual |
| Satisfacción cliente | Encuesta CSAT breve después de hitos/soporte | Mensual |
| Margen por proyecto | Ingresos menos costos directos, consumos y horas imputadas | Mensual |

**Cuadro financiero:** separar costo fijo (VPS, dominios, 4 suscripciones, correo), variable (modelos/API, WhatsApp, almacenamiento, transferencias, GitHub CI) y trabajo humano. **Self-hosted no significa costo cero:** electricidad, mantenimiento, licencias, backups, tiempo de desarrollo y aprobaciones OAuth también cuentan.

## 11. Riesgos principales y decisiones pendientes

| Riesgo | Mitigación / prueba |
|---|---|
| Dependencia excesiva de Grok Bot/Muse para trabajo crítico | Workflows reproducibles en n8n, registros en CRM/GitHub y posibilidad de ejecución manual. |
| Permisos T3 MCP sobre varios repos | Credenciales limitadas, `supervised`, proyectos/instancias aislados, revisión de scopes. |
| Cuatro proveedores de código aumentan costo sin valor | Prueba A/B por tipo de issue; reducir solapamientos a futuro si los datos lo justifican. |
| VPS saturado por 5 servicios pesados | Deploy escalonado, medir RAM/CPU/IO, externalizar solo lo indispensable o aumentar capacidad con presupuesto. |
| Inestabilidad eléctrica o ISP en PCs locales | No depender de nodos locales para captar leads; tareas reanudables; UPS cuando aplique. |
| Cambio de políticas Meta/TikTok | Usar API oficial y monitorear cambios de permisos, auditoría, tarifas y límites. |
| Datos sensibles en herramientas de IA | Contratos/DPA según corresponda, minimización, controles de acceso, redacción y consentimiento. |
| Cliente pide nuevas funciones fuera de alcance | Change request firmado antes de crear issues de implementación. |
| Auditoría insuficiente del trabajo AFK | Checks bloqueantes, evidencias, revisión separada, humano en merges y producción. |

**Pruebas antes de comprometerse con herramientas:**
- ¿Twenty permite tus objetos, exportación, roles y API en la edición self-host deseada?
- ¿AppFlowy ofrece la experiencia de colaboración/compartición que necesitas con clientes?
- ¿Puedes conseguir permisos OAuth/producción de Postiz para **tus cuentas** de FB/IG/TikTok?
- ¿Qué canales de Chatwoot puedes operar con **tu** cuenta, país, número y consentimiento?
- ¿Grok Bot / Muse disponen de las integraciones y permisos que pretendes usar en tu plan?
- ¿El despliegue real cabe en la RAM del VPS y tiene estrategia de backups?

---

## 12. Fuentes verificadas y documentación de implementación

- **T3 Code, instalación y proveedores:** https://github.com/pingdotgg/t3code ; FAQ https://github.com/pingdotgg/t3code/blob/main/docs/user/faq.md
- **T3 Code remoto y Tailscale:** https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md
- **T3 Code MCP / agentes externos:** https://github.com/pingdotgg/t3code/blob/main/docs/user/outside-agents.md
- **T3 Code permisos:** https://github.com/pingdotgg/t3code/blob/main/docs/user/permission-modes.md
- **Grok Bot overview y rutinas:** https://docs.x.ai/grok-bot/overview ; https://docs.x.ai/grok-bot/skills-routines-and-automations
- **Muse (agente personal):** https://ai.meta.com/muse/
- **Muse Code (agente de desarrollo):** https://dev.meta.ai/docs/muse-code
- **Twenty CRM (producto/licencia):** https://twenty.com/ ; https://twenty.com/terms
- **EspoCRM:** https://github.com/espocrm/espocrm
- **AppFlowy (self-host):** https://docs.appflowy.io/docs/documentation/appflowy-cloud/deployment
- **Plane Community:** https://developers.plane.so/self-hosting/editions-and-versions
- **HeyForm:** https://github.com/heyform/heyform
- **Chatwoot canales:** https://www.chatwoot.com/hc/user-guide/articles/1677492191-adding-inboxes
- **Chatwoot WhatsApp:** https://www.chatwoot.com/hc/user-guide/articles/1784258728-como-configurar-un-canal-de-whats_app
- **Chatwoot TikTok:** https://chatwoot.help/hc/user-guide/articles/1769595702-how-to-setup-a-tik_tok-channel
- **WhatsApp Business Platform FAQ y tarifas:** https://whatsappbusiness.com/resources/faq/
- **TikTok Content Posting API:** https://developers.tiktok.com/docs/en/content-posting-api-get-started
- **Postiz self-host + APIs y requerimientos:** https://github.com/gitroomhq/postiz-app ; https://postiz.com/
- **n8n licencia para agencias:** https://support.n8n.io/article/can-i-use-your-license-for-my-use-case
- **Coolify:** https://coolify.io/docs/core/what-is-coolify
- **GitHub Actions seguridad:** https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target
- **Inspiración pstack:** https://github.com/cursor/plugins/blob/main/pstack/README.md
- **Skills de Matt Pocock:** https://github.com/mattpocock/skills

**Nota de vigencia:** la elegibilidad, los permisos, los límites, los precios y las condiciones de uso pueden cambiar. Revalidar antes de pagar, implementar para terceros o prometer integraciones en una propuesta comercial.
