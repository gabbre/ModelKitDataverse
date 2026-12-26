import assert from 'node:assert/strict';
import { test } from 'node:test';
import native from '../modules/mk-native/index.web.ts';
import { createEngine, type Storage } from '../src/lib/engine.ts';
import { detectGrade, filterKits, findByUrl, isScalemates, NO_FILTERS, parseBackup, parseUrl, type Kit } from '../src/lib/kit.ts';
import { contrasto, daTema } from '../src/ui/ruoli.ts';
import { TEMI } from '../src/ui/temi.ts';
import { sito } from './sito.mjs';

const SALT = 'YwGMb/AmCjpRumlfTe3r5A==', PW = 'prova però ✓', ITER = 1000;
const enc = (t: string) => new TextEncoder().encode(t);
const kit = (id: string, x: Partial<Kit> = {}): Kit => ({ id, added: 1, status: 'scatola', name: id, photo: null, ...x });
const until = async (f: () => boolean) => { for (let i = 0; i < 400 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); assert.ok(f(), 'attesa scaduta'); };

/** GitHub finto: file nel ramo dati, sha che cambia a ogni scrittura. */
async function server(kits: Kit[]) {
  sito.setup(SALT, ITER);
  const key = await sito.derive(PW); sito.setKey(key);
  const s = {
    online: true, n: 1, puts: [] as string[], beforePut: null as null | (() => Promise<void>), token: 'tok',
    files: new Map<string, Uint8Array>(),
    async write(k: Kit[]) { s.files.set('catalogo.enc', await sito.encBin(enc(JSON.stringify({ v: 1, kits: k })))); s.n++; },
    async read(): Promise<Kit[]> { return JSON.parse(new TextDecoder().decode(await sito.decBin(s.files.get('catalogo.enc')))).kits; },
    fetch: (async (url: string, init: RequestInit = {}) => {
      if (!s.online) throw new TypeError('Network request failed');
      const u = new URL(url), name = u.pathname.split('/contents/')[1];
      if (u.pathname.endsWith('/sale.json')) return Response.json({ s: SALT, i: ITER });
      if (u.pathname.endsWith('/token.enc')) return new Response(await sito.encBin(enc(s.token + '\n')));
      if ((init.headers as any).Authorization !== 'Bearer tok') return new Response('', { status: 401 });
      if (init.method === 'PUT') {
        const b = JSON.parse(init.body as string);
        assert.equal(b.branch, 'dati');
        if (name === 'catalogo.enc') {
          const hook = s.beforePut; s.beforePut = null; if (hook) await hook();
          if (b.sha !== 'sha' + s.n) return new Response('', { status: 409 });
          s.n++;
        } else if (s.files.has(name)) return new Response('', { status: 422 });
        s.files.set(name, sito.b64(b.content)); s.puts.push(name);
        return Response.json({});
      }
      assert.equal(u.searchParams.get('ref'), 'dati');
      const f = s.files.get(name); if (!f) return new Response('', { status: 404 });
      return (init.headers as any).Accept.endsWith('raw') ? new Response(f) : Response.json({ sha: 'sha' + s.n, content: sito.B(f) });
    }) as unknown as typeof fetch,
  };
  await s.write(kits);
  return s;
}
function memory() {
  const m = new Map<string, string>(), ph = new Map<string, string>(); let key: string | null = null;
  const st: Storage = {
    get: async (n) => m.get(n) ?? null, set: async (n, v) => { m.set(n, v); }, del: async (n) => { m.delete(n); },
    getKey: async () => key, setKey: async (k) => { key = k; },
    photoUri: async (p) => (ph.has(p) ? 'file:' + p : null), photoData: async (p) => ph.get(p) ?? null,
    savePhoto: async (p, d) => { ph.set(p, d); return 'file:' + p; }, clearPhotos: async () => ph.clear(),
  };
  return Object.assign(st, { m, ph });
}

test('accesso, lettura e scrittura compatibili col sito', async () => {
  const s = await server([kit('a', { name: 'Zaku à' })]), mem = memory(), e = createEngine(native, mem, s.fetch);
  await e.start(); assert.equal(e.get().phase, 'chiuso');
  assert.equal(await e.login('sbagliata', true), 'Password errata.');
  assert.equal(await e.login(PW, true), null);
  await until(() => e.get().kits.length === 1);
  assert.equal(e.get().kits[0].name, 'Zaku à');
  await e.save(kit('b')); await until(() => e.get().pending === 0);
  assert.deepEqual((await s.read()).map((k) => k.id), ['a', 'b']);
  await e.remove('a'); await until(() => e.get().pending === 0);
  assert.deepEqual((await s.read()).map((k) => k.id), ['b']);
});

test('offline: riapre la copia salvata, mette in coda e poi sincronizza', async () => {
  const s = await server([kit('a')]), mem = memory(), e = createEngine(native, mem, s.fetch);
  await e.login(PW, true); await until(() => mem.m.has('catalogo') && e.get().kits.length === 1);
  s.online = false;
  const e2 = createEngine(native, mem, s.fetch);
  await e2.start();
  assert.equal(e2.get().phase, 'aperto'); assert.equal(e2.get().kits.length, 1);
  await e2.save(kit('b')); await until(() => e2.get().status.startsWith('Offline'));
  assert.equal(e2.get().kits.length, 2);
  // app chiusa e riaperta: la modifica in attesa c'e' ancora
  const e3 = createEngine(native, mem, s.fetch);
  await e3.start(); assert.equal(e3.get().pending, 1); assert.equal(e3.get().kits.length, 2);
  s.online = true; await e3.sync(); await until(() => e3.get().pending === 0);
  assert.equal((await s.read()).length, 2);
  await e.logout(); await e2.logout(); await e3.logout();
});

