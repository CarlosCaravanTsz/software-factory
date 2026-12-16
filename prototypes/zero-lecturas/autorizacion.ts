// PROTOTIPO desechable · ticket #60.
// El ÚNICO sitio donde se decide quién ve y quién actúa sobre un Project.
// La regla se escribe una vez, como predicado ZQL, y la usan las dos puertas:
//  - el endpoint de consultas de Zero (lecturas sincronizadas), que la incrusta en la consulta;
//  - la API de comandos, que la ejecuta contra Postgres antes de escribir.
// No hay `definePermissions` ni RLS: ningún segundo lenguaje de permisos.
import { zql } from './esquema.ts';

export type Ctx = { memberId: string };

/** Regla: un Member accede a un Project si existe su fila en project_access. */
export function conAcceso<Q extends { whereExists: Function }>(q: Q, memberId: string): Q {
  return (q as any).whereExists('acceso', (a: any) => a.where('member_id', memberId));
}

/** Para la API de comandos: misma regla, ejecutada en el servidor con ZQL sobre Postgres. */
export async function exigirAcceso(db: { run: Function }, memberId: string, projectId: string) {
  const filas = await db.run(conAcceso(zql.project.where('id', projectId), memberId));
  if (filas.length === 0) throw Object.assign(new Error(`sin acceso al Project ${projectId}`), { status: 403 });
}

// Sesiones emitidas por ESF (en el prototipo, un token opaco por Member, revocable).
export const sesiones = new Map<string, string>([
  ['tok-ana', 'ana'],
  ['tok-beto', 'beto'],
]);

export function memberDeAuth(header: string | null | undefined): string | null {
  const token = header?.replace(/^Bearer\s+/i, '') ?? '';
  return sesiones.get(token) ?? null;
}
