// PROTOTIPO desechable · ticket #60.
// Servidor de ESF en miniatura: endpoint de consultas de Zero + API de comandos (la única que escribe)
// + acciones de administración para el panel del prototipo. Todo en memoria salvo Postgres.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { handleQueryRequest } from '@rocicorp/zero/server';
import { zeroNodePg } from '@rocicorp/zero/server/adapters/pg';
import { mustGetQuery } from '@rocicorp/zero';
import { schema } from './esquema.ts';
import { queries } from './consultas.ts';
import { exigirAcceso, memberDeAuth, sesiones } from './autorizacion.ts';

export function crearServidor(pool: pg.Pool, puerto: number) {
  const db = zeroNodePg(schema, pool);
  const registro: string[] = [];
  const log = (s: string) => { registro.push(`${new Date().toISOString().slice(11, 23)} ${s}`); if (registro.length > 200) registro.shift(); console.log('[api]', s); };

  async function comando(memberId: string, c: any) {
    // Idempotencia: la misma clave devuelve el mismo resultado.
    const previo = await pool.query('select resultado from comando where clave=$1', [c.clave]);
    if (previo.rowCount) return { ...previo.rows[0].resultado, repetido: true };
    let resultado: any;
    if (c.tipo === 'publicarMensaje') {
      await exigirAcceso(db, memberId, c.projectId);
      if (c.lento) await new Promise((r) => setTimeout(r, c.lento));
      await pool.query('insert into message(id,project_id,autor_id,cuerpo,creado) values($1,$2,$3,$4,$5) on conflict do nothing',
        [c.id, c.projectId, memberId, c.cuerpo, Date.now()]);
      resultado = { ok: true };
    } else if (c.tipo === 'decidir') {
      const d = await pool.query('select * from decision where id=$1', [c.decisionId]);
      if (!d.rowCount) throw Object.assign(new Error('no existe'), { status: 404 });
      await exigirAcceso(db, memberId, d.rows[0].project_id);
      if (c.lento) await new Promise((r) => setTimeout(r, c.lento));
      const u = await pool.query(
        "update decision set veredicto=$1, decidido_por=$2, version=version+1 where id=$3 and version=$4 and veredicto='pendiente' returning version",
        [c.veredicto, memberId, c.decisionId, c.versionEsperada]);
      resultado = u.rowCount ? { ok: true, version: u.rows[0].version }
        : { ok: false, motivo: `ya decidido por ${d.rows[0].decidido_por || '?'}` };
    } else throw Object.assign(new Error('comando desconocido'), { status: 400 });
    await pool.query('insert into comando(clave,resultado) values($1,$2)', [c.clave, resultado]);
    log(`${memberId} ${c.tipo} → ${JSON.stringify(resultado)}`);
    return resultado;
  }

  async function admin(accion: string, b: any) {
    if (accion === 'retirar') await pool.query('delete from project_access where project_id=$1 and member_id=$2', [b.projectId, b.memberId]);
    else if (accion === 'conceder') await pool.query('insert into project_access(id,project_id,member_id) values($1,$2,$3) on conflict do nothing', [`${b.projectId}-${b.memberId}`, b.projectId, b.memberId]);
    else if (accion === 'revocarSesion') { for (const [t, m] of sesiones) if (m === b.memberId) sesiones.delete(t); }
    else if (accion === 'restaurarSesion') sesiones.set(`tok-${b.memberId}`, b.memberId);
    else if (accion === 'reiniciarDecisiones') await pool.query("update decision set veredicto='pendiente', decidido_por='', version=1");
    log(`admin ${accion} ${JSON.stringify(b)}`);
    const acc = await pool.query('select project_id, member_id from project_access order by 1,2');
    return { acceso: acc.rows, sesiones: [...sesiones.values()] };
  }

  const leer = (req: http.IncomingMessage) => new Promise<string>((ok) => { let s = ''; req.on('data', (d) => (s += d)); req.on('end', () => ok(s)); });
  const json = (res: http.ServerResponse, st: number, v: unknown) => { res.writeHead(st, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }); res.end(JSON.stringify(v)); };

  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url!, `http://localhost:${puerto}`);
    try {
      if (req.method === 'OPTIONS') return json(res, 204, null);
      if (url.pathname === '/zero/query') {
        const memberId = memberDeAuth(req.headers.authorization);
        if (!memberId) { log(`query 401 (sesión no válida)`); return json(res, 401, { error: 'sin sesión' }); }
        const body = await leer(req);
        const request = new Request(url, { method: 'POST', headers: req.headers as any, body });
        const r = await handleQueryRequest({
          handler: (name, args) => mustGetQuery(queries, name).fn({ args, ctx: { memberId } }),
          schema, request, userID: memberId,
        });
        log(`query transformada para ${memberId}: ${JSON.parse(body).map?.((q: any) => q.name).join(',') ?? ''}`);
        return json(res, 200, r);
      }
      if (url.pathname === '/zero/mutate') {
        log('mutate rechazado: ESF solo escribe por la API de comandos');
        return json(res, 403, { error: 'ESF no acepta escrituras por Zero' });
      }
      if (url.pathname === '/comandos' && req.method === 'POST') {
        const memberId = memberDeAuth(req.headers.authorization);
        if (!memberId) return json(res, 401, { error: 'sin sesión' });
        return json(res, 200, await comando(memberId, JSON.parse(await leer(req))));
      }
      if (url.pathname.startsWith('/admin/')) return json(res, 200, await admin(url.pathname.slice(7), JSON.parse((await leer(req)) || '{}')));
      if (url.pathname === '/registro') return json(res, 200, registro);
      // Estáticos del cliente web (dist/)
      const f = path.join(import.meta.dirname, 'dist', url.pathname === '/' ? 'index.html' : url.pathname);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) {
        res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/manifest+json' : 'text/html' });
        return fs.createReadStream(f).pipe(res);
      }
      json(res, 404, { error: 'no encontrado' });
    } catch (e: any) {
      log(`error ${e.status ?? 500}: ${e.message}`);
      json(res, e.status ?? 500, { error: e.message });
    }
  });
  return new Promise<http.Server>((ok) => srv.listen(puerto, '0.0.0.0', () => ok(srv)));
}