test('conflitto con un altro dispositivo: nessuna modifica persa', async () => {
  const s = await server([kit('a')]), e = createEngine(native, memory(), s.fetch);
  await e.login(PW, false); await until(() => e.get().kits.length === 1);
  s.beforePut = () => s.write([kit('a', { name: 'dal PC' }), kit('pc')]);
  await e.save(kit('tel')); await until(() => e.get().pending === 0);
  assert.deepEqual((await s.read()).map((k) => k.name), ['dal PC', 'pc', 'tel']);
});

test('foto: caricata prima del catalogo, leggibile dal sito e dall’app', async () => {
  const s = await server([]), e = createEngine(native, memory(), s.fetch), data = sito.B(crypto.getRandomValues(new Uint8Array(1000)));
  await e.login(PW, false); await until(() => e.get().status === '');
  const p = await e.addPhoto(data); assert.match(p, /^img\/[0-9a-f]{20}\.enc$/);
  await e.save(kit('a', { photo: p }), true); await until(() => e.get().pending === 0);
  assert.deepEqual(s.puts, [p, 'catalogo.enc']);
  assert.equal(sito.B(await sito.decBin(s.files.get(p))), data);
  const mem = memory(), e2 = createEngine(native, mem, s.fetch);
  await e2.login(PW, false); await e2.photo(p); assert.equal(mem.ph.get(p), data);
});

test('uscita e password cambiata', async () => {
  const s = await server([kit('a')]), mem = memory(), e = createEngine(native, mem, s.fetch);
  await e.login(PW, true); await until(() => mem.m.has('catalogo'));
  await e.logout();
  assert.equal(await mem.getKey(), null); assert.equal(mem.m.has('catalogo'), false); assert.equal(e.get().phase, 'chiuso');
  await e.login(PW, true); await until(() => e.get().kits.length === 1);
  sito.setKey(await sito.derive('nuova'));
  const e2 = createEngine(native, mem, s.fetch);
  await e2.start(); await until(() => e2.get().phase === 'chiuso');
  assert.match(e2.get().status, /password è cambiata/); assert.equal(e2.get().kits.length, 0);
});

test('backup con foto nel testo', async () => {
  const s = await server([]), e = createEngine(native, memory(), s.fetch);
  await e.login(PW, false); await until(() => e.get().status === '');
  const ks = parseBackup(JSON.stringify({ kits: [kit('x', { photo: 'data:image/jpeg;base64,/9j/AA==' }), { id: 'rotto' }] }))!;
  assert.equal(ks.length, 1); assert.equal(parseBackup('ciao'), null);
  await e.importKits(ks); await until(() => e.get().pending === 0);
  assert.match((await s.read())[0].photo!, /^img\//); assert.equal(s.puts.length, 2);
});

test('regole dei kit', () => {
  assert.deepEqual(parseUrl('https://www.scalemates.com/kits/tamiya-35216-tiger-i--123'), { brand: 'Tamiya', code: '35216', name: 'Tiger I' });
  assert.ok(isScalemates('https://www.scalemates.com')); assert.ok(!isScalemates('https://www.scalemates.com.altro.it')); assert.ok(!isScalemates('http://www.scalemates.com'));
  assert.equal(detectGrade('HG 1/144 Aerial'), 'HG'); assert.equal(detectGrade('Tiger I'), 'NG');
  const ks = [kit('a', { url: 'https://www.scalemates.com/kits/x-1-y--1', scale: '1/35', added: 1 }), kit('b', { scale: '1/144', bootleg: true, added: 2 })];
  assert.equal(findByUrl(ks, 'https://www.scalemates.com/kits/X-1-y--1/?q=1')?.id, 'a');
  assert.deepEqual(filterKits(ks, NO_FILTERS).map((k) => k.id), ['b', 'a']);
  assert.deepEqual(filterKits(ks, { ...NO_FILTERS, sort: 'scale' }).map((k) => k.id), ['a', 'b']);
  assert.deepEqual(filterKits(ks, { ...NO_FILTERS, boot: 'no' }).map((k) => k.id), ['a']);
});

test('i testi si leggono in tutti i temi, chiari e scuri', () => {
  for (const [nome, t] of Object.entries(TEMI)) for (const modo of ['light', 'dark'] as const) {
    const c = daTema(t[modo], modo === 'dark');
    const coppie = { testo: [c.text, c.containerHigh], attenuato: [c.muted, c.containerHigh], attenuatoScheda: [c.muted, c.card], accento: [c.accent, c.container],
      primario: [c.accentText, c.accent], fab: [c.onPrimaryContainer, c.primaryContainer], tonale: [c.onSecondaryContainer, c.secondaryContainer], errore: [c.danger, c.container],
      bootleg: [c.surface, c.danger], b1: [c.text, c.b1], b2: [c.text, c.b2], b3: [c.text, c.b3], b4: [c.text, c.b4] };
    for (const [k, [a, b]] of Object.entries(coppie)) assert.ok(contrasto(a, b) >= 4.45, `${nome} ${modo} ${k}: ${contrasto(a, b).toFixed(2)}`);
  }
});
