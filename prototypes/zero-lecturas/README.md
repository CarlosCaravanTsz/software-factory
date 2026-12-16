# PROTOTIPO desechable · ¿Lecturas con Zero desde el incremento 2?

Responde a [¿Sincronizan web y móvil sus lecturas con Zero desde el incremento 2?](https://github.com/CarlosCaravanTsz/software-factory/issues/60).
Usa datos ficticios: Projects A y B, y los Members `ana` y `beto`. Los mensajes de B llevan el canario `CANARIO-B`. Se probó Zero 1.13.0 con Postgres 17 embebido, sin Docker.

## Cómo se ejecuta

```bash
npm install            # aprueba los scripts de @rocicorp/zero-sqlite3 y @embedded-postgres/linux-x64
npm start              # Postgres + API (4850) + zero-cache (4848) + control (4851); estado en .borrame-prototipo/
npm run comprobar      # clientes Zero en Node con un almacén local inspeccionable
npm run navegador      # cliente web real en Chromium, con IndexedDB
npm run operar         # esquema, réplica perdida y restauraciones (tarda ~15 min)
```

El cliente web está en <http://localhost:4850/?m=beto>: lee por Zero y escribe por `/comandos`.

## Piezas

| Archivo | Qué es |
|---|---|
| `autorizacion.ts` | La regla de acceso, escrita una sola vez como predicado ZQL. Las consultas la incrustan y los comandos la ejecutan contra Postgres con `zeroNodePg`. |
| `consultas.ts` | Consultas con nombre (`defineQueries`) que el servidor transforma con la sesión |
| `servidor.ts` | `/zero/query` (`handleQueryRequest`), `/zero/mutate` (lo rechaza todo), `/comandos` con idempotencia y versión esperada |
| `arrancar.ts` | Configuración endurecida de zero-cache y un puerto de control para parar, borrar la réplica y copiar o restaurar Postgres |

## Resultados

### 1. Autorización en un solo sitio · ✔ con condiciones

- La regla vive solo en `autorizacion.ts`. Sin `definePermissions` ni RLS. Retirar el acceso corta a la vez las lecturas y los comandos (403).
- **zero-cache exige `ZERO_MUTATE_URL`** aunque nadie escriba por Zero; si no, pide verificar JWT. El endpoint propio responde 403 a todo.
- **Por defecto, zero-cache se fía del `userID` que declara el cliente.** Hay que poner `ZERO_AUTH_REQUIRE_SERVER_USER_ID=true`.
- También hay que poner `ZERO_ENABLE_CRUD_MUTATIONS=false` y `ZERO_ENABLE_TELEMETRY=false`.
- **Coste:** si la regla se escribe una sola vez, la API de comandos comprueba el acceso con ZQL. La alternativa es mantener dos expresiones de la misma regla, en SQL y en ZQL, dentro del mismo módulo.

### 2. Acceso retirado · ✔ en vivo; ✘ con la app cerrada, salvo con purga propia

| Caso | Resultado |
|---|---|
| App abierta | B sale de la vista en ~100 ms, del almacén local en ~1,4 s (Node) y de IndexedDB en ~80 ms (Chromium, con purga) |
| App cerrada al retirar, y abierta **sin conexión** | B sigue visible desde la caché local |
| …al reconectar | B sale de la vista al momento, pero **sus filas siguen en disco** hasta 24 h: el estado de un cliente inactivo se recolecta tras `CLIENT_MAX_INACTIVE_TIME` |
| Purga propia | Si un Project desaparece de `projects`, `zero.delete()` y una instancia nueva: ~250 ms y el disco queda limpio. No se puede purgar un solo Project, se borra todo el almacén del usuario |
| Sesión revocada | `needs-auth` en ≤ `ZERO_AUTH_REVALIDATE_INTERVAL_SECONDS` (por defecto 300 s; aquí 10). **Los datos siguen en pantalla**, así que la app debe borrar el almacén al recibir 401 o 403 |

Abrir sin conexión con una caché antigua pasa igual con el canal propio. No es una diferencia entre opciones, sino una política que hay que fijar.

### 3. Solo escribe la API · ✔

- No hay mutators y el endpoint `/zero/mutate` lo rechaza todo.
- El Message «pendiente» es un estado local de la interfaz hasta que la fila llega por Zero: ~20–90 ms después de la respuesta de la API.
- Una decisión sigue «pendiente de decisión» mientras se registra.
- De dos decisiones simultáneas solo cuenta una («ya decidido por ana»), y repetir un comando devuelve el mismo resultado.

### 4. Clientes · ✔ Node y Chromium; **pendiente** Electron en Windows y PWA en iOS

- Chromium (el motor del renderer de Electron) pasa las 9 comprobaciones.
- Si IndexedDB se borra con la app cerrada, como hace Safari, al abrir resincroniza en ~360 ms.
- En este equipo Linux Electron no arranca porque falta GTK.
- El bundle del cliente pesa 0,9 MB sin minificar.

### 5. Operación de zero-cache · ✔ con un procedimiento obligatorio tras restaurar

| Caso | Resultado |
|---|---|
| Arranque en frío | ~30 s |
| Añadir o retirar una columna, crear una tabla, en caliente | Sin resincronizar; solo «resetting pipelines». El cliente sigue recibiendo en < 250 ms |
| Réplica SQLite borrada | Se reconstruye en ~31 s, y los clientes reciben lo escrito durante la caída |
| **Restaurar una instantánea del volumen (con slots)** | **zero-cache reanuda una réplica que va por delante de Postgres. Tarda ~400 s en estar listo y sirve, también a clientes nuevos, un Message que ya no existe.** La divergencia es silenciosa |
| Restaurar y borrar la réplica | Correcto, en ~36 s |
| Restaurar sin slots (PITR, `pg_basebackup`) | zero-cache detecta el slot perdido, se reinicia solo y queda correcto en ~12 s |
| Cualquier restauración | El CVR vive en el mismo Postgres, así que todos los clientes reciben `onClientStateNotFound` y se rehacen |

Otros requisitos:

- `wal_level=logical`, conexión directa sin pgbouncer y un rol capaz de crear slots, publicaciones y event triggers.
- Un volumen para la réplica.
- La instalación por npm avisa de que le falta un parche de `postgres.js` que solo trae la imagen Docker `rocicorp/zero`. Encaja con Compose.
