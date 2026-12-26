// Catalogo cifrato su GitHub (ramo "dati"): stesso formato e stesse regole di salvataggio del sito,
// cosi' app e sito possono lavorare sugli stessi dati nello stesso momento.
import type { Kit } from './kit.ts';

export interface Crypto {
  derive(password: string, salt: string, iterations: number): Promise<string>;
  decrypt(file: string, key: string, salt: string): Promise<string | null>;
  encrypt(plain: string, key: string, salt: string): Promise<string>;
  sha1(data: string): Promise<string>;
}
/** Memoria del telefono */
export interface Storage {
  get(name: string): Promise<string | null>;
  set(name: string, value: string): Promise<void>;
  del(name: string): Promise<void>;
  getKey(): Promise<string | null>;
  setKey(key: string | null): Promise<void>;
  /** foto gia' decifrate, col nome del file cifrato */
  photoUri(path: string): Promise<string | null>;
  photoData(path: string): Promise<string | null>;
  savePhoto(path: string, data: string): Promise<string>;
  clearPhotos(): Promise<void>;
}
type Op = { ts: number } & ({ t: 'put'; kit: Kit; upload?: boolean } | { t: 'del'; id: string });

export interface State { phase: 'avvio' | 'chiuso' | 'aperto'; kits: Kit[]; status: string; pending: number }

const REPO = 'https://api.github.com/repos/gabbre/ModelKitDataverse/contents/';
const SITE = 'https://raw.githubusercontent.com/gabbre/ModelKitDataverse/main/';
const BRANCH = 'dati';

const toB64 = (u: Uint8Array) => {
  let s = '';
  for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192));
  return btoa(s);
};
const textToB64 = (t: string) => toB64(new TextEncoder().encode(t));
const b64ToText = (b: string) => new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));

class HttpError extends Error {
  status: number;
  constructor(status: number) { super('GitHub ' + status); this.status = status; }
}

