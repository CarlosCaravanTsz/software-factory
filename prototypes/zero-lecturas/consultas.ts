// PROTOTIPO desechable · ticket #60. Consultas con nombre: el servidor las transforma con el contexto
// de la sesión, así que el cliente no puede pedir filas fuera de su alcance.
import { defineQueries, defineQuery } from '@rocicorp/zero';
import { zql } from './esquema.ts';
import { conAcceso, type Ctx } from './autorizacion.ts';

export const queries = defineQueries({
  projects: defineQuery(({ ctx }: { ctx: Ctx }) => conAcceso(zql.project, ctx.memberId).orderBy('id', 'asc')),
  mensajes: defineQuery(({ ctx }: { ctx: Ctx }) => conAcceso(zql.message, ctx.memberId).orderBy('creado', 'asc')),
  decisiones: defineQuery(({ ctx }: { ctx: Ctx }) => conAcceso(zql.decision, ctx.memberId).orderBy('id', 'asc')),
});
