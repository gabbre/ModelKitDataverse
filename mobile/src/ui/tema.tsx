import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { storage } from '../lib/storage';
import { TEMI, type Palette } from './temi';

const Ctx = createContext<{ c: Palette; dark: boolean; tema: string; setTema: (t: string) => void }>(null as never);

export function TemaProvider({ children }: { children: ReactNode }) {
  const dark = useColorScheme() === 'dark';
  const [tema, set] = useState('classico');
  useEffect(() => { storage.get('tema').then((t) => { if (t && TEMI[t]) set(t); }).catch(() => {}); }, []);
  const setTema = (t: string) => { set(t); storage.set('tema', t).catch(() => {}); };
  return <Ctx.Provider value={{ c: TEMI[tema][dark ? 'dark' : 'light'], dark, tema, setTema }}>{children}</Ctx.Provider>;
}
export const useTema = () => useContext(Ctx);
