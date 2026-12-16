// PROTOTIPO desechable · ticket #60. Esquema Zero de las tablas que se leen por sincronización.
import { createSchema, createBuilder, relationships, string, number, table } from '@rocicorp/zero';

const project = table('project').columns({ id: string(), nombre: string() }).primaryKey('id');

const project_access = table('project_access')
  .columns({ id: string(), project_id: string(), member_id: string() })
  .primaryKey('id');

// Message del Agent Board. Solo existe en Postgres cuando la API lo registró.
const message = table('message')
  .columns({ id: string(), project_id: string(), autor_id: string(), cuerpo: string(), creado: number() })
  .primaryKey('id');

// Decisión sobre un Asunto. `version` es la versión esperada que exige la API de comandos.
const decision = table('decision')
  .columns({ id: string(), project_id: string(), asunto: string(), veredicto: string(), decidido_por: string(), version: number() })
  .primaryKey('id');

const acceso = (t: 'project' | 'message' | 'decision', campo: 'id' | 'project_id') =>
  relationships(t === 'project' ? project : t === 'message' ? message : decision, ({ many }) => ({
    acceso: many({ sourceField: [campo], destField: ['project_id'], destSchema: project_access }),
  }));

export const schema = createSchema({
  tables: [project, project_access, message, decision],
  relationships: [acceso('project', 'id'), acceso('message', 'project_id'), acceso('decision', 'project_id')],
});

export type Schema = typeof schema;
export const zql = createBuilder(schema);
