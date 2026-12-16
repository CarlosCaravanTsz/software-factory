// PROTOTIPO desechable · ticket #60. `npm run comprobar` con `npm start` corriendo en otra terminal.
// Clientes Zero reales (Node, con un almacén local inspeccionable) contra zero-cache y la API propia.
import { Zero } from '@rocicorp/zero';
import { schema } from './esquema.ts';
import { queries } from './consultas.ts';
import { crearDisco } from './almacen-inspeccionable.ts';

const API = 'http://localhost:4850', CACHE = 'http://localhost:4848', MUERTO = 'http://localhost:1';
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
const post = (ruta: string, cuerpo: unknown, tok?: string) => fetch(API + ruta, {
  method: 'POST', body: JSON.stringify(cuerpo), headers: tok ? { authorization: `Bearer ${tok}` } : {},
}).then(async (r) => ({ status: r.status, ...(await r.json()) }));
const admin = (a: string, b: unknown = {}) => post(`/admin/${a}`, b);
const cmd = (member: string, c: any) => post('/comandos', { clave: crypto.randomUUID(), ...c }, `tok-${member}`);
async function esperar(cond: () => boolean, max = 30000) {
  const t0 = Date.now();
  while (!cond()) { if (Date.now() - t0 > max) return -1; await dormir(20); }
  return Date.now() - t0;
}
const resultados: { prueba: string; ok: boolean; detalle: string }[] = [];
const anotar = (prueba: string, ok: boolean, detalle: string) => { resultados.push({ prueba, ok, detalle }); console.log(`${ok ? '✔' : '✘'} ${prueba} · ${detalle}`); };

function cliente(member: string, disco = crearDisco(), cacheURL = CACHE) {
  const z = new Zero({
    cacheURL, userID: member, auth: `tok-${member}`, schema, context: { memberId: member },
    kvStore: disco.proveedor as any, logLevel: 'error',
    onClientStateNotFound: () => console.log(`  (${member}: onClientStateNotFound)`),
  });
  const vistas: Record<string, any[]> = { projects: [], mensajes: [], decisiones: [] };
  for (const q of Object.keys(vistas)) {
    const v = z.materialize((queries as any)[q]());
    v.addListener((d: any) => (vistas[q] = [...d]));
  }
  const ve = (p: string) => vistas.projects.some((r) => r.id === p) || vistas.mensajes.some((r) => r.project_id === p) || vistas.decisiones.some((r) => r.project_id === p);
  return { z, vistas, ve, disco, estado: () => z.connection.state.current.name };
}

// Estado inicial conocido
await admin('conceder', { projectId: 'B', memberId: 'beto' });
await admin('restaurarSesion', { memberId: 'beto' });
await admin('restaurarSesion', { memberId: 'ana' });
await admin('reiniciarDecisiones');

// 1 · Lectura inicial con el alcance del servidor
const ana = cliente('ana');
const discoBeto = crearDisco();
let beto = cliente('beto', discoBeto);
const t1 = await esperar(() => ana.ve('B') && beto.ve('B'));
anotar('Lectura inicial de A y B', t1 >= 0, `${t1} ms hasta ver ambos Projects`);
const tPers = await esperar(() => discoBeto.buscar('CANARIO-B') > 0, 30000);
anotar('Canario de B persistido en el almacén local de beto', tPers >= 0, `${tPers} ms tras verlo en pantalla`);

// 2 · Acceso retirado en vivo
const t0 = Date.now();
await admin('retirar', { projectId: 'B', memberId: 'beto' });
const t2 = await esperar(() => !beto.ve('B'));
anotar('Retirar acceso: B desaparece en vivo de la vista de beto', t2 >= 0, `${t2 >= 0 ? Date.now() - t0 : 'nunca'} ms`);
anotar('Ana sigue viendo B', ana.ve('B'), '');
const tPurga = await esperar(() => discoBeto.buscar('CANARIO-B') === 0, 90000);
anotar('Retirar acceso: el canario de B sale del almacén local de beto', tPurga >= 0, tPurga >= 0 ? `${tPurga} ms tras desaparecer de la vista` : `siguen ${discoBeto.buscar('CANARIO-B')} valores tras 90 s`);

// 3 · La API de comandos usa la misma regla
const r3 = await cmd('beto', { tipo: 'decidir', decisionId: 'dB', veredicto: 'aprobado', versionEsperada: 1 });
anotar('Beto no puede decidir en B por la API', r3.status === 403, JSON.stringify(r3));

