import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import type { Storage } from './engine';

const dir = new Directory(Paths.document, 'dati');
const foto = new Directory(Paths.document, 'foto');
for (const d of [dir, foto]) if (!d.exists) d.create({ intermediates: true, idempotent: true });

const photoFile = (path: string) => new File(foto, path.replace(/^img\//, '').replace(/\.enc$/, '') + '.jpg');

/** Scrive a parte e poi sostituisce: se l'app viene chiusa a meta' resta la versione precedente. */
async function writeSafe(f: File, value: string, encoding: 'utf8' | 'base64') {
  const tmp = new File(f.uri + '.' + Math.random().toString(36).slice(2) + '.tmp');
  await tmp.write(value, { encoding });
  await tmp.move(new File(f.uri), { overwrite: true });
}
// una scrittura alla volta, nell'ordine in cui sono state chieste
let last: Promise<unknown> = Promise.resolve();
const inOrder = <T>(f: () => Promise<T>): Promise<T> => {
  const p = last.then(f, f);
  last = p.catch(() => {});
  return p;
};

export const storage: Storage = {
  async get(name) { const f = new File(dir, name); return f.exists ? f.text() : null; },
  set: (name, value) => inOrder(() => writeSafe(new File(dir, name), value, 'utf8')),
  del: (name) => inOrder(async () => { const f = new File(dir, name); if (f.exists) f.delete(); }),
  getKey: () => SecureStore.getItemAsync('chiave'),
  setKey: (k) => (k ? SecureStore.setItemAsync('chiave', k) : SecureStore.deleteItemAsync('chiave')),
  async photoUri(path) { const f = photoFile(path); return f.exists ? f.uri : null; },
  async photoData(path) { const f = photoFile(path); return f.exists ? f.base64() : null; },
  async savePhoto(path, data) { const f = photoFile(path); await writeSafe(f, data, 'base64'); return f.uri; },
  async clearPhotos() { for (const f of foto.list()) f.delete(); },
};
export const readText = (uri: string) => new File(uri).text();
