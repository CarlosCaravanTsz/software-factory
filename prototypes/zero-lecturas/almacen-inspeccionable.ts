// PROTOTIPO desechable · ticket #60. Almacén local de Zero que se puede inspeccionar desde fuera,
// para comprobar qué queda "en disco" del cliente (equivale a lo que guardaría IndexedDB).
const congelar = (v: any): any => { if (v && typeof v === 'object') { Object.values(v).forEach(congelar); Object.freeze(v); } return v; };

export function crearDisco() {
const disco = new Map<string, Map<string, string>>();

function crear(nombre: string) {
  if (!disco.has(nombre)) disco.set(nombre, new Map());
  const datos = disco.get(nombre)!;
  let cola: Promise<void> = Promise.resolve();
  const lector = (pend?: Map<string, string | undefined>) => ({
    closed: false,
    async has(k: string) { return pend?.has(k) ? pend.get(k) !== undefined : datos.has(k); },
    async get(k: string) { const v = pend?.has(k) ? pend.get(k) : datos.get(k); return v === undefined ? undefined : congelar(JSON.parse(v)); },
  });
  return {
    closed: false, kind: 'inspeccionable',
    async read() { return { ...lector(), release() {} }; },
    async write() {
      let soltar!: () => void;
      const previa = cola; cola = new Promise((ok) => (soltar = ok)); await previa;
      const pend = new Map<string, string | undefined>();
      return {
        ...lector(pend),
        async put(k: string, v: unknown) { pend.set(k, JSON.stringify(v)); },
        async del(k: string) { pend.set(k, undefined); },
        async commit() { for (const [k, v] of pend) v === undefined ? datos.delete(k) : datos.set(k, v); },
        release() { soltar(); },
      };
    },
    async close() {},
  };
}

const proveedor = { create: crear, drop: async (n: string) => { disco.delete(n); } };

/** Cuántos valores del almacén contienen el texto (p. ej. un canario de un Project). */
function buscar(texto: string) {
  let n = 0;
  for (const datos of disco.values()) for (const v of datos.values()) if (v.includes(texto)) n++;
  return n;
}

return { proveedor, buscar, disco };
}
