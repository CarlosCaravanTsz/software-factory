// PROTOTIPO desechable · ticket #60. `npm run operar` con `npm start` corriendo en otra terminal.
// Qué exige zero-cache en el único entorno de producción: cambios de esquema, réplica perdida y
// restauración de Postgres desde una copia, con un cliente conectado durante todo el recorrido.
import fs from 'node:fs';
import pg from 'pg';
import { Zero } from '@rocicorp/zero';
import { schema } from './esquema.ts';
import { queries } from './consultas.ts';
import { crearDisco } from './almacen-inspeccionable.ts';

const API = 'http://localhost:4850', CACHE = 'http://localhost:4848', CTRL = 'http://localhost:4851';
const LOG = new URL('./.borrame-prototipo/zero-cache.log', import.meta.url);
const pool = new pg.Pool({ connectionString: 'postgres://esf:esf@127.0.0.1:55432/esf' }); pool.on('error', () => {});
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
const control = async (a: string) => { const r = await fetch(`${CTRL}/${a}`); if (!r.ok) throw new Error(`${a}: ${await r.text()}`); };
const publicar = (cuerpo: string) => fetch(`${API}/comandos`, { method: 'POST', headers: { authorization: 'Bearer tok-ana' },
  body: JSON.stringify({ clave: crypto.randomUUID(), tipo: 'publicarMensaje', projectId: 'A', id: crypto.randomUUID(), cuerpo }) }).then((r) => r.json());
async function esperar(cond: () => boolean | Promise<boolean>, max = 60000) {
  const t0 = Date.now();
  while (!(await cond())) { if (Date.now() - t0 > max) return -1; await dormir(50); }
  return Date.now() - t0;
}
const lineas = () => fs.readFileSync(LOG, 'utf8').split('\n');
const contar = (re: RegExp) => lineas().filter((l) => re.test(l)).length;
const RESYNC = /initial[- ]sync|resync|resetting|reset required|AutoResetSignal|full resync/i;
const listos = () => contar(/zero-cache ready/);
const nota: string[] = [];
const anotar = (s: string) => { nota.push(s); console.log(s); };

let estadoNoEncontrado = 0;
const disco = crearDisco();
function cliente(): { z: Zero<any>; ve: (t: string) => boolean; n: () => number } {
  const z = new Zero({ cacheURL: CACHE, userID: 'ana', auth: 'tok-ana', schema, context: { memberId: 'ana' },
    kvStore: disco.proveedor as any, logLevel: 'error', onClientStateNotFound: () => { estadoNoEncontrado++; console.log('  · onClientStateNotFound: se sustituye la instancia'); z.close().catch(() => {}); c = cliente(); } });
  let msgs: any[] = [];
  z.materialize((queries as any).mensajes()).addListener((d: any) => (msgs = [...d]));
  return { z, ve: (t: string) => msgs.some((m) => m.cuerpo === t), n: () => msgs.length };
}
let c = cliente();
await esperar(() => c.n() > 0);

async function reiniciarZero(entre?: () => Promise<void>) {
  const antes = listos();
  await control('zero/parar');
  if (entre) await entre();
  const t0 = Date.now();
  await control('zero/arrancar');
  const t = await esperar(() => listos() > antes, 420000);
  return t >= 0 ? Date.now() - t0 : -1;
}

const soloRestaurar = process.argv.includes('restaurar');
// 1 · Cambio de esquema aditivo y retirada posterior, en caliente
for (const [nombre, ddl] of soloRestaurar ? [] : [
  ['añadir columna', "alter table message add column etiqueta text not null default ''"],
  ['retirar columna', 'alter table message drop column etiqueta'],
  ['tabla nueva', 'create table if not exists nota_prueba(id text primary key)'],
] as const) {
  const r0 = contar(RESYNC), l0 = listos();
  await pool.query(ddl);
  const texto = `tras ${nombre} ${Date.now()}`; const t0 = Date.now();
  await publicar(texto);
  const t = await esperar(() => c.ve(texto));
  anotar(`Esquema · ${nombre}: el cliente recibe un Message nuevo en ${t >= 0 ? Date.now() - t0 + ' ms' : 'NUNCA'}; líneas de resincronización nuevas: ${contar(RESYNC) - r0}; reinicios: ${listos() - l0}`);
}

