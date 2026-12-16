// PROTOTIPO desechable · ticket #60. Cliente web/PWA (el mismo bundle serviría al renderer de Electron).
// Lee por Zero, escribe solo por la API de comandos. Sin React para que quepa en un archivo.
import { Zero } from '@rocicorp/zero';
import { schema } from '../esquema.ts';
import { queries } from '../consultas.ts';

const API = location.origin;
// ?cache=https://… cuando zero-cache se publica por otro origen (p. ej. tailscale serve para probar en iPhone).
const CACHE = new URLSearchParams(location.search).get('cache') ?? localStorage.getItem('cache') ?? `${location.protocol}//${location.hostname}:4848`;
localStorage.setItem('cache', CACHE);
const $ = (s: string) => document.querySelector(s) as HTMLElement;
const member = new URLSearchParams(location.search).get('m') ?? localStorage.getItem('member') ?? 'beto';
localStorage.setItem('member', member);

type Estado = { projects: any[]; mensajes: any[]; decisiones: any[] };
let datos: Estado = { projects: [], mensajes: [], decisiones: [] };
const pendientes = new Map<string, { projectId: string; cuerpo: string }>(); // Messages enviados aún no registrados
const decidiendo = new Set<string>();
const eventos: string[] = [];
const evento = (s: string) => { eventos.unshift(`${new Date().toLocaleTimeString()} ${s}`); eventos.length = Math.min(eventos.length, 12); pintar(); };
let vistos = new Set<string>();
let z: Zero<any>;

function crear() {
  z = new Zero({
    cacheURL: CACHE, userID: member, auth: `tok-${member}`, schema, context: { memberId: member },
    onClientStateNotFound: () => { evento('onClientStateNotFound → instancia nueva'); z.close(); crear(); },
    onStorageFailure: (e) => evento(`onStorageFailure: ${e.kind}`),
  });
  for (const q of ['projects', 'mensajes', 'decisiones'] as const) {
    z.materialize((queries as any)[q]()).addListener((d: any) => {
      datos = { ...datos, [q]: [...d] };
      if (q === 'mensajes') for (const m of d) pendientes.delete(m.id);
      if (q === 'projects') purgarSiHaceFalta();
      pintar();
    });
  }
  z.connection.state.subscribe(() => pintar());
  (window as any).z = z;
}

// Purga propia por Project: si un Project visto desaparece, se borra todo el almacén local y se resincroniza.
async function purgarSiHaceFalta() {
  const ahora = new Set(datos.projects.map((p) => p.id));
  const perdidos = [...vistos].filter((p) => !ahora.has(p));
  vistos = new Set([...vistos].filter((p) => ahora.has(p)).concat([...ahora]));
  if (perdidos.length && z.connection.state.current.name === 'connected') {
    evento(`acceso retirado a ${perdidos.join(',')} → zero.delete() y resincronizar`);
    const viejo = z; await viejo.delete(); crear();
  }
}

async function comando(c: any) {
  const r = await fetch(`${API}/comandos`, { method: 'POST', headers: { authorization: `Bearer tok-${member}` }, body: JSON.stringify({ clave: crypto.randomUUID(), ...c }) });
  return { status: r.status, ...(await r.json()) };
}
async function admin(a: string, b: any) { await fetch(`${API}/admin/${a}`, { method: 'POST', body: JSON.stringify(b) }); evento(`admin ${a} ${JSON.stringify(b)}`); }

(window as any).acciones = {
  enviar: async (projectId: string) => {
    const input = $(`#nuevo-${projectId}`) as HTMLInputElement; const id = crypto.randomUUID();
    pendientes.set(id, { projectId, cuerpo: input.value }); pintar();
    const r = await comando({ tipo: 'publicarMensaje', projectId, id, cuerpo: input.value, lento: 1500 });
    if (!r.ok) { pendientes.delete(id); evento(`Message rechazado: ${r.error}`); }
    input.value = '';
  },
  decidir: async (id: string, version: number) => {
    decidiendo.add(id); pintar();
    const r = await comando({ tipo: 'decidir', decisionId: id, veredicto: 'aprobado', versionEsperada: version, lento: 1500 });
    decidiendo.delete(id); evento(`decidir ${id}: ${JSON.stringify(r)}`);
  },
  retirar: () => admin('retirar', { projectId: 'B', memberId: 'beto' }),
  conceder: () => admin('conceder', { projectId: 'B', memberId: 'beto' }),
  revocar: () => admin('revocarSesion', { memberId: member }),
  restaurar: () => admin('restaurarSesion', { memberId: member }),
  reiniciar: () => admin('reiniciarDecisiones', {}),
  borrarLocal: async () => { await z.delete(); evento('zero.delete()'); crear(); },
};

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
function pintar() {
  if (!z) return;
  const est = z.connection.state.current;
  $('#estado').innerHTML = `<b>${member}</b> · conexión: <code>${est.name}</code> · almacén: <code>${z.kvStore?.kind ?? '?'}</code> · Projects visibles: ${datos.projects.map((p) => p.id).join(', ') || '—'}`;
  $('#projects').innerHTML = datos.projects.map((p) => `
    <section><h2>${esc(p.nombre)}</h2>
      ${datos.mensajes.filter((m) => m.project_id === p.id).map((m) => `<p class="msg">${esc(m.autor_id)}: ${esc(m.cuerpo)}</p>`).join('')}
      ${[...pendientes.values()].filter((m) => m.projectId === p.id).map((m) => `<p class="msg pendiente">${member}: ${esc(m.cuerpo)} <em>pendiente</em></p>`).join('')}
      <p><input id="nuevo-${p.id}" placeholder="Message"> <button onclick="acciones.enviar('${p.id}')">Enviar</button></p>
      ${datos.decisiones.filter((d) => d.project_id === p.id).map((d) => `<p class="dec">${esc(d.asunto)} · <b>${d.veredicto === 'pendiente' ? 'pendiente de decisión' : `${d.veredicto} por ${d.decidido_por}`}</b>
        ${d.veredicto === 'pendiente' ? (decidiendo.has(d.id) ? '<em>registrando…</em>' : `<button onclick="acciones.decidir('${d.id}', ${d.version})">Aprobar</button>`) : ''}</p>`).join('')}
    </section>`).join('');
  $('#eventos').innerHTML = eventos.map((e) => `<li>${esc(e)}</li>`).join('');
  (window as any).estadoPrototipo = { conexion: est.name, datos, pendientes: [...pendientes.values()] };
}
crear();
pintar();
