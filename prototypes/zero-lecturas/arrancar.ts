// PROTOTIPO desechable · ticket #60. Un comando: `npm start`.
// Levanta Postgres embebido (wal_level=logical), siembra dos Projects ficticios, arranca la API y zero-cache.
// Todo el estado vive en ./.borrame-prototipo (bórralo para empezar de cero).
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { crearServidor } from './servidor.ts';

const DIR = path.join(import.meta.dirname, '.borrame-prototipo');
const PG_PORT = 55432, API = 4850, ZERO = 4848;
const nuevo = !fs.existsSync(path.join(DIR, 'pg'));
fs.mkdirSync(DIR, { recursive: true });

const pgsrv = new EmbeddedPostgres({
  databaseDir: path.join(DIR, 'pg'), user: 'esf', password: 'esf', port: PG_PORT, persistent: true,
  postgresFlags: ['-c', 'wal_level=logical', '-c', 'max_replication_slots=10', '-c', 'max_wal_senders=10'],
  onLog: () => {},
});
if (nuevo) await pgsrv.initialise();
await pgsrv.start();
if (nuevo) await pgsrv.createDatabase('esf');
const URL_PG = `postgres://esf:esf@127.0.0.1:${PG_PORT}/esf`;
const pool = new pg.Pool({ connectionString: URL_PG });

if (nuevo) {
  await pool.query(`
    create table project(id text primary key, nombre text not null);
    create table project_access(id text primary key, project_id text not null references project, member_id text not null);
    create table message(id text primary key, project_id text not null references project, autor_id text not null, cuerpo text not null, creado double precision not null);
    create table decision(id text primary key, project_id text not null references project, asunto text not null, veredicto text not null default 'pendiente', decidido_por text not null default '', version int not null default 1);
    create table comando(clave text primary key, resultado jsonb not null);
    insert into project values ('A','Project A · ficticio'), ('B','Project B · ficticio');
    insert into project_access values ('A-ana','A','ana'), ('B-ana','B','ana'), ('A-beto','A','beto'), ('B-beto','B','beto');
    insert into message values
      ('m1','A','orchestrator','Task A-1 lista para autorizar',1), ('m2','A','ana','Revisa la evidencia del SHA abc123',2),
      ('m3','B','orchestrator','CANARIO-B · solo deben verlo quienes tienen acceso a B',3), ('m4','B','beto','CANARIO-B · segundo mensaje',4);
    insert into decision(id,project_id,asunto) values ('dA','A','Aprobar PR #12 de A'), ('dB','B','CANARIO-B · Aprobar PR #7 de B');
  `);
  console.log('[pg] sembrados Projects A y B; ana y beto con acceso a ambos');
}

await crearServidor(pool, API);
console.log(`[api] http://localhost:${API}  (cliente web en /, consultas en /zero/query, comandos en /comandos)`);

// zero-cache como proceso hijo, con un puerto de control (4851) para las pruebas de operación (operar.ts).
const zlog = fs.createWriteStream(path.join(DIR, 'zero-cache.log'), { flags: 'a' });
let zc: ReturnType<typeof spawn> | null = null;
function arrancarZero() {
  zlog.write(`\n===== ${new Date().toISOString()} arranque de zero-cache =====\n`);
  zc = spawn(process.execPath, [path.join(import.meta.dirname, 'node_modules/@rocicorp/zero/out/zero/src/cli.js')], {
    cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'pipe'], detached: true, // grupo propio: se para entero
    env: {
      ...process.env,
      ZERO_UPSTREAM_DB: URL_PG,
      ZERO_REPLICA_FILE: path.join(DIR, 'replica.db'),
      ZERO_QUERY_URL: `http://localhost:${API}/zero/query`,
      ZERO_ENABLE_CRUD_MUTATIONS: 'false', // los clientes no pueden escribir por Zero
      // zero-cache exige ZERO_MUTATE_URL junto a ZERO_QUERY_URL (o verificar JWT). Nuestro /zero/mutate rechaza todo.
      ZERO_MUTATE_URL: `http://localhost:${API}/zero/mutate`,
      ZERO_ADMIN_PASSWORD: 'prototipo',
      ZERO_PORT: String(ZERO),
      ZERO_APP_ID: 'esf',
      ZERO_ENABLE_TELEMETRY: 'false',
      ZERO_NUM_SYNC_WORKERS: '2',
      ZERO_AUTH_REQUIRE_SERVER_USER_ID: 'true', // sin esto zero-cache confía en el userID que declara el cliente
      ZERO_LOG_LEVEL: process.env.ZERO_LOG_LEVEL ?? 'info',
      ZERO_AUTH_REVALIDATE_INTERVAL_SECONDS: process.env.ZERO_AUTH_REVALIDATE_INTERVAL_SECONDS ?? '10',
    },
  });
  zc.stdout!.pipe(zlog, { end: false }); zc.stderr!.pipe(zlog, { end: false });
  zc.stdout!.on('data', (d) => { const s = String(d); if (/zero-cache ready|resync|reset|initial sync|slot|fatal/i.test(s)) process.stdout.write('[zero-cache] ' + s.split('\n')[0].slice(0, 300) + '\n'); });
}
const vivo = (pid: number) => { try { process.kill(-pid, 0); return true; } catch { return false; } };
async function pararZero() {
  if (!zc || !vivo(zc.pid!)) return;
  process.kill(-zc.pid!, 'SIGTERM');
  for (let i = 0; vivo(zc.pid!); i++) { if (i === 300) process.kill(-zc.pid!, 'SIGKILL'); await new Promise((r) => setTimeout(r, 50)); }
}
arrancarZero();
console.log(`[zero-cache] ws://localhost:${ZERO} · registro completo en .borrame-prototipo/zero-cache.log`);

pool.on('error', () => {});
const control: Record<string, () => Promise<unknown>> = {
  'zero/parar': pararZero,
  'zero/arrancar': async () => arrancarZero(),
  'replica/borrar': async () => { for (const f of fs.readdirSync(DIR)) if (f.startsWith('replica.db')) fs.rmSync(path.join(DIR, f), { recursive: true }); },
  'pg/parar': () => pgsrv.stop(),
  'pg/arrancar': () => pgsrv.start(),
  // Copia en frío del directorio de datos (como una instantánea del volumen).
  'pg/copiar': async () => { fs.rmSync(path.join(DIR, 'copia-pg'), { recursive: true, force: true }); fs.cpSync(path.join(DIR, 'pg'), path.join(DIR, 'copia-pg'), { recursive: true }); },
  // Restaurar la copia. ?sinSlots=1 vacía pg_replslot, como pg_basebackup / una restauración PITR.
  'pg/restaurar': async () => { fs.rmSync(path.join(DIR, 'pg'), { recursive: true }); fs.cpSync(path.join(DIR, 'copia-pg'), path.join(DIR, 'pg'), { recursive: true }); },
  'pg/restaurarSinSlots': async () => { await control['pg/restaurar'](); const d = path.join(DIR, 'pg', 'pg_replslot'); for (const f of fs.readdirSync(d)) fs.rmSync(path.join(d, f), { recursive: true }); },
};
http.createServer(async (req, res) => {
  const accion = req.url!.slice(1);
  try { await control[accion](); res.end('ok'); console.log('[control]', accion); }
  catch (e: any) { res.statusCode = 500; res.end(String(e?.message ?? e)); }
}).listen(4851);

const salir = async () => { await pararZero(); await pool.end(); await pgsrv.stop(); process.exit(0); };
process.on('SIGINT', salir); process.on('SIGTERM', salir);
