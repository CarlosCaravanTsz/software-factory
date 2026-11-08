# Software Factory 2.0: blueprint unificado (ingeniería, negocio, diseño y contenido)

Une el Blueprint operativo 2.0 con la capa de diseño UI y la fábrica de contenido (foto → cards y reels). Incluye infraestructura completa, fuentes de verdad, procesos con puertas humanas, inventario de herramientas, contradicciones resueltas y despliegue por fases. Revisado el 7 nov 2026.

## Contenido

- [Principio y fuentes de verdad](#principio-y-fuentes-de-verdad)
- [Infraestructura completa: vista general](#infraestructura-completa-vista-general)
  - [Detalle: negocio, agentes e ingeniería](#detalle-negocio-agentes-e-ingenieria)
  - [Detalle: contenido y diseño conectados](#detalle-contenido-y-diseno-conectados)
  - [Detalle: hosts, red y operación](#detalle-hosts-red-y-operacion)
- [Proceso de punta a punta](#proceso-de-punta-a-punta)
- [Equipo de agentes](#equipo-de-agentes)
- [Contradicciones resueltas](#contradicciones-resueltas)
- [Inventario de herramientas](#inventario-de-herramientas)
- [Despliegue por fases](#despliegue-por-fases)
- [Fábrica de contenido y diseño (detalle)](#fabrica-de-contenido-y-diseno-detalle)
- [Flujo completo e2e](#flujo-completo-e2e)
- [Conclusiones](#conclusiones)
- [Herramientas evaluadas](#herramientas-evaluadas)
- [HeroUI Pro con agentes](#heroui-pro-con-agentes)
- [Aura vs v0, Stitch y Framer](#aura-vs-v0-stitch-y-framer)
- [Alternativas self-hosted](#alternativas-self-hosted)
- [Flujo foto → card](#flujo-foto-card)
- [Variantes y costo mensual](#variantes-y-costo-mensual)
- [Qué automatizan tus agentes](#que-automatizan-tus-agentes)
- [Videos tipo TikTok y Reels](#videos-tipo-tiktok-y-reels)
  - [Herramientas por categoría](#herramientas-por-categoria)
  - [Self-hosted para video](#self-hosted-para-video)
  - [Formatos que funcionan para seguridad](#formatos-que-funcionan-para-seguridad)
  - [Flujo de un reel de producto (15–30 s)](#flujo-de-un-reel-de-producto-1530-s)
- [Fuentes](#fuentes)

## Principio y fuentes de verdad

> **Principio rector (blueprint):** La IA acelera la ejecución, pero la empresa conserva el control de las decisiones, los permisos, la calidad, la relación comercial y la entrega. Los agentes no son sistema de registro ni cola confiable.

| Dominio | Fuente de verdad | Qué guarda |
| --- | --- | --- |
| Software | GitHub | Repos, PRD, ADRs, Issues, PRs, CI, releases y plantillas de marketing (HTML, HyperFrames, prompts) |
| Comercial | CRM único (Twenty, o EspoCRM) | Cuentas, contactos, oportunidades, propuestas, estado de facturación |
| Atención | Chatwoot | Conversaciones, tickets y leads que llegan por el CTA de WhatsApp de los reels y cards |
| Contenido publicado | Postiz | Calendario editorial y resultado de cada publicación |
| Archivos binarios | Almacenamiento S3 compatible privado | Fotos originales, recortes, PNG y MP4 finales, por SKU y versión |

Regla de sincronización: cada entidad conserva su id. CRM guarda `project_id` y URL del repo; Issues llevan `customer_id` sin PII; Chatwoot lleva `contact_id` y `deal_id`; cada pieza de contenido lleva `sku` y `campaign_id`. Sin copias bidireccionales completas.

## Infraestructura completa: vista general

```mermaid
flowchart TD
  n_ext(["Canales externos<br/><small>Web, HeyForm, email, WhatsApp Cloud API, Instagram, Messenger, TikTok, cliente que aprueba</small>"])
  n_biz["Plano negocio y atención<br/><small>Chatwoot · CRM · AppFlowy · n8n</small>"]
  n_ai["Plano agentes IA<br/><small>Grok Bot (equipo de bots) · Muse opcional</small>"]
  n_eng["Plano ingeniería<br/><small>GitHub · T3 Code · Claude/Codex/Cursor/OpenCode/Muse Code · Actions</small>"]
  n_dsg["Plano diseño<br/><small>HeroUI Pro + MCP y skills · Stitch/v0 · Aura para landings</small>"]
  n_cnt["Fábrica de contenido<br/><small>rembg · Nano Banana · plantillas HTML → PNG · Kling/Veo · ElevenLabs · WhisperX · HyperFrames</small>"]
  n_pub["Publicación<br/><small>Postiz (Meta Business Suite como respaldo)</small>"]
  n_run["Deploy y runtime<br/><small>Docker en VPS (edge) y PCs locales · Portainer/Traefik</small>"]
  n_net{"Red privada Tailscale<br/><small>ACL, MFA, MagicDNS, HTTPS/Serve</small>"}
  n_ops(["Observabilidad, backups y secretos<br/><small>Uptime Kuma · restic offsite · SOPS/age</small>"])
  n_ext -- "mensajes y leads" --> n_biz
  n_biz -- "contexto autorizado" --> n_ai
  n_ai -. "borradores aprobables" .-> n_biz
  n_biz -- "proyecto ganado + PRD" --> n_eng
  n_dsg -- "Design System + DESIGN.md" --> n_eng
  n_dsg -- "brand kit" --> n_cnt
  n_ai -- "guiones y copy" --> n_cnt
  n_cnt -- "piezas aprobadas" --> n_pub
  n_pub -- "posts y reels" --> n_ext
  n_eng -- "merge humano → deploy" --> n_run
  n_run --> n_ops
  n_net -. "acceso privado" .-> n_run
  n_ops -. "alertas → tickets" .-> n_biz
```

Colores: azul es sistema de registro u operación, amarillo es borde (canales, red, operación) y cian son planos asistidos por IA. Cada plano tiene su diagrama de detalle abajo.

### Detalle: negocio, agentes e ingeniería

```mermaid
flowchart TD
  n_in(["Entrada<br/><small>HeyForm, webchat, WhatsApp, DMs</small>"])
  n_cw["Chatwoot<br/><small>Inbox y tickets</small>"]
  n_n8n["n8n<br/><small>Valida firma, deduplica event_id, enruta</small>"]
  n_crm["CRM<br/><small>new → qualified → discovery → proposal → won/lost</small>"]
  n_wiki["AppFlowy<br/><small>Briefs y minutas</small>"]
  n_gb[/"Grok Bot<br/><small>Clasifica, resume, redacta propuestas y PRD</small>"/]
  n_gh["GitHub<br/><small>PRD, ADR, Issues ready-for-agent</small>"]
  n_t3["T3 Code<br/><small>Threads y worktrees por issue</small>"]
  n_h["Harnesses<br/><small>Claude Code, Codex, Cursor, OpenCode, Muse Code</small>"]
  n_ci["GitHub Actions<br/><small>Tests, lint, seguridad, evidencia</small>"]
  n_hm{"Merge humano"}
  n_cd(["Deploy staging → producción<br/><small>Con aprobación de environment</small>"])
  n_in --> n_cw
  n_cw --> n_n8n
  n_n8n --> n_crm
  n_n8n --> n_wiki
  n_gb -. "borradores" .-> n_n8n
  n_crm -- "won + alcance" --> n_gh
  n_wiki -- "PRD aceptado" --> n_gh
  n_gh -- "issue apto" --> n_t3
  n_t3 --> n_h
  n_h -- "branch + PR" --> n_gh
  n_gh --> n_ci
  n_ci --> n_hm
  n_hm --> n_cd
  n_cd -. "release o incidente" .-> n_n8n
```

### Detalle: contenido y diseño conectados

```mermaid
flowchart TD
  n_dsys["HeroUI Design System<br/><small>Tokens, logo, fuentes → DESIGN.md en GitHub</small>"]
  n_tpl["Repo marketing-templates<br/><small>Plantillas HTML de cards + composiciones HyperFrames</small>"]
  n_s3["Almacenamiento S3 privado<br/><small>Fotos por SKU y versiones</small>"]
  n_trig{"n8n: producto nuevo o campaña"}
  n_gen["Generación<br/><small>rembg · Nano Banana o ComfyUI · Kling/Veo · ElevenLabs · WhisperX</small>"]
  n_rend["Render<br/><small>Playwright → PNG · HyperFrames → MP4</small>"]
  n_ok[/"Aprobación de Carlos"/]
  n_pz["Postiz<br/><small>Programa en IG, FB, TikTok</small>"]
  n_lead(["CTA WhatsApp → Chatwoot → CRM<br/><small>Lead con campaign_id</small>"])
  n_dsys --> n_tpl
  n_s3 --> n_trig
  n_trig --> n_gen
  n_tpl --> n_rend
  n_gen --> n_rend
  n_rend -. "guarda versión" .-> n_s3
  n_rend --> n_ok
  n_ok -- "content.approved" --> n_pz
  n_pz -- "métricas a n8n" --> n_lead
```

### Detalle: hosts, red y operación

```mermaid
flowchart TD
  n_tn{"Tailnet Tailscale<br/><small>ACL por servicio, MFA, SSH con llaves</small>"}
  n_win["Windows principal<br/><small>Cabina humana: T3, IDE, revisión, pruebas UI</small>"]
  n_pa["PC local A (Linux)<br/><small>Worker de agentes: T3 server, worktrees, builds; render de cards y HyperFrames</small>"]
  n_pb["PC local B (Linux)<br/><small>Lab/CI aislado, previews, test DB, copias cifradas</small>"]
  n_gpu{"Caja GPU (opcional, no todavía)<br/><small>ComfyUI, Wan/LTX solo si hay GPU de 16–24 GB</small>"}
  n_vps["VPS (edge 24/7)<br/><small>Traefik, webhooks Meta/GitHub, Chatwoot, n8n, Postiz según RAM, Uptime Kuma</small>"]
  n_ph[/"Teléfono S23 Ultra<br/><small>T3 móvil, Chatwoot, MFA, aprobaciones</small>"/]
  n_saas(["SaaS/API externos<br/><small>GitHub, Grok Bot, Nano Banana, Kling/Veo, ElevenLabs, WhatsApp Cloud API</small>"])
  n_bk(["Backups offsite restic + SOPS/age<br/><small>Inaccesibles para los agentes</small>"])
  n_tn --> n_win
  n_tn --> n_pa
  n_tn --> n_pb
  n_tn --> n_vps
  n_tn --> n_ph
  n_tn -.-> n_gpu
  n_saas -- "webhooks públicos solo al VPS" --> n_vps
  n_vps --> n_bk
  n_pb --> n_bk
```

Si cae la red de casa, el VPS sigue recibiendo leads y webhooks; builds y renders esperan a los workers. T3 Connect gratis documenta un límite de 3 máquinas activas: con 4 hosts usar Tailscale/SSH (dato del blueprint, no verificado de nuevo).

## Proceso de punta a punta

| Paso | Registro | Automatización | Puerta humana |
| --- | --- | --- | --- |
| 1. Lead | CRM + Chatwoot | Chatwoot → n8n → CRM + clasificación | Dudas comerciales o datos sensibles |
| 2. Diagnóstico | Minuta en AppFlowy | Grok Bot prepara preguntas grill-me | Aprobar preguntas al cliente |
| 3. Alcance | PRD + propuesta | Agente propone requerimientos y costos | Cliente aprueba alcance; tú costo y fecha |
| 4. Contrato | CRM en won | Habilita proyecto | Sin trabajo pagado sin condiciones |
| 5. Plan técnico | PRD, CONTEXT, ADR, Issues | to-prd, to-issues; Design System HeroUI del cliente | Autorizar inicio |
| 6. Build | Worktree + commits + tests | T3 Code con harnesses + skills de UI | Solo cambios restringidos |
| 7. PR | CI + preview + evidencia | Actions + revisor independiente | Merge humano |
| 8. Aceptación | Staging + UAT | Release notes en borrador | Cliente acepta |
| 9. Deploy | Artefacto versionado + rollback | Staging automático | Aprobar producción |
| 10. Comunicación | Resumen de entrega | Borrador, entrega por Chatwoot o email | Aprobar mensajes externos |
| 11. Soporte | Tickets y SLA | Chatwoot + n8n + alertas | Priorizar y cobrar fuera de alcance |
| 12. Marketing | Pieza en S3 + post en Postiz | Fábrica de contenido + n8n | Aprobar fidelidad, precio y textos |

## Equipo de agentes

| Agente | Rol | Dónde encaja |
| --- | --- | --- |
| Goku | Chief of staff | Coordinación y seguimiento del pipeline comercial |
| Makima | PM | Pasos 2–5: preguntas, PRD, Issues y prioridades |
| Arquitecto | Arquitectura | ADRs y plan técnico; otro agente cuestiona supuestos |
| Stark | Lead engineer | Guía de implementación y estándares de repo |
| Mark I, II, III | Implementadores | Paso 6, un issue y worktree por agente |
| Reviewer | Revisión | Paso 7, contexto independiente; no reemplaza CI ni el merge humano |
| Senku | Investigador | Investigación de herramientas y mercado; feed tech |
| L | Data scientist | Cuadro de mando de la fábrica y métricas de contenido |

Roles tal como los nombró Carlos; ningún agente envía mensajes, publica, gasta ni despliega a producción sin aprobación. Cómo cada bot alcanza T3 o la tailnet sigue pendiente (ver blueprint 4.1).

## Contradicciones resueltas

| Choque | Gana | Por qué |
| --- | --- | --- |
| Meta Business Suite vs Postiz | Postiz | Es la fuente de verdad de publicación del blueprint y cubre TikTok; MBS queda de respaldo mientras se aprueban las apps OAuth |
| Fábrica de contenido ahora vs Postiz en fase 3 | Fases | Cards y reels manuales desde ya; automatizar con n8n y Postiz solo en fase 3 |
| ComfyUI y GPU local vs APIs | APIs (Nano Banana, Kling/Veo) | Ningún nodo del blueprint tiene GPU conocida; caja GPU queda en no todavía |
| Canva vs plantillas HTML | Plantillas HTML en GitHub | Versionadas, en lote y con el mismo Design System; Canva opcional para piezas sueltas |
| HyperFrames vs Remotion vs Creatomate | HyperFrames | Apache-2.0, HTML puro y skills para agentes; sin costo por render |
| shadcn vs HeroUI Pro | HeroUI Pro | Ya pagado, con MCP, skills y plantillas CRM y Dashboard |
| Aura vs v0 vs Stitch | Según caso | Stitch para explorar, Aura para landing estática exportable, HeroUI + agente si vive en repo |
| Archivos en GitHub vs S3 | Ambos con límite | GitHub solo plantillas y prompts; binarios en S3 privado |
| Twenty vs EspoCRM; AppFlowy vs Outline | Uno de cada uno | El blueprint exige un solo CRM y una sola wiki; decidir tras la prueba |
| Coolify vs Portainer/Traefik | Portainer/Traefik | Usar lo que ya funciona; Coolify solo si reduce mantenimiento |
| CTA de WhatsApp | Cloud API oficial vía Chatwoot | Nada de WhatsApp Web automatizado; ojo con el cobro por mensajes |

## Inventario de herramientas

| Herramienta | Plano | Rol | Hosting | Licencia | Costo/mes | Fase |
| --- | --- | --- | --- | --- | --- | --- |
| GitHub | Ingeniería | Fuente técnica, CI | SaaS | Propietaria | No verificado | Ahora |
| T3 Code | Ingeniería | Control de sesiones de agentes | Self-hosted | MIT | Gratis (T3 Connect límite 3 máquinas) | Ahora |
| Claude/Codex/Cursor/OpenCode/Muse Code | Ingeniería | Harnesses de código | SaaS + CLI | Propietarias / OpenCode abierto | Suscripciones actuales | Ahora |
| Grok Bot | Agentes | Operación, investigación, borradores | SaaS | Propietaria | Plan actual | Ahora |
| Muse (Meta) | Agentes | Apoyo opcional | SaaS | Propietaria | No verificado | Después |
| Tailscale | Red | Tailnet privada | SaaS + agentes | Cliente BSD-3, servicio propietario | No verificado | Ahora |
| restic + SOPS/age | Operación | Backups y secretos | Self-hosted | BSD-2 / MPL-2.0 / BSD-3 | Destino offsite aparte | Ahora |
| Chatwoot | Negocio | Inbox y tickets | Self-hosted | Mixta (núcleo MIT, carpeta enterprise aparte; verificar) | VPS | Fase 1 |
| Twenty (o EspoCRM) | Negocio | CRM único | Self-hosted | Twenty mixta (verificar); EspoCRM AGPL-3.0 | VPS | Fase 1 |
| HeyForm | Negocio | Formularios | Self-hosted | AGPL-3.0 | VPS | Fase 1 |
| AppFlowy (u Outline) | Negocio | Wiki y minutas | Self-hosted | AGPL-3.0 / BSL | VPS o PC | Fase 1 |
| n8n | Negocio | Workflows deterministas | Self-hosted | Sustainable Use License | VPS | Fase 1 |
| GitHub Actions + Docker | Runtime | CI y deploy | SaaS + hosts | Mixta | No verificado | Fase 1 |
| Portainer + Traefik | Runtime | Panel y proxy | Self-hosted | Zlib / MIT | Gratis | Fase 2 |
| Uptime Kuma | Operación | Disponibilidad | Self-hosted | MIT | Gratis | Fase 2 |
| HeroUI Pro | Diseño | Componentes, MCP, skills, Design Systems | SaaS + paquete | Comercial perpetua | Ya pagado ($299–399 único) | Ahora |
| Skills de UI (frontend-design, Impeccable, UI/UX Pro Max) | Diseño | Calidad visual de agentes | Local | Abiertas | Gratis | Ahora |
| Google Stitch | Diseño | Exploración UI | SaaS | Propietaria | Gratis con límite | Ahora |
| Aura.build | Diseño | Landings exportables | SaaS | Propietaria | $12.50 anual o $25 mensual (Pro) | Después (trial) |
| rembg / BiRefNet | Contenido | Recorte | Self-hosted | MIT | Gratis | Ahora |
| Nano Banana (Gemini) | Contenido | Escenas fieles al producto | SaaS/API | Propietaria | No verificado | Ahora |
| Playwright + plantillas HTML | Contenido | Cards a PNG | Self-hosted | Apache-2.0 | Gratis | Ahora |
| HyperFrames | Contenido | Reels desde HTML | Self-hosted | Apache-2.0 | Gratis | Ahora |
| Kling 3.0 / Veo 3.1 Fast | Contenido | Producto animado | API | Propietaria | $0.08–0.15 por segundo | Ahora |
| ElevenLabs | Contenido | Voz en español | SaaS | Propietaria | Starter $6 | Ahora |
| WhisperX | Contenido | Subtítulos | Self-hosted | BSD-2-Clause | Gratis | Ahora |
| CapCut / Edits | Contenido | Retoque manual | App | Propietaria | Gratis | Ahora |
| S3 compatible privado | Contenido | Activos versionados | SaaS o self-hosted | Según proveedor | No verificado | Fase 1 |
| Postiz | Publicación | Calendario y publicación | Self-hosted | AGPL-3.0 | VPS (usa PostgreSQL, Redis, Temporal) | Fase 3 |
| HeyGen | Contenido | Avatar en español | SaaS | Propietaria | $29 Creator | Después |
| ComfyUI + Wan/LTX/Qwen-Image | Contenido | Generación local | Self-hosted GPU | GPL-3.0 / Apache-2.0 | Hardware aparte | No todavía |
| Plane, Kubernetes, Kafka, vector DB, segundo CRM, portal grande | Varios | Del blueprint | — | — | — | No todavía |
| Grafana/Prometheus/Loki, Infisical/Vault, Authentik/Keycloak | Operación | Escalamiento | Self-hosted | Verificar | — | No todavía |

Licencias de Twenty, Chatwoot, n8n y Outline aparecen en GitHub sin identificador SPDX estándar; revisar antes de ofrecerlas hospedadas a terceros (blueprint, sección 8.9). Costos de API dependen del volumen.

## Despliegue por fases

1. **Fase 0: gobierno y conectividad (2–3 días)** — Inventario de nodos, tailnet con ACL y MFA, organización GitHub, un host T3 con dos CLIs, backups cifrados offsite. Instalar MCP y skills de HeroUI Pro y skills de UI.
2. **Fase 1: MVP comercial e ingeniería (semanas 1–2)** — Un inbox Chatwoot, un CRM, HeyForm → n8n → CRM, wiki con plantilla, repo plantilla con CI. Contenido manual: repo `marketing-templates`, rembg, Nano Banana, render PNG y un reel con HyperFrames; publicar a mano.
3. **Fase 2: entrega y soporte (semanas 3–4)** — Propuestas y firma, ADRs y control de cambios, deploy con rollback, Uptime Kuma y tickets, segundo worker T3. Brand kit de la agencia y biblioteca de plantillas de cards y reels.
4. **Fase 3: marketing y escalamiento** — Postiz con OAuth propio, n8n orquesta la fábrica (producto nuevo → piezas → aprobación → Postiz), CTA WhatsApp vía Chatwoot con `campaign_id`, métricas semanales a cargo de L.
5. **No todavía** — Caja GPU con ComfyUI, Plane, Kubernetes, Kafka, vector DB, segundo CRM, portal grande, SSO; solo con necesidad observada.

> **MVP completo (info):** Un cliente de prueba contacta, pasa al CRM, aprueba alcance, recibe PRs verificados, acepta staging y recibe soporte, con al menos una restauración de backup exitosa. En marketing: un producto real pasa de foto a card y reel aprobados y publicados, y un lead entra por el CTA con su `campaign_id`.

## Fábrica de contenido y diseño (detalle)

Lo que sigue es la investigación previa sobre diseño UI, cards y reels, conservada completa.

## Flujo completo e2e

```mermaid
flowchart TD
  n_in(["1. Entrada<br/><small>Foto de proveedor o celular, o una idea</small>"])
  n_prep["2. Preparación (agente)<br/><small>Organizar por SKU · rembg · limpieza y upscale</small>"]
  n_fid{"¿Producto fiel?<br/><small>Logo, forma y etiqueta intactos</small>"}
  n_ade["3. Adecuación (agente)<br/><small>Brand kit HeroUI · escenas Nano Banana · copy en español · formatos por red</small>"]
  n_cards["4. Salida A: cards (agente)<br/><small>HTML → PNG: anuncio, Próximamente, carrusel, promo, estado WhatsApp · 1080×1350, 1080×1080, 1080×1920</small>"]
  n_reel["5. Salida B: reel 15–30 s (agente + tú)<br/><small>Hook · producto animado Kling/Veo · clips reales del celular · voz ElevenLabs · subtítulos WhisperX · armado HyperFrames · CTA WhatsApp · 1080×1920</small>"]
  n_rev[/"6. Revisión (tú)<br/><small>Fidelidad, precio y textos</small>"/]
  n_pub["7. Publicación (agente programa, tú confirmas)<br/><small>IG y FB: Meta Business Suite + Meta Sound Collection · TikTok: Commercial Music Library</small>"]
  n_met(["8. Métricas y retroalimentación (agente)<br/><small>Alcance, guardados, mensajes de WhatsApp → ajustar hooks y plantillas</small>"])
  n_in --> n_prep
  n_prep --> n_fid
  n_fid -. "no: rehacer" .-> n_prep
  n_fid -- "sí" --> n_ade
  n_ade -- "imágenes" --> n_cards
  n_ade -- "video" --> n_reel
  n_cards --> n_rev
  n_reel --> n_rev
  n_rev -. "cambios" .-> n_cards
  n_rev -. "cambios" .-> n_reel
  n_rev -- "aprobado" --> n_pub
  n_pub --> n_met
  n_met -. "aprendizajes" .-> n_ade
```

| Paso | Quién | SaaS | Self-hosted |
| --- | --- | --- | --- |
| 1. Entrada | Tú | Carpeta en Drive o WhatsApp | Carpeta local o NAS |
| 2. Preparación | Agente | Photoroom | rembg / BiRefNet + Real-ESRGAN (no verificado) |
| Fidelidad | Tú | Revisión visual | Revisión visual |
| 3. Adecuación | Agente | Nano Banana + LLM para copy + HeroUI Design System | ComfyUI + Qwen-Image-Edit + LLM local |
| 4. Cards | Agente | Canva Pro (opcional) | Plantillas HTML + Playwright → PNG |
| 5. Reel | Agente + tú (grabar clips) | Kling/Veo + ElevenLabs + CapCut | Wan 2.2/LTX + Chatterbox + WhisperX + HyperFrames |
| 6. Revisión | Tú | Galería de previsualización | Galería de previsualización |
| 7. Publicación | Agente prepara, tú confirmas | Meta Business Suite, TikTok | Postiz |
| 8. Métricas | Agente | Insights de Meta y TikTok | Postiz + hoja de métricas |

## Conclusiones

> **Lo clave:** HeroUI Pro ya cubre sistemas internos y landings de clientes con agentes (MCP + skills). Aura es buena opción barata para landings rápidas en HTML. Notch no aplica: pasó a precio enterprise. Para las cards de redes, lo más rentable es el flujo templates HTML → PNG con HyperFrames para video, ambos abiertos, más un modelo de edición de imagen por API o local.

## Herramientas evaluadas

| Herramienta | Qué es | Precio | Veredicto | Link |
| --- | --- | --- | --- | --- |
| HeroUI Pro | Extensión premium de HeroUI: componentes React y React Native, plantillas (Dashboard, CRM, Mail, Chat, Finanzas), temas (Glass, Brutalism, Mauve), Design Systems, Figma kit con plugin de sync, MCP server y 2 skills de agente, AI Chat con créditos únicos | Licencia perpetua: Web $299, Mobile $299, Super Hero (ambos) $399; incluye 1 año de updates | Ya lo pagas: úsalo como base de todo | https://heroui.pro |
| Aura.build | Constructor de landings con IA (de Meng To); exporta HTML/Tailwind y Figma, CMS, dominio propio, DESIGN.md | Free sin prompts; Pro $12.50/mes anual ($250/año, 120 prompts); Max $25; Ultra $50; Elite $100. Trial 3 días con tarjeta | Bueno para landings de clientes; probar con trial | https://www.aura.build/pricing |
| Orcanva | Editor gratuito open source (MIT) tipo Canva solo para imágenes: miniaturas y posts, quita fondos en el navegador (modelo BEN2), 28 plantillas, colaboración en vivo | Gratis, sin plan de pago | Útil y ligero; proyecto pequeño (70 estrellas) | https://www.orcanva.app |
| Notch (usenotch.ai) | Agente que crea y lanza anuncios en Meta Ads vía API oficial; reporta por Slack | Ahora enterprise con demo. En abril 2026 tenía Basic $99 y Pro $199 (ecommerceguide) | No conviene: enterprise y solo Meta | https://www.usenotch.ai |
| HyperFrames | Framework de HeyGen: escribes HTML/CSS con animación (GSAP, Lottie, Three.js) y genera MP4 determinista; trae skills para Claude Code, Cursor y Codex | Gratis, Apache-2.0 en el repo (80.5k estrellas). Studio gratis; Pro de Studio con modelos HeyGen | Ideal para reels de producto con plantillas | https://github.com/heygen-com/hyperframes |

Nota: la página hyperframes.video dice licencia dual MIT y Apache 2.0; el repo oficial de GitHub dice Apache-2.0. Ambas permiten uso comercial.

## HeroUI Pro con agentes

1. **Conecta el MCP de HeroUI Pro** — En `.cursor/mcp.json` agrega `https://mcp.heroui.pro/mcp` con el header `x-heroui-personal-token`. Cubre Pro y OSS: docs, CSS, variables de tema, export de AI Chat y Design Systems.
2. **Instala las 2 skills** — `heroui-react-pro` (patrones v3: sin Provider, compound components, Tailwind v4, `onPress`) y `heroui-pro-design-taste` (espaciado, tipografía, color).
3. **Un Design System por cliente** — Créalo en HeroUI Design Systems y expórtalo con `get_design_system_export` como CSS más `DESIGN.md` y `PRODUCT.md`, que el agente lee antes de construir.
4. **Arranca de plantillas** — Dashboard y CRM (beta 10, 18 sep 2026) para POS/CRM internos; DataGrid con totales y sticky headers (beta 11, 30 oct 2026).
5. **Combina con skills de diseño** — frontend-design o Impeccable para la revisión visual final. El autor de HeroUI dice que Claude arma componentes ya diseñados y por eso no parece AI slop (X, 29 oct 2026).
6. **Ojo con la licencia** — Prohíbe usar Pro para crear una herramienta o servicio que compita con HeroUI (por ejemplo un site builder de bloques). Para sitios de clientes es el uso normal; revisa heroui.pro/docs licensing.

## Aura vs v0, Stitch y Framer

**A favor**

- ➕ Barato: $12.50/mes anual, con uso comercial, dominio propio, CMS y export HTML y Figma
- ➕ Disciplina de diseño: tokens de paleta y tipografía desde el primer prompt (ansaribilal, 3 oct 2026)
- ➕ Trustpilot 3.6 con 15 reseñas; algunas positivas lo llaman el mejor builder de landings (ene 2026)
- ➕ Usa varios modelos (Grok, GPT, Claude, Gemini) en una sola cuota

**En contra**

- ➖ El plan Free no trae prompts y el trial exige tarjeta
- ➖ Los mensajes no se acumulan de un mes a otro
- ➖ Pocas integraciones de backend; v0 gana para Next.js con repo y Lovable para backend
- ➖ Pocas reseñas independientes; no encontré hilos de Reddit sólidos

Recomendación: Aura para landings estáticas de clientes que exportas a HTML; v0 o Cursor + HeroUI Pro cuando la landing vive en un repo Next.js; Stitch (gratis) para explorar ideas; Framer si el cliente quiere editar y hospedar solo.

## Alternativas self-hosted

| Reemplaza a | Open source | Licencia | Hardware | Link |
| --- | --- | --- | --- | --- |
| Figma | Penpot | MPL-2.0 | Servidor con Docker, sin GPU | https://github.com/penpot/penpot |
| Bocetos y wireframes | Excalidraw | MIT | Sin GPU | https://github.com/excalidraw/excalidraw |
| Canva (imágenes) | Orcanva | MIT | Navegador con WebGPU | https://github.com/TheOrcDev/orcanva |
| Canva y Framer (builder web) | GrapesJS / Onlook | BSD-3 / Apache-2.0 | Sin GPU | https://github.com/onlook-dev/onlook |
| Stitch y v0 | Agente (Cursor/Claude Code) + HeroUI + skills | Mixto | Sin GPU local | https://heroui.pro |
| Nano Banana e Ideogram | ComfyUI + Qwen-Image o FLUX.2 | GPL-3.0 (ComfyUI); Apache-2.0 (repos Qwen-Image y flux2) | Qwen-Image: 12–16 GB VRAM cuantizado; FLUX.2 dev: 24 GB con GGUF | https://github.com/comfyanonymous/ComfyUI |
| Photoroom | rembg / BiRefNet | MIT / MIT | CPU funciona; GPU de 4–8 GB acelera (estimado) | https://github.com/danielgatis/rembg |
| Kling y Higgsfield | Wan 2.2 / LTX-Video | Apache-2.0 / Apache-2.0 | Wan 2.2 5B: 12 GB; Wan A14B: 16–24 GB; LTX-2: 24 GB FP8 | https://github.com/Wan-Video/Wan2.2 |
| Video por plantillas | HyperFrames / Remotion | Apache-2.0 / licencia propia de Remotion | CPU con Chromium y FFmpeg | https://github.com/heygen-com/hyperframes |
| Programar posts | Postiz | AGPL-3.0 | Docker, sin GPU | https://github.com/gitroomhq/postiz-app |
| ChatGPT para copys | Open WebUI | Licencia propia (BSD-3 con cláusula de marca) | Depende del modelo | https://github.com/open-webui/open-webui |

> **Licencias que limitan (warning):** FLUX.1-dev y BRIA RMBG-2.0 tienen licencia "other" en Hugging Face, con restricciones comerciales. HunyuanVideo usa la licencia comunitaria de Tencent. Remotion es gratis para personas y empresas pequeñas, pero empresas más grandes pagan; confirma en remotion.dev/license. Las cifras de VRAM vienen de calculadoras de terceros (modelvram.com) y no las probé.

## Flujo foto → card

```mermaid
flowchart LR
  n_a(["1. Intake<br/><small>Fotos del proveedor o del celular en carpeta por SKU con ficha JSON</small>"])
  n_b["2. Recorte<br/><small>rembg/BiRefNet o Photoroom; PNG transparente</small>"]
  n_c["3. Escena<br/><small>Edición con el producto fijo (Nano Banana o Qwen-Image-Edit)</small>"]
  n_q{"¿Fiel al producto?"}
  n_d["4. Plantillas<br/><small>HTML/React con kit de marca: precio, CTA, Próximamente</small>"]
  n_e["5. Render<br/><small>PNG con Playwright; MP4 con HyperFrames</small>"]
  n_f["6. Revisión<br/><small>Carlos aprueba por WhatsApp o carpeta</small>"]
  n_g(["7. Programar<br/><small>Meta Business Suite, TikTok o Postiz</small>"])
  n_a --> n_b
  n_b --> n_c
  n_c --> n_q
  n_q -. "no, regenerar" .-> n_c
  n_q -- "sí" --> n_d
  n_d --> n_e
  n_e --> n_f
  n_f --> n_g
```

1. **Intake y orden** — `productos/<SKU>/` con fotos originales y `ficha.json` (modelo, specs como 4MP o PoE, precio MXN, estado: disponible o próximamente). El agente renombra y valida resolución.
2. **Limpieza** — Quitar fondo, corregir blancos y sombra. Nunca regenerar el producto: logos y etiquetas se deforman (consejo repetido en r/FacebookAds, sep 2026).
3. **Escena** — 3 a 5 escenas reales: fachada de casa en Vallarta, negocio, bodega, cámara montada de noche con IR. Componer el PNG real sobre el fondo generado.
4. **Kit de marca** — Colores, 2 fuentes, logo y tono en `brand.json` y `DESIGN.md`; los mismos tokens que en el Design System de HeroUI.
5. **Plantillas** — Producto + precio, Próximamente (teaser con silueta), carrusel de 3 a 5 slides (problema, producto, specs, instalación, CTA), promo y antes/después. Texto siempre en la plantilla, nunca dentro de la imagen IA.
6. **Copy en español** — Un LLM genera titular, 3 bullets, CTA a WhatsApp y hashtags locales (#PuertoVallarta #CCTV) desde `ficha.json`.
7. **Exportar tamaños** — 1080×1350 feed IG/FB, 1080×1920 Stories, Reels, TikTok y estado de WhatsApp, 1080×1080 cuadrado; reels de 6 a 15 s con HyperFrames.
8. **Revisión y programación** — Galería de previsualización para aprobar; luego Meta Business Suite (gratis) o Postiz self-hosted.

## Variantes y costo mensual

| Pieza | Cloud/SaaS | Self-hosted | Híbrido recomendado |
| --- | --- | --- | --- |
| UI y landings | HeroUI Pro (ya pagado) + Aura Pro $12.50 | HeroUI + Penpot | HeroUI Pro + Aura Pro |
| Recorte | Photoroom (precio no verificado) | rembg/BiRefNet | rembg local |
| Escenas | Gemini/Nano Banana (plan Google AI, precio no verificado) | ComfyUI + Qwen-Image-Edit (GPU 16 GB o más) | Nano Banana por API, pago por uso |
| Layout y cards | Canva Pro $18 | Templates HTML + Playwright | Templates HTML (HeroUI/Tailwind) + Playwright |
| Video | Kling desde unos $10 o Higgsfield desde unos $19 | HyperFrames + Wan 2.2/LTX | HyperFrames, más Kling ocasional |
| Programar | Meta Business Suite (gratis) | Postiz | Meta Business Suite |
| Total estimado | $40–70 USD/mes | $0 en licencias; GPU o luz aparte | $15–40 USD/mes |

Estimado con los precios citados en fuentes de oct–nov 2026; el uso de API de imagen varía según volumen. Una GPU propia de 16–24 GB solo conviene si generas muchas imágenes al mes.

## Qué automatizan tus agentes

| Campo | Valor |
| --- | --- |
| Automatizable | Intake y renombrado, recorte, generar escenas, copy, render de plantillas a PNG y MP4, exportar tamaños, galería de revisión, borradores programados |
| Humano | Aprobar fidelidad del producto, precios, publicar y responder a clientes |
| Herramientas | Cursor o Claude Code con skills HyperFrames, frontend-design y HeroUI Pro; script Playwright para PNG; rutina semanal |

## Videos tipo TikTok y Reels

> **Recomendación:** Graba en el celular lo que la IA no puede fingir (visión nocturna real, notificación en la app, timelapse de instalación) y usa IA solo para el plano hero animado del producto, la voz en español y los subtítulos. Arma el reel con una plantilla HyperFrames y añade música de la biblioteca comercial de cada red.

### Herramientas por categoría

| Categoría | Herramienta | Precio encontrado | Veredicto |
| --- | --- | --- | --- |
| Imagen → video | Kling 3.0 | API $0.084/s sin audio, $0.126/s con audio (Standard, mayo y oct 2026) | Mejor costo/calidad para planos de producto |
| Imagen → video | Veo 3.1 / Veo 3.1 Fast / Lite | Fast $0.10/s; Lite $0.05/s; estándar $0.40/s con audio (Gemini API, oct 2026) | Más realista; Fast o Lite para volumen |
| Imagen → video | Seedance 2.0 / 2.5 | $0.07–0.30/s según proveedor y resolución | Muy cinematográfico, primer frame clave |
| Imagen → video | Hailuo (MiniMax), Runway Gen-4.5, Grok Imagine | Hailuo 2.3 $0.25/video; Runway $0.05–0.12/s | Alternativas |
| Imagen → video | Sora 2 | API retirada el 24 sep 2026 (según makeinfluencer y ugcgen) | Evitar |
| Agregador | Higgsfield | Desde unos $19/mes (terceros) | Varios modelos en una cuenta |
| Avatar / UGC | HeyGen | Gratis 3 videos/mes con marca de agua; Creator $29 ($24 anual); Pro $49 | Mejor para presentador en español y gemelo digital |
| Avatar / UGC | Creatify | Standard $15 ($10 anual), 5 créditos por 15 s | El más barato para hooks cortos |
| Avatar / UGC | Captions (Mirage) | Basic $9.99; Max $24.99 | Editor + avatares + subtítulos |
| Avatar / UGC | Arcads | Sin precio público; unos $110/mes según terceros | Caro para tu volumen |
| Edición | CapCut | App gratis; plantillas comerciales solo si dicen Commercial Use | El estándar; ojo con la licencia de materiales |
| Edición | Edits (Instagram), VN, InShot, Clipchamp | Gratis o barato (no verifiqué precios) | Alternativas sin marca de agua |
| Edición | Opus Clip, Descript, VEED | No verifiqué precios | Útiles para recortar videos largos |
| Voz español | ElevenLabs | Free 10k créditos; Starter $6 con licencia comercial; Creator $22 ($11 primer mes) | Mejor voz en off y clon de tu voz |
| Música | TikTok Commercial Music Library | Gratis; obligatoria para cuentas de empresa | Usar siempre en TikTok |
| Música | Meta Sound Collection | Gratis, comercial solo dentro de productos Meta | Para Reels y anuncios en IG/FB |
| Plantillas en lote | HyperFrames | Gratis, Apache-2.0 | Primera opción para reels en serie |
| Plantillas en lote | Remotion | Gratis para personas y empresas pequeñas; licencia de empresa arriba de cierto tamaño | Alternativa en React |
| Plantillas en lote | Creatomate / Shotstack | Creatomate $45/mes anual (289 shorts de 30 s); Shotstack $39/mes (250 min) | Si prefieres API en la nube |

### Self-hosted para video

| Uso | Proyecto | Licencia | Hardware |
| --- | --- | --- | --- |
| Imagen → video | Wan 2.2 | Apache-2.0 | TI2V-5B: 12 GB; A14B: 16–24 GB (terceros) |
| Imagen → video | LTX-Video / LTX-2 | Apache-2.0 en el repo | LTX-2: 24 GB en FP8 (terceros) |
| Imagen → video | HunyuanVideo | Licencia comunitaria de Tencent | Alta, 24 GB o más (no verificado) |
| Voz | Chatterbox (Resemble) | MIT | GPU modesta o CPU lenta (no verificado) |
| Voz | Kokoro | Apache-2.0 | CPU funciona (no verificado) |
| Voz | XTTS (coqui TTS) | Código MPL-2.0; repo sin actividad desde ago 2024; pesos XTTS con licencia no comercial | Evitar para uso comercial |
| Subtítulos | WhisperX | BSD-2-Clause | GPU de 8 GB acelera; CPU posible |
| Edición automática | FFmpeg + HyperFrames | LGPL/GPL + Apache-2.0 | CPU |

### Formatos que funcionan para seguridad

1. **Prueba de visión nocturna** — Pantalla dividida día y noche con la misma escena real. No usar IA aquí: tiene que ser grabación real de la cámara.
2. **Notificación en el celular** — Alguien entra, suena la alerta en la app y se ve el clip. Graba la pantalla del S23 Ultra.
3. **Timelapse de instalación** — Celular en tripié durante la instalación, acelerado a 10–15 s, con antes y después.
4. **Mito vs realidad o 3 errores** — Tú o un avatar de HeyGen en español: errores al comprar cámaras, qué resolución necesitas.
5. **Hero del producto** — Foto real animada con Kling o Veo (giro lento, luz IR), con precio y CTA a WhatsApp.
6. **Caso local** — Negocio en Vallarta con permiso del cliente: problema, instalación y resultado.

Estos formatos son recomendación propia según el tipo de producto, no un dato medido de rendimiento.

### Flujo de un reel de producto (15–30 s)

```mermaid
flowchart LR
  n_r1(["Hook 0–3 s<br/><small>Clip real (alerta, noche) o texto grande</small>"])
  n_r2["Producto animado 3–8 s<br/><small>Kling o Veo desde la foto real</small>"]
  n_r3["Features 8–20 s<br/><small>3 beneficios con iconos y clips reales</small>"]
  n_r4(["Precio + CTA 20–30 s<br/><small>WhatsApp, Puerto Vallarta</small>"])
  n_r1 --> n_r2
  n_r2 --> n_r3
  n_r3 --> n_r4
```

1. **Guion** — Tu agente escribe hook, 3 beneficios y CTA en español desde `ficha.json`.
2. **Clips** — Clips reales del celular, más 1–2 tomas IA del producto (5–8 s cada una).
3. **Voz y subtítulos** — Voz con ElevenLabs o Chatterbox; subtítulos con WhisperX o los automáticos de CapCut.
4. **Ensamble** — Plantilla HyperFrames 1080×1920 con tu marca, renderizada a MP4. Para retoques a mano, CapCut o Edits.
5. **Música y publicación** — Música comercial dentro de TikTok o Meta al publicar, no incrustada en el MP4.

| Variante | Piezas | Costo mensual estimado |
| --- | --- | --- |
| SaaS | Kling o Veo vía app o Higgsfield + HeyGen Creator + ElevenLabs Starter + CapCut | $55–80 USD |
| Self-hosted | Wan 2.2 o LTX en ComfyUI + Chatterbox + WhisperX + HyperFrames + FFmpeg | $0 en licencias; necesita GPU de 16–24 GB |
| Híbrido (recomendado) | Kling o Veo Fast por API para unas 20 tomas de 5 s + ElevenLabs Starter + WhisperX + HyperFrames + CapCut gratis | $15–25 USD |

Estimado: 20 tomas de 5 s en Kling Standard con audio cuestan unos $12.60 y en Veo Fast unos $15, más ElevenLabs $6. HeyGen ($29) solo si quieres un presentador avatar.

## Fuentes

- [T3 Code: acceso remoto](https://github.com/pingdotgg/t3code/blob/main/docs/user/remote-access.md) — GitHub pingdotgg/t3code, citado en blueprint, 7 nov 2026
- [Chatwoot: canales](https://www.chatwoot.com/hc/user-guide/articles/1677492191-adding-inboxes) — chatwoot.com, citado en blueprint
- [Postiz self-host](https://github.com/gitroomhq/postiz-app) — GitHub, consultado 7 nov 2026
- [n8n licencia para agencias](https://support.n8n.io/article/can-i-use-your-license-for-my-use-case) — support.n8n.io, citado en blueprint
- [WhatsApp Business Platform FAQ y tarifas](https://whatsappbusiness.com/resources/faq/) — whatsappbusiness.com, citado en blueprint
- [HeroUI Pro: introducción, MCP, skills, Figma](https://heroui.pro/docs/react/getting-started) — heroui.pro, consultado 7 nov 2026
- [HeroUI Pro precios y licencias](https://heroui.pro/pricing) — heroui.pro, consultado 7 nov 2026
- [HeroUI Pro React beta 11](https://x.com/hero_ui/status/2116267238676222178) — X @hero_ui, 30 oct 2026
- [Cancelamos Figma enterprise: cómo diseñamos en HeroUI](https://x.com/jrgarciadev/status/2115798697854279714) — X @jrgarciadev, 29 oct 2026
- [Duda sobre la licencia de HeroUI Pro](https://x.com/zxoyan/status/2111204606869151953) — X @zxoyan, 16 oct 2026
- [Aura precios](https://www.aura.build/pricing) — aura.build, consultado 7 nov 2026
- [Aura.build review](https://ansaribilal.com/blog/aura-build-ai-web-app-builder-review-2026/) — ansaribilal.com, 3 oct 2026
- [Aura en Trustpilot](https://www.trustpilot.com/review/aura.build) — trustpilot.com, consultado 7 nov 2026
- [Orcanva vs Canva](https://www.orcanva.app/canva-alternative) — orcanva.app, nov 2026
- [Notch en ecommerceguide](https://ecommerceguide.com/apps/notch/) — ecommerceguide.com, abr 2026
- [HyperFrames repo](https://github.com/heygen-com/hyperframes) — GitHub, consultado 7 nov 2026
- [Calculadora de VRAM para ComfyUI](https://modelvram.com/image-video-vram-calculator/) — modelvram.com, 2026
- [Precios de modelos de video (Kling, Veo, Seedance, Sora retirado)](https://www.makeinfluencer.ai/guides/ai-video-model-pricing) — makeinfluencer.ai, mayo 2026
- [Precios de APIs de video y voz](https://modelpick.dev/media-pricing/) — modelpick.dev, 9 oct 2026
- [Arcads vs HeyGen vs Captions](https://www.adgraam.com/blog/arcads-vs-heygen-vs-captions) — adgraam.com, sep 2026
- [Creatify y HeyGen: precios reales](https://graysons-newsletter-f1ce9f.beehiiv.com/p/issue-2-creatify-pricing-heygen-vs-arcads) — newsletter beehiiv, 23 oct 2026
- [CapCut Trust Center: uso comercial](https://www.capcut.com/trust/legal) — capcut.com, consultado 7 nov 2026
- [Plugin de CapCut para ChatGPT (próximamente)](https://x.com/capcutapp/status/2114062937094823955) — X @capcutapp, 24 oct 2026
- [Uso comercial de música en TikTok](https://support.tiktok.com/es/business-and-creator/creator-and-business-accounts/commercial-use-of-music-on-tiktok) — support.tiktok.com, consultado 7 nov 2026
- [Términos de Meta Sound Collection](https://www.facebook.com/sound/collection/terms) — facebook.com, consultado 7 nov 2026
- [Precios de ElevenLabs](https://elevenlabs.io/es/pricing) — elevenlabs.io, consultado 7 nov 2026
- [Precios de Creatomate](https://creatomate.com/pricing) — creatomate.com, consultado 7 nov 2026
- [Precios de Shotstack](https://shotstack.io/pricing/) — shotstack.io, consultado 7 nov 2026
- [Flujo UGC con Seedance 2.5: primer frame primero](https://x.com/maxxmalist/status/2118433993486205051) — X @maxxmalist, 5 nov 2026
- [How to Create Product Videos in Kling AI 2026](https://www.youtube.com/watch?v=G6--0V6yknE) — YouTube, AI Basics, 14 ago 2026
- [Best AI Video Generators 2026 – Full Comparison](https://www.youtube.com/watch?v=XcUcgg63K3o) — YouTube, Samin AI Marketing Hub, 17 may 2026
- [Editing Video for Social Media](https://www.reddit.com/r/smallbusiness/comments/1sp3umg/editing_video_for_social_media/) — Reddit r/smallbusiness, 2026, fecha no verificada
- [Hilo: herramientas para creativos de Meta Ads](https://www.reddit.com/r/FacebookAds/comments/1wir34o/which_ai_tool_do_you_use_to_quickly_create_meta/) — Reddit r/FacebookAds, sep 2026

