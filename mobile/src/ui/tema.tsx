import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import MkNative from '../../modules/mk-native';
import { storage } from '../lib/storage';
import { daTelefono, daTema, type Colori } from './ruoli';
import { TEMI } from './temi';

const TONI = MkNative.systemColors();
/** I colori del telefono ci sono solo da Android 12. */
export const DINAMICO = !!TONI.a1_600 && !!TONI.n2_700;
export const colori = (tema: string, dark: boolean): Colori => {
  const modo = dark ? 'dark' : 'light';
  return tema === 'dinamico' && DINAMICO ? daTelefono(TONI, TEMI.classico[modo], dark) : daTema((TEMI[tema] ?? TEMI.classico)[modo], dark);
};

const Ctx = createContext<{ c: Colori; dark: boolean; tema: string; setTema: (t: string) => void }>(null as never);

export function TemaProvider({ children }: { children: ReactNode }) {
  const dark = useColorScheme() === 'dark';
  const [tema, set] = useState(DINAMICO ? 'dinamico' : 'classico');
  useEffect(() => { storage.get('tema').then((t) => { if (t && (TEMI[t] || (t === 'dinamico' && DINAMICO))) set(t); }).catch(() => {}); }, []);
  const v = useMemo(() => ({
    c: colori(tema, dark), dark, tema,
    setTema: (t: string) => { set(t); storage.set('tema', t).catch(() => {}); },
  }), [tema, dark]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useTema = () => useContext(Ctx);
