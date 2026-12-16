// PROTOTIPO desechable · ticket #60. `npm run navegador` con `npm start` corriendo.
// El cliente web real en Chromium (el motor del renderer de Electron), con IndexedDB de verdad.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, type Page } from 'playwright-core';

const API = 'http://localhost:4850';
const CHROME = process.env.CHROME ?? path.join(os.homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const PERFIL = path.join(import.meta.dirname, '.borrame-prototipo', 'chrome-beto');
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
const admin = (a: string, b: unknown = {}) => fetch(`${API}/admin/${a}`, { method: 'POST', body: JSON.stringify(b) });
const anotar = (ok: boolean, s: string) => console.log(`${ok ? '✔' : '✘'} ${s}`);
async function esperar(cond: () => Promise<boolean>, max = 30000) {
  const t0 = Date.now();
  while (!(await cond())) { if (Date.now() - t0 > max) return -1; await dormir(50); }
  return Date.now() - t0;
}
const estado = (p: Page) => p.evaluate(() => (window as any).estadoPrototipo ?? { conexion: '?', datos: { projects: [], mensajes: [], decisiones: [] }, pendientes: [] });
const veB = async (p: Page) => (await estado(p)).datos.projects.some((x: any) => x.id === 'B');
// Cuenta los valores de IndexedDB del origen que contienen el canario de B.
const canarioIDB = (p: Page) => p.evaluate(async () => {
  let n = 0;
  for (const { name } of await indexedDB.databases()) {
    const db: IDBDatabase = await new Promise((ok, ko) => { const r = indexedDB.open(name!); r.onsuccess = () => ok(r.result); r.onerror = ko; });
    for (const st of Array.from(db.objectStoreNames)) {
      const todos: any[] = await new Promise((ok) => { const r = db.transaction(st).objectStore(st).getAll(); r.onsuccess = () => ok(r.result); });
      n += todos.filter((v) => JSON.stringify(v).includes('CANARIO-B')).length;
    }
    db.close();
  }
  return n;
});
const abrir = async () => {
  const ctx = await chromium.launchPersistentContext(PERFIL, { executablePath: CHROME, headless: true });
  const p = ctx.pages()[0] ?? (await ctx.newPage());
  p.on('pageerror', (e) => console.log('  [página]', e.message));
  await p.goto(`${API}/?m=beto`);
  return { ctx, p };
};

fs.rmSync(PERFIL, { recursive: true, force: true });
await admin('conceder', { projectId: 'B', memberId: 'beto' });
await admin('restaurarSesion', { memberId: 'beto' });
await admin('reiniciarDecisiones');

let { ctx, p } = await abrir();
const t1 = await esperar(() => veB(p));
anotar(t1 >= 0, `Chromium: beto ve A y B en ${t1} ms`);
const tPers = await esperar(async () => (await canarioIDB(p)) > 0);
anotar(tPers >= 0, `IndexedDB guarda el canario de B (${tPers} ms tras verlo)`);

// Solo escribe la API: Message pendiente y decisión que no se da por confirmada antes de registrarse
await p.fill('#nuevo-A', 'Hola desde Chromium');
await p.click('section:has(#nuevo-A) button:has-text("Enviar")');
await dormir(300);
let e = await estado(p);
anotar(e.pendientes.length === 1 && !e.datos.mensajes.some((m: any) => m.cuerpo === 'Hola desde Chromium'), 'El Message se muestra «pendiente» y no como registrado mientras la API trabaja');
const tMsg = await esperar(async () => { const s = await estado(p); return s.pendientes.length === 0 && s.datos.mensajes.some((m: any) => m.cuerpo === 'Hola desde Chromium'); });
anotar(tMsg >= 0, `…y pasa a registrado cuando llega por Zero (${tMsg} ms después)`);
await p.click('p.dec:has-text("PR #12") button:has-text("Aprobar")');
await dormir(300);
e = await estado(p);
const dA = e.datos.decisiones.find((d: any) => d.id === 'dA');
anotar(dA?.veredicto === 'pendiente' && (await p.isVisible('text=registrando…')), `La decisión sigue «pendiente de decisión» mientras se registra (veredicto en Zero: ${dA?.veredicto})`);
const tDec = await esperar(async () => (await estado(p)).datos.decisiones.find((d: any) => d.id === 'dA')?.veredicto === 'aprobado');
anotar(tDec >= 0, `La decisión aparece aprobada cuando el servidor la registra (${tDec} ms después)`);

// Acceso retirado en vivo, con la purga propia de la página (zero.delete + instancia nueva)
await admin('retirar', { projectId: 'B', memberId: 'beto' });
const tB = await esperar(async () => !(await veB(p)));
const tIDB = await esperar(async () => (await canarioIDB(p)) === 0, 20000);
anotar(tB >= 0 && tIDB >= 0, `Retirar acceso: B sale de la vista en ${tB} ms y de IndexedDB ${tIDB >= 0 ? `${tIDB} ms después` : 'NO (20 s)'}`);
const tA = await esperar(async () => (await estado(p)).datos.projects.some((x: any) => x.id === 'A'));
anotar(tA >= 0, `Tras la purga, A vuelve a mostrarse en ${tA} ms`);

// Almacenamiento borrado por el navegador (como hace Safari con los datos de sitios web)
await admin('conceder', { projectId: 'B', memberId: 'beto' });
await esperar(() => veB(p));
await ctx.close();
fs.rmSync(path.join(PERFIL, 'Default', 'IndexedDB'), { recursive: true, force: true });
({ ctx, p } = await abrir());
const tEv = await esperar(() => veB(p));
anotar(tEv >= 0, `IndexedDB borrado con la app cerrada: al abrir resincroniza y muestra A y B en ${tEv} ms`);
await ctx.close();
process.exit(0);
