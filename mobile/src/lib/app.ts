import { useEffect, useState, useSyncExternalStore } from 'react';
import MkNative from '../../modules/mk-native';
import { createEngine } from './engine';
import type { Scheda } from './kit';
import { storage } from './storage';

export const engine = createEngine(MkNative, storage, (...a) => fetch(...a));
export const useCatalog = () => useSyncExternalStore(engine.subscribe, engine.get, engine.get);

export function usePhoto(path?: string | null) {
  const [r, setR] = useState<{ path: string; uri: string } | null>(null);
  useEffect(() => {
    let on = true;
    if (path) engine.photo(path).then((uri) => { if (on) setR({ path, uri }); }).catch(() => {});
    return () => { on = false; };
  }, [path]);
  return r && r.path === path ? r.uri : null;
}

/** Passaggio di dati fra il browser di Scalemates e il modulo del kit. */
export const passaggio: { bozza: Scheda | null; perModulo: ((s: Scheda) => void) | null } = { bozza: null, perModulo: null };

/** Foto arrivata da Scalemates: toglie i bordi bianchi e la tiene sul telefono. */
export async function fotoDaScheda(dataUrl: string) {
  const data = dataUrl.split(',')[1];
  return engine.addPhoto((await MkNative.trimWhite(data).catch(() => null)) ?? data);
}
/** null se non ci sono bordi da togliere */
export async function ritaglia(path: string) {
  const data = await engine.photoData(path);
  const cut = data && (await MkNative.trimWhite(data));
  return cut ? engine.addPhoto(cut) : null;
}
