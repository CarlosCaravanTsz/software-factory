---
status: accepted
---

# Las Aplicaciones leen con Zero y solo escribe la API de comandos

Desde el incremento 2, las Aplicaciones de escritorio, web y móvil sincronizan sus lecturas con Rocicorp Zero (`zero-cache` sobre el Postgres de ESF). Así dejan de usar el canal en vivo del Diario y la caché local propia. La decisión se tomó con el prototipo [`prototype/zero-lecturas`](https://github.com/CarlosCaravanTsz/software-factory/tree/prototype/zero-lecturas/prototypes/zero-lecturas), que cumplió las garantías del ADR 0008:

- La autorización está en un solo módulo.
- Retirar un acceso surte efecto en vivo.
- Ninguna decisión aparece confirmada antes de que el servidor la registre.

Zero aporta la reanudación, la caché local y las consultas reactivas sin código propio. Sigue sin haber escrituras por Zero, porque no hay decisiones sin conexión. El Diario sigue siendo la auditoría inmutable y la cola de envíos.

La decisión está condicionada a que el mismo prototipo funcione en Electron sobre Windows y en la PWA de iPhone. Si alguna de las dos falla, se vuelve al canal en vivo propio del ADR 0008.

## Consequences

- **Una sola regla de acceso, en ZQL.** El módulo de autorización expresa el acceso a un Project como un predicado ZQL. Las consultas con nombre lo incrustan en el endpoint de consultas, y la API de comandos lo ejecuta contra Postgres con el adaptador de Zero. No hay `definePermissions`, RLS ni una segunda copia en SQL.
- **Configuración obligatoria de `zero-cache`.**
  - `ZERO_AUTH_REQUIRE_SERVER_USER_ID=true`: sin esto, se fía del `userID` que declara la Aplicación.
  - `ZERO_ENABLE_CRUD_MUTATIONS=false`.
  - `ZERO_ENABLE_TELEMETRY=false`.
  - `ZERO_MUTATE_URL` apuntando a un endpoint que rechaza todo: `zero-cache` lo exige junto a `ZERO_QUERY_URL`.
  - Un intervalo corto en `ZERO_AUTH_REVALIDATE_INTERVAL_SECONDS`.
  - Se despliega con la imagen Docker `rocicorp/zero`, porque la instalación por npm carece de un parche de `postgres.js`.
- **Purga local propia.** Zero retira en vivo las filas de un Project cuyo acceso se pierde. Pero si la Aplicación estaba cerrada, las filas quedan en el almacén local hasta 24 h. Por eso la Aplicación borra todo su almacén (`zero.delete()`) y resincroniza en tres casos:
  - cuando desaparece un Project de su alcance;
  - ante un 401 o 403;
  - al cerrar sesión.

  Zero no permite purgar un solo Project.
- **Restaurar Postgres incluye descartar la réplica.** Una instantánea del volumen restaura también los slots de replicación. Entonces `zero-cache` reanuda una réplica que va por delante de Postgres y sirve en silencio filas que ya no existen. Por eso, el modo conciliación tras restaurar empieza por borrar la réplica de `zero-cache` antes de arrancarlo. El CVR vive en el mismo Postgres, así que todas las Instalaciones se reinician y resincronizan.
- **Lo que no cambia.** La API de comandos con clave de idempotencia y versión esperada, el Diario y la regla de que vale la primera decisión válida. Un Message enviado se muestra «pendiente» como estado local de la Aplicación hasta que llega por Zero.
