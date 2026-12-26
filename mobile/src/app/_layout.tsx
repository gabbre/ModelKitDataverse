import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import MkNative from '../../modules/mk-native';
import { engine, passaggio, useCatalog } from '../lib/app';
import { findByUrl, findKitUrl } from '../lib/kit';
import { Accesso } from '../ui/Accesso';
import { chiedi, Dialogo } from '../ui/Dialogo';
import { TemaProvider, useTema } from '../ui/tema';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Link arrivato da "Condividi": apre il kit se c'e' gia', altrimenti la scheda da cui aggiungerlo. */
function apriCondiviso(testo: string) {
  const url = findKitUrl(testo);
  if (!url) return void chiedi({ titolo: 'Link non riconosciuto', testo: 'Condividi la pagina di un kit di Scalemates.', ok: 'Ho capito' });
  const k = findByUrl(engine.get().kits, url);
  passaggio.perModulo = null;
  if (k) router.push({ pathname: '/kit/[id]', params: { id: k.id } });
  else router.push({ pathname: '/scalemates', params: { url } });
}

function Schermate() {
  const { c, dark } = useTema(), { phase } = useCatalog();
  const inAttesa = useRef<string | null>(null);

  useEffect(() => {
    void engine.start();
    inAttesa.current = MkNative.takeShared();
    const a = AppState.addEventListener('change', (x) => { if (x === 'active') void engine.sync(); });
    const b = MkNative.addListener('onShared', ({ text }) => {
      if (engine.get().phase === 'aperto') apriCondiviso(text); else inAttesa.current = text;
    });
    return () => { a.remove(); b.remove(); };
  }, []);
  useEffect(() => {
    if (phase !== 'avvio') SplashScreen.hideAsync().catch(() => {});
    if (phase === 'aperto' && inAttesa.current) {
      const t = inAttesa.current; inAttesa.current = null;
      const x = setTimeout(() => apriCondiviso(t), 0);
      return () => clearTimeout(x);
    }
  }, [phase]);

  if (phase === 'avvio') return null;
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      {phase === 'chiuso' ? <Accesso /> : (
        <Stack screenOptions={{
          headerStyle: { backgroundColor: c.bg }, headerTintColor: c.text, headerTitleStyle: { fontSize: 22, fontWeight: '400' }, headerShadowVisible: false,
          contentStyle: { backgroundColor: c.bg },
        }}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="kit/[id]" options={{ title: '' }} />
          <Stack.Screen name="modifica" options={{ title: 'Nuovo kit' }} />
          <Stack.Screen name="scalemates" options={{ title: 'Scalemates' }} />
          <Stack.Screen name="impostazioni" options={{ title: 'Impostazioni' }} />
        </Stack>
      )}
      <Dialogo />
    </>
  );
}

export default function Layout() {
  return <TemaProvider><Schermate /></TemaProvider>;
}