// 2 · Réplica perdida (volumen de zero-cache borrado) con un Message escrito mientras zero-cache está caído
if (!soloRestaurar) {
  const texto = `durante la caída ${Date.now()}`;
  const r0 = contar(RESYNC), e0 = estadoNoEncontrado;
  const tArr = await reiniciarZero(async () => { await control('replica/borrar'); await publicar(texto); });
  const t = await esperar(() => c.ve(texto), 120000);
  anotar(`Réplica borrada: zero-cache listo en ${tArr} ms; el cliente ve lo escrito durante la caída: ${t >= 0}; onClientStateNotFound: ${estadoNoEncontrado - e0}; líneas de resincronización: ${contar(RESYNC) - r0}`);
}

// 3 · Restaurar Postgres desde una copia en frío (instantánea del volumen, con slots) y sin slots (PITR)
for (const variante of ['pg/restaurar', 'pg/restaurar+replica/borrar', 'pg/restaurarSinSlots'] as const) {
  // copia
  await reiniciarZero(async () => { await control('pg/parar'); await control('pg/copiar'); await control('pg/arrancar'); });
  await esperar(async () => (await pool.query('select 1').then(() => true, () => false)));
  // cambio posterior a la copia, que la restauración debe hacer desaparecer
  const perdido = `posterior a la copia ${Date.now()}`;
  await publicar(perdido);
  const visto = await esperar(() => c.ve(perdido));
  const r0 = contar(RESYNC), e0 = estadoNoEncontrado, l0 = lineas().length;
  const tArr = await reiniciarZero(async () => { await control('pg/parar'); for (const a of variante.split('+')) await control(a); await control('pg/arrancar'); });
  await dormir(5000);
  // ¿Qué sirve zero-cache a un cliente recién instalado?
  let nuevos: any[] = [];
  const zNuevo = new Zero({ cacheURL: CACHE, userID: 'ana', auth: 'tok-ana', schema, context: { memberId: 'ana' }, kvStore: 'mem', logLevel: 'error' });
  zNuevo.materialize((queries as any).mensajes()).addListener((d: any) => (nuevos = [...d]));
  await esperar(() => nuevos.length > 0, 30000);
  const fantasmaNuevo = nuevos.some((m) => m.cuerpo === perdido);
  await zNuevo.close();
  const enPg = (await pool.query('select count(*)::int n from message where cuerpo=$1', [perdido])).rows[0].n;
  const despues = `tras restaurar ${Date.now()}`; await publicar(despues);
  const tNuevo = await esperar(() => c.ve(despues), 60000);
  const errores = lineas().slice(l0).filter((l) => /error|fatal|invalid|mismatch|ahead|behind/i.test(l)).map((l) => l.slice(0, 220));
  anotar(`Restauración (${variante}): zero-cache ${tArr >= 0 ? `listo en ${tArr} ms` : 'NO arrancó en 180 s'}; el Message posterior a la copia sigue en Postgres: ${enPg > 0}; el cliente existente aún lo muestra: ${c.ve(perdido)} (antes lo vio: ${visto >= 0}); un cliente nuevo lo recibe: ${fantasmaNuevo}; recibe lo nuevo: ${tNuevo >= 0 ? tNuevo + ' ms' : 'NO'}; onClientStateNotFound: ${estadoNoEncontrado - e0}; resincronización: ${contar(RESYNC) - r0}`);
  for (const e of errores.slice(0, 6)) anotar(`    ${e}`);
}

fs.writeFileSync(new URL('./.borrame-prototipo/operar.txt', import.meta.url), nota.join('\n'));
await c.z.close();
process.exit(0);
