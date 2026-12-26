// Solo per l'anteprima nel browser (npm run web).
import type { Storage } from './engine';

const foto = new Map<string, string>();
export const storage: Storage = {
  get: async (n) => localStorage.getItem('app.' + n),
  set: async (n, v) => localStorage.setItem('app.' + n, v),
  del: async (n) => localStorage.removeItem('app.' + n),
  getKey: async () => localStorage.getItem('app.chiave'),
  setKey: async (k) => { if (k) localStorage.setItem('app.chiave', k); else localStorage.removeItem('app.chiave'); },
  photoUri: async (p) => (foto.has(p) ? 'data:image/jpeg;base64,' + foto.get(p) : null),
  photoData: async (p) => foto.get(p) ?? null,
  savePhoto: async (p, d) => { foto.set(p, d); return 'data:image/jpeg;base64,' + d; },
  clearPhotos: async () => foto.clear(),
};
export const readText = async (uri: string) => (await fetch(uri)).text();