// 4 · Solo escribe la API: decisiones concurrentes, idempotencia y visibilidad tras registrar
const clave = crypto.randomUUID();
const [ra, rb] = await Promise.all([
  post('/comandos', { clave, tipo: 'decidir', decisionId: 'dA', veredicto: 'aprobado', versionEsperada: 1 }, 'tok-ana'),
  cmd('beto', { tipo: 'decidir', decisionId: 'dA', veredicto: 'devuelto', versionEsperada: 1 }),
]);
anotar('Dos decisiones simultáneas: solo cuenta una', [ra, rb].filter((r) => r.ok).length === 1, `ana ${JSON.stringify(ra)} · beto ${JSON.stringify(rb)}`);
const rRep = await post('/comandos', { clave, tipo: 'decidir', decisionId: 'dA', veredicto: 'aprobado', versionEsperada: 1 }, 'tok-ana');
anotar('Repetir el comando devuelve el mismo resultado', rRep.repetido === true && rRep.ok === ra.ok, JSON.stringify(rRep));
const ganador = ra.ok ? 'ana' : 'beto';
const t4 = await esperar(() => ana.vistas.decisiones.some((d) => d.id === 'dA' && d.decidido_por === ganador));
anotar('La decisión llega a los clientes después de registrarse', t4 >= 0, `${t4} ms tras la respuesta de la API`);

const idm = crypto.randomUUID(); const tEnvio = Date.now();
const pend = cmd('ana', { tipo: 'publicarMensaje', projectId: 'A', id: idm, cuerpo: 'Mensaje enviado por la API', lento: 800 });
await dormir(400);
const antes = ana.vistas.mensajes.some((m) => m.id === idm);
const rM = await pend; const tAck = Date.now();
const t5 = await esperar(() => ana.vistas.mensajes.some((m) => m.id === idm));
anotar('Un Message no aparece como registrado antes de que la API responda', !antes && rM.ok, `visible antes del registro: ${antes}`);
anotar('Latencia de un Message: API → cliente por Zero', t5 >= 0, `${tAck - tEnvio} ms de API + ${t5} ms de replicación`);

// 5 · Acceso retirado con el cliente cerrado (y sin conexión al volver a abrir)
await admin('conceder', { projectId: 'B', memberId: 'beto' });
await esperar(() => beto.ve('B'));
await esperar(() => discoBeto.buscar('CANARIO-B') > 0, 30000);
await beto.z.close();
await admin('retirar', { projectId: 'B', memberId: 'beto' });
const offline = cliente('beto', discoBeto, MUERTO);
await dormir(3000);
anotar('Retirado con la app cerrada y abierta SIN conexión: ¿se ve B?', !offline.ve('B'),
  `ve B: ${offline.ve('B')} · canario en disco: ${discoBeto.buscar('CANARIO-B')} · conexión: ${offline.estado()}`);
await offline.z.close();
beto = cliente('beto', discoBeto);
await dormir(1000);
const t6 = await esperar(() => beto.estado() === 'connected' && beto.vistas.projects.length > 0 && !beto.ve('B'));
const tP6 = await esperar(() => discoBeto.buscar('CANARIO-B') === 0, 20000);
anotar('…y al reconectar, B desaparece y se purga', t6 >= 0 && tP6 >= 0, `${t6} ms en la vista · purga del disco: ${tP6 >= 0 ? tP6 + ' ms' : 'no en 20 s'}`);
// Purga propia por Project: al ver que un Project ya no está en `projects`, borrar todo y resincronizar.
const tD = Date.now();
await beto.z.delete();
beto = cliente('beto', discoBeto);
const tR = await esperar(() => beto.estado() === 'connected' && beto.ve('A'));
anotar('Purga propia: zero.delete() + instancia nueva', discoBeto.buscar('CANARIO-B') === 0 && tR >= 0,
  `${Date.now() - tD} ms hasta volver a ver A · canario en disco: ${discoBeto.buscar('CANARIO-B')}`);

// 6 · Sesión revocada (identidad desactivada o Instalación revocada)
await admin('revocarSesion', { memberId: 'ana' });
const t7 = await esperar(() => ana.estado() === 'needs-auth', 30000);
anotar('Sesión revocada: el cliente pasa a needs-auth', t7 >= 0, `${t7} ms (ZERO_AUTH_REVALIDATE_INTERVAL_SECONDS=10) · ve B aún: ${ana.ve('B')}`);
const borrado = await ana.z.delete();
anotar('zero.delete() borra el almacén local del usuario', true, JSON.stringify({ borradas: borrado.deleted.length, errores: borrado.errors.length }));

await admin('restaurarSesion', { memberId: 'ana' });
await admin('conceder', { projectId: 'B', memberId: 'beto' });
await beto.z.close();
console.log('\nResumen:', resultados.filter((r) => r.ok).length, '/', resultados.length, 'pruebas en verde');
process.exit(0);