export function createEngine(crypto: Crypto, store: Storage, http: typeof fetch) {
  let state: State = { phase: 'avvio', kits: [], status: '', pending: 0 };
  const listeners = new Set<() => void>();
  const set = (p: Partial<State>) => { state = { ...state, ...p }; listeners.forEach((f) => f()); };

  let key = '', salt = '', iterations = 250000, token = '';
  let pend: Op[] = [];
  let flushing = false, again = false, retry: ReturnType<typeof setTimeout> | undefined;
  // cambia a ogni uscita: le operazioni rimaste a meta' non devono piu' scrivere nulla
  let session = 0;

  // ---- rete ----
  async function timed(url: string, init?: RequestInit) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 30000);
    try { return await http(url, { ...init, cache: 'no-store', signal: c.signal }); } finally { clearTimeout(t); }
  }
  async function gh(path: string, opt: { put?: object; raw?: boolean } = {}) {
    const r = await timed(REPO + path + (opt.put ? '' : '?ref=' + BRANCH), {
      method: opt.put ? 'PUT' : 'GET',
      headers: {
        Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2022-11-28',
        Accept: opt.raw ? 'application/vnd.github.raw' : 'application/vnd.github+json',
      },
      body: opt.put ? JSON.stringify({ ...opt.put, branch: BRANCH }) : undefined,
    });
    if (!r.ok) throw new HttpError(r.status);
    return r;
  }
  const ghBytes = async (path: string) => toB64(new Uint8Array(await (await gh(path, { raw: true })).arrayBuffer()));

  // ---- accesso ----
  async function site(name: string) {
    const r = await timed(SITE + name + '?t=' + Date.now());
    if (!r.ok) throw new HttpError(r.status);
    return r;
  }
  const useSalt = (t: string | null) => {
    if (!t) return false;
    const j = JSON.parse(t); salt = j.s; iterations = j.i || iterations; return true;
  };
  /** Sale e token aggiornati dal sito; se manca la rete restano quelli salvati. */
  async function fetchAccess() {
    const [s, t] = await Promise.all([
      site('sale.json').then((r) => r.text()),
      site('token.enc').then(async (r) => toB64(new Uint8Array(await r.arrayBuffer()))),
    ]);
    return { s, t };
  }
  const saveAccess = async (a: { s: string; t: string }) => { await store.set('sale', a.s); await store.set('token', a.t); };
  async function unlock(k: string, tokenFile: string | null) {
    const d = tokenFile && (await crypto.decrypt(tokenFile, k, salt));
    if (!d) return false;
    key = k; token = b64ToText(d).trim(); return true;
  }

  async function open() {
    pend = JSON.parse((await store.get('coda')) || '[]');
    const c = await cached();
    set({ phase: 'aperto', kits: c ? applyOps(c, pend) : [], pending: pend.length, status: c ? '' : 'Scarico il catalogo…' });
  }

  async function start() {
    const saved = await store.getKey().catch(() => null);
    try {
      if (saved && useSalt(await store.get('sale')) && (await unlock(saved, await store.get('token')))) {
        await open();
        void renewAccess(saved);
        return;
      }
    } catch {}
    set({ phase: 'chiuso' });
  }
  async function renewAccess(k: string) {
    const mine = session;
    try {
      const a = await fetchAccess();
      if (mine !== session) return;
      const old = salt;
      useSalt(a.s);
      if (await unlock(k, a.t)) await saveAccess(a);
      else {
        // password cambiata: si richiede, ma le modifiche in attesa restano nella coda
        salt = old; key = token = ''; session++;
        await store.setKey(null);
        set({ phase: 'chiuso', kits: [], status: 'La password è cambiata: inseriscila di nuovo.' });
        return;
      }
    } catch {}
    if (mine === session) await sync();
  }

  /** Restituisce un messaggio d'errore, oppure null se l'accesso e' riuscito. */
  async function login(password: string, remember: boolean): Promise<string | null> {
    if (!password) return 'Scrivi la password.';
    try {
      const a = await fetchAccess();
      useSalt(a.s);
      const k = await crypto.derive(password, salt, iterations);
      if (!(await unlock(k, a.t))) return 'Password errata.';
      await saveAccess(a);
      await store.setKey(remember ? k : null);
      await open();
      void sync();
      return null;
    } catch (e) {
      return e instanceof HttpError ? 'Errore: ' + e.message : 'Non riesco a collegarmi: controlla la connessione.';
    }
  }
  async function logout() {
    session++; clearTimeout(retry);
    key = token = ''; pend = [];
    await store.setKey(null);
    for (const n of ['token', 'catalogo', 'coda']) await store.del(n);
    await store.clearPhotos();
    photos.clear();
    set({ phase: 'chiuso', kits: [], status: '', pending: 0 });
  }

  // ---- catalogo ----
  function applyOps(list: Kit[], ops: Op[]) {
    const out = [...list];
    for (const o of ops) {
      const id = o.t === 'del' ? o.id : o.kit.id, i = out.findIndex((k) => k.id === id);
      if (o.t === 'put') { if (i >= 0) out[i] = o.kit; else out.push(o.kit); } else if (i >= 0) out.splice(i, 1);
    }
    return out;
  }
  async function readCat(file: string): Promise<Kit[]> {
    const d = await crypto.decrypt(file, key, salt);
    if (d === null) throw new Error('catalogo illeggibile');
    return JSON.parse(b64ToText(d)).kits || [];
  }
  async function cached() {
    try { const f = await store.get('catalogo'); return f ? await readCat(f) : null; } catch { return null; }
  }
  async function loadCat() {
    const mine = session;
    const j = await (await gh('catalogo.enc')).json();
    const file: string = j.content ? j.content.replace(/\s/g, '') : await ghBytes('catalogo.enc');
    const kits = await readCat(file);
    if (mine === session) await store.set('catalogo', file);
    return { sha: j.sha as string, kits };
  }

  // ---- salvataggio: le modifiche vanno in coda (anche offline) e si applicano all'ultima versione su GitHub ----
  const savePend = () => store.set('coda', JSON.stringify(pend));
  async function change(ops: ({ t: 'put'; kit: Kit; upload?: boolean } | { t: 'del'; id: string })[]) {
    const now = ops.map((o) => ({ ...o, ts: Date.now() }));
    pend = [...pend, ...now];
    set({ kits: applyOps(state.kits, now), pending: pend.length });
    await savePend();
    void flush();
  }
  async function uploadPhoto(path: string) {
    const data = await store.photoData(path);
    if (!data) return;
    const content = await crypto.encrypt(data, key, salt);
    // 422: la stessa foto c'e' gia'
    try { await gh(path, { put: { message: 'Foto', content } }); } catch (e) { if (!(e instanceof HttpError && e.status === 422)) throw e; }
  }
  async function flush() {
    if (flushing) { again = true; return; }
    if (!pend.length || !token) return;
    const mine = session;
    flushing = true; clearTimeout(retry); set({ status: 'Salvataggio…' });
    try {
      for (let n = 0; ; n++) {
        for (const o of pend) if (o.t === 'put' && o.upload) {
          if (o.kit.photo) await uploadPhoto(o.kit.photo);
          if (mine !== session) return;
          o.upload = false; await savePend();
        }
        const cur = await loadCat();
        // una modifica arrivata adesso con una foto da caricare aspetta il giro dopo
        const wait = pend.findIndex((o) => o.t === 'put' && o.upload), ops = wait < 0 ? pend.slice() : pend.slice(0, wait);
        const merged = applyOps(cur.kits, ops);
        const file = await crypto.encrypt(textToB64(JSON.stringify({ v: 1, kits: merged })), key, salt);
        if (mine !== session) return;
        const message = 'Catalogo: ' + ops.length + (ops.length > 1 ? ' modifiche' : ' modifica');
        try { await gh('catalogo.enc', { put: { message, content: file, sha: cur.sha } }); } catch (e) {
          // un altro dispositivo ha salvato intanto: riprovo sulla versione nuova
          if (e instanceof HttpError && (e.status === 409 || e.status === 422) && n < 5) continue;
          throw e;
        }
        if (mine !== session) return;
        pend = pend.slice(ops.length);
        await store.set('catalogo', file); await savePend();
        set({ kits: applyOps(merged, pend), pending: pend.length, status: '' });
        if (pend.length) again = true;
        break;
      }
    } catch (e) {
      if (mine !== session) return;
      const n = pend.length + (pend.length > 1 ? ' modifiche in attesa' : ' modifica in attesa');
      set({ status: (e instanceof HttpError ? 'Salvataggio non riuscito (' + e.message + '), riprovo tra poco: ' : 'Offline: ') + n });
      retry = setTimeout(flush, 30000);
    } finally {
      flushing = false;
      if (again) { again = false; void flush(); }
    }
  }
  /** Invia le modifiche in attesa, oppure rilegge quelle fatte da altri dispositivi. */
  async function sync() {
    if (state.phase !== 'aperto' || !token) return;
    if (pend.length) return flush();
    const mine = session;
    try {
      const c = await loadCat();
      if (mine === session && !pend.length) set({ kits: c.kits, status: '' });
    } catch (e) {
      if (mine !== session) return;
      const why = e instanceof HttpError || (e as Error).message === 'catalogo illeggibile' ? (e as Error).message : 'sei offline';
      set({ status: state.kits.length ? 'Mostro l’ultima copia salvata (' + why + ').' : 'Non riesco a leggere il catalogo (' + why + ').' });
    }
  }

  // ---- foto ----
  const photos = new Map<string, Promise<string>>();
  function photo(path: string): Promise<string> {
    if (!path.startsWith('img/')) return Promise.resolve(path); // link esterno nei vecchi backup
    let p = photos.get(path);
    if (!p) {
      p = (async () => {
        const local = await store.photoUri(path);
        if (local) return local;
        const mine = session, d = await crypto.decrypt(await ghBytes(path), key, salt);
        if (!d || mine !== session) throw new Error('foto illeggibile');
        return store.savePhoto(path, d);
      })();
      photos.set(path, p);
      p.catch(() => photos.delete(path));
    }
    return p;
  }
  /** Tiene sul telefono una foto nuova (JPEG in base64) e ne restituisce il percorso; si carica quando si salva il kit. */
  async function addPhoto(data: string) {
    const path = 'img/' + (await crypto.sha1(data)).slice(0, 20) + '.enc';
    photos.set(path, Promise.resolve(await store.savePhoto(path, data)));
    return path;
  }

  return {
    get: () => state,
    subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; },
    start, login, logout, sync, photo, addPhoto,
    photoData: async (path: string) => { await photo(path); return store.photoData(path); },
    save: (kit: Kit, newPhoto = false) => change([{ t: 'put', kit, upload: newPhoto }]),
    remove: (id: string) => change([{ t: 'del', id }]),
    async importKits(kits: Kit[]) {
      const ops = [];
      for (const k of kits) {
        // i backup possono avere la foto dentro il testo, come data:image
        const data = /^data:image\/[^,]+,(.+)$/s.exec(k.photo || '')?.[1];
        ops.push({ t: 'put' as const, kit: data ? { ...k, photo: await addPhoto(data) } : k, upload: !!data });
      }
      await change(ops);
    },
  };
}
export type Engine = ReturnType<typeof createEngine>;
